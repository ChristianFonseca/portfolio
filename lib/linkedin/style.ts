import { MAX_CHARS } from "./types"

// Revisión de estilo: marca lo que delata un texto hecho con IA. Avisa, no bloquea.

const CLICHES: RegExp[] = [
  /en (el|un) mundo (actual|cada vez más|digital)/i,
  /en la era (de|digital)/i,
  /hoy en día,? más que nunca/i,
  /no (es|se trata) (solo|solamente|simplemente|de) [^.\n]{1,60}[,.;:] ?(es|sino|se trata)/i,
  /(it'?s|this is|that'?s) not (just |only |about )?[^.\n]{1,60}[,.;:—] ?(it'?s|but|this is|that'?s)/i,
  /(aquí|acá) (está|viene) (el|la) (clave|truco|cosa)/i,
  /here'?s the (thing|kicker|truth|catch)/i,
  /(game.?changer|cambia las reglas del juego|revolucionari[oa]|revolutioni[sz])/i,
  /(sumérgete|adentrémonos|let'?s dive|deep dive|delve|desbloquea|unlock|unleash|potenci(a|ar) tu)/i,
  /(me (complace|emociona|enorgullece) (anunciar|compartir)|(thrilled|excited|proud|humbled) to (announce|share))/i,
  /(y tú,? ¿?qué opinas|¿qué opinas\?|what do you think\?|thoughts\?|te leo en (los )?comentarios|agree\?)/i,
  /(in today'?s|ever.?evolving|fast.?paced|robust and scalable|robusto y escalable|seamless|sin fisuras)/i,
  /(la (gran )?lección:|the lesson:|the takeaway:|en resumen,|en conclusión,|spoiler:)/i,
]

export function reviewStyle(body: string): string[] {
  const text = body.trim()
  if (!text) return []
  const out: string[] = []
  for (const re of CLICHES) {
    const m = text.match(re)
    if (m) out.push(`Frase hecha: «${m[0].trim()}»`)
  }
  const dashes = (text.match(/—/g) ?? []).length
  if (dashes) out.push(`${dashes} raya${dashes > 1 ? "s" : ""} larga${dashes > 1 ? "s" : ""} (—): usa coma, punto o paréntesis`)
  const emojis = (text.match(/\p{Extended_Pictographic}/gu) ?? []).length
  if (emojis > 1) out.push(`${emojis} emojis: con uno o ninguno se lee más natural`)
  const tags = (text.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length
  if (tags > 3) out.push(`${tags} hashtags: deja 3 como máximo`)
  const bullets = text.split("\n").filter((l) => /^\s*([-•*✓→▪]|\d+[.)]|\p{Extended_Pictographic})\s/u.test(l)).length
  if (bullets > 4) out.push(`${bullets} viñetas: cuéntalo en frases`)
  // Frases cortadas y remates: lo que más delata un texto pulido por una IA
  const prose = text.replace(/https?:\/\/\S+/g, "").replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "").trim()
  const sentences = prose.split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean)
  const words = (x: string) => x.split(/\s+/).length
  const clipped = sentences.filter((x) => words(x) <= 5)
  if (clipped.length >= 3) out.push(`${clipped.length} frases muy cortas («${clipped[0]}»): únelas con «y», «pero» o «porque»`)
  const last = sentences.at(-1) ?? ""
  if (sentences.length > 4 && words(last) <= 9 && /[.!?…]$/.test(last)) out.push(`Termina con un remate («${last}»): cierra con algo práctico o quítalo`)
  const paras = text.split(/\n\s*\n/)
  const short = paras.filter((p) => p.trim().split(/\s+/).length <= 6 && !p.trim().startsWith("#")).length
  if (paras.length >= 6 && short / paras.length > 0.4) out.push("Muchas líneas sueltas y cortas: junta ideas en párrafos")
  if (/\*\*|__|^#{1,3} |\]\(/m.test(text)) out.push("Tiene Markdown: LinkedIn lo muestra tal cual, con los símbolos")
  if (text.length > 1800) out.push(`${text.length} caracteres: es largo para el feed`)
  if (text.length > MAX_CHARS) out.push(`Pasa el máximo de LinkedIn (${MAX_CHARS})`)
  return out
}
