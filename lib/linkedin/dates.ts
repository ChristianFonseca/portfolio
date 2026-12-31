// Fechas que conviene tener en cuenta al programar. Se calculan para cualquier año.
// "feriado" = mucha gente no trabaja (poco alcance); "tema" = da pie a un post, solo si
// hay algo propio que decir.

export interface Occasion {
  date: string // YYYY-MM-DD
  name: string
  kind: "feriado" | "tema"
  where?: string
}

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)

// Domingo de Pascua (algoritmo gregoriano anónimo)
function easter(y: number): Date {
  const a = y % 19
  const b = Math.floor(y / 100)
  const c = y % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const g = Math.floor((8 * b + 13) / 25)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1))
}

// n-ésimo día de la semana del mes (0 = domingo; n = -1 → el último)
function nth(y: number, m: number, weekday: number, n: number): string {
  if (n > 0) {
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
    return iso(y, m, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7)
  }
  const last = new Date(Date.UTC(y, m, 0))
  return iso(y, m, last.getUTCDate() - ((last.getUTCDay() - weekday + 7) % 7))
}

const PERU: [number, number, string][] = [
  [1, 1, "Año Nuevo"],
  [5, 1, "Día del Trabajo"],
  [6, 7, "Batalla de Arica y Día de la Bandera"],
  [6, 29, "San Pedro y San Pablo"],
  [7, 23, "Día de la Fuerza Aérea"],
  [7, 28, "Fiestas Patrias"],
  [7, 29, "Fiestas Patrias"],
  [8, 6, "Batalla de Junín"],
  [8, 30, "Santa Rosa de Lima"],
  [10, 8, "Combate de Angamos"],
  [11, 1, "Todos los Santos"],
  [12, 8, "Inmaculada Concepción"],
  [12, 9, "Batalla de Ayacucho"],
  [12, 25, "Navidad"],
]

const THEMES: [number, number, string][] = [
  [1, 28, "Día de la Protección de Datos"],
  [2, 11, "Día de la Mujer y la Niña en la Ciencia"],
  [3, 8, "Día Internacional de la Mujer"],
  [3, 14, "Día de Pi y de las Matemáticas"],
  [3, 31, "Día Mundial del Backup"],
  [4, 7, "Día Mundial de la Salud"],
  [6, 5, "Día Mundial del Medio Ambiente"],
  [7, 22, "Día Mundial del Cerebro"],
  [8, 26, "Día Internacional del Perro"],
  [9, 12, "Día del Programador (año bisiesto)"],
  [9, 13, "Día del Programador"],
  [10, 4, "Día Mundial de los Animales"],
  [10, 29, "Día Mundial del Ictus"],
  [11, 10, "Día Mundial de la Ciencia"],
  [11, 30, "Día de la Seguridad Informática"],
]

export function occasionsForYear(y: number): Occasion[] {
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  const shift = (days: number) => new Date(easter(y).getTime() + days * 86_400_000).toISOString().slice(0, 10)
  const list: Occasion[] = [
    ...PERU.map(([m, d, name]) => ({ date: iso(y, m, d), name, kind: "feriado" as const, where: "Perú" })),
    { date: shift(-3), name: "Jueves Santo", kind: "feriado", where: "Perú" },
    { date: shift(-2), name: "Viernes Santo", kind: "feriado", where: "Perú" },
    { date: iso(y, 7, 4), name: "Independencia de EE. UU.", kind: "feriado", where: "EE. UU." },
    { date: nth(y, 5, 1, -1), name: "Memorial Day", kind: "feriado", where: "EE. UU." },
    { date: nth(y, 9, 1, 1), name: "Labor Day", kind: "feriado", where: "EE. UU." },
    { date: nth(y, 11, 4, 4), name: "Thanksgiving", kind: "feriado", where: "EE. UU." },
    ...THEMES.filter(([, , name]) =>
      name.startsWith("Día del Programador") ? name.includes("bisiesto") === leap : true,
    ).map(([m, d, name]) => ({
      date: iso(y, m, d),
      name: name.replace(" (año bisiesto)", ""),
      kind: "tema" as const,
    })),
    { date: nth(y, 4, 6, -1), name: "Día Mundial del Veterinario", kind: "tema" },
    { date: nth(y, 10, 2, 2), name: "Día de Ada Lovelace", kind: "tema" },
  ]
  return list.sort((a, b) => a.date.localeCompare(b.date))
}

export function occasionsOn(date: string): Occasion[] {
  const y = Number(date.slice(0, 4))
  return Number.isInteger(y) && y > 1900 ? occasionsForYear(y).filter((o) => o.date === date) : []
}

/** Hoy en Lima, YYYY-MM-DD */
export const todayLima = () => new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10)

export const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

export const longDate = (day: string) =>
  new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))
