"use client"

import { useState, useTransition } from "react"
import { ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { setResearchLayout } from "@/app/admin/actions"
import { RESEARCH_LAYOUTS, RESEARCH_LAYOUT_INFO, type ResearchLayout } from "@/lib/research/layout"

// Selector del diseño de /research: una tarjeta por distribución con su croquis, la vista
// previa (abre la página con ?layout=…, sin cambiar lo que ven los visitantes) y Guardar.
export function ResearchLayoutForm({ current, siteUrl }: { current: ResearchLayout; siteUrl: string }) {
  const [selected, setSelected] = useState<ResearchLayout>(current)
  const [saved, setSaved] = useState<ResearchLayout>(current)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [saving, startSaving] = useTransition()

  const save = () =>
    startSaving(async () => {
      const result = await setResearchLayout(selected)
      if (result.ok) {
        setSaved(selected)
        setMessage({ ok: true, text: `Guardado: ${RESEARCH_LAYOUT_INFO[selected].name}. La página ya se ve así.` })
      } else {
        setMessage({ ok: false, text: result.error })
      }
    })

  return (
    <div className="rounded-2xl border border-border bg-card/40 p-5">
      <p className="text-sm font-semibold">Diseño de la página</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        El mismo contenido en cuatro distribuciones. «Vista previa» abre la página con ese diseño sin cambiar lo que ven
        los visitantes.
      </p>

      <fieldset>
        <legend className="sr-only">Diseño del perfil académico</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {RESEARCH_LAYOUTS.map((l) => {
            const on = l === selected
            const info = RESEARCH_LAYOUT_INFO[l]
            return (
              <div
                key={l}
                className={`rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/50 ${
                  on ? "border-primary bg-primary/5 ring-1 ring-primary/40" : "border-border hover:border-primary/40"
                }`}
              >
                <label className="block cursor-pointer">
                  <input
                    type="radio"
                    name="research-layout"
                    value={l}
                    checked={on}
                    onChange={() => {
                      setSelected(l)
                      setMessage(null)
                    }}
                    className="sr-only"
                  />
                  <Wireframe layout={l} />
                  <span className="mt-3 flex items-center gap-2 text-sm font-semibold">
                    {info.name}
                    {l === saved && (
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-500">
                        en uso
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{info.text}</span>
                </label>
                <a
                  href={`${siteUrl}/es/research?layout=${l}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  Vista previa
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )
          })}
        </div>
      </fieldset>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={saving || selected === saved}>
          {saving ? "Guardando…" : "Guardar diseño"}
        </Button>
        {message && <p className={`text-sm ${message.ok ? "text-emerald-500" : "text-red-400"}`}>{message.text}</p>}
      </div>
    </div>
  )
}

// Croquis de cada distribución (cabecera arriba y bloques de texto)
function Wireframe({ layout }: { layout: ResearchLayout }) {
  const bar = "h-1 rounded-sm bg-muted-foreground/30"
  const lines = (n: number, w = ["w-full", "w-11/12", "w-4/5", "w-full", "w-3/4"]) =>
    Array.from({ length: n }, (_, i) => <div key={i} className={`${bar} ${w[i % w.length]}`} />)
  const dot = <div className="h-3 w-3 rounded-full bg-muted-foreground/40" />

  return (
    <div aria-hidden className="flex h-24 flex-col gap-1.5 overflow-hidden rounded-md border border-border bg-background/60 p-2">
      <div className="h-1.5 w-full rounded-sm bg-muted-foreground/15" />
      {layout === "columna" && (
        <div className="flex flex-1 justify-center">
          <div className="flex w-2/5 flex-col gap-1">
            <div className="flex items-center justify-between">
              <div className={`${bar} w-1/2`} />
              {dot}
            </div>
            {lines(6)}
          </div>
        </div>
      )}
      {layout === "lateral" && (
        <div className="flex flex-1 gap-2 px-2">
          <div className="flex w-1/4 flex-col gap-1">
            {dot}
            {lines(4, ["w-full", "w-2/3"])}
          </div>
          <div className="flex flex-1 flex-col gap-1">{lines(8)}</div>
        </div>
      )}
      {layout === "panoramica" && (
        <div className="flex flex-1 flex-col gap-1 px-1">
          <div className="flex items-start gap-2">
            <div className="flex flex-1 flex-col gap-1">
              <div className="h-1.5 w-1/2 rounded-sm bg-muted-foreground/40" />
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">{lines(2)}</div>
                <div className="flex flex-col gap-1">{lines(2)}</div>
              </div>
            </div>
            <div className="h-4 w-4 rounded-full bg-muted-foreground/40" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-1.5 pt-0.5">
            <div className="rounded-sm border border-muted-foreground/25" />
            <div className="rounded-sm border border-muted-foreground/25" />
          </div>
        </div>
      )}
      {layout === "completa" && (
        <div className="flex flex-1 gap-1.5">
          <div className="flex w-1/5 flex-col gap-1 border-r border-muted-foreground/20 pr-1.5">
            {dot}
            {lines(3, ["w-full", "w-2/3"])}
          </div>
          <div className="flex flex-1 flex-col gap-1">{lines(8)}</div>
          <div className="flex w-1/5 flex-col gap-1 border-l border-muted-foreground/20 pl-1.5">{lines(5, ["w-full", "w-3/4"])}</div>
        </div>
      )}
    </div>
  )
}
