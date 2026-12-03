import { unstable_cache } from "next/cache"
import { getSetting } from "@/lib/settings"
import { DEFAULT_RESEARCH_LAYOUT, SETTING_RESEARCH_LAYOUT, isResearchLayout, type ResearchLayout } from "./layout"

// Diseño guardado desde el admin; sin valor (o con uno desconocido), el predeterminado
export const getResearchLayout = unstable_cache(
  async (): Promise<ResearchLayout> => {
    const saved = await getSetting<string>(SETTING_RESEARCH_LAYOUT, DEFAULT_RESEARCH_LAYOUT)
    return isResearchLayout(saved) ? saved : DEFAULT_RESEARCH_LAYOUT
  },
  ["research-layout"],
  { tags: ["content"] },
)

// Diseño de una visita: el de la URL si es válido (vista previa), si no el guardado
export async function resolveResearchLayout(param?: string | string[]) {
  if (isResearchLayout(param)) return { layout: param, preview: true }
  return { layout: await getResearchLayout(), preview: false }
}
