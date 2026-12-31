import { access } from "fs/promises"
import { getPublishedPosts } from "@/lib/blog"
import { getContent } from "@/lib/content/queries"
import { STATIC_SECTIONS } from "@/lib/content/queries"
import { sql } from "@/lib/db"
import { localImagePath } from "./client"
import { occasionsOn } from "./dates"
import { IDEAS, type Idea } from "./ideas"

type Item = Record<string, unknown>

// Lee la sección ya resuelta (base o respaldo estático) sin atarse a su esquema.
async function items(slug: string): Promise<Item[]> {
  const rows = await sql<{ data: { es?: { items?: Item[] } } }[]>`select data from sections where slug = ${slug}`
  const data = rows[0]?.data ?? (STATIC_SECTIONS.find((s) => s.slug === slug)?.data as { es?: { items?: Item[] } } | undefined)
  return data?.es?.items ?? []
}

const slugKey = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)

// Además del banco escrito a mano, todo artículo, proyecto o paper nuevo de la web que
// ninguna idea cubra aparece solo.
async function autoIdeas(): Promise<Idea[]> {
  const has = (source: string) => IDEAS.some((i) => i.source !== "text" && (source.startsWith(i.source) || i.source.startsWith(source)))
  const out: Idea[] = []
  for (const p of await getPublishedPosts("es")) {
    if (!has(`blog:${p.slug}`)) out.push({ key: `auto-blog-${p.slug}`, title: p.title, angle: p.excerpt, topic: "oficio", lang: "es", source: `blog:${p.slug}`, link: `https://christianfonseca.dev/es/blog/${p.slug}` })
  }
  for (const [slug, kind, topic] of [["public-projects", "project", "producto"], ["research-projects", "research", "investigacion"]] as const) {
    for (const i of await items(slug)) {
      const title = String(i.title ?? "")
      if (title && !has(`${kind}:${title}`))
        out.push({ key: `auto-${kind}-${slugKey(title)}`, title, angle: String(i.description ?? "").slice(0, 200), topic, lang: "es", source: `${kind}:${title}`, link: String(i.liveUrl || i.repoUrl || "") || undefined, image: ((i.images as string[] | undefined) ?? [])[0] })
    }
  }
  for (const p of await items("publications")) {
    const doi = String(p.doi ?? "")
    if (doi && !has(`pub:${doi}`))
      out.push({ key: `auto-pub-${slugKey(doi)}`, title: String(p.title), angle: String(p.tldr ?? ""), topic: "investigacion", lang: "en", source: `pub:${doi}`, link: `https://doi.org/${doi}`, image: String(p.image ?? "") || undefined })
  }
  return out
}

/** Temas que no están publicados, ni programados, ni en borrador. */
export async function availableIdeas(date: string): Promise<(Idea & { fits: boolean })[]> {
  const used = new Set((await sql<{ idea_key: string }[]>`select distinct idea_key from linkedin_posts where idea_key <> ''`).map((r) => r.idea_key))
  const today = new Set(occasionsOn(date).map((o) => o.name))
  const free = [...IDEAS, ...(await autoIdeas())].filter((i) => !used.has(i.key))
  return free
    .map((i) => ({ ...i, fits: Boolean(i.occasion && today.has(i.occasion)) }))
    .sort((a, b) => Number(b.fits) - Number(a.fits))
}

export async function findIdea(key: string): Promise<Idea | undefined> {
  return IDEAS.find((i) => i.key === key) ?? (key.startsWith("auto-") ? (await autoIdeas()).find((i) => i.key === key) : undefined)
}

/** La figura del paper o la captura, solo si el archivo está en este servidor. */
export async function ideaImage(idea: Idea): Promise<string> {
  let url = idea.image ?? ""
  if (!url && idea.source.startsWith("pub:")) {
    url = String((await items("publications")).find((p) => `pub:${p.doi}` === idea.source)?.image ?? "")
  }
  const file = url && localImagePath(url)
  if (!file) return ""
  return access(file).then(() => url, () => "")
}

/** Los hechos que puede usar el generador. */
export async function ideaFacts(idea: Idea): Promise<string> {
  const [kind, ...rest] = idea.source.split(":")
  const ref = rest.join(":")
  let text = ""
  if (kind === "blog") text = (await getPublishedPosts("es")).find((p) => p.slug === ref)?.body ?? ""
  else if (kind !== "text") {
    const slug = kind === "project" ? "public-projects" : kind === "research" ? "research-projects" : "publications"
    const i = (await items(slug)).find((x) => (kind === "pub" ? x.doi === ref : String(x.title).startsWith(ref)))
    if (i) {
      // Los manuscritos en revisión no se mencionan: se quita la viñeta que los nombra.
      const bullets = ((i.bullets as string[] | undefined) ?? []).filter((b) => !/manuscrit|en revisión|under review/i.test(b))
      text = [i.title, i.description, i.tldr, i.abstract, i.year, i.venue, i.place, ...bullets].filter(Boolean).join("\n")
    }
  }
  return [idea.facts, text].filter(Boolean).join("\n\n").replace(/```[\s\S]*?```/g, "").slice(0, 14_000)
}

export async function profileCard() {
  const es = await getContent("es")
  return { name: es.hero.data.name, headline: es.hero.data.tagline, photo: es.hero.data.photo || "/profile.webp" }
}
