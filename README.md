# Portfolio — christianfonseca.dev

Sitio personal de Christian Fonseca, hecho con [Next.js](https://nextjs.org/) 15 (App Router), [React](https://react.dev/) 19 y [Tailwind CSS](https://tailwindcss.com/) 4: landing en inglés y español, blog, perfil académico, un asistente conversacional y un panel de administración para editar el contenido.

## Requisitos previos

- [Node.js](https://nodejs.org/) 18.18 o superior (el mínimo de Next.js 15).
- [pnpm](https://pnpm.io/): el repositorio usa `pnpm-lock.yaml`.

Si no tienes `pnpm`:

```bash
npm install -g pnpm
```

## Instalación

```bash
pnpm install
```

## Desarrollo

```bash
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000). Los cambios en `app/`, `components/` y `lib/` se recargan solos.

## Compilación para producción

```bash
pnpm build
pnpm start
```

`pnpm build` genera la versión optimizada en `.next/`; `pnpm start` la sirve.

## Verificación de tipos

```bash
pnpm typecheck
```

Corre `tsc --noEmit` sobre todo el proyecto.

## Tecnologías

- **Framework:** Next.js 15.5.25 (App Router), React 19.1.9
- **Estilos:** Tailwind CSS 4 + PostCSS
- **Componentes:** Radix UI (`@radix-ui/react-*`), Sonner, Vaul, Embla Carousel
- **Iconos:** Lucide React
- **Formularios y validación:** React Hook Form + Zod
- **Gráficos:** Recharts
- **Datos y servicios:** Postgres (cliente `postgres`), Resend para el correo de contacto (API REST) y Gemini para el asistente

## Arquitectura

- **Contenido:** cada bloque de la web es una fila de la tabla `sections` en Postgres, con sus datos en JSONB por idioma (`{ en, es }`). `lib/content/queries.ts` los lee con caché (`unstable_cache`, etiqueta `content`). Si una sección no existe en la base, o la base no responde, se usa `lib/content/static-data.json`, así que la web arranca aunque no haya base de datos.
- **Esquemas:** los tipos y validaciones de cada sección están en `lib/content/schemas.ts` (Zod) y los formularios del admin en `lib/content/specs.ts`. El esquema SQL está en `db/schema.sql`.
- **Idiomas:** `/` en inglés y `/es` en español; los textos fijos están en `lib/i18n/dictionaries.ts`.
- **Admin:** `app/admin` permite editar las secciones (con historial de revisiones), el blog, los usuarios, los ajustes del asistente y consultar la bitácora de cambios.
- **Asistente:** widget con una mascota animada (`components/assistant`) que responde con Gemini, con límites diarios configurables desde el admin.
- **Build sin base de datos:** las rutas que consultan Postgres son `force-dynamic`, de modo que `pnpm build` nunca depende de la base.

### Variables de entorno

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a Postgres (contenido, blog, admin) |
| `SESSION_SECRET` | Firma de las sesiones del admin y hash de las IPs de visitantes |
| `GEMINI_API_KEY` | Respuestas del asistente |
| `RESEND_API_KEY` | Envío del formulario de contacto |

Sin `DATABASE_URL` la web pública funciona con el contenido estático; el admin necesita la base.

## Perfil académico (`/research`)

`/research` y `/es/research` muestran publicaciones (con BibTeX, DOI y resumen), citas de Google Scholar, trayectoria, formación, proyectos de investigación, docencia y puesto actual.

- Las secciones académicas (`academic-profile`, `publications`, `citations`, `timeline`, `education`) se leen de `static-data.json` hasta que se guardan por primera vez desde **Perfil académico** en el admin; en ese momento se crean en la base.
- La docencia, los proyectos y el puesto actual salen de las mismas secciones que la landing.
- El diseño de la página se elige en el admin y se puede previsualizar con `?layout=`.
- Tiene paleta propia en tinta y papel (clase `.research` en `app/globals.css`) y favicon propio (`app/research/icon.svg`).

## Scripts de contenido

Todos leen `DATABASE_URL` y son idempotentes: se pueden correr varias veces.

- `scripts/seed.mjs`: contenido base y ajustes iniciales.
- `scripts/seed-*.mjs`: proyectos, blog y proyectos de investigación.
- `scripts/migrate-*.mjs`: cambios de esquema o de ajustes; se corren antes de desplegar la versión que los usa.
- `scripts/update-from-cv-*.mjs`: alinean la web con cada versión del CV. Guardan la versión anterior de cada sección en `section_revisions` antes de modificarla. Con `--static` aplican el mismo cambio a `lib/content/static-data.json`.

```bash
DATABASE_URL=... node scripts/update-from-cv-2026-12.mjs
node scripts/update-from-cv-2026-12.mjs --static
```
