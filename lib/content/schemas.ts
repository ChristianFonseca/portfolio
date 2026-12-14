import { z } from "zod"

export const heroSchema = z.object({
  name: z.string().min(1).max(120),
  tagline: z.string().min(1).max(200),
  // Una frase de posicionamiento bajo el tagline (opcional)
  summary: z.string().max(300).default(""),
  location: z.string().max(120),
  photo: z.string().max(300).optional(),
  certs: z.array(z.object({ count: z.string().max(20), label: z.string().min(1).max(60) })).max(20),
})

export const aboutSchema = z.object({
  text: z.string().min(1).max(2000),
})

export const skillsSchema = z.object({
  groups: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        color: z.enum(["purple", "blue", "emerald", "yellow", "orange", "cyan", "rose"]),
        // Cada badge: nombre + URL opcional (docs/web del tool). URL vacía = no clickeable.
        // Acepta string legacy o {name,url}; siempre normaliza a {name,url}.
        badges: z
          .array(
            z.union([
              z.string().min(1).max(60).transform((s) => ({ name: s, url: "" })),
              z.object({ name: z.string().min(1).max(60), url: z.string().max(300).default("") }),
            ]),
          )
          .max(40),
      }),
    )
    .max(12),
  languages: z.array(z.object({ name: z.string().min(1).max(60), level: z.string().min(1).max(60) })).max(10),
})

export type SkillBadge = { name: string; url: string }

export const projectsSchema = z.object({
  items: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        description: z.string().max(600),
        image: z.string().max(300).default(""), // legacy: portada única (fallback)
        images: z.array(z.string().min(1).max(300)).max(12).default([]), // carrusel de screenshots
        tech: z.array(z.string().min(1).max(60)).max(20),
        // Chips derivados: Live si hay liveUrl, Open source si hay repoUrl, Private si ninguno
        repoUrl: z.string().max(300).default(""),
        liveUrl: z.string().max(300).default(""),
        // Descarga (release de GitHub, tienda…): apps de escritorio sin sitio en vivo
        downloadUrl: z.string().max(300).default(""),
        // Detalle extendido para el modal "más información"
        bullets: z.array(z.string().min(1).max(400)).max(12).default([]),
      }),
    )
    .max(24),
})

export const researchSchema = z.object({
  items: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        description: z.string().max(600),
        images: z.array(z.string().min(1).max(300)).max(12).default([]), // carrusel (figuras/diagramas)
        // Dónde se hizo (todo opcional): institución + departamento/centro, cada uno con link opcional
        institution: z.string().max(160).default(""),
        institutionUrl: z.string().max(300).default(""),
        department: z.string().max(200).default(""),
        departmentUrl: z.string().max(300).default(""),
        // Fechas (opcional): fin vacío = "Presente"
        startDate: z.string().max(40).default(""),
        endDate: z.string().max(40).default(""),
        bullets: z.array(z.string().min(1).max(400)).max(12),
        tech: z.array(z.string().min(1).max(60)).max(20),
        // Papers/publicaciones (opcional): nombre + link + autores (autores opcional)
        papers: z
          .array(
            z.object({
              name: z.string().min(1).max(240),
              url: z.string().max(300).default(""),
              authors: z.string().max(300).default(""),
            }),
          )
          .max(20)
          .default([]),
      }),
    )
    .max(12),
})

export const experienceSchema = z.object({
  items: z
    .array(
      z.object({
        role: z.string().min(1).max(120),
        org: z.string().min(1).max(160),
        period: z.string().min(1).max(80),
        current: z.boolean(),
        bullets: z.array(z.string().min(1).max(400)).max(12),
        tech: z.array(z.string().min(1).max(60)).max(24),
      }),
    )
    .max(24),
})

export const faqSchema = z.object({
  items: z
    .array(
      z.object({
        question: z.string().min(1).max(200),
        answer: z.string().min(1).max(1000),
      }),
    )
    .max(20),
})

// "Cómo trabajo": principios con dónde se ven. El icono es una clave fija (ver
// APPROACH_ICONS en components/approach-section.tsx); una desconocida cae al primero.
export const APPROACH_ICON_KEYS = ["cite", "shield", "route", "rocket", "bot", "gauge"] as const

export const approachSchema = z.object({
  intro: z.string().max(400).default(""),
  items: z
    .array(
      z.object({
        icon: z.string().max(20).default("cite"),
        title: z.string().min(1).max(80),
        text: z.string().min(1).max(400),
        proof: z.array(z.string().min(1).max(60)).max(6).default([]),
      }),
    )
    .max(6),
})

// ── Perfil académico (/research) ──────────────────────────────────────────────
// Los números (año, citas) se guardan como texto: así los edita el formulario genérico
// del admin y la página los convierte al mostrarlos.
const digits = (max: number) => z.string().trim().max(max).regex(/^\d*$/, "solo números")
const year = z.string().trim().regex(/^\d{4}$/, "año de 4 cifras")

export const academicProfileSchema = z.object({
  name: z.string().min(1).max(120),
  // Cómo figuras en las listas de autores (se resalta en negrita)
  authorName: z.string().max(120).default(""),
  position: z.string().max(160).default(""),
  affiliation: z.string().max(160).default(""),
  place: z.string().max(120).default(""),
  // Párrafos separados por una línea en blanco
  bio: z.string().max(3000).default(""),
  interests: z.array(z.string().min(1).max(80)).max(12).default([]),
  links: z.array(z.object({ label: z.string().min(1).max(40), url: z.string().min(1).max(300) })).max(10).default([]),
})

export const PUBLICATION_KINDS = ["conference", "journal", "chapter", "preprint", "thesis"] as const

export const publicationsSchema = z.object({
  items: z
    .array(
      z.object({
        // Clave de cita: ancla de la página (#clave) y nombre en el BibTeX
        key: z.string().trim().regex(/^[A-Za-z0-9_-]{2,60}$/, "solo letras, números, - y _ (sin espacios)"),
        title: z.string().min(1).max(300),
        authors: z.array(z.string().min(1).max(80)).min(1).max(40),
        kind: z.preprocess((v) => (v === "" || v == null ? "conference" : v), z.enum(PUBLICATION_KINDS)),
        venue: z.string().min(1).max(300),
        short: z.string().max(40).default(""),
        year,
        month: digits(2).default(""),
        place: z.string().max(120).default(""),
        pages: z.string().max(40).default(""),
        publisher: z.string().max(120).default(""),
        doi: z.string().trim().max(200).default(""),
        pdf: z.string().trim().max(300).default(""),
        citations: digits(7).default(""),
        selected: z.boolean().default(false),
        tldr: z.string().max(600).default(""),
        abstract: z.string().max(6000).default(""),
        bibtex: z.string().max(6000).default(""),
        image: z.string().max(300).default(""),
        // Sin imagen: "erp" (onda P300) o "montage" (electrodos); vacío = sin figura
        schematic: z.string().max(20).default(""),
        // Texto que aparece en el título, institución o centro del proyecto relacionado
        project: z.string().max(80).default(""),
      }),
    )
    .max(100),
})

export const citationsSchema = z.object({
  url: z.string().max(300).default(""),
  updated: z.string().trim().max(10).regex(/^(\d{4}-\d{2}-\d{2})?$/, "fecha AAAA-MM-DD").default(""),
  sinceYear: digits(4).default(""),
  citations: digits(7).default(""),
  citationsSince: digits(7).default(""),
  hIndex: digits(4).default(""),
  hIndexSince: digits(4).default(""),
  i10: digits(5).default(""),
  i10Since: digits(5).default(""),
  perYear: z.array(z.object({ year, count: digits(6) })).max(80).default([]),
})

export const timelineSchema = z.object({
  items: z
    .array(
      z.object({
        // AAAA o AAAA-MM; se ordenan solas, de la más reciente a la más antigua
        date: z.string().trim().regex(/^\d{4}(-\d{2})?$/, "AAAA o AAAA-MM"),
        text: z.string().min(1).max(400),
      }),
    )
    .max(60),
})

export const educationSchema = z.object({
  items: z
    .array(
      z.object({
        degree: z.string().min(1).max(160),
        place: z.string().max(200).default(""),
        years: z.string().max(40).default(""),
        // En curso: punto y badge resaltados, como el puesto actual de Experiencia
        current: z.boolean().default(false),
        // Detalle opcional (tesis, enfoque) y cursos relevantes: la fila se abre como en Experiencia
        details: z.array(z.string().min(1).max(400)).max(8).default([]),
        courses: z.array(z.string().min(1).max(80)).max(16).default([]),
      }),
    )
    .max(20),
})

// Tipos de sección que no son de la landing: se editan desde Perfil académico
export const ACADEMIC_KINDS = ["academic-profile", "publications", "citations", "timeline", "education"] as const

export const kindSchemas = {
  hero: heroSchema,
  about: aboutSchema,
  skills: skillsSchema,
  projects: projectsSchema,
  research: researchSchema,
  experience: experienceSchema,
  faq: faqSchema,
  approach: approachSchema,
  "academic-profile": academicProfileSchema,
  publications: publicationsSchema,
  citations: citationsSchema,
  timeline: timelineSchema,
  education: educationSchema,
} as const

export type SectionKind = keyof typeof kindSchemas

// El JSONB de cada sección guarda ambos idiomas: { en: <data>, es: <data> }
export function localizedSchema(kind: SectionKind) {
  const schema = kindSchemas[kind]
  return z.object({ en: schema, es: schema })
}

export type HeroData = z.infer<typeof heroSchema>
export type AboutData = z.infer<typeof aboutSchema>
export type SkillsData = z.infer<typeof skillsSchema>
export type ProjectsData = z.infer<typeof projectsSchema>
export type ResearchData = z.infer<typeof researchSchema>
export type ExperienceData = z.infer<typeof experienceSchema>
export type FaqData = z.infer<typeof faqSchema>
export type ApproachData = z.infer<typeof approachSchema>
export type AcademicProfileData = z.infer<typeof academicProfileSchema>
export type PublicationsData = z.infer<typeof publicationsSchema>
export type Publication = PublicationsData["items"][number]
export type CitationsData = z.infer<typeof citationsSchema>
export type TimelineData = z.infer<typeof timelineSchema>
export type EducationData = z.infer<typeof educationSchema>

export const isAcademicKind = (kind: string) => (ACADEMIC_KINDS as readonly string[]).includes(kind)

export interface SectionRecord {
  slug: string
  kind: SectionKind
  title: string
  title_es?: string
  position: number
  visible: boolean
  data: unknown
}

export interface SectionEntry<T> {
  title: string
  visible: boolean
  data: T
}

export interface LandingContent {
  hero: SectionEntry<HeroData>
  about: SectionEntry<AboutData>
  skills: SectionEntry<SkillsData>
  publicProjects: SectionEntry<ProjectsData>
  researchProjects: SectionEntry<ResearchData>
  experience: SectionEntry<ExperienceData>
  teaching: SectionEntry<ExperienceData>
  faq: SectionEntry<FaqData>
  approach: SectionEntry<ApproachData>
  // Perfil académico (/research)
  academicProfile: SectionEntry<AcademicProfileData>
  publications: SectionEntry<PublicationsData>
  citations: SectionEntry<CitationsData>
  timeline: SectionEntry<TimelineData>
  education: SectionEntry<EducationData>
}
