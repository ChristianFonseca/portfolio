// Formación: Christian retomó la Maestría en Inteligencia Artificial de la UNI (2025 – 2027).
// Es una maestría de especialización (FIIS), por eso no se presenta como "MSc"/"Master of
// Science". Va primero en la lista, igual que en los CV de diciembre 2026. Idempotente.
// Detalle y cursos (2026-12-14): solo "Thesis: <título>", sin estado (lo pidió Christian).
// Tesis de maestría: título de trabajo del plan (sesión del tema 34), sin la base de datos ni
// el año; no hay título oficial en inglés. Tesis del título profesional: la de su repositorio
// NMPC. Cursos de la maestría: los de la sesión 34; cursos del bachiller: los que dio Christian.
// La sección "education" solo se toca si ya existe en la base (si no, la web usa
// static-data.json). Antes de cambiarla guarda una revisión, igual que el admin.
// Uso: DATABASE_URL=... node scripts/add-master-2026-12.mjs   (base de datos)
//      node scripts/add-master-2026-12.mjs --static          (lib/content/static-data.json)

const PLACE = "Universidad Nacional de Ingeniería, Peru"
const YEARS = "2025 – 2027"
const MASTER = {
  en: {
    degree: "Master in Artificial Intelligence (in progress)",
    place: PLACE,
    years: YEARS,
    current: true,
    details: ["Thesis: Tiny recursive neural networks with adaptive halting for efficient biosignal classification on low-cost microcontrollers"],
    courses: [
      "Machine Learning",
      "Neural Networks and Deep Learning",
      "Reinforcement Learning",
      "Computer Vision",
      "Natural Language Processing",
      "Embedded and Real-Time Systems",
      "Big Data",
    ],
  },
  es: {
    degree: "Maestría en Inteligencia Artificial (en curso)",
    place: PLACE,
    years: YEARS,
    current: true,
    details: ["Tesis: Redes recursivas diminutas con parada adaptativa para la clasificación eficiente de bioseñales en microcontroladores de bajo costo"],
    courses: [
      "Machine Learning",
      "Redes Neuronales y Aprendizaje Profundo",
      "Aprendizaje por Refuerzo",
      "Visión por Computador",
      "Procesamiento del Lenguaje Natural",
      "Sistemas Embebidos y en Tiempo Real",
      "Big Data",
    ],
  },
}
// Bachiller: tesis del título profesional (Ingeniero Mecatrónico) y cursos relevantes
const BACHELOR = /Mechatronics|Mecatrónica/
const BACHELOR_EXTRA = {
  en: {
    details: ["Thesis: Effect of online payload estimation on the slip constraint of a mobile manipulator with predictive control"],
    courses: [
      "Autonomous Robots",
      "Digital Control",
      "Advanced Control",
      "Artificial Intelligence",
      "Signal Processing",
      "Image Processing",
      "Embedded Systems",
      "Real-Time Systems",
    ],
  },
  es: {
    details: ["Tesis: Efecto de la estimación de carga en línea en la restricción de deslizamiento de un manipulador móvil con control predictivo"],
    courses: [
      "Robots Autónomos",
      "Control Digital",
      "Control Avanzado",
      "Inteligencia Artificial",
      "Procesamiento de Señales",
      "Procesamiento de Imágenes",
      "Sistemas Embebidos",
      "Sistemas en Tiempo Real",
    ],
  },
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Cualquier versión anterior de la maestría (la de 2024 – 2026 decía "MSc")
const ANY_MASTER = /MSc in Artificial Intelligence|Master(?:'s)? (?:of Science )?in Artificial Intelligence|Maestría en Inteligencia Artificial/

const PATCHES = {
  education(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const items = data[loc]?.items
      if (!items) continue
      const want = MASTER[loc]
      const i = items.findIndex((it) => ANY_MASTER.test(it.degree ?? ""))
      if (!(i === 0 && same(items[0], want))) {
        if (i >= 0) items.splice(i, 1)
        items.unshift(structuredClone(want))
        done.push(`${loc}: ${want.degree} (${want.years}), con tesis y cursos`)
      }
      // Todos los estudios con los campos nuevos (el editor del admin y la web los esperan)
      for (const it of items) {
        const before = JSON.stringify(it)
        it.current ??= false
        it.details ??= []
        it.courses ??= []
        const extra = BACHELOR_EXTRA[loc]
        if (BACHELOR.test(it.degree ?? "") && !(same(it.details, extra.details) && same(it.courses, extra.courses))) {
          it.details = [...extra.details]
          it.courses = [...extra.courses]
          done.push(`${loc}: tesis y cursos en «${it.degree}»`)
        } else if (JSON.stringify(it) !== before && !ANY_MASTER.test(it.degree ?? "")) {
          done.push(`${loc}: campos nuevos en «${it.degree}»`)
        }
      }
    }
    return done
  },
}

if (process.argv.includes("--static")) {
  const { readFileSync, writeFileSync } = await import("node:fs")
  const { fileURLToPath } = await import("node:url")
  const file = fileURLToPath(new URL("../lib/content/static-data.json", import.meta.url))
  const raw = readFileSync(file, "utf8")
  const json = JSON.parse(raw)
  for (const [slug, patch] of Object.entries(PATCHES)) {
    const section = json.sections.find((s) => s.slug === slug)
    const done = section ? patch(section.data) : []
    console.log(`${slug}: ${done.length ? done.join("; ") : "sin cambios"}`)
  }
  // Conserva el fin de línea del archivo (CRLF en este repo)
  let out = JSON.stringify(json, null, 2) + (raw.endsWith("\n") ? "\n" : "")
  if (raw.includes("\r\n")) out = out.replace(/\r?\n/g, "\r\n")
  writeFileSync(file, out)
} else {
  const { default: postgres } = await import("postgres")
  const { DATABASE_URL } = process.env
  if (!DATABASE_URL) {
    console.error("Falta DATABASE_URL")
    process.exit(1)
  }
  const sql = postgres(DATABASE_URL, { max: 1, connect_timeout: 10 })
  for (const [slug, patch] of Object.entries(PATCHES)) {
    const rows = await sql`select id, data from sections where slug = ${slug}`
    if (!rows.length) {
      console.log(`${slug}: no existe en la base (la web usa static-data.json), se omite`)
      continue
    }
    const { id, data } = rows[0]
    const next = structuredClone(data)
    const done = patch(next)
    if (!done.length) {
      console.log(`${slug}: sin cambios`)
      continue
    }
    await sql.begin(async (tx) => {
      await tx`insert into section_revisions (section_id, data, saved_by) values (${id}, ${tx.json(data)}, 'script:add-master-2026-12')`
      await tx`update sections set data = ${tx.json(next)}, updated_at = now() where id = ${id}`
    })
    console.log(`${slug}: ${done.join("; ")} (revisión previa guardada)`)
  }
  await sql.end()
}
