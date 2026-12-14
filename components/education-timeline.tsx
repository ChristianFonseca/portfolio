import { Badge } from "@/components/ui/badge"
import type { EducationData, SectionEntry } from "@/lib/content/schemas"

// Formación con el mismo aspecto que la línea de tiempo de Experiencia, pero sin
// acordeón: cada estudio es una fila (título, institución y años). El que está en
// curso se marca como el puesto actual: punto relleno con brillo y badge relleno.
const IN_PROGRESS = /\((?:in progress|en curso)\)/i

export function EducationTimeline({ section }: { section: SectionEntry<EducationData> }) {
  const items = section.data.items
  return (
    <section id="education" className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12 floating-element bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          {section.title}
        </h2>

        <ol className="relative space-y-3 before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-px before:bg-gradient-to-b before:from-primary/60 before:via-border before:to-transparent xl:before:-left-[21px]">
          {items.map((item, i) => {
            const current = IN_PROGRESS.test(item.degree)
            return (
              <li key={`${item.degree}-${i}`} className="relative pl-9 xl:pl-0">
                <span
                  aria-hidden
                  className={`absolute left-[5px] top-6 h-[13px] w-[13px] rounded-full border-2 xl:-left-[27px] ${
                    current
                      ? "border-primary bg-primary shadow-[0_0_12px_rgba(168,85,247,0.8)]"
                      : "border-primary/50 bg-background"
                  }`}
                />
                <div className="flex items-center gap-4 rounded-2xl border-2 border-border bg-card px-5 py-4 transition-colors hover:border-primary/20 md:px-6">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-primary md:text-lg">{item.degree}</h3>
                    {item.place && <p className="text-sm font-medium text-foreground md:text-base">{item.place}</p>}
                    {item.years && <p className="mt-1 text-xs font-medium text-primary/80 sm:hidden">{item.years}</p>}
                  </div>
                  {item.years && (
                    <div className="hidden shrink-0 text-right sm:block">
                      {current ? (
                        <Badge className="bg-primary text-primary-foreground">{item.years}</Badge>
                      ) : (
                        <Badge variant="outline" className="border-primary/60 text-primary">
                          {item.years}
                        </Badge>
                      )}
                    </div>
                  )}
                  {/* Hueco del chevron de Experiencia: las fechas quedan en la misma columna */}
                  <span aria-hidden className="h-5 w-5 shrink-0" />
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
