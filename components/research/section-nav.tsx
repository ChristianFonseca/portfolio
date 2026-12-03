"use client"

import { useEffect, useState } from "react"

// Índice de la página para el panel lateral fijo: marca la sección que se está leyendo
// mientras el contenido se desplaza (el panel queda quieto).
export function SectionNav({
  label,
  items,
  className = "",
}: {
  label: string
  items: { id: string; label: string }[]
  className?: string
}) {
  const [active, setActive] = useState(items[0]?.id)
  const ids = items.map((i) => i.id).join(",")

  useEffect(() => {
    const els = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
    if (!els.length) return
    const update = () => {
      const line = window.innerHeight * 0.3
      let current = els[0].id
      for (const el of els) if (el.getBoundingClientRect().top <= line) current = el.id
      // Al final de la página las últimas secciones no llegan a la línea: marca la última
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = els[els.length - 1].id
      setActive(current)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [ids])

  return (
    <nav aria-label={label} className={className}>
      <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-[var(--ink-3)]">{label}</p>
      <ol className="mt-3 border-l border-[var(--rule)]">
        {items.map((it, i) => {
          const on = it.id === active
          return (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                aria-current={on ? "location" : undefined}
                className={`-ml-px flex items-baseline gap-2.5 border-l py-1.5 pl-4 text-[0.95rem] transition-colors ${
                  on
                    ? "border-[var(--ink)] font-semibold text-[var(--ink)]"
                    : "border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]"
                }`}
              >
                <span className="font-mono text-[0.625rem] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {it.label}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
