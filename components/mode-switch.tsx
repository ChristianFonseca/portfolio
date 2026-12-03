import Link from "next/link"
import type { Locale } from "@/lib/i18n/dictionaries"

// Interruptor entre las dos vistas del portafolio: la de ingeniería (la landing) y la
// académica (/research). Son dos enlaces, no un estado: cada vista tiene su URL.
const LABELS: Record<Locale, { aria: string; engineering: string; research: string }> = {
  en: { aria: "Portfolio view", engineering: "Engineering", research: "Research" },
  es: { aria: "Vista del portafolio", engineering: "Ingeniería", research: "Investigación" },
}

export function ModeSwitch({
  locale,
  active,
  variant = "brand",
  className = "",
}: {
  locale: Locale
  active: "engineering" | "research"
  variant?: "brand" | "mono"
  className?: string
}) {
  const t = LABELS[locale]
  const items = [
    { key: "engineering" as const, label: t.engineering, href: locale === "es" ? "/es" : "/" },
    { key: "research" as const, label: t.research, href: locale === "es" ? "/es/research" : "/research" },
  ]
  const shell =
    variant === "brand"
      ? "border-primary/30 bg-background/50 backdrop-blur-sm"
      : "border-[var(--rule)] bg-[var(--paper)]"
  const on = variant === "brand" ? "bg-primary text-primary-foreground shadow-sm" : "bg-[var(--ink)] text-[var(--paper)]"
  const off =
    variant === "brand"
      ? "text-muted-foreground hover:text-primary"
      : "text-[var(--ink-3)] hover:text-[var(--ink)]"

  return (
    <nav aria-label={t.aria} className={`inline-flex items-center rounded-full border p-0.5 ${shell} ${className}`}>
      {items.map((item) => {
        const current = item.key === active
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={current ? "page" : undefined}
            data-track={`mode:${item.key}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current ${
              current ? on : off
            }`}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
