"use server"

import { z } from "zod"
import { sql } from "@/lib/db"
import { requireAdminRole } from "@/lib/auth"
import { logAudit } from "@/lib/activity"
import { saveAccount } from "@/lib/linkedin/client"
import { findIdea, ideaImage } from "@/lib/linkedin/sources"
import { publishClaimed } from "@/lib/linkedin/scheduler"
import { MAX_CHARS, MAX_MEDIA, TOPICS, isVideo, type PostImage } from "@/lib/linkedin/types"

export type LiResult<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const WHEN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
const fieldsSchema = z.object({
  lang: z.enum(["en", "es"]),
  topic: z.string().refine((t) => t in TOPICS, "tema desconocido"),
  title: z.string().trim().max(200),
  body: z.string().max(MAX_CHARS, `máximo ${MAX_CHARS} caracteres`),
  images: z.array(z.object({ url: z.string().min(1).max(300), alt: z.string().max(1000) })).max(MAX_MEDIA, "solo una foto o un video"),
  notes: z.string().max(5000),
  when: z.string().refine((w) => w === "" || WHEN.test(w), "fecha inválida"),
})
export type LinkedinFields = z.infer<typeof fieldsSchema>

// Lima es UTC-5 todo el año.
const toTs = (when: string) => (when ? `${when}:00-05:00` : null)

async function run<T extends object>(name: string, fn: (actor: string) => Promise<LiResult<T>>): Promise<LiResult<T>> {
  try {
    const admin = await requireAdminRole()
    return await fn(admin.email)
  } catch (error) {
    console.error(`${name}:`, error)
    return { ok: false, error: "No se pudo completar la acción" }
  }
}

export async function createLinkedinPost(input: { when?: string; ideaKey?: string }): Promise<LiResult<{ id: number }>> {
  return run<{ id: number }>("createLinkedinPost", async (actor) => {
    const idea = input.ideaKey ? await findIdea(input.ideaKey) : undefined
    const image = idea ? await ideaImage(idea) : ""
    const when = input.when && WHEN.test(input.when) ? input.when : ""
    const [row] = await sql<{ id: number }[]>`
      insert into linkedin_posts (lang, topic, title, idea_key, images, scheduled_at)
      values (${idea?.lang ?? "es"}, ${idea?.topic ?? "oficio"}, ${idea?.title ?? ""}, ${idea?.key ?? ""},
              ${sql.json(image ? [{ url: image, alt: "" }] : [])}, ${toTs(when)})
      returning id::int
    `
    void logAudit({ actor, action: "linkedin.create", target: String(row.id) })
    return { ok: true, id: row.id }
  })
}

export async function saveLinkedinPost(id: number, fields: LinkedinFields): Promise<LiResult> {
  return run("saveLinkedinPost", async (actor) => {
    const parsed = fieldsSchema.safeParse(fields)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      return { ok: false, error: `${issue.path.join(".")}: ${issue.message}` }
    }
    const f = parsed.data
    // Un post programado no puede quedarse sin texto ni sin hora: vuelve a borrador.
    const rows = await sql<{ status: string }[]>`
      update linkedin_posts set
        lang = ${f.lang}, topic = ${f.topic}, title = ${f.title}, body = ${f.body},
        images = ${sql.json(f.images)}, notes = ${f.notes}, scheduled_at = ${toTs(f.when)},
        status = case when status = 'scheduled' and (${f.when} = '' or ${f.body.trim()} = '') then 'draft' else status end,
        updated_at = now()
      where id = ${id} and status in ('draft', 'scheduled', 'failed')
      returning status
    `
    if (!rows.length) return { ok: false, error: "Ya se publicó (o se está publicando): no se puede editar aquí" }
    void logAudit({ actor, action: "linkedin.save", target: String(id), detail: { title: f.title } })
    return { ok: true }
  })
}

export async function scheduleLinkedinPost(id: number): Promise<LiResult> {
  return run("scheduleLinkedinPost", async (actor) => {
    const [p] = await sql<{ body: string; future: boolean | null }[]>`
      select body, scheduled_at > now() as future from linkedin_posts where id = ${id}
    `
    if (!p) return { ok: false, error: "Post no encontrado" }
    if (!p.body.trim()) return { ok: false, error: "El post está vacío" }
    if (!p.future) return { ok: false, error: "Elige una fecha y hora que no haya pasado" }
    const rows = await sql`
      update linkedin_posts set status = 'scheduled', error = '', updated_at = now()
      where id = ${id} and status in ('draft', 'failed') returning id
    `
    if (!rows.length) return { ok: false, error: "El post cambió de estado: recarga la página" }
    void logAudit({ actor, action: "linkedin.schedule", target: String(id) })
    return { ok: true }
  })
}

export async function unscheduleLinkedinPost(id: number): Promise<LiResult> {
  return run("unscheduleLinkedinPost", async (actor) => {
    const rows = await sql`
      update linkedin_posts set status = 'draft', updated_at = now() where id = ${id} and status = 'scheduled' returning id
    `
    if (!rows.length) return { ok: false, error: "Ya no estaba programado: recarga la página" }
    void logAudit({ actor, action: "linkedin.unschedule", target: String(id) })
    return { ok: true }
  })
}

export async function publishLinkedinNow(id: number): Promise<LiResult<{ background?: boolean }>> {
  return run<{ background?: boolean }>("publishLinkedinNow", async (actor) => {
    const [post] = await sql<{ id: number; title: string; body: string; images: PostImage[] }[]>`
      update linkedin_posts set status = 'publishing', claimed_at = now()
      where id = ${id} and status in ('draft', 'scheduled', 'failed') and btrim(body) <> ''
      returning id::int, title, body, images
    `
    if (!post) return { ok: false, error: "Está vacío, ya se publicó o se está publicando" }
    if (post.images[0] && isVideo(post.images[0].url)) {
      // Subir y procesar un video tarda minutos: sigue en el servidor y la página se va refrescando
      void publishClaimed(post)
        .then((r) => logAudit({ actor, action: "linkedin.publish", target: String(id), ok: r.ok }))
        .catch((error) => console.error("publishLinkedinNow:", error))
      return { ok: true, background: true }
    }
    const result = await publishClaimed(post)
    void logAudit({ actor, action: "linkedin.publish", target: String(id), ok: result.ok })
    return result.ok ? { ok: true } : result
  })
}

// Copia al otro idioma: queda como borrador aparte, con su propia fecha.
export async function duplicateLinkedinPost(id: number): Promise<LiResult<{ id: number }>> {
  return run<{ id: number }>("duplicateLinkedinPost", async (actor) => {
    const [row] = await sql<{ id: number }[]>`
      insert into linkedin_posts (lang, topic, idea_key, title, body, images, notes)
      select case lang when 'es' then 'en' else 'es' end, topic, idea_key, title, body, images, notes
      from linkedin_posts where id = ${id} returning id::int
    `
    if (!row) return { ok: false, error: "Post no encontrado" }
    void logAudit({ actor, action: "linkedin.duplicate", target: String(id), detail: { copy: row.id } })
    return { ok: true, id: row.id }
  })
}

export async function deleteLinkedinPost(id: number): Promise<LiResult> {
  return run("deleteLinkedinPost", async (actor) => {
    const rows = await sql<{ title: string }[]>`
      delete from linkedin_posts where id = ${id} and status <> 'publishing' returning title
    `
    if (!rows.length) return { ok: false, error: "No se pudo eliminar" }
    void logAudit({ actor, action: "linkedin.delete", target: String(id), detail: { title: rows[0].title } })
    return { ok: true }
  })
}

export async function disconnectLinkedin(): Promise<LiResult> {
  return run("disconnectLinkedin", async (actor) => {
    await saveAccount(null)
    void logAudit({ actor, action: "linkedin.disconnect" })
    return { ok: true }
  })
}
