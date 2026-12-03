"use client"

import { useState } from "react"

// Copia un texto (la cita BibTeX) al portapapeles y lo confirma unos segundos
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          // Sin permiso de portapapeles el texto sigue visible para copiarlo a mano
        }
      }}
      className="rounded-sm border border-[var(--rule)] px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
    >
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  )
}
