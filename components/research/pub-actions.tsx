"use client"

import { useId, useState } from "react"
import { CopyButton } from "@/components/research/copy-button"

// Fila de acciones de una publicación (estilo al-folio): enlaces y dos botones que
// despliegan el resumen o la cita BibTeX debajo. Los paneles cerrados siguen en el HTML
// (hidden), así que Google lee el resumen igual. Cada pieza sale solo si tiene dato.
export function PubActions({
  doi,
  pdf,
  scholarUrl,
  citesLabel,
  abstract,
  bibtex,
  labels,
}: {
  doi?: string
  pdf?: string
  scholarUrl?: string
  citesLabel?: string
  abstract?: string
  bibtex?: string
  labels: { abstract: string; bibtex: string; copy: string; copied: string }
}) {
  const [open, setOpen] = useState<"abstract" | "bibtex" | null>(null)
  const id = useId()
  const chip =
    "rounded-sm border px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
  const idle = "border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
  const active = "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
  const toggle = (which: "abstract" | "bibtex") => setOpen((cur) => (cur === which ? null : which))

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {doi && (
          <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer" className={`${chip} ${idle}`}>
            DOI ↗
          </a>
        )}
        {pdf && (
          <a href={pdf} target="_blank" rel="noopener noreferrer" className={`${chip} ${idle}`}>
            PDF ↗
          </a>
        )}
        {abstract && (
          <button
            type="button"
            aria-expanded={open === "abstract"}
            aria-controls={`${id}-abstract`}
            onClick={() => toggle("abstract")}
            className={`${chip} ${open === "abstract" ? active : idle}`}
          >
            {labels.abstract}
          </button>
        )}
        {bibtex && (
          <button
            type="button"
            aria-expanded={open === "bibtex"}
            aria-controls={`${id}-bibtex`}
            onClick={() => toggle("bibtex")}
            className={`${chip} ${open === "bibtex" ? active : idle}`}
          >
            {labels.bibtex}
          </button>
        )}
        {citesLabel &&
          (scholarUrl ? (
            <a
              href={scholarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-3)] transition-colors hover:text-[var(--ink)]"
            >
              {citesLabel}
            </a>
          ) : (
            <span className="ml-1 font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-3)]">{citesLabel}</span>
          ))}
      </div>

      {abstract && (
        <p
          id={`${id}-abstract`}
          hidden={open !== "abstract"}
          lang="en"
          className="mt-3 border-l border-[var(--rule)] pl-4 text-[0.95rem] leading-relaxed text-[var(--ink-2)]"
        >
          {abstract}
        </p>
      )}
      {bibtex && (
        <div id={`${id}-bibtex`} hidden={open !== "bibtex"} className="mt-3 rounded-sm border border-[var(--rule)] bg-[var(--paper)]">
          <div className="flex justify-end border-b border-[var(--rule)] px-2 py-1.5">
            <CopyButton text={bibtex} label={labels.copy} done={labels.copied} />
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-[0.71875rem] leading-relaxed text-[var(--ink-2)]">{bibtex}</pre>
        </div>
      )}
    </div>
  )
}
