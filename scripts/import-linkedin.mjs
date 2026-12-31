// Carga borradores de LinkedIn desde un JSON. Siempre entran como borrador: programarlos
// es decisión del admin. Reimportar no duplica ni pisa lo que ya se editó.
// Uso: DATABASE_URL=... node scripts/import-linkedin.mjs linkedin-drafts/<archivo>.json
// linkedin-drafts/ está fuera de git: el repo es público y los borradores no.
import { readFileSync } from "node:fs"
import postgres from "postgres"

const file = process.argv[2]
const { DATABASE_URL } = process.env
if (!DATABASE_URL || !file) {
  console.error("Uso: DATABASE_URL=... node scripts/import-linkedin.mjs <archivo.json>")
  process.exit(1)
}
const drafts = JSON.parse(readFileSync(file, "utf8"))
const sql = postgres(DATABASE_URL, { max: 1, connect_timeout: 10 })
for (const d of drafts) {
  const r = await sql`
    insert into linkedin_posts (import_key, idea_key, lang, topic, title, body, images, notes, scheduled_at)
    values (${d.key}, ${d.idea ?? ""}, ${d.lang}, ${d.topic}, ${d.title}, ${d.body}, ${sql.json(d.images ?? [])},
            ${d.notes ?? ""}, ${d.when ? `${d.when}:00-05:00` : null})
    on conflict (import_key) do nothing returning id
  `
  console.log(`${d.key}: ${r.length ? "creado" : "ya existía, sin cambios"}`)
}
await sql.end()
