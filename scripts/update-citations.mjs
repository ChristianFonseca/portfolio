// Citas e índices de Google Scholar: la sección "citations" (totales, índices h e i10, citas por
// año) y las citas de cada publicación de la sección "publications". Idempotente.
//
// Proceso completo en el README («Citas de Google Scholar»):
//   1. pnpm citations              revisa: lee el perfil público y muestra qué cambió frente a static-data.json
//   2. pnpm citations --static     escribe esos cambios en lib/content/static-data.json (commit, PR, deploy)
//   3. en el VPS, tras el merge:   pasa los números de static-data.json a la base, si las secciones existen ahí
//      DATABASE_URL=... node scripts/update-citations.mjs --db --from-static
//
// Si Scholar responde con un CAPTCHA no hay que saltárselo: abrir el perfil en el navegador, guardarlo
// (Ctrl+S, «solo HTML») y correr con --html <archivo>. Las publicaciones que están en Scholar pero no en
// la web solo se listan: se añaden a mano (las que están en revisión no van en Publicaciones).

import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)
const has = (name) => args.includes(name)
const opt = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

const STATIC = fileURLToPath(new URL("../lib/content/static-data.json", import.meta.url))
const METRICS = ["sinceYear", "citations", "citationsSince", "hIndex", "hIndexSince", "i10", "i10Since"]
const BLOCKED =
  "Scholar no devolvió el perfil (probablemente pidió un CAPTCHA). No lo saltes: abre el perfil en el " +
  "navegador, guárdalo con Ctrl+S («solo HTML») y vuelve a correr con --html <archivo>."

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" })
const text = (s) =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim()
const norm = (t) =>
  t
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
const count = (s) => String(Number((s ?? "").replace(/\D/g, "")) || 0)

// ---------- Lectura del perfil de Scholar ----------

// Las filas de la tabla van siempre en el mismo orden (Citas, índice h, índice i10), así que se lee
// por posición: sirve igual con la página en inglés que con la que guarda un navegador en español.
function parseProfile(html, fetched) {
  const table = html.match(/<table id="gsc_rsb_st">([\s\S]*?)<\/table>/)
  if (!table) throw new Error(BLOCKED)
  const sinceYear = table[1].match(/<th[^>]*>[^<]*?(\d{4})[^<]*<\/th>/)?.[1] ?? ""
  const rows = [...table[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
    .map((r) => [...r[1].matchAll(/<td class="gsc_rsb_std">([\s\S]*?)<\/td>/g)].map((c) => count(text(c[1]))))
    .filter((cells) => cells.length === 2)
  if (rows.length !== 3 || !sinceYear) throw new Error("No se reconoce la tabla de métricas de Scholar (¿cambió el HTML?)")
  const [[citations, citationsSince], [hIndex, hIndexSince], [i10, i10Since]] = rows

  // Gráfico por año: una etiqueta por año y una barra por año con citas. Los años sin citas no tienen
  // barra; el z-index de cada barra cuenta las posiciones desde la derecha (1 = el año más reciente).
  const body = html.slice(html.indexOf("<body"))
  const years = [...body.matchAll(/<span class="gsc_g_t"[^>]*>(\d{4})<\/span>/g)].map((m) => m[1])
  const perYear = years.map((year) => ({ year, count: "0" }))
  for (const m of body.matchAll(/<a[^>]*class="gsc_g_a"[^>]*z-index:(\d+)[^>]*>\s*<span class="gsc_g_al">(\d+)<\/span>/g)) {
    const i = years.length - Number(m[1])
    if (i < 0 || i >= years.length) throw new Error("Una barra del gráfico de Scholar no corresponde a ningún año")
    perYear[i].count = count(m[2])
  }
  const sum = perYear.reduce((a, y) => a + Number(y.count), 0)

  const pubs = [...body.matchAll(/<tr class="gsc_a_tr">([\s\S]*?)<\/tr>/g)].map((r) => ({
    title: text(r[1].match(/class="gsc_a_at"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? ""),
    year: text(r[1].match(/<span class="gsc_a_h[^"]*">([\s\S]*?)<\/span>/)?.[1] ?? ""),
    citations: count(text(r[1].match(/class="gsc_a_ac[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? "")),
  }))

  const notes = []
  const seen = new Map()
  for (const p of pubs) seen.set(norm(p.title), [...(seen.get(norm(p.title)) ?? []), p])
  for (const dups of seen.values())
    if (dups.length > 1)
      notes.push(`Scholar tiene ${dups.length} versiones de «${dups[0].title}» (${dups.map((d) => d.citations).join(" y ")} citas): se usa la de más citas; se pueden fusionar en Scholar`)
  if (sum !== Number(citations))
    notes.push(`el gráfico por año suma ${sum} y el total dice ${citations} (Scholar a veces cuenta citas sin año)`)
  return { fetched, sinceYear, citations, citationsSince, hIndex, hIndexSince, i10, i10Since, perYear, pubs, notes }
}

async function fetchProfile(url) {
  const u = new URL(url)
  u.searchParams.set("hl", "en")
  u.searchParams.set("cstart", "0")
  u.searchParams.set("pagesize", "100")
  const res = await fetch(u, {
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
    },
  })
  const html = await res.text()
  if (!res.ok || !html.includes('id="gsc_rsb_st"')) throw new Error(`${BLOCKED} (HTTP ${res.status})`)
  return html
}

// Los mismos datos, pero tomados de static-data.json (lo que ya se revisó y se fusionó)
function fromStatic(json) {
  const c = json.sections.find((s) => s.slug === "citations").data.en
  const p = json.sections.find((s) => s.slug === "publications").data.en.items
  const snap = { fetched: c.updated, perYear: c.perYear, notes: [] }
  for (const k of METRICS) snap[k] = c[k]
  snap.pubs = p.map((x) => ({ title: x.title, year: x.year, citations: x.citations || "0" }))
  return snap
}

// ---------- Cambios sobre los datos de cada sección ({ en, es }) ----------

function patchCitations(data, snap) {
  const changes = new Set()
  for (const d of Object.values(data)) {
    if (!d) continue
    for (const k of METRICS) {
      if ((d[k] ?? "") !== snap[k]) changes.add(`${k}: ${d[k] || "—"} → ${snap[k]}`)
      d[k] = snap[k]
    }
    // Se conservan los años que Scholar ya no muestra en el gráfico (los más antiguos)
    const years = new Map((d.perYear ?? []).map((y) => [y.year, y.count]))
    for (const { year, count: n } of snap.perYear) {
      if (years.get(year) !== n) changes.add(`citas en ${year}: ${years.get(year) ?? "—"} → ${n}`)
      years.set(year, n)
    }
    d.perYear = [...years].sort(([a], [b]) => a.localeCompare(b)).map(([year, n]) => ({ year, count: n }))
  }
  // La fecha solo se mueve si cambió algún número: si no, la de la última revisión sigue siendo cierta
  if (changes.size) {
    for (const d of Object.values(data)) {
      if (!d) continue
      if (d.updated !== snap.fetched) changes.add(`fecha de los datos: ${d.updated || "—"} → ${snap.fetched}`)
      d.updated = snap.fetched
    }
  }
  return [...changes]
}

function findPub(snap, title) {
  const t = norm(title)
  let hits = snap.pubs.filter((p) => norm(p.title) === t)
  if (!hits.length) hits = snap.pubs.filter((p) => Math.min(t.length, norm(p.title).length) >= 30 && (t.startsWith(norm(p.title)) || norm(p.title).startsWith(t)))
  return hits
}

function patchPublications(data, snap, missing) {
  const changes = new Set()
  for (const d of Object.values(data)) {
    for (const item of d?.items ?? []) {
      const hits = findPub(snap, item.title)
      if (!hits.length) {
        missing.add(item.key)
        continue
      }
      // Si Scholar tiene la misma publicación duplicada, vale la versión con más citas
      const n = Math.max(...hits.map((h) => Number(h.citations)))
      const value = n > 0 ? String(n) : ""
      if ((item.citations ?? "") !== value) changes.add(`${item.key}: ${item.citations || "—"} → ${value || "—"}`)
      item.citations = value
    }
  }
  return [...changes]
}

const PATCHES = { citations: patchCitations, publications: patchPublications }

// ---------- Ejecución ----------

const raw = readFileSync(STATIC, "utf8")
const json = JSON.parse(raw)
const missing = new Set()

let snap
if (has("--from-static")) {
  snap = fromStatic(json)
} else {
  const file = opt("--html")
  const url = json.sections.find((s) => s.slug === "citations").data.en.url
  if (!file && !url) throw new Error("La sección citations no tiene la URL del perfil de Scholar")
  const html = file ? readFileSync(file, "utf8") : await fetchProfile(url)
  snap = parseProfile(html, today())
  console.log(
    `Scholar (${snap.fetched}): ${snap.citations} citas (${snap.citationsSince} desde ${snap.sinceYear}), ` +
      `índice h ${snap.hIndex} (${snap.hIndexSince}), i10 ${snap.i10} (${snap.i10Since}), ${snap.pubs.length} publicaciones`,
  )
}

function report(slug, changes) {
  if (!changes.length) console.log(`${slug}: sin cambios`)
  else console.log(`${slug}:\n${changes.map((c) => `  ${c}`).join("\n")}`)
}

if (has("--db")) {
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
    const changes = patch(next, snap, missing)
    report(slug, changes)
    if (!changes.length) continue
    await sql.begin(async (tx) => {
      await tx`insert into section_revisions (section_id, data, saved_by) values (${id}, ${tx.json(data)}, 'script:update-citations')`
      await tx`update sections set data = ${tx.json(next)}, updated_at = now() where id = ${id}`
    })
    console.log(`  (guardado en la base; revisión previa en section_revisions)`)
  }
  await sql.end()
} else {
  let changed = 0
  for (const [slug, patch] of Object.entries(PATCHES)) {
    const section = json.sections.find((s) => s.slug === slug)
    const changes = patch(section.data, snap, missing)
    changed += changes.length
    report(slug, changes)
  }
  if (has("--static") && changed) {
    // Conserva el fin de línea del archivo (CRLF en este repo)
    let out = JSON.stringify(json, null, 2) + (raw.endsWith("\n") ? "\n" : "")
    if (raw.includes("\r\n")) out = out.replace(/\r?\n/g, "\r\n")
    writeFileSync(STATIC, out)
    console.log("→ escrito en lib/content/static-data.json")
  } else if (changed) {
    console.log("(solo revisión: con --static se escribe en lib/content/static-data.json)")
  }
}

if (missing.size) console.log(`En la web pero sin pareja en Scholar (no se tocan): ${[...missing].join(", ")}`)
if (!has("--from-static")) {
  const site = json.sections.find((s) => s.slug === "publications").data.en.items
  const extra = snap.pubs.filter((p) => !site.some((item) => findPub({ pubs: [p] }, item.title).length))
  if (extra.length) {
    console.log("En Scholar pero no en la web (revisar a mano; pueden ser duplicados de Scholar):")
    for (const p of extra) console.log(`  ${p.year || "s/a"} · ${p.citations} citas · ${p.title}`)
  }
}
for (const n of snap.notes) console.log(`Aviso: ${n}`)
