// Alinea la web con los CV estandarizados de diciembre 2026 (cv/*/202612), idempotente.
//  - Experiencia: Entel desde octubre de 2025; Baufest terminó en octubre de 2025.
//  - Docencia: BPC terminó en junio de 2026 (20+ especializaciones, 200+ profesionales);
//    DMC terminó en marzo de 2026.
//  - Perfil académico: la maestría en IA está suspendida (fuera del puesto, la bio, la
//    trayectoria y la formación) y el enlace al CV apunta al CV de research.
// Las secciones académicas solo se tocan si ya existen en la base (si no, la web usa
// static-data.json). Antes de cambiar una sección guarda una revisión, igual que el admin.
// Uso: DATABASE_URL=... node scripts/update-from-cv-2026-12.mjs   (base de datos)
//      node scripts/update-from-cv-2026-12.mjs --static          (lib/content/static-data.json)

const PERIODS = {
  experience: {
    Entel: { en: "October 2025 - Present", es: "Octubre 2025 - Presente", current: true },
    Baufest: { en: "May 2025 - October 2025", es: "Mayo 2025 - Octubre 2025", current: false },
  },
  teaching: {
    "BPC Business School": { en: "November 2020 - June 2026", es: "Noviembre 2020 - Junio 2026", current: false },
    "Data Mining Consulting (DMC)": { en: "October 2021 - March 2026", es: "Octubre 2021 - Marzo 2026", current: false },
  },
}

// Cifras de BPC confirmadas: solo se reemplaza el texto viejo exacto (si el admin lo editó, se respeta)
const BPC_BULLETS = {
  en: [
    ["Directed and taught over 10 Advanced Analytics Specialization programs, developing all course materials.",
      "Directed and taught 20+ specialization programs in advanced analytics and AI, developing all course materials."],
    ["Successfully trained more than 100 professionals from diverse industries in data analytics and Big Data concepts.",
      "Trained 200+ professionals from diverse industries in data analytics, Big Data, and AI."],
  ],
  es: [
    ["Dirigí e impartí más de 10 programas de Especialización en Analítica Avanzada, desarrollando todos los materiales de los cursos.",
      "Dirigí e impartí más de 20 programas de especialización en analítica avanzada e IA, desarrollando todos los materiales de los cursos."],
    ["Capacité con éxito a más de 100 profesionales de diversas industrias en analítica de datos y conceptos de Big Data.",
      "Capacité a más de 200 profesionales de diversas industrias en analítica de datos, Big Data e IA."],
  ],
}

// Solo la versión vieja (2024 – 2026, "MSc"): la maestría retomada (2025 – 2027) la agrega
// scripts/add-master-2026-12.mjs y este script no debe quitarla si se vuelve a correr.
const MSC = /MSc in Artificial Intelligence|Maestría en Inteligencia Artificial(?! \(en curso\))/
const PROFILE = {
  en: { position: "Independent researcher", bio: [" I'm now pursuing an MSc in Artificial Intelligence at Universidad Nacional de Ingeniería and building", " I'm now building"] },
  es: { position: "Investigador independiente", bio: [" Hoy curso la Maestría en Inteligencia Artificial en la Universidad Nacional de Ingeniería y construyo", " Hoy construyo"] },
}

function fixPeriods(table) {
  return (data) => {
    const done = []
    for (const loc of ["en", "es"]) {
      for (const item of data[loc]?.items ?? []) {
        const key = Object.keys(table).find((k) => item.org === k || item.org?.startsWith(k))
        if (!key) continue
        const want = table[key]
        if (item.period !== want[loc] || item.current !== want.current) {
          item.period = want[loc]
          item.current = want.current
          done.push(`${loc}: ${key} → ${want[loc]}`)
        }
        if (key === "BPC Business School") {
          for (const [from, to] of BPC_BULLETS[loc]) {
            const i = item.bullets?.indexOf(from) ?? -1
            if (i >= 0) {
              item.bullets[i] = to
              done.push(`${loc}: BPC cifras`)
            }
          }
        }
      }
    }
    return done
  }
}

const PATCHES = {
  experience: fixPeriods(PERIODS.experience),
  teaching: fixPeriods(PERIODS.teaching),
  "academic-profile"(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const d = data[loc]
      if (!d) continue
      if (MSC.test(d.position ?? "")) {
        d.position = PROFILE[loc].position
        d.affiliation = ""
        done.push(`${loc}: puesto`)
      }
      const [from, to] = PROFILE[loc].bio
      if (d.bio?.includes(from)) {
        d.bio = d.bio.replace(from, to)
        done.push(`${loc}: bio`)
      }
      for (const link of d.links ?? []) {
        if (link.label === "CV" && link.url === "/cv.pdf") {
          link.url = "/cv-research.pdf"
          done.push(`${loc}: enlace al CV de research`)
        }
      }
    }
    return done
  },
  timeline(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const items = data[loc]?.items
      if (!items) continue
      const keep = items.filter((i) => !MSC.test(i.text))
      if (keep.length !== items.length) {
        data[loc].items = keep
        done.push(`${loc}: sin la maestría`)
      }
    }
    return done
  },
  education(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const items = data[loc]?.items
      if (!items) continue
      const keep = items.filter((i) => !MSC.test(i.degree))
      if (keep.length !== items.length) {
        data[loc].items = keep
        done.push(`${loc}: sin la maestría`)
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
  writeFileSync(file, JSON.stringify(json, null, 2) + (raw.endsWith("\n") ? "\n" : ""))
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
      await tx`insert into section_revisions (section_id, data, saved_by) values (${id}, ${tx.json(data)}, 'script:update-from-cv-2026-12')`
      await tx`update sections set data = ${tx.json(next)}, updated_at = now() where id = ${id}`
    })
    console.log(`${slug}: ${done.join("; ")} (revisión previa guardada)`)
  }
  await sql.end()
}
