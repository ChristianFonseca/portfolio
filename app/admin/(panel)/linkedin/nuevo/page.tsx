import { redirect } from "next/navigation"
import { getSessionUser } from "@/lib/auth"
import { sql } from "@/lib/db"
import { addDays, occasionsOn, todayLima } from "@/lib/linkedin/dates"
import { availableIdeas } from "@/lib/linkedin/sources"
import { LinkedinNew } from "@/components/admin/linkedin-new"

export const dynamic = "force-dynamic"

export default async function NewLinkedinPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const user = await getSessionUser()
  if (user?.role !== "admin") redirect("/")
  const { d } = await searchParams
  const today = todayLima()
  const day = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d >= today ? d : today
  const [prev, next] = [addDays(day, -1), addDays(day, 1)]
  const [ideas, near] = await Promise.all([
    availableIdeas(day),
    sql<{ id: number; day: string }[]>`
      select id::int, to_char(scheduled_at at time zone 'America/Lima', 'YYYY-MM-DD') as day
      from linkedin_posts
      where to_char(scheduled_at at time zone 'America/Lima', 'YYYY-MM-DD') in ${sql([prev, next])} and status <> 'failed'
    `,
  ])
  // Si ese día ya tiene post, se abre; si no, se ofrece crear uno
  const href = (target: string) => {
    const post = near.find((p) => p.day === target)
    return post ? `/linkedin/${post.id}` : target >= today ? `/linkedin/nuevo?d=${target}` : ""
  }
  return (
    <LinkedinNew
      key={day}
      day={day}
      prevHref={href(prev)}
      nextHref={href(next)}
      occasions={occasionsOn(day)}
      ideas={ideas.map(({ key, title, angle, topic, lang, fits }) => ({ key, title, angle, topic, lang, fits }))}
    />
  )
}
