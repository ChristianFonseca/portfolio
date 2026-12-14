import type { SectionKind } from "./schemas"

// Especificación de campos que el editor genérico del admin renderiza por tipo de sección.
// "tags" = lista de strings editada como texto separado por comas.
// "bullets" = lista de strings editada como textarea con un ítem por línea.
export type SubFieldSpec = {
  key: string
  label: string
  type: "text" | "textarea" | "tags" | "bullets" | "checkbox" | "image" | "gallery" | "linktags" | "month" | "papers"
  hint?: string
  // Para type "image"/"gallery": proporción del editor de recorte (ancho/alto).
  aspect?: number
  // Campo igual en ambos idiomas (imágenes, URLs, tecnologías): editarlo actualiza
  // EN y ES a la vez y no exige traducción. Los tipos image/gallery ya son compartidos.
  shared?: boolean
  // Para textarea: alto inicial (filas) y letra monoespaciada (BibTeX, código)
  rows?: number
  mono?: boolean
}

export type FieldSpec =
  | { key: string; label: string; type: "text" | "textarea" | "image"; hint?: string; aspect?: number; shared?: boolean }
  | { key: string; label: string; type: "tags"; hint?: string; shared?: boolean }
  | { key: string; label: string; type: "items"; itemName: string; titleKey: string; fields: SubFieldSpec[] }

export const kindSpecs: Record<SectionKind, FieldSpec[]> = {
  hero: [
    { key: "name", label: "Nombre", type: "text" },
    { key: "tagline", label: "Tagline", type: "text" },
    { key: "summary", label: "Propuesta de valor (una frase, opcional)", type: "textarea", hint: "va bajo el tagline" },
    { key: "location", label: "Ubicación", type: "text" },
    { key: "photo", label: "Foto de perfil", type: "image", aspect: 1 },
    {
      key: "certs",
      label: "Credenciales",
      type: "items",
      itemName: "credencial",
      titleKey: "label",
      fields: [
        { key: "count", label: "Contador (ej. 13x — opcional)", type: "text" },
        { key: "label", label: "Etiqueta", type: "text" },
      ],
    },
  ],
  about: [{ key: "text", label: "Texto de About Me", type: "textarea" }],
  skills: [
    {
      key: "groups",
      label: "Grupos de skills",
      type: "items",
      itemName: "grupo",
      titleKey: "name",
      fields: [
        { key: "name", label: "Nombre del grupo", type: "text" },
        { key: "color", label: "Color", type: "text", hint: "purple | blue | emerald | yellow | orange | cyan | rose" },
        {
          key: "badges",
          label: "Skills",
          type: "linktags",
          shared: true,
          hint: "cada skill puede tener un enlace opcional (web/docs)",
        },
      ],
    },
    {
      key: "languages",
      label: "Idiomas",
      type: "items",
      itemName: "idioma",
      titleKey: "name",
      fields: [
        { key: "name", label: "Idioma", type: "text" },
        { key: "level", label: "Nivel", type: "text" },
      ],
    },
  ],
  projects: [
    {
      key: "items",
      label: "Proyectos",
      type: "items",
      itemName: "proyecto",
      titleKey: "title",
      fields: [
        { key: "title", label: "Título", type: "text" },
        { key: "description", label: "Descripción", type: "textarea" },
        { key: "images", label: "Fotos (carrusel)", type: "gallery", aspect: 16 / 9 },
        {
          key: "repoUrl",
          label: "Repositorio (GitHub)",
          type: "text",
          shared: true,
          hint: "si lo llenas, muestra el chip 'Open source' con enlace al repo",
        },
        {
          key: "liveUrl",
          label: "Sitio en vivo",
          type: "text",
          shared: true,
          hint: "si lo llenas, muestra el chip 'Live' (ej. https://furtale.pet). Sin sitio, repo ni descarga = 'Private'",
        },
        {
          key: "downloadUrl",
          label: "Descarga",
          type: "text",
          shared: true,
          hint: "para apps de escritorio: release de GitHub o tienda. Muestra el chip y el botón 'Descargar'",
        },
        {
          key: "tech",
          label: "Tecnologías",
          type: "tags",
          shared: true,
          hint: "separadas por comas — la primera es la principal",
        },
        { key: "bullets", label: "Detalle (modal)", type: "bullets", hint: "uno por línea — se muestran al abrir el proyecto" },
      ],
    },
  ],
  research: [
    {
      key: "items",
      label: "Proyectos de investigación",
      type: "items",
      itemName: "proyecto",
      titleKey: "title",
      fields: [
        { key: "title", label: "Título", type: "text" },
        { key: "description", label: "Descripción", type: "textarea" },
        { key: "institution", label: "Institución (opcional)", type: "text", shared: true, hint: "ej. UTEC, UNI" },
        { key: "institutionUrl", label: "Link de la institución (opcional)", type: "text", shared: true },
        { key: "department", label: "Departamento / Centro — subtexto (opcional)", type: "text", shared: true, hint: "ej. Depto. de Ing. Electrónica, CTIC" },
        { key: "departmentUrl", label: "Link del departamento/centro (opcional)", type: "text", shared: true },
        { key: "startDate", label: "Inicio (mes/año)", type: "month", shared: true },
        { key: "endDate", label: "Fin (vacío = Presente)", type: "month", shared: true },
        { key: "images", label: "Fotos (carrusel)", type: "gallery", aspect: 16 / 9 },
        { key: "bullets", label: "Logros", type: "bullets", hint: "uno por línea" },
        { key: "tech", label: "Tecnologías", type: "tags", hint: "separadas por comas" },
        { key: "papers", label: "Papers / Publicaciones (opcional)", type: "papers", shared: true, hint: "nombre + link; autores opcional" },
      ],
    },
  ],
  faq: [
    {
      key: "items",
      label: "Preguntas frecuentes",
      type: "items",
      itemName: "pregunta",
      titleKey: "question",
      fields: [
        { key: "question", label: "Pregunta", type: "text" },
        { key: "answer", label: "Respuesta", type: "textarea" },
      ],
    },
  ],
  approach: [
    { key: "intro", label: "Introducción (opcional)", type: "textarea" },
    {
      key: "items",
      label: "Principios",
      type: "items",
      itemName: "principio",
      titleKey: "title",
      fields: [
        { key: "icon", label: "Icono", type: "text", shared: true, hint: "cite | shield | route | rocket | bot | gauge" },
        { key: "title", label: "Título", type: "text" },
        { key: "text", label: "Texto", type: "textarea" },
        { key: "proof", label: "Dónde se ve", type: "tags", hint: "separados por comas (ej. MAT, Syn, Atalaya)" },
      ],
    },
  ],
  experience: [
    {
      key: "items",
      label: "Puestos",
      type: "items",
      itemName: "puesto",
      titleKey: "role",
      fields: [
        { key: "role", label: "Cargo", type: "text" },
        { key: "org", label: "Empresa / Institución", type: "text" },
        { key: "period", label: "Periodo", type: "text", hint: "ej. May 2025 - Present" },
        { key: "current", label: "Puesto actual (badge resaltado)", type: "checkbox" },
        { key: "bullets", label: "Logros", type: "bullets", hint: "uno por línea" },
        { key: "tech", label: "Tecnologías", type: "tags", hint: "separadas por comas" },
      ],
    },
  ],
  // ── Perfil académico (/research) ──
  "academic-profile": [
    { key: "name", label: "Nombre", type: "text", shared: true },
    {
      key: "authorName",
      label: "Nombre en las publicaciones",
      type: "text",
      shared: true,
      hint: "se resalta en negrita en las listas de autores (ej. Christian Fonseca)",
    },
    { key: "position", label: "Puesto o grado", type: "text", hint: "ej. Maestría en Inteligencia Artificial (en curso)" },
    { key: "affiliation", label: "Institución", type: "text", shared: true },
    { key: "place", label: "Ciudad, país", type: "text" },
    { key: "bio", label: "Bio", type: "textarea", hint: "párrafos separados por una línea en blanco" },
    { key: "interests", label: "Líneas de investigación", type: "tags", hint: "separadas por comas" },
    {
      key: "links",
      label: "Enlaces",
      type: "items",
      itemName: "enlace",
      titleKey: "label",
      fields: [
        { key: "label", label: "Texto", type: "text", shared: true, hint: "ej. Google Scholar, ORCID, CV" },
        { key: "url", label: "Dirección", type: "text", shared: true, hint: "https://… · mailto:… · /cv.pdf" },
      ],
    },
  ],
  publications: [
    {
      key: "items",
      label: "Publicaciones (se ordenan solas por fecha, la más reciente arriba)",
      type: "items",
      itemName: "publicación",
      titleKey: "title",
      fields: [
        { key: "title", label: "Título", type: "text", shared: true },
        { key: "key", label: "Clave de cita", type: "text", shared: true, hint: "sin espacios, ej. fonseca2026neurovision" },
        { key: "authors", label: "Autores", type: "tags", shared: true, hint: "en el orden del paper, separados por comas" },
        { key: "venue", label: "Congreso, revista o libro", type: "text", shared: true },
        { key: "short", label: "Sigla", type: "text", shared: true, hint: "va en la etiqueta: FUZZ-IEEE, MICCAI…" },
        { key: "kind", label: "Tipo", type: "text", shared: true, hint: "conference | journal | chapter | preprint | thesis" },
        { key: "year", label: "Año", type: "text", shared: true },
        { key: "month", label: "Mes (opcional)", type: "text", shared: true, hint: "1–12" },
        { key: "place", label: "Lugar (opcional)", type: "text", shared: true, hint: "ej. Naples, Italy" },
        { key: "pages", label: "Páginas (opcional)", type: "text", shared: true, hint: "ej. 1–6" },
        { key: "publisher", label: "Editorial (opcional)", type: "text", shared: true, hint: "IEEE, Springer…" },
        { key: "doi", label: "DOI", type: "text", shared: true, hint: "ej. 10.1109/… sin https://doi.org/" },
        { key: "pdf", label: "PDF de acceso abierto (opcional)", type: "text", shared: true },
        { key: "citations", label: "Citas en Google Scholar", type: "text", shared: true },
        { key: "selected", label: "Destacada (fondo resaltado)", type: "checkbox", shared: true },
        {
          key: "project",
          label: "Proyecto de investigación (opcional)",
          type: "text",
          shared: true,
          hint: "una palabra de su título, institución o centro, ej. UTEC",
        },
        { key: "tldr", label: "En una línea: qué aporta", type: "textarea" },
        { key: "abstract", label: "Resumen (abstract, en inglés)", type: "textarea", shared: true, rows: 5 },
        { key: "bibtex", label: "BibTeX", type: "textarea", shared: true, rows: 8, mono: true },
        { key: "image", label: "Figura (opcional)", type: "image", aspect: 4 / 3 },
        {
          key: "schematic",
          label: "Sin figura: esquema dibujado",
          type: "text",
          shared: true,
          hint: "erp (onda P300) · montage (electrodos) · vacío = nada",
        },
      ],
    },
  ],
  citations: [
    { key: "url", label: "Perfil de Google Scholar", type: "text", shared: true },
    { key: "updated", label: "Fecha de los datos", type: "text", shared: true, hint: "AAAA-MM-DD, sale como «actualizado el…»" },
    { key: "citations", label: "Citas (total)", type: "text", shared: true },
    { key: "hIndex", label: "Índice h (total)", type: "text", shared: true },
    { key: "i10", label: "Índice i10 (total)", type: "text", shared: true },
    { key: "sinceYear", label: "Año de la columna «desde»", type: "text", shared: true, hint: "Scholar muestra «Since 2021»" },
    { key: "citationsSince", label: "Citas desde ese año", type: "text", shared: true },
    { key: "hIndexSince", label: "Índice h desde ese año", type: "text", shared: true },
    { key: "i10Since", label: "Índice i10 desde ese año", type: "text", shared: true },
    {
      key: "perYear",
      label: "Citas por año (gráfico)",
      type: "items",
      itemName: "año",
      titleKey: "year",
      fields: [
        { key: "year", label: "Año", type: "text", shared: true },
        { key: "count", label: "Citas", type: "text", shared: true },
      ],
    },
  ],
  timeline: [
    {
      key: "items",
      label: "Hitos (se ordenan solos por fecha)",
      type: "items",
      itemName: "hito",
      titleKey: "text",
      fields: [
        { key: "date", label: "Fecha", type: "text", shared: true, hint: "AAAA o AAAA-MM" },
        { key: "text", label: "Texto", type: "textarea", hint: "**así** queda en negrita" },
      ],
    },
  ],
  education: [
    {
      key: "items",
      label: "Estudios",
      type: "items",
      itemName: "estudio",
      titleKey: "degree",
      fields: [
        { key: "degree", label: "Título o grado", type: "text" },
        { key: "place", label: "Institución, país", type: "text" },
        { key: "years", label: "Años", type: "text", shared: true, hint: "ej. 2024 – 2026" },
        { key: "current", label: "En curso (punto y badge resaltados)", type: "checkbox", shared: true },
        { key: "details", label: "Detalle (tesis, enfoque)", type: "bullets", hint: "uno por línea — la fila se abre en la landing" },
        { key: "courses", label: "Cursos relevantes", type: "tags", hint: "separados por comas" },
      ],
    },
  ],
}
