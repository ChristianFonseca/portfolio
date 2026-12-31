"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface FigureSpec {
  title: string
  steps: { t: string; d: string }[]
}

// Dibuja un flujo vertical en 1080×1350 (4:5, lo que más ocupa en el feed del celular).
// Se hace en el navegador porque el contenedor del VPS no trae fuentes.
const W = 1080
const H = 1350
const PAD = 84

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > max) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function draw(canvas: HTMLCanvasElement, spec: FigureSpec, family: string) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  canvas.width = W
  canvas.height = H
  ctx.fillStyle = "#fbfaf7"
  ctx.fillRect(0, 0, W, H)
  ctx.textBaseline = "top"

  ctx.fillStyle = "#17141c"
  ctx.font = `600 60px ${family}`
  let y = PAD
  for (const l of wrap(ctx, spec.title, W - PAD * 2).slice(0, 3)) {
    ctx.fillText(l, PAD, y)
    y += 72
  }
  y += 36

  const steps = spec.steps.slice(0, 6)
  const gap = 46
  const bottom = H - 120
  const h = Math.min(210, (bottom - y - gap * (steps.length - 1)) / Math.max(1, steps.length))
  steps.forEach((s, i) => {
    const last = i === steps.length - 1
    ctx.beginPath()
    ctx.roundRect(PAD, y, W - PAD * 2, h, 18)
    ctx.fillStyle = last ? "#6d28d9" : "#ffffff"
    ctx.fill()
    ctx.strokeStyle = last ? "#6d28d9" : "#cfc9d6"
    ctx.lineWidth = 2.5
    ctx.stroke()

    // Reduce la letra hasta que el paso quepa en su caja
    let size = 40
    let head: string[] = []
    let detail: string[] = []
    let total = 0
    for (; size >= 22; size -= 2) {
      ctx.font = `600 ${size}px ${family}`
      head = wrap(ctx, s.t, W - PAD * 2 - 80)
      ctx.font = `400 ${size * 0.76}px ${family}`
      detail = s.d ? wrap(ctx, s.d, W - PAD * 2 - 80) : []
      total = head.length * size * 1.18 + detail.length * size
      if (total <= h - 24) break
    }
    let ty = y + (h - total) / 2 + size * 0.08
    ctx.fillStyle = last ? "#ffffff" : "#17141c"
    ctx.font = `600 ${size}px ${family}`
    for (const l of head) { ctx.fillText(l, PAD + 40, ty); ty += size * 1.18 }
    ctx.fillStyle = last ? "#e9defc" : "#5d5666"
    ctx.font = `400 ${size * 0.76}px ${family}`
    for (const l of detail) { ctx.fillText(l, PAD + 40, ty); ty += size }

    y += h
    if (!last) {
      const x = PAD + 60
      ctx.strokeStyle = ctx.fillStyle = "#8b8494"
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + gap - 14); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x - 9, y + gap - 18); ctx.lineTo(x + 9, y + gap - 18); ctx.lineTo(x, y + gap - 4); ctx.fill()
      y += gap
    }
  })

  ctx.fillStyle = "#8b8494"
  ctx.font = `400 26px ${family}`
  ctx.fillText("christianfonseca.dev", PAD, H - 72)
}

const toText = (s: FigureSpec) => s.steps.map((x) => (x.d ? `${x.t}: ${x.d}` : x.t)).join("\n")
const toSteps = (text: string) =>
  text.split("\n").filter((l) => l.trim()).map((l) => {
    const i = l.indexOf(":")
    return i < 0 ? { t: l.trim(), d: "" } : { t: l.slice(0, i).trim(), d: l.slice(i + 1).trim() }
  })

export function LinkedinFigure({ initial, onClose, onDone }: {
  initial: FigureSpec
  onClose: () => void
  onDone: (url: string, alt: string) => void
}) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)
  const [title, setTitle] = useState(initial.title)
  const [text, setText] = useState(toText(initial))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const mounted = useRef(true)
  useEffect(() => () => { mounted.current = false }, [])

  useEffect(() => {
    if (!canvas) return
    const family = getComputedStyle(document.body).fontFamily
    let live = true
    const paint = () => live && draw(canvas, { title, steps: toSteps(text) }, family)
    // Sin esto, el primer dibujo puede salir con la fuente de reserva
    Promise.all([document.fonts.load(`600 60px ${family}`), document.fonts.load(`400 30px ${family}`)]).then(paint, paint)
    return () => { live = false }
  }, [canvas, title, text])

  const use = async () => {
    if (!canvas) return
    setBusy(true)
    setError("")
    try {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"))
      if (!blob) throw new Error()
      const form = new FormData()
      form.append("file", blob, "diagrama-linkedin.png")
      const res = await fetch("/upload", { method: "POST", body: form })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error)
      onDone(data.url, `Diagrama «${title}»: ${toSteps(text).map((s) => s.t).join(", luego ")}`)
    } catch (e) {
      if (mounted.current) setError((e instanceof Error && e.message) || "No se pudo guardar el diagrama")
    } finally {
      if (mounted.current) setBusy(false)
    }
  }
  const input = "w-full rounded-lg border border-border bg-background/50 px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] sm:max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Diagrama del flujo</DialogTitle>
          <DialogDescription>Un paso por línea, hasta 6. Lo que va después de los dos puntos sale como detalle.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <input aria-label="Título del diagrama" value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
            <textarea aria-label="Pasos" rows={9} value={text} onChange={(e) => setText(e.target.value)} className={input} />
            {error && <p className="text-xs text-red-500">{error}</p>}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
              <Button size="sm" disabled={busy || !text.trim()} onClick={use}>
                {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} Usar en el post
              </Button>
            </div>
          </div>
          <canvas ref={setCanvas} className="w-full rounded-lg border border-border" />
        </div>
      </DialogContent>
    </Dialog>
  )
}
