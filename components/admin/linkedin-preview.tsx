"use client"

import { useEffect, useRef, useState } from "react"
import { Globe2, MessageSquareText, Monitor, Moon, MoreHorizontal, Repeat2, Send, Smartphone, Sun, ThumbsUp } from "lucide-react"
import type { PostImage } from "@/lib/linkedin/types"

export interface PreviewProfile {
  name: string
  headline: string
  photo: string
}

// Reproduce la tarjeta del feed: ancho, tipografía, corte con «…más» y cuadrícula de fotos.
// Es una aproximación: LinkedIn puede cambiar su diseño.
export function LinkedinPreview({ profile, body, images, lang }: {
  profile: PreviewProfile
  body: string
  images: PostImage[]
  lang: "en" | "es"
}) {
  const [mobile, setMobile] = useState(false)
  const [dark, setDark] = useState(false)
  const [open, setOpen] = useState(false)
  const [clipped, setClipped] = useState(false)
  const textRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = textRef.current
    if (el && !open) setClipped(el.scrollHeight > el.clientHeight + 2)
  }, [body, mobile, open])

  const c = dark
    ? { card: "#1b1f23", text: "rgba(255,255,255,.9)", soft: "rgba(255,255,255,.6)", line: "rgba(255,255,255,.15)", link: "#71b7fb", bg: "#000" }
    : { card: "#fff", text: "rgba(0,0,0,.9)", soft: "rgba(0,0,0,.6)", line: "rgba(0,0,0,.12)", link: "#0a66c2", bg: "#f4f2ee" }
  const t = lang === "es"
    ? { more: "…más", time: "Ahora", actions: ["Recomendar", "Comentar", "Compartir", "Enviar"] }
    : { more: "…more", time: "Now", actions: ["Like", "Comment", "Repost", "Send"] }
  const icons = [ThumbsUp, MessageSquareText, Repeat2, Send]
  const shown = images.filter((i) => i.url)
  const toggle = "rounded-md border border-border p-1.5 text-muted-foreground hover:text-foreground"

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <p className="mr-auto text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Así se verá</p>
        <button type="button" className={toggle} onClick={() => setMobile(!mobile)} aria-label={mobile ? "Ver en escritorio" : "Ver en celular"}>
          {mobile ? <Monitor className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
        </button>
        <button type="button" className={toggle} onClick={() => setDark(!dark)} aria-label={dark ? "Ver en claro" : "Ver en oscuro"}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
      <div className="rounded-xl p-3" style={{ background: c.bg }}>
        <article
          data-testid="li-preview"
          className="mx-auto overflow-hidden rounded-lg"
          style={{
            background: c.card,
            color: c.text,
            border: `1px solid ${c.line}`,
            maxWidth: mobile ? 375 : 555,
            fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
          }}
        >
          <div className="flex gap-2 px-4 pt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.photo} alt="" className="h-12 w-12 rounded-full object-cover" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold">{profile.name}</p>
              <p className="truncate text-xs" style={{ color: c.soft }}>{profile.headline}</p>
              <p className="flex items-center gap-1 text-xs" style={{ color: c.soft }}>
                {t.time} · <Globe2 className="h-3 w-3" />
              </p>
            </div>
            <MoreHorizontal className="h-5 w-5" style={{ color: c.soft }} />
          </div>

          <div className="relative px-4 pb-2 pt-2 text-sm" style={{ lineHeight: "20px" }}>
            <div
              ref={textRef}
              className="whitespace-pre-wrap break-words"
              style={open ? undefined : { maxHeight: mobile ? 100 : 60, overflow: "hidden" }}
            >
              {body.trim()
                ? body.trim().split(/((?:^|(?<=\s))#[\p{L}\p{N}_]+|https?:\/\/\S+)/gu).map((part, i) =>
                    i % 2 ? <span key={i} style={{ color: c.link, fontWeight: 600 }}>{part}</span> : part,
                  )
                : <span style={{ color: c.soft }}>Escribe el post para verlo aquí.</span>}
            </div>
            {clipped && !open && (
              <button type="button" onClick={() => setOpen(true)} className="absolute bottom-2 right-4 pl-2" style={{ background: c.card, color: c.soft }}>
                {t.more}
              </button>
            )}
          </div>

          {shown.length > 0 && (
            <div className={`grid gap-0.5 ${shown.length > 1 ? "grid-cols-2" : ""}`}>
              {shown.slice(0, 4).map((img, i) => (
                <div
                  key={i}
                  className={`relative overflow-hidden ${shown.length === 3 && i === 0 ? "col-span-2" : ""}`}
                  style={shown.length > 1 ? { aspectRatio: shown.length === 3 && i === 0 ? "2" : "1" } : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt} className={shown.length > 1 ? "h-full w-full object-cover" : "block w-full"} />
                  {i === 3 && shown.length > 4 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-2xl text-white">+{shown.length - 4}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mx-4 flex justify-between py-1" style={{ borderTop: `1px solid ${c.line}` }}>
            {icons.map((Icon, i) => (
              <span key={i} className="flex items-center gap-1 px-1 py-2.5 text-xs font-semibold" style={{ color: c.soft }}>
                <Icon className="h-4 w-4" /> {t.actions[i]}
              </span>
            ))}
          </div>
        </article>
      </div>
      {open && (
        <button type="button" onClick={() => setOpen(false)} className="mt-2 text-xs text-muted-foreground hover:text-foreground">
          Volver a contraer
        </button>
      )}
    </div>
  )
}
