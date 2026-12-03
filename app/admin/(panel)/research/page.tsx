import Link from "next/link"
import { headers } from "next/headers"
import { ArrowUpRight, Pencil } from "lucide-react"
import { getContent } from "@/lib/content/queries"
import { getResearchLayout } from "@/lib/research/layout-server"
import { ResearchLayoutForm } from "@/components/admin/research-layout-form"

export const dynamic = "force-dynamic"

// Perfil académico (/research): el diseño de la página y sus partes editables
export default async function AdminResearchPage() {
  const [layout, content, h] = await Promise.all([getResearchLayout(), getContent("es"), headers()])
  // El panel vive en admin.<dominio>; la página pública está en el dominio sin "admin."
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "christianfonseca.dev").replace(/^admin\./, "")
  const siteUrl = `${/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https"}://${host}`

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const cit = content.citations.data
  const parts = [
    { slug: "academic-profile", label: "Perfil", detail: "bio, puesto, líneas de investigación y enlaces" },
    {
      slug: "publications",
      label: "Publicaciones",
      detail: `${count(content.publications.data.items.length, "publicación", "publicaciones")}: resumen, BibTeX, figura y citas`,
    },
    {
      slug: "citations",
      label: "Citas de Google Scholar",
      detail: cit.updated ? `datos del ${cit.updated} · ${cit.citations} citas, índice h ${cit.hIndex}` : "métricas y gráfico por año",
    },
    { slug: "timeline", label: "Trayectoria", detail: count(content.timeline.data.items.length, "hito", "hitos") },
    { slug: "education", label: "Formación", detail: count(content.education.data.items.length, "estudio", "estudios") },
  ]
  const fromLanding = [
    { slug: "research-projects", label: "Proyectos de investigación", detail: "con sus imágenes y logros" },
    { slug: "teaching", label: "Docencia", detail: "solo los puestos de profesor" },
    { slug: "experience", label: "Industria", detail: "los puestos marcados como actuales" },
    { slug: "hero", label: "Foto", detail: "la misma de la landing, en blanco y negro" },
  ]

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Perfil académico</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">
        La vista de Investigación del sitio:{" "}
        <a href={`${siteUrl}/es/research`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          /research
        </a>
        . Se llega desde el interruptor Ingeniería | Investigación del menú.
      </p>

      <div className="mb-6 rounded-2xl border border-border bg-card/40 p-5">
        <p className="text-sm font-semibold">Contenido de la página</p>
        <p className="mb-4 mt-1 text-xs text-muted-foreground">
          Cada parte tiene inglés y español, y en las listas puedes agregar, ordenar y quitar elementos.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {parts.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/sections/${s.slug}`}
                className="group flex items-start justify-between gap-3 rounded-lg border border-border bg-background/40 px-3 py-2.5 transition-colors hover:border-primary/40"
              >
                <span>
                  <span className="block text-sm font-medium">{s.label}</span>
                  <span className="block text-xs text-muted-foreground">{s.detail}</span>
                </span>
                <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          También salen aquí (secciones de la landing)
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {fromLanding.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/sections/${s.slug}`}
                className="group flex items-start justify-between gap-3 rounded-lg border border-border/70 px-3 py-2 transition-colors hover:border-primary/40"
              >
                <span>
                  <span className="block text-sm">{s.label}</span>
                  <span className="block text-xs text-muted-foreground">{s.detail}</span>
                </span>
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <ResearchLayoutForm current={layout} siteUrl={siteUrl} />
    </div>
  )
}
