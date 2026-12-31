// Crea la tabla linkedin_posts (idempotente y compatible con el código anterior).
// Uso: DATABASE_URL=... node scripts/migrate-linkedin.mjs
import postgres from "postgres"

const { DATABASE_URL } = process.env
if (!DATABASE_URL) {
  console.error("Falta DATABASE_URL")
  process.exit(1)
}
const sql = postgres(DATABASE_URL, { max: 1, connect_timeout: 10, onnotice: () => {} })

await sql`
  CREATE TABLE IF NOT EXISTS linkedin_posts (
    id            bigserial PRIMARY KEY,
    lang          text NOT NULL DEFAULT 'es' CHECK (lang IN ('en', 'es')),
    topic         text NOT NULL DEFAULT 'oficio',
    idea_key      text NOT NULL DEFAULT '',
    title         text NOT NULL DEFAULT '',
    body          text NOT NULL DEFAULT '',
    images        jsonb NOT NULL DEFAULT '[]'::jsonb,
    notes         text NOT NULL DEFAULT '',
    status        text NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'scheduled', 'publishing', 'published', 'failed')),
    scheduled_at  timestamptz,
    claimed_at    timestamptz,
    published_at  timestamptz,
    linkedin_urn  text NOT NULL DEFAULT '',
    error         text NOT NULL DEFAULT '',
    import_key    text UNIQUE,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
  )
`
await sql`ALTER TABLE linkedin_posts ADD COLUMN IF NOT EXISTS idea_key text NOT NULL DEFAULT ''`
await sql`CREATE INDEX IF NOT EXISTS linkedin_posts_due_idx ON linkedin_posts (scheduled_at) WHERE status = 'scheduled'`
await sql.end()
console.log("tabla linkedin_posts: OK")
