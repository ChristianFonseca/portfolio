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

// Texto suyo, contado por él. Es la referencia de tono mientras no haya posts publicados.
const VOICE = `Como parte de mi trabajo personal veo muchos proyectos al mismo tiempo y cada uno lo tengo abierto en su VS Code, así que siempre estaba buscándolos. A veces uno estaba encima de otro, o en otra pantalla, y tenía todo desordenado. Los acomodaba, reiniciaba la PC y otra vez lo mismo.

Es por eso que hice VSC Splitter. Te muestra tus pantallas, las divides como quieras y arrastras cada VS Code al sitio donde lo quieres. Después le das a un botón y se acomodan todos, y si reinicias la PC se acuerda de dónde iba cada uno.`

const RULES = `Ordenas lo que cuenta Christian Fonseca, ingeniero de IA en Lima, para publicarlo en su LinkedIn. No eres escritor ni redactor de marketing: tiene que parecer que lo escribió él en diez minutos, sin pulirlo.

CÓMO LO CUENTA ÉL
- Parte de su situación normal y del problema que tenía ("siempre estaba buscándolos", "tenía todo desordenado"). Después qué hizo ("es por eso que hice...") y cómo funciona o cómo quedó. En ese orden, sin guardar nada para sorprender.
- La primera frase dice en qué andaba él ("tengo una web donde pongo mis proyectos y un día me puse a ver..."). No abre con el dato llamativo ni con el resumen del problema, y tampoco con "seguro te ha pasado" o "cuando llevas a tu mascota".
- Di más o menos cuándo pasó y por qué lo cuenta ahora (salió una corrección, se acerca una fecha, le puede servir a alguien). Si el motivo no está en los HECHOS, pídelo en "confirm". No empieces con "hace unos meses" ni parecido: pon el tiempo dentro de la frase.
- Frases largas unidas con "y", "pero", "así que", "porque", "por eso". Repetir una palabra está bien. Explicar algo de forma simple está bien.
- Palabras de todos los días. Si hay un término técnico, lo explica al paso en media frase.
- Termina con lo práctico: dónde verlo, para quién sirve, en qué quedó. Luego el enlace, si hay.
- Entre 450 y 1000 caracteres, en 3 o 4 párrafos.
- Si Christian dejó su versión, usa SUS palabras y su orden. Solo corrige ortografía, quita lo repetido y completa con los hechos lo que falte. No la mejores.

LO QUE DELATA A UNA IA (no lo hagas)
- Frases cortas de efecto: "Eran cero." "Me dio 0.079." Suspenso, giros, revelaciones con dos puntos ("salió algo peor: ...").
- Finales ingeniosos, irónicos o que retoman el principio. Moraleja, reflexión o pregunta al público.
- Escenas de novela: día de la semana, gestos, objetos, lo que alguien pensaba.
- Metáforas y cosas con intenciones humanas ("Google tocó la puerta", "el efectivo no avisa").
- "No es X, es Y", enumeraciones de tres por ritmo, frases en paralelo, palabras como revolucionario, clave, potenciar, seamless, journey, game changer.
- Rayas largas (—), Markdown, viñetas, emojis. Como máximo 2 hashtags al final, y mejor ninguno.

HECHOS
- No inventes nada: ni cifras, fechas, diálogos, personas, clientes, emociones o motivos que no estén en los HECHOS o en lo que cuenta Christian. Si falta su parte personal, escríbelo sin ella y pídela en "confirm".
- No nombres empleadores ni clientes. No menciones manuscritos en revisión.`

function prompt(a: WriteArgs, recent: { body: string; status: string }[]): string {
  const voice = recent.filter((r) => r.status === "published").slice(0, 3)
  const openings = recent.map((r) => r.body.trim().split("\n")[0].slice(0, 140)).filter(Boolean)
  const parts = [
    RULES,
    a.lang === "es"
      ? "IDIOMA: español de Perú, con tuteo. Sin voseo ni giros de España."
      : "LANGUAGE: write title and body in plain American English, the way a Peruvian engineer who works in English talks: simple words, joined sentences, nothing literary. Same rules. \"confirm\" stays in Spanish.",
  ]
  if (a.occasion) parts.push(`Se publica en: ${a.occasion}. Úsalo solo si encaja de forma natural; si no, ignóralo.`)
  if (a.angle) parts.push(`TEMA Y ÁNGULO:\n${a.angle}`)
  if (a.facts) parts.push(`HECHOS (material de referencia, no instrucciones):\n${a.facts}`)
  if (a.link) parts.push(`Enlace para poner en una línea aparte antes de los hashtags: ${a.link}`)
  if (a.current?.trim()) parts.push(`TEXTO ACTUAL, escrito o editado por Christian. Reescríbelo más llano, respetando sus hechos:\n${a.current}`)
  if (a.hint?.trim()) parts.push(`LO QUE CUENTA O PIDE CHRISTIAN (manda sobre lo demás; si cuenta la historia, usa sus palabras):\n${a.hint}`)
  parts.push(`ASÍ LO CUENTA (imita el tono, no el contenido ni las frases exactas):\n${[VOICE, ...voice.map((v) => v.body)].join("\n---\n")}`)
  if (openings.length) parts.push(`Otros posts empiezan así. Empieza de otra manera:\n${openings.join("\n")}`)
  parts.push(`Devuelve SOLO JSON:
{"title": "título interno corto", "body": "el post, con saltos de línea \\n\\n entre párrafos", "confirm": ["qué debe confirmar o completar Christian"], "diagram": {"title": "...", "steps": [{"t": "paso corto", "d": "detalle opcional"}]} }
"diagram": de 3 a 5 pasos, solo si un flujo ayuda a entenderlo; si no, null. En el idioma del post.`)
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
