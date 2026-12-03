// Distribución de la página /research. Se elige en el admin (Perfil académico) y se guarda
// en settings; ?layout=… en la URL la cambia solo para esa visita (vista previa).
// Solo constantes: lo usa también el formulario del admin (cliente). La lectura de la
// base está en layout-server.ts.
export const RESEARCH_LAYOUTS = ["columna", "lateral", "panoramica", "completa"] as const
export type ResearchLayout = (typeof RESEARCH_LAYOUTS)[number]

export const SETTING_RESEARCH_LAYOUT = "research_layout"
export const DEFAULT_RESEARCH_LAYOUT: ResearchLayout = "lateral"

export const RESEARCH_LAYOUT_INFO: Record<ResearchLayout, { name: string; text: string }> = {
  columna: {
    name: "Columna",
    text: "Una columna de lectura centrada, como las páginas académicas clásicas.",
  },
  lateral: {
    name: "Lateral",
    text: "Ficha fija a la izquierda (foto, enlaces y citas) y el contenido ancho a la derecha.",
  },
  panoramica: {
    name: "Panorámica",
    text: "A todo el ancho: bio en dos columnas, publicaciones y proyectos en tarjetas.",
  },
  completa: {
    name: "Pantalla completa",
    text: "Tres paneles: ficha e índice a la izquierda, citas y novedades a la derecha; solo el centro se desplaza.",
  },
}

export const isResearchLayout = (v: unknown): v is ResearchLayout =>
  typeof v === "string" && (RESEARCH_LAYOUTS as readonly string[]).includes(v)
