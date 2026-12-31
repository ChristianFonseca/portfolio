"use client"

import { useEffect, useRef, useState } from "react"
import { Film, ImageIcon, Loader2, Upload, Workflow, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ImageField } from "@/components/admin/image-field"
import { MAX_VIDEO_BYTES, VIDEO_CHUNK_BYTES, isVideo, type PostImage } from "@/lib/linkedin/types"

const inputClass =
  "w-full px-3 py-2 rounded-lg bg-background/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-60"

// Una sola foto o un solo video por post. Lo nuevo reemplaza a lo anterior.
export function LinkedinMedia({ value, locked, onChange, onDiagram, diagramLabel }: {
  value: PostImage | undefined
  locked: boolean
  onChange: (media: PostImage | null) => void
  onDiagram: () => void
  diagramLabel: string
}) {
  const [kind, setKind] = useState<"foto" | "video">(value && isVideo(value.url) ? "video" : "foto")
  const url = value?.url ?? ""
  useEffect(() => {
    if (url) setKind(isVideo(url) ? "video" : "foto")
  }, [url])
  const video = kind === "video"
  // En la otra pestaña no se enseña el archivo que no le toca, pero sigue puesto hasta reemplazarlo
  const mine = value?.url && isVideo(value.url) === video ? value : undefined
  const tab = (on: boolean) =>
    `flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs ${on ? "bg-primary/15 font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg border border-border p-0.5">
          <button type="button" aria-pressed={!video} className={tab(!video)} onClick={() => setKind("foto")}><ImageIcon className="h-3.5 w-3.5" /> Foto</button>
          <button type="button" aria-pressed={video} className={tab(video)} onClick={() => setKind("video")}><Film className="h-3.5 w-3.5" /> Video</button>
        </div>
        {!locked && !video && (
          <Button type="button" variant="outline" size="sm" className="text-xs" onClick={onDiagram}>
            <Workflow className="mr-1.5 h-3.5 w-3.5" /> {diagramLabel}
          </Button>
        )}
        {!locked && value?.url && (
          <Button type="button" variant="outline" size="sm" className="ml-auto text-xs" onClick={() => onChange(null)}>
            <X className="mr-1.5 h-3.5 w-3.5" /> Quitar {isVideo(value.url) ? "video" : "foto"}
          </Button>
        )}
      </div>

      {value?.url && !mine && (
        <p className="text-xs text-yellow-700 dark:text-yellow-400">
          Este post lleva {isVideo(value.url) ? "un video" : "una foto"}. Si pones {video ? "un video" : "una foto"}, {isVideo(value.url) ? "lo" : "la"} reemplaza.
        </p>
      )}

      {video
        ? <VideoField value={mine?.url ?? ""} onChange={(u, name) => onChange({ url: u, alt: name })} />
        : <ImageField value={mine?.url ?? ""} onChange={(u) => onChange(u ? { url: u, alt: mine?.alt ?? "" } : null)} />}

      {mine && (
        <input
          aria-label={video ? "Título del video" : "Descripción de la foto"}
          placeholder={video ? "Título del video (LinkedIn puede mostrarlo)" : "Describe la foto (accesibilidad)"}
          value={mine.alt}
          maxLength={video ? 200 : 1000}
          onChange={(e) => onChange({ ...mine, alt: e.target.value })}
          className={inputClass}
        />
      )}
    </div>
  )
}

function VideoField({ value, onChange }: { value: string; onChange: (url: string, title: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const alive = useRef(true)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [list, setList] = useState<{ url: string; name: string }[] | null>(null)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  const upload = async (file: File) => {
    setError("")
    if (file.size > MAX_VIDEO_BYTES) return setError(`El video pasa de ${MAX_VIDEO_BYTES / 1024 / 1024} MB`)
    if (!/\.mp4$/i.test(file.name)) return setError("LinkedIn solo recibe MP4. Si es un .mov del iPhone, expórtalo como MP4.")
    setProgress(0)
    const id = crypto.randomUUID()
    try {
      for (let offset = 0; offset < file.size; offset += VIDEO_CHUNK_BYTES) {
        const q = new URLSearchParams({ id, offset: String(offset), total: String(file.size), name: file.name })
        const res = await fetch(`/linkedin/video?${q}`, {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: file.slice(offset, offset + VIDEO_CHUNK_BYTES),
        })
        const data = await res.json().catch(() => ({}))
        if (!alive.current) return
        if (!res.ok) return setError(data.error ?? "No se pudo subir")
        setProgress(Math.min(100, Math.round(((offset + VIDEO_CHUNK_BYTES) / file.size) * 100)))
        if (data.url) {
          setList(null)
          onChange(data.url, "")
        }
      }
    } catch {
      setError("Se cortó la conexión. Prueba otra vez.")
    } finally {
      setProgress(null)
    }
  }

  const openList = async () => {
    if (list) return setList(null)
    const data = await fetch("/linkedin/video").then((r) => r.json()).catch(() => ({}))
    setList(Array.isArray(data.videos) ? data.videos : [])
  }

  return (
    <div className="space-y-2">
      {value && <p className="truncate text-xs text-muted-foreground">{value}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <input ref={input} type="file" accept="video/mp4,.mp4" className="hidden" aria-label="Archivo de video"
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file) }} />
        <Button type="button" variant="outline" size="sm" className="text-xs" disabled={progress !== null} onClick={() => input.current?.click()}>
          {progress !== null ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />}
          {progress !== null ? `Subiendo ${progress} %` : value ? "Cambiar video" : "Subir video"}
        </Button>
        <Button type="button" variant="outline" size="sm" className="text-xs" onClick={openList}>Elegir existente</Button>
        <span className="text-[11px] text-muted-foreground">MP4, de 3 segundos a 30 minutos, hasta {MAX_VIDEO_BYTES / 1024 / 1024} MB</span>
      </div>
      {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
      {list && (
        <ul className="max-h-48 overflow-y-auto rounded-lg border border-border text-xs">
          {list.length === 0 && <li className="p-3 text-muted-foreground">Aún no has subido videos.</li>}
          {list.map((v) => (
            <li key={v.url}>
              <button type="button" className="w-full truncate px-3 py-2 text-left hover:bg-card/60" onClick={() => { onChange(v.url, ""); setList(null) }}>{v.name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
