import { NextResponse } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth"
import { logAudit } from "@/lib/activity"
import { occasionsOn } from "@/lib/linkedin/dates"
import { findIdea, ideaFacts } from "@/lib/linkedin/sources"
import { writeDraft } from "@/lib/linkedin/writer"

const schema = z.object({
  id: z.number().int(),
  lang: z.enum(["en", "es"]),
  ideaKey: z.string().max(120),
  hint: z.string().max(3000),
  current: z.string().max(3000),
  day: z.string().max(10),
})

export async function POST(request: Request) {
  const user = await getSessionUser()
  if (user?.role !== "admin") return NextResponse.json({ error: "No autorizado" }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
  const { id, lang, ideaKey, hint, current, day } = parsed.data

  try {
    const idea = ideaKey ? await findIdea(ideaKey) : undefined
    if (!idea && !hint.trim() && !current.trim()) {
      return NextResponse.json({ error: "Cuéntame de qué va la historia o elige un tema" }, { status: 400 })
    }
    const result = await writeDraft({
      lang,
      hint,
      current,
      excludeId: id,
      angle: idea ? `${idea.title}. ${idea.angle}` : undefined,
      facts: idea ? await ideaFacts(idea) : undefined,
      link: idea?.link,
      occasion: occasionsOn(day).filter((o) => o.kind === "tema").map((o) => o.name).join(", ") || undefined,
    })
    void logAudit({ actor: user.email, action: "linkedin.generate", target: String(id), ok: result.ok, detail: { idea: ideaKey }, headers: request.headers })
    return result.ok ? NextResponse.json(result.draft) : NextResponse.json({ error: result.error }, { status: 502 })
  } catch (error) {
    console.error("linkedin generate:", error)
    return NextResponse.json({ error: "No se pudo generar" }, { status: 500 })
  }
}
