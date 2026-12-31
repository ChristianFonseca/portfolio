import { NextResponse } from "next/server"
import { createHash } from "crypto"
import { createReadStream } from "fs"
import { appendFile, mkdir, readdir, rename, stat, unlink } from "fs/promises"
import path from "path"
import { sql } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"
import { logAudit } from "@/lib/activity"
import { readMp4 } from "@/lib/linkedin/mp4"
import { MAX_VIDEO_BYTES, MIN_VIDEO_BYTES, VIDEO_CHUNK_BYTES } from "@/lib/linkedin/types"

// El video llega en partes de 4 MB: así no choca con los límites de nginx, Cloudflare o Next,
// y nunca está entero en memoria.
const uploadsDir = () => process.env.UPLOADS_DIR || path.join(process.cwd(), "public", "uploads")
// En local las partes van fuera de public/: Next recompila con cada archivo que cambia ahí.
const partsDir = () => process.env.UPLOADS_DIR || path.join(process.cwd(), ".next", "cache", "video")
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status })

async function clearAbandoned(dir: string) {
  for (const name of await readdir(dir)) {
    if (!/^parcial-[\w-]+\.tmp$/.test(name)) continue
    const file = path.join(dir, name)
    const info = await stat(file).catch(() => null)
    if (info && Date.now() - info.mtimeMs > 86_400_000) await unlink(file).catch(() => {})
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser()
  if (user?.role !== "admin") return bad("No autorizado", 403)
  const q = new URL(request.url).searchParams
  const id = q.get("id") ?? ""
  const offset = Number(q.get("offset"))
  const total = Number(q.get("total"))
  const name = (q.get("name") ?? "").slice(0, 200)
  if (!/^[0-9a-f-]{36}$/.test(id) || !Number.isInteger(offset) || offset < 0 || !Number.isInteger(total)) return bad("Solicitud inválida")
  if (total > MAX_VIDEO_BYTES) return bad(`El video pasa de ${MAX_VIDEO_BYTES / 1024 / 1024} MB`, 413)
  if (total < MIN_VIDEO_BYTES) return bad("El video es demasiado pequeño para LinkedIn (mínimo 75 KB)")

  const dir = uploadsDir()
  const parts = partsDir()
  const part = path.join(parts, `parcial-${id}.tmp`)
  try {
    if (Number(request.headers.get("content-length")) > VIDEO_CHUNK_BYTES) return bad("Parte demasiado grande", 413)
    const chunk = Buffer.from(await request.arrayBuffer())
    if (!chunk.length || chunk.length > VIDEO_CHUNK_BYTES || offset + chunk.length > total) return bad("Parte inválida")
    await mkdir(dir, { recursive: true })
    await mkdir(parts, { recursive: true })
    if (offset === 0) await clearAbandoned(parts)
    const have = await stat(part).then((s) => s.size, () => 0)
    if (have !== offset) return bad("La subida se cortó. Empieza otra vez.", 409)
    await appendFile(part, chunk)
    if (offset + chunk.length < total) return NextResponse.json({ ok: true })

    const info = await readMp4(part)
    const problem = !info
      ? "LinkedIn solo recibe MP4. Si es un .mov del iPhone, expórtalo como MP4."
      : info.seconds < 3 || info.seconds > 1800
        ? "El video debe durar entre 3 segundos y 30 minutos"
        : ""
    if (!info || problem) {
      await unlink(part)
      return bad(problem)
    }
    const hash = createHash("sha256")
    for await (const piece of createReadStream(part)) hash.update(piece)
    const filename = `${hash.digest("hex").slice(0, 16)}.mp4`
    await rename(part, path.join(dir, filename))
    await sql`
      insert into assets (filename, original_name, mime, width, height, size_bytes)
      values (${filename}, ${name}, 'video/mp4', ${info.width}, ${info.height}, ${total})
      on conflict (filename) do nothing
    `
    void logAudit({ actor: user.email, action: "upload", target: filename, detail: { original: name.slice(0, 120), bytes: total, seconds: Math.round(info.seconds) }, headers: request.headers })
    return NextResponse.json({ ok: true, url: `/uploads/${filename}` })
  } catch (error) {
    console.error("linkedin video:", error)
    return bad("Error al subir el video", 500)
  }
}

export async function GET() {
  const user = await getSessionUser()
  if (user?.role !== "admin") return bad("No autorizado", 403)
  const rows = await sql<{ filename: string; original_name: string }[]>`
    select filename, original_name from assets where mime = 'video/mp4' order by created_at desc limit 50
  `
  return NextResponse.json({ videos: rows.map((r) => ({ url: `/uploads/${r.filename}`, name: r.original_name || r.filename })) })
}
