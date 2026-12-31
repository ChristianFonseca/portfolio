import { readFile } from "fs/promises"
import path from "path"
import sharp from "sharp"
import { sql } from "@/lib/db"
import { getSetting, setSetting } from "@/lib/settings"
import { seal, unseal } from "./crypto"
import { toCommentary } from "./commentary"
import type { PostImage } from "./types"

// Cliente mínimo de la API oficial. Docs: learn.microsoft.com/linkedin
// Cada versión vive al menos un año; se puede subir con LINKEDIN_VERSION sin tocar código.
const VERSION = process.env.LINKEDIN_VERSION || "202611"
const SETTING_ACCOUNT = "linkedin_account"
export const SCOPES = "openid profile w_member_social"
export const redirectUri = () =>
  process.env.LINKEDIN_REDIRECT_URI || "https://admin.christianfonseca.dev/linkedin/callback"

export interface StoredAccount {
  token: string // cifrado
  sub: string
  name: string
  picture: string
  expiresAt: string
  /** Para avisar una sola vez de que el permiso está por vencer */
  warned?: boolean
}

export const linkedinConfigured = () =>
  Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET)

export const getAccount = () => getSetting<StoredAccount | null>(SETTING_ACCOUNT, null)
export async function saveAccount(a: StoredAccount | null): Promise<void> {
  if (a) await setSetting(SETTING_ACCOUNT, a)
  else await sql`delete from settings where key = ${SETTING_ACCOUNT}`
}

export async function connectWithCode(code: string): Promise<StoredAccount> {
  const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: process.env.LINKEDIN_CLIENT_ID ?? "",
      client_secret: process.env.LINKEDIN_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri(),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`token: LinkedIn respondió ${res.status}`)
  const tok = (await res.json()) as { access_token: string; expires_in: number }

  const me = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${tok.access_token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  })
  if (!me.ok) throw new Error(`userinfo: LinkedIn respondió ${me.status}`)
  const info = (await me.json()) as { sub: string; name?: string; picture?: string }

  const account: StoredAccount = {
    token: seal(tok.access_token),
    sub: info.sub,
    name: info.name ?? "",
    picture: info.picture ?? "",
    expiresAt: new Date(Date.now() + tok.expires_in * 1000).toISOString(),
  }
  await saveAccount(account)
  return account
}

// Solo rutas propias: /uploads/x (volumen) o un archivo de /public. Nada de URLs externas.
export function localImagePath(url: string): string | null {
  const clean = url.split("?")[0]
  if (!/^\/[\w./-]+$/.test(clean) || clean.includes("..")) return null
  const pub = path.join(process.cwd(), "public")
  if (clean.startsWith("/uploads/") && process.env.UPLOADS_DIR) {
    return path.join(process.env.UPLOADS_DIR, clean.slice("/uploads/".length))
  }
  return path.join(pub, clean)
}

// LinkedIn acepta JPG, PNG y GIF; aquí casi todo es WebP, así que se convierte a JPEG.
export async function loadImageAsJpeg(url: string): Promise<Buffer> {
  const file = localImagePath(url)
  if (!file) throw new Error(`Imagen no permitida: ${url}`)
  let raw: Buffer
  try {
    raw = await readFile(file)
  } catch {
    throw new Error(`No encuentro la imagen ${url} en este servidor`)
  }
  return sharp(raw).flatten({ background: "#ffffff" }).jpeg({ quality: 92 }).toBuffer()
}

/** El post pudo haberse creado aunque no llegara la respuesta: no se debe reintentar solo. */
export class UncertainPublishError extends Error {}

async function fail(step: string, res: Response): Promise<never> {
  const detail = (await res.text().catch(() => "")).slice(0, 300)
  throw new Error(`${step}: LinkedIn respondió ${res.status}. ${detail}`)
}

export async function publishToLinkedin(post: { body: string; images: PostImage[] }): Promise<string> {
  const account = await getAccount()
  if (!account) throw new Error("La cuenta de LinkedIn no está conectada")
  if (new Date(account.expiresAt).getTime() < Date.now()) throw new Error("El permiso de LinkedIn venció: vuelve a conectar la cuenta")
  const token = unseal(account.token)
  if (!token) throw new Error("No pude leer el permiso guardado: vuelve a conectar la cuenta")

  const author = `urn:li:person:${account.sub}`
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "Linkedin-Version": VERSION,
    "X-Restli-Protocol-Version": "2.0.0",
  }

  // Primero se leen todas: si falta una, no se sube nada.
  const files = await Promise.all(post.images.map((i) => loadImageAsJpeg(i.url)))
  const media: { id: string; altText: string }[] = []
  for (const [i, file] of files.entries()) {
    const init = await fetch("https://api.linkedin.com/rest/images?action=initializeUpload", {
      method: "POST",
      headers,
      body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
      signal: AbortSignal.timeout(30_000),
    })
    if (!init.ok) await fail("Subir imagen", init)
    const { value } = (await init.json()) as { value: { uploadUrl: string; image: string } }
    const put = await fetch(value.uploadUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
      body: new Uint8Array(file),
      signal: AbortSignal.timeout(60_000),
    })
    if (!put.ok) await fail("Subir imagen", put)
    media.push({ id: value.image, altText: post.images[i].alt.slice(0, 4000) })
  }

  const content =
    media.length === 0 ? undefined : media.length === 1 ? { media: media[0] } : { multiImage: { images: media } }

  let res: Response
  try {
    res = await fetch("https://api.linkedin.com/rest/posts", {
      method: "POST",
      headers,
      body: JSON.stringify({
        author,
        commentary: toCommentary(post.body),
        visibility: "PUBLIC",
        distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
        ...(content ? { content } : {}),
        lifecycleState: "PUBLISHED",
        isReshareDisabledByAuthor: false,
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new UncertainPublishError("LinkedIn no contestó al publicar. Revisa tu perfil antes de reintentar: podría haber salido.")
  }
  if (res.status >= 500) {
    throw new UncertainPublishError(`LinkedIn respondió ${res.status} al publicar. Revisa tu perfil antes de reintentar: podría haber salido.`)
  }
  if (!res.ok) await fail("Publicar", res)
  return res.headers.get("x-restli-id") ?? ""
}
