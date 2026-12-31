import { sql } from "@/lib/db"
import { getAccount, publishToLinkedin, saveAccount } from "./client"
import type { PostImage } from "./types"

// Si el servidor estuvo caído y el post quedó muy atrás, no se publica a deshora.
const MAX_LATE_HOURS = 3

async function notify(subject: string, text: string): Promise<void> {
  const key = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL
  if (!key || !to) return
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `Portfolio <${process.env.CONTACT_FROM_EMAIL || "no-reply@christianfonseca.dev"}>`,
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) console.error("linkedin notify:", res.status)
  } catch (error) {
    console.error("linkedin notify:", error)
  }
}

async function markFailed(id: number, title: string, message: string) {
  await sql`update linkedin_posts set status = 'failed', error = ${message.slice(0, 600)}, updated_at = now() where id = ${id}`
  await notify(
    `LinkedIn: no se publicó «${title || `post ${id}`}»`,
    `${message}\n\nhttps://admin.christianfonseca.dev/linkedin/${id}`,
  )
}

interface Claimed {
  id: number
  title: string
  body: string
  images: PostImage[]
}

/** Publica un post ya reservado (status = 'publishing') y guarda el desenlace. */
export async function publishClaimed(post: Claimed): Promise<{ ok: true; urn: string } | { ok: false; error: string }> {
  let urn: string
  try {
    urn = await publishToLinkedin(post)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await markFailed(post.id, post.title, message)
    return { ok: false, error: message }
  }
  await sql`
    update linkedin_posts set status = 'published', published_at = now(), linkedin_urn = ${urn}, error = '', updated_at = now()
    where id = ${post.id}
  `
  return { ok: true, urn }
}

export async function runDue(): Promise<number> {
  // Un video puede tardar hasta unos 20 minutos entre subir y procesarse.
  // Un proceso que murió a mitad de publicar: no se sabe si salió, así que no se reintenta.
  const stuck = await sql<{ id: number; title: string }[]>`
    select id::int, title from linkedin_posts where status = 'publishing' and claimed_at < now() - interval '30 minutes'
  `
  for (const p of stuck) await markFailed(p.id, p.title, "Se interrumpió al publicar. Revisa tu perfil antes de reintentar: podría haber salido.")

  const late = await sql<{ id: number; title: string }[]>`
    select id::int, title from linkedin_posts
    where status = 'scheduled' and scheduled_at < now() - make_interval(hours => ${MAX_LATE_HOURS})
  `
  for (const p of late) await markFailed(p.id, p.title, `Pasaron más de ${MAX_LATE_HOURS} h de su hora sin publicarse. Reprográmalo.`)

  // De uno en uno; skip locked evita que dos procesos tomen el mismo.
  let n = 0
  for (; n < 5; n++) {
    const [post] = await sql<Claimed[]>`
      update linkedin_posts set status = 'publishing', claimed_at = now()
      where id = (
        select id from linkedin_posts where status = 'scheduled' and scheduled_at <= now()
        order by scheduled_at limit 1 for update skip locked
      )
      returning id::int, title, body, images
    `
    if (!post) break
    await publishClaimed(post)
  }
  return n
}

async function warnExpiry() {
  const account = await getAccount()
  if (!account || account.warned) return
  const days = (new Date(account.expiresAt).getTime() - Date.now()) / 86_400_000
  if (days > 7) return
  await saveAccount({ ...account, warned: true })
  await notify(
    "LinkedIn: renueva el permiso esta semana",
    `El permiso para publicar vence el ${account.expiresAt.slice(0, 10)}. Entra y pulsa «Renovar»:\nhttps://admin.christianfonseca.dev/linkedin`,
  )
}

export function startScheduler(): void {
  const g = globalThis as unknown as { linkedinTimer?: NodeJS.Timeout }
  if (g.linkedinTimer) return
  let busy = false
  const tick = async () => {
    if (busy) return
    busy = true
    try {
      await runDue()
      await warnExpiry()
    } catch (error) {
      console.error("linkedin scheduler:", error)
    } finally {
      busy = false
    }
  }
  g.linkedinTimer = setInterval(tick, 60_000)
  g.linkedinTimer.unref()
  console.log("linkedin scheduler: activo")
}
