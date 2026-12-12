// Añade a /research la auditoría de bkmr (diciembre 2026), idempotente:
//  - Proyectos de investigación: el proyecto de bkmr, tomado de research-data.mjs (se añade
//    si no hay uno con ese título; si ya existe, no se toca lo editado en el admin), y la
//    lista queda con lo más reciente primero.
//  - Trayectoria: el fix fusionado en bkmr 0.2.2.9000 con crédito en su NEWS (2026-12).
//  - Perfil académico: la línea de investigación de computación bayesiana y software estadístico, y la
//    bio con la auditoría de bkmr.
// Los manuscritos en revisión NO van a la sección de publicaciones (solo revisadas por pares).
// Antes de cambiar una sección guarda una revisión, igual que el admin.
// Uso: DATABASE_URL=... node scripts/add-bkmr-research-2026-12.mjs   (base de datos)
//      node scripts/add-bkmr-research-2026-12.mjs --static          (lib/content/static-data.json)
import { researchEn, researchEs } from "./research-data.mjs"

const PROJECT = {
  en: researchEn.find((p) => p.title === "Auditing Bayesian Software for Environmental Exposure Mixtures"),
  es: researchEs.find((p) => p.title === "Auditoría de software bayesiano para mezclas de exposiciones ambientales"),
}
if (!PROJECT.en || !PROJECT.es) throw new Error("falta el proyecto de bkmr en research-data.mjs")

// Orden de "Proyectos de investigación": bkmr, NeuroVision, BCI (UTEC, 2016) y robot minero (UNI, 2014)
const ORDER = [
  (t) => t === PROJECT.en.title || t === PROJECT.es.title,
  (t) => t.startsWith("NeuroVision"),
  // En prod el admin los renombró ("Post-Stroke Brain-Computer Interface", "… post-ACV"): por contenido
  (t) => /Brain-Computer Interface|Cerebro-Computadora/i.test(t),
  (t) => /Mining Robot|Robot Minero/i.test(t),
]
const projectRank = (title) => {
  const i = ORDER.findIndex((match) => match(title))
  return i < 0 ? ORDER.length : i
}

const TIMELINE = {
  date: "2026-12",
  en: "Sampler error I found in the R package **bkmr** fixed in its development version, with credit in the package NEWS.",
  es: "Corregido en la versión de desarrollo del paquete de R **bkmr** el error del muestreador que encontré, con crédito en su NEWS.",
}

// Bio: solo se cambia el texto exacto actual (si el admin lo editó, se respeta y se avisa)
const BIO = {
  en: [
    ["I work on machine learning for brain signals and medical images.",
      "I work on machine learning for brain signals and medical images, and on Bayesian computation."],
    ["I'm now building NeuroVision, a workspace",
      "I'm now auditing bkmr, the R package for Bayesian kernel machine regression of environmental exposure mixtures: I found a sampler error whose fix was merged with credit in the package. I'm also building NeuroVision, a workspace"],
  ],
  es: [
    ["Trabajo en aprendizaje automático para señales cerebrales e imágenes médicas.",
      "Trabajo en aprendizaje automático para señales cerebrales e imágenes médicas, y en computación bayesiana."],
    ["Hoy construyo NeuroVision, un entorno",
      "Hoy audito bkmr, el paquete de R de regresión bayesiana con máquinas de kernel para mezclas de exposiciones ambientales: encontré un error en su muestreador cuya corrección se fusionó con crédito en el paquete. También construyo NeuroVision, un entorno"],
  ],
}

const INTEREST = {
  en: "Bayesian computation & statistical software",
  es: "Computación bayesiana y software estadístico",
}
// Nombre del primer borrador (solo llegó a static-data.json): se reemplaza en su lugar
const INTEREST_OLD = {
  en: "Bayesian computation & auditing of statistical software",
  es: "Computación bayesiana y auditoría de software estadístico",
}

const PATCHES = {
  "research-projects"(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const d = data[loc]
      if (!d) continue
      d.items ??= []
      // Cualquiera de los dos títulos cuenta: el admin pudo copiar uno al otro idioma
      const mine = d.items.find((i) => i.title === PROJECT.en.title || i.title === PROJECT.es.title)
      if (!mine) {
        d.items.push(structuredClone(PROJECT[loc]))
        done.push(`${loc}: proyecto bkmr`)
      } else if (!mine.images?.length && PROJECT[loc].images.length) {
        // Figura del ejemplo del issue #43; si el admin ya subió imágenes, se respetan
        mine.images = [...PROJECT[loc].images]
        done.push(`${loc}: figura del proyecto bkmr`)
      }
      // Lo más reciente primero; un proyecto que no está en la lista conserva su orden relativo al final
      const before = d.items.map((i) => i.title).join("\n")
      d.items.sort((a, b) => projectRank(a.title) - projectRank(b.title))
      if (d.items.map((i) => i.title).join("\n") !== before) done.push(`${loc}: orden (lo más reciente primero)`)
    }
    return done
  },
  timeline(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const d = data[loc]
      if (!d) continue
      d.items ??= []
      if (d.items.some((i) => /\*\*bkmr\*\*/.test(i.text))) continue
      d.items.push({ date: TIMELINE.date, text: TIMELINE[loc] })
      done.push(`${loc}: hito bkmr`)
    }
    return done
  },
  "academic-profile"(data) {
    const done = []
    for (const loc of ["en", "es"]) {
      const d = data[loc]
      if (!d) continue
      d.interests ??= []
      const old = d.interests.indexOf(INTEREST_OLD[loc])
      if (old >= 0 && !d.interests.includes(INTEREST[loc])) {
        d.interests[old] = INTEREST[loc]
        done.push(`${loc}: línea de investigación renombrada`)
      } else if (!d.interests.includes(INTEREST[loc])) {
        d.interests.push(INTEREST[loc])
        done.push(`${loc}: línea de investigación`)
      }
      for (const [from, to] of BIO[loc]) {
        if (d.bio?.includes(to)) continue
        if (d.bio?.includes(from)) {
          d.bio = d.bio.replace(from, to)
          done.push(`${loc}: bio`)
        } else {
          console.warn(`  aviso ${loc}: la bio no tiene «${from.slice(0, 40)}…» (editada en el admin), no se toca`)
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
      await tx`insert into section_revisions (section_id, data, saved_by) values (${id}, ${tx.json(data)}, 'script:add-bkmr-research-2026-12')`
      await tx`update sections set data = ${tx.json(next)}, updated_at = now() where id = ${id}`
    })
    console.log(`${slug}: ${done.join("; ")} (revisión previa guardada)`)
  }
  await sql.end()
}
