// Formación: Christian retomó la Maestría en Inteligencia Artificial de la UNI (2025 – 2027).
// Es una maestría de especialización (FIIS), por eso no se presenta como "MSc"/"Master of
// Science". Va primero en la lista, igual que en los CV de diciembre 2026. Idempotente.
// La sección "education" solo se toca si ya existe en la base (si no, la web usa
// static-data.json). Antes de cambiarla guarda una revisión, igual que el admin.
// Uso: DATABASE_URL=... node scripts/add-master-2026-12.mjs   (base de datos)
//      node scripts/add-master-2026-12.mjs --static          (lib/content/static-data.json)

const PLACE = "Universidad Nacional de Ingeniería, Peru"
const MASTER = {
  en: { degree: "Master in Artificial Intelligence (in progress)", place: PLACE, years: "2025 – 2027" },
  es: { degree: "Maestría en Inteligencia Artificial (en curso)", place: PLACE, years: "2025 – 2027" },
}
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
      if (i === 0 && JSON.stringify(items[0]) === JSON.stringify(want)) continue
      if (i >= 0) items.splice(i, 1)
      items.unshift({ ...want })
      done.push(`${loc}: ${want.degree} (${want.years})`)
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
