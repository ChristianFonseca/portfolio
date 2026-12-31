import { notFound, redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { getSessionUser } from "@/lib/auth"
import { getAccount } from "@/lib/linkedin/client"
import { todayLima } from "@/lib/linkedin/dates"
import { findIdea, profileCard } from "@/lib/linkedin/sources"
import type { LinkedinPost } from "@/lib/linkedin/types"
import { LinkedinEditor } from "@/components/admin/linkedin-editor"

export const dynamic = "force-dynamic"

export default async function LinkedinPostPage({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ copia?: string }>
}) {
  const user = await getSessionUser()
  if (user?.role !== "admin") redirect("/")
  const id = Number((await params).id)
  if (!Number.isInteger(id)) notFound()

  const [post] = await sql<LinkedinPost[]>`
    select id::int, lang, topic, idea_key, title, body, images, notes, status, linkedin_urn, error,
           coalesce(to_char(scheduled_at at time zone 'America/Lima', 'YYYY-MM-DD"T"HH24:MI'), '') as when,
           coalesce(to_char(published_at at time zone 'America/Lima', 'YYYY-MM-DD"T"HH24:MI'), '') as published
    from linkedin_posts where id = ${id}
  `
  if (!post) notFound()
  const [others, account, card, idea] = await Promise.all([
    sql<{ id: number; day: string; title: string }[]>`
      select id::int, to_char(scheduled_at at time zone 'America/Lima', 'YYYY-MM-DD') as day, title
      from linkedin_posts where id <> ${id} and scheduled_at is not null and status <> 'failed' order by scheduled_at
    `,
    getAccount(),
    profileCard(),
    post.idea_key ? findIdea(post.idea_key) : undefined,
  ])
  return (
    <LinkedinEditor
      key={post.id}
      post={post}
      others={[...others]}
      untranslated={(await searchParams).copia === "1"}
      profile={{ ...card, name: account?.name || card.name }}
      idea={idea ? { title: idea.title, angle: idea.angle } : null}
      today={todayLima()}
    />
  )
}
