"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ChevronLeft, ChevronRight, PenLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createLinkedinPost } from "@/app/admin/linkedin-actions"
import { longDate, type Occasion } from "@/lib/linkedin/dates"
import { TOPICS } from "@/lib/linkedin/types"

interface IdeaCard {
  key: string
  title: string
  angle: string
  topic: string
  lang: string
  fits: boolean
}

export function LinkedinNew({ day, prevHref, nextHref, occasions, ideas }: { day: string; prevHref: string; nextHref: string; occasions: Occasion[]; ideas: IdeaCard[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [topic, setTopic] = useState("")
  const [error, setError] = useState("")
  const present = Object.keys(TOPICS).filter((t) => ideas.some((i) => i.topic === t))
  const shown = ideas.filter((i) => !topic || i.topic === topic)

  const create = (ideaKey?: string) =>
    startTransition(async () => {
      const r = await createLinkedinPost({ when: `${day}T08:30`, ideaKey })
      if (r.ok) router.push(`/linkedin/${r.id}`)
      else setError(r.error)
    })
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-xs ${on ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" className="text-xs" asChild>
          <Link href={`/linkedin?m=${day.slice(0, 7)}`}><ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Atrás</Link>
        </Button>
        <div className="ml-auto flex items-center gap-2">
          {prevHref && (
            <Button variant="outline" size="sm" className="text-xs" asChild>
              <Link href={prevHref}><ChevronLeft className="mr-1 h-3.5 w-3.5" /> Día anterior</Link>
            </Button>
          )}
          <Button variant="outline" size="sm" className="text-xs" asChild>
            <Link href={nextHref}>Día siguiente <ChevronRight className="ml-1 h-3.5 w-3.5" /></Link>
          </Button>
        </div>
      </div>

      <h1 className="text-2xl font-bold">Nuevo post</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        <span className="inline-block first-letter:uppercase">{longDate(day)}</span>
        {occasions.length > 0 && <> · {occasions.map((o) => o.name + (o.where ? ` (${o.where})` : "")).join(", ")}</>}
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}

      <button type="button" disabled={pending} onClick={() => create()}
        className="mt-6 flex w-full items-center gap-3 rounded-xl border border-dashed border-primary/50 p-4 text-left hover:bg-primary/10 disabled:opacity-60">
        <PenLine className="h-5 w-5 shrink-0 text-primary" />
        <span>
          <span className="block text-sm font-semibold">Contar algo que me pasó</span>
          <span className="block text-xs text-muted-foreground">Empiezas en blanco. Puedes dejar dos líneas y que la IA las convierta en historia.</span>
        </span>
      </button>

      <div className="mb-3 mt-8 flex flex-wrap items-center gap-2">
        <h2 className="mr-2 text-sm font-semibold">Temas sin usar ({shown.length})</h2>
        <button type="button" className={chip(!topic)} onClick={() => setTopic("")}>Todos</button>
        {present.map((t) => <button key={t} type="button" className={chip(topic === t)} onClick={() => setTopic(t)}>{TOPICS[t]}</button>)}
      </div>
      <ul className="grid gap-3 lg:grid-cols-2">
        {shown.map((i) => (
          <li key={i.key}>
            <button type="button" disabled={pending} onClick={() => create(i.key)}
              className={`h-full w-full rounded-xl border p-4 text-left hover:border-primary disabled:opacity-60 ${i.fits ? "border-sky-500/60 bg-sky-500/10" : "border-border bg-card/40"}`}>
              <span className="block text-[11px] text-muted-foreground">
                {TOPICS[i.topic] ?? i.topic} · {i.lang === "en" ? "inglés" : "español"}{i.fits ? " · encaja con esta fecha" : ""}
              </span>
              <span className="mt-1 block text-sm font-semibold">{i.title}</span>
              <span className="mt-1 line-clamp-3 block text-xs text-muted-foreground">{i.angle}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="text-sm text-muted-foreground">Ya usaste todos los temas de aquí. Publica algo nuevo en el blog o en proyectos y aparecerá en esta lista.</p>}
    </div>
  )
}
