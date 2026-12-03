import { notFound } from "next/navigation"
import { sql } from "@/lib/db"
import { kindSpecs } from "@/lib/content/specs"
import { isAcademicKind, type SectionKind } from "@/lib/content/schemas"
import { SectionEditor } from "@/components/admin/section-editor"
import { STATIC_SECTIONS, withStaticDefaults } from "@/lib/content/queries"

export const dynamic = "force-dynamic"

export default async function EditSectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const rows = await sql<{ slug: string; kind: SectionKind; title: string; title_es: string; data: unknown }[]>`
    select slug, kind, title, title_es, data from sections where slug = ${slug}
  `
  // Una sección nueva puede no estar aún en la base: se edita desde el contenido estático
  // y la fila se crea al guardar por primera vez
  const section = rows[0] ?? STATIC_SECTIONS.find((s) => s.slug === slug)
  if (!section) notFound()

  const spec = kindSpecs[section.kind]
  if (!spec) notFound()

  // data = { en, es }; tolera formato legacy plano (pre-i18n)
  const raw = (section.data ?? {}) as Record<string, unknown>
  const initialData = withStaticDefaults(section.slug, "en" in raw ? raw : { en: raw, es: raw }) as {
    en?: Record<string, unknown>
    es?: Record<string, unknown>
  }

  return (
    <SectionEditor
      slug={section.slug}
      kind={section.kind}
      title={section.title}
      titleEs={section.title_es ?? ""}
      spec={spec}
      initialData={initialData}
      {...(isAcademicKind(section.kind)
        ? {
            back: { href: "/research", label: "Perfil académico" },
            view: {
              label: "Ver página",
              en: "https://christianfonseca.dev/research",
              es: "https://christianfonseca.dev/es/research",
            },
          }
        : {})}
    />
  )
}
