import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"
import { getAccount, linkedinConfigured } from "@/lib/linkedin/client"
import { occasionsForYear, todayLima } from "@/lib/linkedin/dates"
import type { LinkedinPost } from "@/lib/linkedin/types"
import { LinkedinBoard } from "@/components/admin/linkedin-board"

export const dynamic = "force-dynamic"

const NOTICE: Record<string, string> = {
  conectado: "Cuenta de LinkedIn conectada.",
  error: "No se pudo conectar con LinkedIn. Inténtalo otra vez.",
  "sin-claves": "Faltan LINKEDIN_CLIENT_ID y LINKEDIN_CLIENT_SECRET en el servidor.",
}

export default async function LinkedinPage({ searchParams }: { searchParams: Promise<{ m?: string; li?: string }> }) {
  const user = await getSessionUser()
  if (user?.role !== "admin") redirect("/")
  const { m, li } = await searchParams
  const today = todayLima()
  const month = m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : today.slice(0, 7)

  let posts: LinkedinPost[] | null = null
  try {
    posts = await sql<LinkedinPost[]>`
      select id::int, lang, topic, idea_key, title, body, images, notes, status, linkedin_urn, error,
             coalesce(to_char(scheduled_at at time zone 'America/Lima', 'YYYY-MM-DD"T"HH24:MI'), '') as when,
             coalesce(to_char(published_at at time zone 'America/Lima', 'YYYY-MM-DD"T"HH24:MI'), '') as published
      from linkedin_posts order by coalesce(published_at, scheduled_at) nulls last, id
    `
  } catch (error) {
    console.error("admin linkedin:", error)
  }
  const account = await getAccount()
  const year = Number(month.slice(0, 4))

  return (
    <div>
      <h1 className="text-2xl font-bold">LinkedIn posts</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Escribe, mira cómo se verá y programa. Solo se publica lo que está en «programado». Horas de Lima.
      </p>
      {posts === null ? (
        <p className="text-sm text-red-400">No se pudo leer la tabla de posts. ¿Está corrida la migración migrate-linkedin.mjs?</p>
      ) : (
        <LinkedinBoard
          posts={posts}
          month={month}
          today={today}
          // La cuadrícula enseña días de los meses vecinos: hacen falta también en enero y diciembre
          occasions={[year - 1, year, year + 1].flatMap(occasionsForYear)}
          account={account ? { name: account.name, expiresAt: account.expiresAt } : null}
          configured={linkedinConfigured()}
          autoPublish={process.env.LINKEDIN_PUBLISH === "1"}
          notice={li ? (NOTICE[li] ?? "") : ""}
        />
      )}
    </div>
  )
}
