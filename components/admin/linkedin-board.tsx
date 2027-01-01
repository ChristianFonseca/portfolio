"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, ChevronLeft, ChevronRight, Film, ImageIcon, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { disconnectLinkedin } from "@/app/admin/linkedin-actions"
import { addDays, type Occasion } from "@/lib/linkedin/dates"
import { STATUS_LABEL, TOPICS, isVideo, type LinkedinPost, type PostStatus } from "@/lib/linkedin/types"

const TONE: Record<PostStatus, string> = {
  draft: "border-border bg-card text-foreground",
  scheduled: "border-primary/50 bg-primary/15 text-foreground",
  publishing: "border-yellow-500/50 bg-yellow-500/15 text-foreground",
  published: "border-emerald-700 bg-emerald-700 font-medium text-white",
  failed: "border-red-500/50 bg-red-500/15 text-foreground",
}
const WEEKDAYS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
const dayOf = (p: LinkedinPost) => (p.published || p.when).slice(0, 10)
const label = (p: LinkedinPost) => p.title || p.body.slice(0, 60) || "(vacío)"

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}

// El primer día laborable, desde mañana, que aún no tiene post
function nextFreeDay(posts: LinkedinPost[], today: string): string {
  const busy = new Set(posts.map(dayOf))
  let d = addDays(today, 1)
  while (busy.has(d) || [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay())) d = addDays(d, 1)
  return d
}

export function LinkedinBoard({ posts, month, today, occasions, account, configured, autoPublish, notice }: {
  posts: LinkedinPost[]
  month: string
  today: string
  occasions: Occasion[]
  account: { name: string; expiresAt: string } | null
  configured: boolean
  autoPublish: boolean
  notice: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const firstFree = nextFreeDay(posts, today)

  const [y, m] = month.split("-").map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const start = first.getTime() - ((first.getUTCDay() + 6) % 7) * 86_400_000
  const count = Math.ceil(((first.getUTCDay() + 6) % 7 + new Date(Date.UTC(y, m, 0)).getUTCDate()) / 7) * 7
  const days = Array.from({ length: count }, (_, i) => new Date(start + i * 86_400_000).toISOString().slice(0, 10))
  const monthName = new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" }).format(first)
  const daysLeft = account ? Math.floor((new Date(account.expiresAt).getTime() - Date.now()) / 86_400_000) : 0

  return (
    <div className="space-y-6">
      {notice && <p role="status" className="rounded-lg border border-border bg-card/60 p-3 text-sm">{notice}</p>}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/40 p-4 text-sm">
        <span className={`h-2.5 w-2.5 rounded-full ${account && daysLeft >= 0 ? (daysLeft <= 7 ? "bg-yellow-500" : "bg-emerald-500") : "bg-muted-foreground/50"}`} />
        <p className="mr-auto">
          {account
            ? daysLeft >= 0
              ? `Conectado como ${account.name}. El permiso vence en ${daysLeft} días.`
              : "El permiso de LinkedIn venció."
            : configured
              ? "LinkedIn sin conectar: puedes preparar posts, pero no se publicarán."
              : "Faltan las claves de la app de LinkedIn. Puedes preparar posts, pero no se publicarán."}
          {!autoPublish && <span className="block text-xs text-muted-foreground">Este servidor no publica solo; lo hace el VPS.</span>}
        </p>
        {configured && (
          <Button variant="outline" size="sm" className="text-xs" asChild>
            {/* <a>, no <Link>: sale hacia linkedin.com */}
            <a href="/linkedin/connect">{account ? "Renovar" : "Conectar LinkedIn"}</a>
          </Button>
        )}
        {account && (
          <Button variant="outline" size="sm" className="text-xs" disabled={pending}
            onClick={() => startTransition(async () => { await disconnectLinkedin(); router.refresh() })}>
            Desconectar
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild><Link href={`/linkedin?m=${shiftMonth(month, -1)}`} aria-label="Mes anterior"><ChevronLeft className="h-4 w-4" /></Link></Button>
        <h2 className="min-w-40 text-center font-semibold first-letter:uppercase">{monthName}</h2>
        <Button variant="outline" size="sm" asChild><Link href={`/linkedin?m=${shiftMonth(month, 1)}`} aria-label="Mes siguiente"><ChevronRight className="h-4 w-4" /></Link></Button>
        <Button size="sm" className="ml-auto" asChild><Link href={`/linkedin/nuevo?d=${firstFree}`}><Plus className="mr-1 h-4 w-4" /> Nuevo post</Link></Button>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-[760px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
          {WEEKDAYS.map((d) => <div key={d} className="bg-card px-2 py-1.5 text-xs text-muted-foreground">{d}</div>)}
          {days.map((d) => {
            const inMonth = d.startsWith(month)
            return (
              <div key={d} className={`group min-h-28 space-y-1 bg-background p-1.5 ${inMonth ? "" : "opacity-45"}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs ${d === today ? "rounded-full bg-primary px-1.5 py-0.5 font-bold text-white" : "text-muted-foreground"}`}>{Number(d.slice(8))}</span>
                  {d >= today && (
                    <Link href={`/linkedin/nuevo?d=${d}`} aria-label={`Nuevo post el ${d}`}
                      className="text-muted-foreground opacity-0 transition-opacity hover:text-primary focus:opacity-100 group-hover:opacity-100">
                      <Plus className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
                {occasions.filter((o) => o.date === d).map((o) => (
                  <p key={o.name} title={o.where} className={`text-[10px] leading-tight ${o.kind === "feriado" ? "text-red-600 dark:text-red-400" : "text-sky-700 dark:text-sky-400"}`}>
                    {o.name}{o.where && o.where !== "Perú" ? ` (${o.where})` : ""}
                  </p>
                ))}
                {posts.filter((p) => dayOf(p) === d).map((p) => (
                  <Link key={p.id} href={`/linkedin/${p.id}`} className={`block rounded-md border px-1.5 py-1 text-[11px] leading-tight hover:border-primary ${TONE[p.status]}`}>
                    <span className={`flex items-center gap-1 ${p.status === "published" ? "text-white" : "text-muted-foreground"}`}>
                      {p.status === "published" && <Check className="h-3 w-3" aria-label="Publicado" />}
                      {(p.published || p.when).slice(11)} {p.lang.toUpperCase()}
                    </span>
                    <span className="line-clamp-2">{label(p)}</span>
                  </Link>
                ))}
              </div>
            )
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-white">Verde</span>: ya publicado.{" "}
        <span className="text-red-600 dark:text-red-400">Rojo</span>: feriado, menos público.{" "}
        <span className="text-sky-700 dark:text-sky-400">Azul</span>: fecha que puede dar tema.
      </p>

      <ul className="divide-y divide-border rounded-xl border border-border">
        {posts.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">Aún no hay posts.</li>}
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`/linkedin/${p.id}`} className={`flex flex-wrap items-center gap-3 px-4 py-3 text-sm ${p.status === "published" ? "bg-emerald-500/10 hover:bg-emerald-500/20" : "hover:bg-card/60"}`}>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] ${TONE[p.status]}`}>{STATUS_LABEL[p.status]}</span>
              <span className="min-w-0 flex-1 truncate">{label(p)}</span>
              {p.images[0] && (isVideo(p.images[0].url) ? <Film className="h-3.5 w-3.5 text-muted-foreground" /> : <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />)}
              <span className="text-xs text-muted-foreground">{TOPICS[p.topic] ?? p.topic} · {p.lang.toUpperCase()} · {(p.published || p.when).replace("T", " ") || "sin fecha"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
