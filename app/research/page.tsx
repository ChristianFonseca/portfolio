import { ResearchPage } from "@/components/research/research-page"
import { getContent } from "@/lib/content/queries"
import { resolveResearchLayout } from "@/lib/research/layout-server"
import { researchJsonLd, researchMetadata } from "@/lib/research/seo"

// Perfil académico. Los proyectos, la docencia y el puesto actual se leen de la base en
// runtime (las mismas secciones del admin); el build nunca toca la DB.
export const dynamic = "force-dynamic"

export const metadata = researchMetadata("en")

export default async function Research({ searchParams }: { searchParams: Promise<{ layout?: string | string[] }> }) {
  const [content, view] = await Promise.all([getContent("en"), searchParams.then((q) => resolveResearchLayout(q.layout))])
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(researchJsonLd("en", content)) }} />
      <ResearchPage content={content} locale="en" layout={view.layout} preview={view.preview} />
    </>
  )
}
