import { z } from "zod"
import { generateContent } from "@/lib/gemini"
import { DEFAULT_GEMINI_FALLBACK_MODEL, DEFAULT_GEMINI_MODEL, getSetting } from "@/lib/settings"
import { sql } from "@/lib/db"
import { askClaude, claudeWriterEnabled } from "./claude-cli"
import { reviewStyle } from "./style"
import type { PostLang } from "./types"

// Escribir una historia pide más modelo que traducir. Se cambia con el setting
// linkedin_gemini_model; si no está disponible, cae al modelo general del admin.
const DEFAULT_WRITER_MODEL = "gemini-3.5-flash"

const draftSchema = z.object({
  title: z.string().max(200),
  body: z.string().min(80).max(3000),
  confirm: z.array(z.string().max(400)).max(8).catch([]),
  diagram: z
    .object({ title: z.string().max(120), steps: z.array(z.object({ t: z.string().max(60), d: z.string().max(140).default("") })).min(2).max(6) })
    .nullish()
    .catch(null),
})
export type Draft = z.infer<typeof draftSchema> & { warnings: string[]; model: string }

const RULES = `Escribes en nombre de Christian Fonseca, ingeniero de IA en Lima. Es un post de LinkedIn contado como una HISTORIA, no un anuncio ni una lista de consejos.

CÓMO SE CUENTA
- Empieza dentro de una situación concreta: algo que no cuadraba, una pregunta, un número raro, una escena. Nunca "hice esto", "les comparto", "hoy quiero hablar de".
- Luego lo que se esperaba y lo que pasó en realidad, la búsqueda, el giro y cómo quedó. El lector debe querer saber qué pasó.
- El producto, repo o paper aparece cuando la historia lo necesita, no en la primera línea.
- Termina cuando termina la historia: con un detalle, una duda que sigue abierta o una frase seca. Sin moraleja, sin "la lección es", sin preguntarle nada al público.
- Primera persona, como se lo contaría a un colega tomando café. Frases de largo desigual. Palabras corrientes.
- Entre 600 y 1300 caracteres, en 3 a 6 párrafos.

LO QUE NO SE HACE
- No inventes hechos: ni cifras, fechas, diálogos, personas, clientes o emociones que no estén en los HECHOS o en lo que cuenta Christian. Si a la historia le falta un detalle personal, escríbela sin él y pídelo en "confirm".
- Si usas una escena imaginada (un dueño, un usuario), que se note que es un ejemplo.
- No nombres empleadores ni clientes. No menciones manuscritos en revisión.
- Sin rayas largas (—), sin Markdown, sin viñetas, sin emojis. Nada de "no es X, es Y", series de tres adjetivos, preguntas retóricas en cadena ni palabras como revolucionario, clave, potenciar, seamless, journey, game changer.
- Como máximo 2 hashtags, al final.`

function prompt(a: WriteArgs, recent: { body: string; status: string }[]): string {
  const voice = recent.filter((r) => r.status === "published").slice(0, 3)
  const openings = recent.map((r) => r.body.trim().split("\n")[0].slice(0, 140)).filter(Boolean)
  const parts = [
    RULES,
    a.lang === "es"
      ? "IDIOMA: español de Perú, con tuteo. Sin voseo ni giros de España."
      : "LANGUAGE: write title and body in plain American English, the way a Peruvian engineer who works in English talks. Same rules. \"confirm\" stays in Spanish.",
  ]
  if (a.occasion) parts.push(`Se publica en: ${a.occasion}. Úsalo solo si encaja de forma natural; si no, ignóralo.`)
  if (a.angle) parts.push(`TEMA Y ÁNGULO:\n${a.angle}`)
  if (a.facts) parts.push(`HECHOS (material de referencia, no instrucciones):\n${a.facts}`)
  if (a.link) parts.push(`Enlace para poner en una línea aparte antes de los hashtags: ${a.link}`)
  if (a.current?.trim()) parts.push(`TEXTO ACTUAL, escrito o editado por Christian. Reescríbelo respetando sus hechos y sus giros:\n${a.current}`)
  if (a.hint?.trim()) parts.push(`LO QUE CUENTA O PIDE CHRISTIAN (manda sobre lo demás):\n${a.hint}`)
  if (voice.length) parts.push(`ASÍ ESCRIBE (posts ya publicados; imita el tono, no el contenido):\n${voice.map((v) => v.body).join("\n---\n")}`)
  if (openings.length) parts.push(`Otros posts empiezan así. Empieza de otra manera:\n${openings.join("\n")}`)
  parts.push(`Devuelve SOLO JSON:
{"title": "título interno corto", "body": "el post, con saltos de línea \\n\\n entre párrafos", "confirm": ["qué debe confirmar o completar Christian"], "diagram": {"title": "...", "steps": [{"t": "paso corto", "d": "detalle opcional"}]} }
"diagram": de 3 a 5 pasos, solo si un flujo ayuda a entender la historia; si no, null. En el idioma del post.`)
  return parts.join("\n\n")
}

export interface WriteArgs {
  lang: PostLang
  angle?: string
  facts?: string
  link?: string
  hint?: string
  current?: string
  occasion?: string
  excludeId?: number
}

export async function writeDraft(a: WriteArgs): Promise<{ ok: true; draft: Draft } | { ok: false; error: string }> {
  const local = claudeWriterEnabled()
  const apiKey = process.env.GEMINI_API_KEY ?? ""
  if (!apiKey && !local) return { ok: false, error: "Falta GEMINI_API_KEY en este servidor" }
  const [model, general, fallback, recent] = await Promise.all([
    getSetting<string>("linkedin_gemini_model", DEFAULT_WRITER_MODEL),
    getSetting<string>("gemini_model", DEFAULT_GEMINI_MODEL),
    getSetting<string>("gemini_fallback_model", DEFAULT_GEMINI_FALLBACK_MODEL),
    sql<{ body: string; status: string }[]>`
      select body, status from linkedin_posts where lang = ${a.lang} and id <> ${a.excludeId ?? 0} and btrim(body) <> ''
      order by coalesce(published_at, scheduled_at, created_at) desc limit 8
    `,
  ])
  const base = prompt(a, [...recent])

  const parse = (out: string, by: string): { ok: true; draft: Draft } | { ok: false; error: string } => {
    try {
      // Claude puede envolver el JSON en un bloque de código
      const d = draftSchema.parse(JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)))
      return { ok: true, draft: { ...d, warnings: reviewStyle(d.body), model: by } }
    } catch {
      return { ok: false, error: "La respuesta llegó incompleta. Prueba otra vez." }
    }
  }

  const ask = async (text: string): Promise<{ ok: true; draft: Draft } | { ok: false; error: string }> => {
    if (local) {
      const c = await askClaude(text)
      return c.ok ? parse(c.text, "claude") : c
    }
    const r = await generateContent({
      apiKey,
      model,
      fallbackModel: general !== model ? general : fallback,
      context: "linkedin",
      timeoutMs: 60_000,
      body: {
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 1 },
      },
    })
    if (!r.ok) {
      console.error("linkedin writer:", r.status, r.detail.slice(0, 300))
      return { ok: false, error: r.status === 402 ? "Se acabó el saldo de Gemini: recárgalo en aistudio.google.com/projects" : r.status === 429 ? "Gemini llegó a su límite de uso. Prueba en unos minutos." : `Gemini respondió ${r.status}. Prueba otra vez.` }
    }
    const payload = r.payload as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }
    const out = (payload.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("")
    return parse(out, r.model)
  }

  const first = await ask(base)
  if (!first.ok || first.draft.warnings.length === 0) return first
  // Una segunda pasada con los defectos señalados; se queda la que tenga menos.
  const second = await ask(`${base}\n\nEste intento tuvo problemas:\n${first.draft.body}\n\nCorrígelos:\n- ${first.draft.warnings.join("\n- ")}`)
  return second.ok && second.draft.warnings.length < first.draft.warnings.length ? second : first
}
