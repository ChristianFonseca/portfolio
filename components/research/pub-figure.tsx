import type { Publication } from "@/lib/content/schemas"
import type { Locale } from "@/lib/i18n/dictionaries"

// Miniatura de cada publicación (a la izquierda, como en la página de Jon Barron).
// La figura se sube en el admin; sin figura se puede pedir un esquema dibujado del
// concepto ("erp" o "montage"), marcado como tal para que no se lea como un resultado.
// Sin nada, el marco muestra la sigla y el año.

const SCHEMATIC: Record<Locale, string> = { en: "schematic", es: "esquema" }

export function PubFigure({
  pub,
  locale,
  aspect = "4/3",
}: {
  pub: Publication
  locale: Locale
  aspect?: "4/3" | "16/9"
}) {
  const frame = `relative ${aspect === "16/9" ? "aspect-video" : "aspect-[4/3]"} w-full self-start overflow-hidden rounded-sm border border-[var(--rule)] bg-[var(--wash)]`
  if (pub.image) {
    return (
      <div className={frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pub.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover grayscale transition duration-500 group-hover:grayscale-0 motion-reduce:transition-none"
        />
      </div>
    )
  }
  if (pub.schematic === "erp" || pub.schematic === "montage") {
    return (
      <div className={`${frame} text-[var(--ink)]`}>
        <svg viewBox="0 0 160 120" className={`h-full w-full ${aspect === "16/9" ? "p-[4%]" : ""}`} aria-hidden>
          {pub.schematic === "erp" ? <Erp /> : <Montage />}
          <text x="154" y="114" textAnchor="end" className="fill-[var(--ink-3)] font-mono" fontSize="7">
            {SCHEMATIC[locale]}
          </text>
        </svg>
      </div>
    )
  }
  return (
    <div className={`${frame} flex items-center justify-center`} aria-hidden>
      <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[var(--ink-3)]">
        {[pub.short, pub.year].filter(Boolean).join(" ")}
      </span>
    </div>
  )
}

// Respuesta evocada: el estímulo buscado (línea continua) muestra el pico positivo hacia
// los 300 ms; el resto (discontinua) no
function Erp() {
  return (
    <g fill="none" stroke="currentColor">
      <line x1="18" y1="78" x2="150" y2="78" strokeWidth="0.6" opacity="0.5" />
      <line x1="18" y1="18" x2="18" y2="96" strokeWidth="0.6" opacity="0.5" />
      <path
        d="M18 78 C 30 78, 36 84, 44 86 S 58 74, 66 70 S 78 30, 86 28 S 98 54, 106 66 S 124 82, 150 78"
        strokeWidth="1.6"
      />
      <path d="M18 78 C 34 76, 44 82, 56 80 S 80 74, 96 78 S 128 82, 150 77" strokeWidth="1" strokeDasharray="3 2.5" opacity="0.7" />
      <line x1="86" y1="22" x2="86" y2="78" strokeWidth="0.5" strokeDasharray="1.5 1.5" opacity="0.6" />
      <text x="86" y="17" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontStyle="italic">
        P300
      </text>
      <g fill="currentColor" stroke="none" fontSize="6.5" opacity="0.65" className="font-mono">
        <text x="18" y="106" textAnchor="middle">0</text>
        <text x="86" y="106" textAnchor="middle">300</text>
        <text x="150" y="106" textAnchor="middle">600 ms</text>
      </g>
    </g>
  )
}

// Montaje 10-20 visto desde arriba; los electrodos rellenos son los que elige el filtro
const ELECTRODES: [number, number, boolean][] = [
  [80, 26, false], // Fpz
  [62, 38, false], // F3
  [80, 36, true], // Fz
  [98, 38, false], // F4
  [50, 58, false], // C3
  [80, 58, true], // Cz
  [110, 58, false], // C4
  [58, 78, true], // P3
  [80, 80, true], // Pz
  [102, 78, true], // P4
  [64, 94, true], // PO7
  [80, 96, true], // Oz
  [96, 94, true], // PO8
  [36, 58, false], // T7
  [124, 58, false], // T8
]

function Montage() {
  return (
    <g stroke="currentColor">
      <ellipse cx="80" cy="61" rx="50" ry="45" fill="none" strokeWidth="1" />
      <path d="M74 17 L80 9 L86 17" fill="none" strokeWidth="1" />
      <ellipse cx="28" cy="61" rx="3" ry="8" fill="none" strokeWidth="0.8" />
      <ellipse cx="132" cy="61" rx="3" ry="8" fill="none" strokeWidth="0.8" />
      {ELECTRODES.map(([x, y, on]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4.2" strokeWidth="0.9" fill={on ? "currentColor" : "var(--paper)"} />
      ))}
    </g>
  )
}
