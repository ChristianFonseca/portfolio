export type PostLang = "en" | "es"
export type PostStatus = "draft" | "scheduled" | "publishing" | "published" | "failed"

export interface PostImage {
  url: string
  alt: string
}

export interface LinkedinPost {
  id: number
  lang: PostLang
  topic: string
  idea_key: string
  title: string
  body: string
  images: PostImage[]
  notes: string
  status: PostStatus
  /** Hora de Lima, "YYYY-MM-DDTHH:mm" (o vacío) */
  when: string
  published: string
  linkedin_urn: string
  error: string
}

export const TOPICS: Record<string, string> = {
  oficio: "Lo que sé",
  investigacion: "Investigación",
  lectura: "Lo que leo",
  producto: "Productos",
  personal: "Personal",
}

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: "borrador",
  scheduled: "programado",
  publishing: "publicando",
  published: "publicado",
  failed: "falló",
}

// Tope de caracteres de LinkedIn para un post.
export const MAX_CHARS = 3000
export const MAX_IMAGES = 9

export const postUrl = (urn: string) => `https://www.linkedin.com/feed/update/${urn}/`
