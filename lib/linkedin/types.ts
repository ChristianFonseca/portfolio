export type PostLang = "en" | "es"
export type PostStatus = "draft" | "scheduled" | "publishing" | "published" | "failed"

/** Foto o video (.mp4) del post */
export interface PostImage {
  url: string
  /** Texto alternativo de la foto, o título del video */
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
// Una foto o un video por post
export const MAX_MEDIA = 1
export const isVideo = (url: string) => /\.mp4$/i.test(url.split("?")[0])
// LinkedIn documenta de 75 KB a 500 MB; aquí se corta antes para no llenar el disco del VPS.
export const MIN_VIDEO_BYTES = 75 * 1024
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024
export const VIDEO_CHUNK_BYTES = 4 * 1024 * 1024

export const postUrl = (urn: string) => `https://www.linkedin.com/feed/update/${urn}/`
