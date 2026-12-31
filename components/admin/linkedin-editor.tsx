"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, ExternalLink, Languages, Loader2, Sparkles, Trash2, Undo2, Workflow, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ImageField } from "@/components/admin/image-field"
import { LinkedinFigure, type FigureSpec } from "@/components/admin/linkedin-figure"
import { LinkedinPreview, type PreviewProfile } from "@/components/admin/linkedin-preview"
import {
  deleteLinkedinPost,
  duplicateLinkedinPost,
  publishLinkedinNow,
  saveLinkedinPost,
  scheduleLinkedinPost,
  unscheduleLinkedinPost,
  type LiResult,
} from "@/app/admin/linkedin-actions"
import { addDays, longDate, occasionsOn } from "@/lib/linkedin/dates"
import { reviewStyle } from "@/lib/linkedin/style"
import { MAX_CHARS, MAX_IMAGES, STATUS_LABEL, TOPICS, postUrl, type LinkedinPost } from "@/lib/linkedin/types"

const inputClass =
  "w-full px-3 py-2 rounded-lg bg-background/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-60"
const labelClass = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"

export function LinkedinEditor({ post, others, profile, untranslated, idea, today }: {
  post: LinkedinPost
  others: { id: number; day: string; title: string }[]
  profile: PreviewProfile
  /** Recién copiado del otro idioma: el texto aún está sin traducir */
  untranslated: boolean
  idea: { title: string; angle: string } | null
  today: string
}) {
  const router = useRouter()
  const [f, setF] = useState(post)
  const [dirty, setDirty] = useState(false)
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, startTransition] = useTransition()
  const [translating, setTranslating] = useState(false)
  const [confirm, setConfirm] = useState<"publish" | "delete" | null>(null)
  const [hint, setHint] = useState("")
  const [generating, setGenerating] = useState(false)
  const [previous, setPrevious] = useState<LinkedinPost | null>(null)
  const [figure, setFigure] = useState<FigureSpec | null>(null)
  const [suggested, setSuggested] = useState<FigureSpec | null>(null)
  const locked = post.status === "published" || post.status === "publishing"

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const set = (patch: Partial<LinkedinPost>) => {
    setF((prev) => ({ ...prev, ...patch }))
    setDirty(true)
  }
  const save = () =>
    saveLinkedinPost(post.id, {
      lang: f.lang, topic: f.topic, title: f.title, body: f.body,
      images: f.images.filter((i) => i.url), notes: f.notes, when: f.when,
    })

  // Guarda primero si hay cambios: así lo que se programa o publica es lo que se ve.
  const act = (fn: () => Promise<LiResult>, text: string, skipSave = false) =>
    startTransition(async () => {
      if (dirty && !skipSave) {
        const saved = await save()
        if (!saved.ok) return setToast({ ok: false, text: saved.error })
        setDirty(false)
      }
      const r = await fn()
      setToast(r.ok ? { ok: true, text } : { ok: false, text: r.error })
      router.refresh()
    })

  // Cambiar de página sin perder lo escrito
  const go = (href: string) =>
    startTransition(async () => {
      if (dirty && !locked) {
        const saved = await save()
        if (!saved.ok) return setToast({ ok: false, text: saved.error })
        setDirty(false)
      }
      router.push(href)
    })

  const generate = async () => {
    setGenerating(true)
    setToast(null)
    try {
      const res = await fetch("/linkedin/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: post.id, lang: f.lang, ideaKey: f.idea_key, hint, current: f.body, day: f.when.slice(0, 10) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.body) return setToast({ ok: false, text: data.error ?? "No se pudo generar" })
      setPrevious(f)
      setSuggested(data.diagram ?? null)
      const confirmNote = data.confirm?.length ? `Por confirmar:\n${data.confirm.map((c: string) => `- ${c}`).join("\n")}` : ""
      set({
        title: f.title || data.title,
        body: data.body,
        // Las notas de una versión anterior ya no aplican; las tuyas se conservan
        notes: [f.notes.split("Por confirmar:")[0].trim(), confirmNote].filter(Boolean).join("\n\n"),
      })
    } catch {
      setToast({ ok: false, text: "No se pudo conectar" })
    } finally {
      setGenerating(false)
    }
  }

  const translate = async () => {
    setTranslating(true)
    try {
      const res = await fetch("/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "linkedin", from: f.lang === "es" ? "en" : "es", to: f.lang, data: { title: f.title, body: f.body } }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.data) {
        set({ title: data.data.title, body: data.data.body })
        setToast({ ok: true, text: "Traducido. Léelo y dale tu tono antes de guardar." })
      } else setToast({ ok: false, text: data.error ?? "Error al traducir" })
    } catch {
      setToast({ ok: false, text: "No se pudo conectar" })
    } finally {
      setTranslating(false)
    }
  }

  const day = f.when.slice(0, 10)
  const occasions = day ? occasionsOn(day) : []
  const sameDay = day ? others.filter((o) => o.day === day) : []
  const weekend = day ? [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) : false
  const style = reviewStyle(f.body)
  const toConfirm = f.notes.includes("Por confirmar:") ? f.notes.split("Por confirmar:")[1].trim() : ""
  const dayHref = (target: string) => {
    const there = others.find((o) => o.day === target)
    return there ? `/linkedin/${there.id}` : target >= today ? `/linkedin/nuevo?d=${target}` : ""
  }
  const prevHref = day ? dayHref(addDays(day, -1)) : ""
  const nextHref = day ? dayHref(addDays(day, 1)) : ""

  return (
    <div>
      <div className="sticky top-0 z-20 -mx-6 mb-6 border-b border-border bg-background/85 px-6 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" className="text-xs" disabled={pending} onClick={() => go(`/linkedin?m=${(day || today).slice(0, 7)}`)}>
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Atrás
          </Button>
          <Button variant="outline" size="sm" disabled={pending || !prevHref} aria-label="Día anterior" title="Día anterior" onClick={() => go(prevHref)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="text-xs" disabled={pending || !nextHref} onClick={() => go(nextHref)}>
            Día siguiente <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Button>
          <Badge variant="outline" className="text-[10px]">{STATUS_LABEL[post.status]}</Badge>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className={`text-xs ${dirty ? "text-yellow-500" : "text-muted-foreground"}`}>
              {pending ? "Un momento…" : dirty ? "Cambios sin guardar" : ""}
            </span>
            {post.linkedin_urn && (
              <Button variant="outline" size="sm" className="text-xs" asChild>
                <a href={postUrl(post.linkedin_urn)} target="_blank" rel="noopener noreferrer">
                  Ver en LinkedIn <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </Button>
            )}
            {!locked && (
              <>
                <Button variant="outline" size="sm" className="text-xs" disabled={pending || !dirty}
                  onClick={() => startTransition(async () => {
                    const r = await save()
                    if (r.ok) setDirty(false)
                    setToast(r.ok ? { ok: true, text: "Guardado" } : { ok: false, text: r.error })
                    if (r.ok) router.refresh()
                  })}>
                  Guardar
                </Button>
                <Button variant="outline" size="sm" className="text-xs" disabled={pending || !f.body.trim()} onClick={() => setConfirm("publish")}>
                  Publicar ahora
                </Button>
                {post.status === "scheduled" ? (
                  <Button variant="outline" size="sm" className="text-xs" disabled={pending} onClick={() => act(() => unscheduleLinkedinPost(post.id), "Volvió a borrador: no se publicará")}>
                    Quitar programación
                  </Button>
                ) : (
                  <Button size="sm" disabled={pending || !f.when || !f.body.trim()} onClick={() => act(() => scheduleLinkedinPost(post.id), "Programado")}>
                    Aprobar y programar
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {post.status === "failed" && (
        <p className="mb-5 flex gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {post.error}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_minmax(0,560px)]">
        <fieldset disabled={locked} className="min-w-0 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="li-lang" className={labelClass}>Idioma</label>
              <select id="li-lang" value={f.lang} onChange={(e) => set({ lang: e.target.value as "en" | "es" })} className={inputClass}>
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label htmlFor="li-topic" className={labelClass}>Tema</label>
              <select id="li-topic" value={f.topic} onChange={(e) => set({ topic: e.target.value })} className={inputClass}>
                {Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="li-when" className={labelClass}>Fecha y hora (Lima)</label>
              <input id="li-when" type="datetime-local" value={f.when} onChange={(e) => set({ when: e.target.value })} className={inputClass} />
              {day && !locked && (
                <button type="button" onClick={() => set({ when: `${addDays(day, 1)}${f.when.slice(10)}` })} className="mt-1.5 text-xs text-primary hover:underline">
                  Mover este post al día siguiente
                </button>
              )}
            </div>
          </div>

          {day && (
            <div className="space-y-1 rounded-lg border border-border bg-card/40 p-3 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground"><CalendarDays className="h-3.5 w-3.5" /> {longDate(day)}</p>
              {occasions.map((o) => (
                <p key={o.name}>
                  <strong className="text-foreground">{o.name}</strong>
                  {o.where ? ` (${o.where})` : ""}:{" "}
                  {o.kind === "feriado" ? "feriado, mucha gente no estará en LinkedIn." : "puede dar pie al post si tienes algo propio que contar."}
                </p>
              ))}
              {weekend && <p>Es fin de semana: suele haber menos público profesional.</p>}
              {sameDay.map((o, i) => <p key={i} className="text-yellow-600 dark:text-yellow-400">Ese día ya tienes «{o.title || "sin título"}».</p>)}
              {!occasions.length && !weekend && !sameDay.length && <p>Día normal, sin fechas especiales.</p>}
            </div>
          )}

          {!locked && (
            <div className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
              {idea && <p className="text-xs text-muted-foreground"><strong className="text-foreground">{idea.title}.</strong> {idea.angle}</p>}
              <label htmlFor="li-hint" className={labelClass}>{f.body.trim() ? "Qué cambiarías (opcional)" : idea ? "Algo tuyo para la historia (opcional)" : "Qué pasó"}</label>
              <textarea id="li-hint" rows={3} value={hint} onChange={(e) => setHint(e.target.value)} maxLength={3000}
                placeholder={f.body.trim() ? "Más corto, empieza por el error, quita el final…" : "Dónde estabas, qué esperabas, qué salió raro, quién te dijo qué…"}
                className={`${inputClass} resize-y`} />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" disabled={generating || pending || (!idea && !hint.trim() && !f.body.trim())} onClick={generate}>
                  {generating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
                  {generating ? "Escribiendo…" : f.body.trim() ? "Reescribir con IA" : "Generar con IA"}
                </Button>
                {previous && !generating && (
                  <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => { set({ title: previous.title, body: previous.body, notes: previous.notes }); setPrevious(null) }}>
                    <Undo2 className="mr-1.5 h-3.5 w-3.5" /> Volver al texto anterior
                  </Button>
                )}
              </div>
              {toConfirm && <p className="whitespace-pre-line text-xs text-yellow-700 dark:text-yellow-400"><strong>Confirma antes de publicar:</strong>{"\n"}{toConfirm}</p>}
            </div>
          )}

          <div>
            <label htmlFor="li-title" className={labelClass}>Título interno (no se publica)</label>
            <input id="li-title" value={f.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} className={inputClass} />
          </div>

          <div>
            <div className="flex items-end justify-between">
              <label htmlFor="li-body" className={labelClass}>Texto</label>
              <span className={`mb-1.5 text-xs ${f.body.length > MAX_CHARS ? "text-red-500" : "text-muted-foreground"}`}>{f.body.length} / {MAX_CHARS}</span>
            </div>
            <textarea id="li-body" rows={16} value={f.body} onChange={(e) => set({ body: e.target.value })} className={`${inputClass} resize-y leading-relaxed`} />
            {f.body.trim() && (
              <div className="mt-2 text-xs">
                {style.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><Check className="h-3.5 w-3.5" /> Sin frases hechas ni marcas típicas de IA</p>
                ) : (
                  <ul className="space-y-1 text-yellow-700 dark:text-yellow-400">
                    {style.map((s) => <li key={s} className="flex gap-1.5"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {s}</li>)}
                  </ul>
                )}
              </div>
            )}
            {!locked && untranslated && (
              <Button type="button" variant="outline" size="sm" className="mt-3 text-xs" disabled={translating || !f.body.trim()} onClick={translate}>
                {translating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Languages className="mr-1.5 h-3.5 w-3.5" />}
                Traducir este texto a {f.lang === "es" ? "español" : "inglés"}
              </Button>
            )}
          </div>

          <div>
            <p className={labelClass}>Imágenes</p>
            <div className="space-y-4">
              {f.images.map((img, i) => (
                <div key={i} className="space-y-2 rounded-lg border border-border p-3">
                  <ImageField value={img.url} onChange={(url) => set({ images: f.images.map((x, j) => (j === i ? { ...x, url } : x)) })} />
                  <div className="flex gap-2">
                    <input
                      aria-label="Descripción de la imagen"
                      placeholder="Describe la imagen (accesibilidad)"
                      value={img.alt}
                      onChange={(e) => set({ images: f.images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)) })}
                      className={inputClass}
                    />
                    <Button type="button" variant="outline" size="sm" aria-label="Quitar imagen" onClick={() => set({ images: f.images.filter((_, j) => j !== i) })}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {!locked && f.images.length < MAX_IMAGES && (
                <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => set({ images: [...f.images, { url: "", alt: "" }] })}>
                  Agregar imagen
                </Button>
              )}
              {!locked && f.images.length < MAX_IMAGES && (
                <Button type="button" variant="outline" size="sm" className="ml-2 text-xs"
                  onClick={() => setFigure(suggested ?? { title: f.title, steps: [{ t: "Primer paso", d: "" }, { t: "Segundo paso", d: "" }] })}>
                  <Workflow className="mr-1.5 h-3.5 w-3.5" /> {suggested ? "Diagrama sugerido" : "Crear diagrama"}
                </Button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="li-notes" className={labelClass}>Notas internas (no se publican)</label>
            <textarea id="li-notes" rows={4} value={f.notes} onChange={(e) => set({ notes: e.target.value })} className={`${inputClass} resize-y text-xs`} />
          </div>
        </fieldset>

        <div className="h-fit xl:sticky xl:top-20">
          <LinkedinPreview profile={profile} body={f.body} images={f.images} lang={f.lang} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="text-xs" disabled={pending || dirty} title={dirty ? "Guarda primero" : ""}
              onClick={() => startTransition(async () => {
                const r = await duplicateLinkedinPost(post.id)
                if (r.ok) router.push(`/linkedin/${r.id}?copia=1`)
                else setToast({ ok: false, text: r.error })
              })}>
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copiar para versión en {f.lang === "es" ? "inglés" : "español"}
            </Button>
            <Button variant="outline" size="sm" className="text-xs" disabled={pending} onClick={() => setConfirm("delete")}>
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Eliminar
            </Button>
          </div>
        </div>
      </div>

      {figure && (
        <LinkedinFigure
          initial={figure}
          onClose={() => setFigure(null)}
          onDone={(url, alt) => { set({ images: [...f.images.filter((i) => i.url), { url, alt }] }); setFigure(null) }}
        />
      )}

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm === "publish" ? "¿Publicar ahora en LinkedIn?" : "¿Eliminar este post?"}</DialogTitle>
            <DialogDescription>
              {confirm === "publish"
                ? "Saldrá en tu perfil, visible para cualquiera, tal como está en la vista previa."
                : post.status === "published"
                  ? "Se borra de esta lista. En LinkedIn seguirá publicado."
                  : "Se borra el borrador. No se puede deshacer."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setConfirm(null)}>Cancelar</Button>
            <Button size="sm" disabled={pending} onClick={() => {
              const what = confirm
              setConfirm(null)
              if (what === "publish") act(() => publishLinkedinNow(post.id), "Publicado en LinkedIn")
              else startTransition(async () => {
                const r = await deleteLinkedinPost(post.id)
                if (r.ok) router.push("/linkedin")
                else setToast({ ok: false, text: r.error })
              })
            }}>
              {confirm === "publish" ? "Publicar" : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {toast && (
        <div role="status" className={`fixed bottom-6 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 rounded-xl border px-5 py-3 text-sm shadow-2xl backdrop-blur-md ${
          toast.ok
            ? "border-emerald-500/50 bg-emerald-100/95 text-emerald-900 dark:bg-emerald-950/85 dark:text-emerald-200"
            : "border-red-500/50 bg-red-100/95 text-red-900 dark:bg-red-950/85 dark:text-red-200"
        }`}>
          {toast.text}
        </div>
      )}
    </div>
  )
}
