import type { ReactNode } from "react"
import Link from "next/link"
import { Languages } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { ModeSwitch } from "@/components/mode-switch"
import { PubFigure } from "@/components/research/pub-figure"
import { PubActions } from "@/components/research/pub-actions"
import { SectionNav } from "@/components/research/section-nav"
import { sourceSerif } from "@/components/research/fonts"
import type { LandingContent, Publication, ResearchData } from "@/lib/content/schemas"
import type { Locale } from "@/lib/i18n/dictionaries"
import type { ResearchLayout } from "@/lib/research/layout"

// Perfil académico, monocromo y en serif. Toma de la página de Jon Barron la fila de cada
// publicación (figura + autores + una línea de qué aporta) y de al-folio la etiqueta del
// congreso, la línea de tiempo y los desplegables de resumen y BibTeX.
//
// Todo el contenido sale del admin: las secciones del perfil académico (perfil,
// publicaciones, citas, trayectoria, formación) y, de la landing, los proyectos de
// investigación, la docencia, los puestos actuales y la foto.
//
// Mismo contenido en cuatro distribuciones; la que se ve se elige en el admin
// (lib/research/layout.ts):
//   columna     una columna de lectura
//   lateral     ficha fija a la izquierda y contenido ancho a la derecha
//   panoramica  ancho completo, en rejillas: menos apilado
//   completa    tres paneles a pantalla completa; los laterales quedan quietos y el centro se desplaza

const UI = {
  en: {
    switchTo: "ES",
    switchLabel: "Ver en español",
    nav: { publications: "Publications", projects: "Projects", timeline: "Timeline", teaching: "Teaching" },
    onThisPage: "On this page",
    metrics: "Citations",
    citations: "citations",
    hIndex: "h-index",
    i10: "i10-index",
    pubs: "publications",
    since: (y: string) => `since ${y}`,
    perYear: "Citations per year",
    source: "Google Scholar",
    updated: "updated",
    interests: "Research interests",
    timeline: "Timeline",
    recent: "Recent",
    fullTimeline: "Full timeline",
    publications: "Publications",
    mostCited: "Most cited",
    featured: "Featured",
    kinds: { conference: "", journal: "Journal", chapter: "Book chapter", preprint: "Preprint", thesis: "Thesis" },
    abstract: "Abstract",
    bibtex: "BibTeX",
    copy: "Copy",
    copied: "Copied",
    cites: (n: number) => `${n} citation${n === 1 ? "" : "s"}`,
    projects: "Research projects",
    present: "Present",
    highlights: "Highlights",
    related: "Publications",
    noPubs: "In progress",
    education: "Education",
    teaching: "Teaching",
    industry: "Industry",
    industryText: "Alongside research I take machine learning and LLM systems to production.",
    seeEngineering: "See the engineering portfolio",
    footer: (d: string) => `Citation counts and metrics from Google Scholar, updated ${d}.`,
  },
  es: {
    switchTo: "EN",
    switchLabel: "View in English",
    nav: { publications: "Publicaciones", projects: "Proyectos", timeline: "Trayectoria", teaching: "Docencia" },
    onThisPage: "En esta página",
    metrics: "Citas",
    citations: "citas",
    hIndex: "índice h",
    i10: "índice i10",
    pubs: "publicaciones",
    since: (y: string) => `desde ${y}`,
    perYear: "Citas por año",
    source: "Google Scholar",
    updated: "actualizado el",
    interests: "Líneas de investigación",
    timeline: "Trayectoria",
    recent: "Reciente",
    fullTimeline: "Trayectoria completa",
    publications: "Publicaciones",
    mostCited: "Más citado",
    featured: "Destacado",
    kinds: { conference: "", journal: "Revista", chapter: "Capítulo de libro", preprint: "Preprint", thesis: "Tesis" },
    abstract: "Resumen (inglés)",
    bibtex: "BibTeX",
    copy: "Copiar",
    copied: "Copiado",
    cites: (n: number) => `${n} cita${n === 1 ? "" : "s"}`,
    projects: "Proyectos de investigación",
    present: "Presente",
    highlights: "Logros",
    related: "Publicaciones",
    noPubs: "En curso",
    education: "Formación",
    teaching: "Docencia",
    industry: "Industria",
    industryText: "En paralelo a la investigación, llevo sistemas de machine learning y LLMs a producción.",
    seeEngineering: "Ver el portafolio de ingeniería",
    footer: (d: string) => `Citas y métricas de Google Scholar, actualizadas el ${d}.`,
  },
} as const

const fmtDate = (value: string, locale: Locale, day = false) => {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(value)
  if (!m) return value
  if (!m[2]) return m[1]
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3] ?? 1))
  return new Intl.DateTimeFormat(locale, day ? { day: "numeric", month: "short", year: "numeric" } : { month: "short", year: "numeric" }).format(d)
}

// **negrita** en los textos de la línea de tiempo
const Strong = ({ text }: { text: string }) => (
  <>
    {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
      i % 2 ? (
        <strong key={i} className="font-semibold text-[var(--ink)]">
          {part}
        </strong>
      ) : (
        part
      ),
    )}
  </>
)

const num = (s: string) => Number(s) || 0

function buildCtx(content: LandingContent, locale: Locale, layout: ResearchLayout, preview: boolean) {
  const t = UI[locale]
  const projects = content.researchProjects.visible ? content.researchProjects.data.items : []
  const teaching = content.teaching.visible
    ? content.teaching.data.items.filter((i) => /professor|profesor|docente/i.test(i.role))
    : []
  const nowRoles = content.experience.visible ? content.experience.data.items.filter((i) => i.current) : []
  // Publicaciones e hitos se ordenan solos: lo más reciente primero
  const pubs = content.publications.visible
    ? [...content.publications.data.items].sort((a, b) => num(b.year) - num(a.year) || num(b.month) - num(a.month))
    : []
  const timeline = content.timeline.visible
    ? [...content.timeline.data.items].sort((a, b) => b.date.localeCompare(a.date))
    : []
  const education = content.education.visible ? content.education.data.items : []
  const metrics = content.citations.visible ? content.citations.data : null
  const profile = content.academicProfile.data
  // Los títulos de sección se editan en el admin; sin título, el de la interfaz
  const titles = {
    publications: content.publications.title || t.publications,
    timeline: content.timeline.title || t.timeline,
    education: content.education.title || t.education,
    metrics: content.citations.title || t.metrics,
  }
  const sections = [
    ...(pubs.length ? [{ id: "publications", label: titles.publications }] : []),
    ...(projects.length ? [{ id: "projects", label: t.nav.projects }] : []),
    ...(timeline.length ? [{ id: "timeline", label: titles.timeline }] : []),
    ...(education.length ? [{ id: "education", label: titles.education }] : []),
    ...(teaching.length ? [{ id: "teaching", label: t.teaching }] : []),
    ...(nowRoles.length ? [{ id: "industry", label: t.industry }] : []),
  ]
  return {
    t,
    locale,
    layout,
    // En una vista previa (?layout=…) el cambio de idioma conserva el diseño
    qs: preview ? `?layout=${layout}` : "",
    updated: metrics?.updated ? fmtDate(metrics.updated, locale, true) : "",
    profile,
    bio: profile.bio
      .split(/\n\s*\n/)
      .map((para) => para.trim())
      .filter(Boolean),
    metrics,
    titles,
    pubs,
    maxCites: Math.max(0, ...pubs.map((pub) => num(pub.citations))),
    timeline,
    education,
    projects,
    teaching,
    nowRoles,
    sections,
    photo: content.hero.data.photo || "/profile.webp",
  }
}
type Ctx = ReturnType<typeof buildCtx>

export function ResearchPage({
  content,
  locale,
  layout,
  preview = false,
}: {
  content: LandingContent
  locale: Locale
  layout: ResearchLayout
  preview?: boolean
}) {
  const c = buildCtx(content, locale, layout, preview)
  const View = { columna: ColumnLayout, lateral: SidebarLayout, panoramica: WideLayout, completa: FullLayout }[layout]
  return (
    <div className={`research min-h-screen ${sourceSerif.variable}`}>
      <View c={c} />
    </div>
  )
}

/* ───────────────────────────── Distribuciones ───────────────────────────── */

// Una columna de lectura (la primera propuesta)
function ColumnLayout({ c }: { c: Ctx }) {
  return (
    <>
      <Header c={c} width="max-w-[54rem]" />
      <main className="mx-auto max-w-[54rem] px-6 pb-24 pt-14">
        <section className="grid gap-8 sm:grid-cols-[1fr_11rem] sm:items-start">
          <Photo c={c} className="h-32 w-32 sm:order-2 sm:h-44 sm:w-44" />
          <div className="sm:order-1">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">{c.profile.name}</h1>
            <Affiliation c={c} className="mt-3 text-lg" />
            <Bio c={c} className="mt-6 text-[1.0625rem]" />
            <LinksInline c={c} className="mt-6" />
          </div>
        </section>
        <Metrics c={c} variant="card" className="mt-14" />
        <Interests c={c} variant="inline" className="mt-12" />
        <Section id="publications" when={c.pubs.length > 0} title={c.titles.publications} aside={`${c.pubs.length}`}>
          <PubRows c={c} size="sm" />
        </Section>
        {c.projects.length > 0 && (
          <Section id="projects" title={c.t.projects}>
            <ProjectRows c={c} size="sm" />
          </Section>
        )}
        <Section id="timeline" when={c.timeline.length > 0} title={c.titles.timeline}>
          <Timeline c={c} />
        </Section>
        <Section id="education" when={c.education.length > 0} title={c.titles.education}>
          <Education c={c} />
        </Section>
        {c.teaching.length > 0 && (
          <Section id="teaching" title={c.t.teaching}>
            <Teaching c={c} />
          </Section>
        )}
        {c.nowRoles.length > 0 && (
          <Section id="industry" title={c.t.industry}>
            <Industry c={c} />
          </Section>
        )}
      </main>
      <Footer c={c} width="max-w-[54rem]" />
    </>
  )
}

// Ficha fija a la izquierda (foto, nombre, enlaces, citas) y el contenido ancho a la derecha
function SidebarLayout({ c }: { c: Ctx }) {
  return (
    <>
      <Header c={c} width="max-w-[80rem]" />
      <main className="mx-auto max-w-[80rem] px-6 pb-24 pt-12 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16 lg:pt-16 xl:gap-20">
        <aside className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-y-auto">
          <Photo c={c} className="h-32 w-32 lg:h-36 lg:w-36" />
          <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight lg:text-[1.75rem]">{c.profile.name}</h1>
          <Affiliation c={c} className="mt-2 leading-snug" />
          <LinksList c={c} className="mt-5" />
          <Metrics c={c} variant="compact" className="mt-7 border-t border-[var(--rule)] pt-5" />
        </aside>
        <div className="mt-14 min-w-0 lg:mt-0">
          <Bio c={c} className="text-[1.125rem] lg:text-[1.1875rem]" />
          <Interests c={c} variant="chips" className="mt-8" />
          <Section id="publications" when={c.pubs.length > 0} title={c.titles.publications} aside={`${c.pubs.length}`}>
            <PubRows c={c} size="lg" />
          </Section>
          {c.projects.length > 0 && (
            <Section id="projects" title={c.t.projects}>
              <ProjectRows c={c} size="lg" />
            </Section>
          )}
          <div className="mt-16 grid gap-16 md:grid-cols-2 md:gap-12">
            <Section id="timeline" when={c.timeline.length > 0} title={c.titles.timeline} className="">
              <Timeline c={c} />
            </Section>
            <div>
              <Section id="education" when={c.education.length > 0} title={c.titles.education} className="">
                <Education c={c} />
              </Section>
              {c.teaching.length > 0 && (
                <Section id="teaching" title={c.t.teaching}>
                  <Teaching c={c} />
                </Section>
              )}
            </div>
          </div>
          {c.nowRoles.length > 0 && (
            <Section id="industry" title={c.t.industry}>
              <Industry c={c} />
            </Section>
          )}
        </div>
      </main>
      <Footer c={c} width="max-w-[80rem]" />
    </>
  )
}

// Ancho completo y en rejillas: presentación a lo ancho, banda de citas, publicaciones y
// proyectos en tarjetas, y el cierre en tres columnas
function WideLayout({ c }: { c: Ctx }) {
  return (
    <>
      <Header c={c} width="max-w-[86rem] lg:px-10" />
      <main className="mx-auto max-w-[86rem] px-6 pb-24 pt-14 lg:px-10 lg:pt-20">
        <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start lg:gap-16">
          <Photo c={c} className="h-32 w-32 lg:order-2 lg:h-60 lg:w-60" />
          <div className="lg:order-1">
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">{c.profile.name}</h1>
            <Affiliation c={c} inline className="mt-4 text-lg md:text-xl" />
            <Bio c={c} columns className="mt-8 text-[1.125rem]" />
            <LinksInline c={c} className="mt-4" />
          </div>
        </section>

        <div className="mt-16 grid gap-12 border-y border-[var(--rule)] py-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
          <Metrics c={c} variant="plain" />
          <Interests c={c} variant="list" className="lg:border-l lg:border-[var(--rule)] lg:pl-16" />
        </div>

        <Section id="publications" when={c.pubs.length > 0} title={c.titles.publications} aside={`${c.pubs.length}`} className="mt-20">
          <PubCards c={c} />
        </Section>
        {c.projects.length > 0 && (
          <Section id="projects" title={c.t.projects} className="mt-20">
            <ProjectCards c={c} />
          </Section>
        )}
        <div className="mt-20 grid gap-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
          <Section id="timeline" when={c.timeline.length > 0} title={c.titles.timeline} className="">
            <Timeline c={c} dateCol="5.5rem" />
          </Section>
          <div>
            <Section id="education" when={c.education.length > 0} title={c.titles.education} className="">
              <Education c={c} />
            </Section>
            {c.nowRoles.length > 0 && (
              <Section id="industry" title={c.t.industry}>
                <Industry c={c} />
              </Section>
            )}
          </div>
          {c.teaching.length > 0 && (
            <Section id="teaching" title={c.t.teaching} className="">
              <Teaching c={c} />
            </Section>
          )}
        </div>
      </main>
      <Footer c={c} width="max-w-[86rem] lg:px-10" />
    </>
  )
}

// Tres paneles a pantalla completa: ficha e índice fijos a la izquierda, contenido en el
// centro (lo único que se desplaza) y citas y novedades fijas a la derecha
function FullLayout({ c }: { c: Ctx }) {
  const panel = "lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:self-start lg:overflow-y-auto"
  return (
    <>
      <Header c={c} width="max-w-none lg:px-8" sticky anchors={false} />
      <main className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)_18rem] 2xl:grid-cols-[18rem_minmax(0,1fr)_20rem]">
        <aside className={`border-b border-[var(--rule)] px-6 py-10 lg:border-b-0 lg:border-r lg:px-7 ${panel}`}>
          <Photo c={c} className="h-28 w-28" />
          <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-tight">{c.profile.name}</h1>
          <Affiliation c={c} className="mt-2 text-[0.95rem] leading-snug" />
          <LinksList c={c} className="mt-5" />
          <SectionNav label={c.t.onThisPage} items={c.sections} className="mt-10 hidden lg:block" />
        </aside>

        <div className="min-w-0 px-6 py-12 lg:px-10 lg:py-14 2xl:px-16">
          <div className="mx-auto max-w-[62rem]">
            <Bio c={c} lede className="text-[1.125rem]" />
            <Interests c={c} variant="chips" className="mt-8" />
            <Metrics c={c} variant="card" className="mt-12 xl:hidden" />
            <Section id="publications" when={c.pubs.length > 0} title={c.titles.publications} aside={`${c.pubs.length}`}>
              <PubRows c={c} size="lg" />
            </Section>
            {c.projects.length > 0 && (
              <Section id="projects" title={c.t.projects}>
                <ProjectRows c={c} size="lg" />
              </Section>
            )}
            <Section id="timeline" when={c.timeline.length > 0} title={c.titles.timeline}>
              <Timeline c={c} />
            </Section>
            <div className="mt-16 grid gap-16 md:grid-cols-2 md:gap-12">
              <Section id="education" when={c.education.length > 0} title={c.titles.education} className="">
                <Education c={c} />
              </Section>
              {c.teaching.length > 0 && (
                <Section id="teaching" title={c.t.teaching} className="">
                  <Teaching c={c} />
                </Section>
              )}
            </div>
            {c.nowRoles.length > 0 && (
              <Section id="industry" title={c.t.industry}>
                <Industry c={c} />
              </Section>
            )}
          </div>
        </div>

        <aside className={`hidden border-l border-[var(--rule)] px-6 py-10 xl:block 2xl:px-7 ${panel}`}>
          <Metrics c={c} variant="compact" hid="metrics-rail" />
          {c.timeline.length > 0 && (
            <div className="mt-10 border-t border-[var(--rule)] pt-6">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--ink-3)]">{c.t.recent}</h2>
              <Timeline c={c} compact limit={5} className="mt-4" />
              <a href="#timeline" className="ink-link mt-5 inline-block font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-2)]">
                {c.t.fullTimeline} ↓
              </a>
            </div>
          )}
        </aside>
      </main>
      <Footer c={c} width="max-w-none lg:px-8" />
    </>
  )
}

/* ───────────────────────────── Piezas comunes ───────────────────────────── */

function Header({ c, width, sticky = false, anchors = true }: { c: Ctx; width: string; sticky?: boolean; anchors?: boolean }) {
  const t = c.t
  return (
    <header className={`border-b border-[var(--rule)] ${sticky ? "lg:sticky lg:top-0 lg:z-30 lg:bg-[var(--paper)]" : ""}`}>
      <div className={`mx-auto flex ${width} flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4 ${sticky ? "lg:h-14 lg:py-0" : ""}`}>
        <Link href={`${c.locale === "es" ? "/es/research" : "/research"}${c.qs}`} className="text-lg font-semibold tracking-tight">
          C. Fonseca
        </Link>
        {anchors && (
          <nav aria-label={t.onThisPage} className="hidden items-center gap-5 font-mono text-xs uppercase tracking-wider text-[var(--ink-3)] md:flex">
            {c.sections.slice(0, 4).map((a) => (
              <a key={a.id} href={`#${a.id}`} className="transition-colors hover:text-[var(--ink)]">
                {a.label}
              </a>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2 font-sans">
          <ModeSwitch locale={c.locale} active="research" variant="mono" />
          <Link
            href={`${c.locale === "es" ? "/research" : "/es/research"}${c.qs}`}
            aria-label={t.switchLabel}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--rule)] px-2.5 text-xs font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            <Languages className="h-3.5 w-3.5" />
            {t.switchTo}
          </Link>
          <ThemeToggle className="research-toggle" />
        </div>
      </div>
    </header>
  )
}

function Footer({ c, width }: { c: Ctx; width: string }) {
  return (
    <footer className="border-t border-[var(--rule)]">
      <div className={`mx-auto flex ${width} flex-wrap items-center justify-between gap-4 px-6 py-8 font-mono text-[0.6875rem] leading-relaxed text-[var(--ink-3)]`}>
        <p className="max-w-xl">{c.updated ? c.t.footer(c.updated) : ""}</p>
        <ModeSwitch locale={c.locale} active="research" variant="mono" className="font-sans" />
      </div>
    </footer>
  )
}

function Section({
  id,
  title,
  aside,
  className = "mt-16",
  when = true,
  children,
}: {
  id: string
  title: string
  aside?: ReactNode
  className?: string
  // Sin contenido (lista vacía u oculta en el admin) no se dibuja
  when?: boolean
  children: ReactNode
}) {
  if (!when) return null
  return (
    <section className={className}>
      <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[var(--rule)] pb-2">
        <h2 id={id} className="scroll-mt-20 text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {aside && <span className="font-mono text-xs text-[var(--ink-3)]">{aside}</span>}
      </div>
      {children}
    </section>
  )
}

function Photo({ c, className }: { c: Ctx; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={c.photo} alt={c.profile.name} className={`rounded-full object-cover grayscale ${className}`} />
}

function Affiliation({ c, className = "", inline = false }: { c: Ctx; className?: string; inline?: boolean }) {
  const where = [c.profile.affiliation, c.profile.place].filter(Boolean).join(" · ")
  if (!c.profile.position && !where) return null
  return (
    <p className={`text-[var(--ink-2)] ${className}`}>
      {c.profile.position}
      {c.profile.position && where && (inline ? " · " : <br />)}
      {where}
    </p>
  )
}

function Bio({ c, className = "", lede = false, columns = false }: { c: Ctx; className?: string; lede?: boolean; columns?: boolean }) {
  if (!c.bio.length) return null
  return (
    <div
      className={`leading-relaxed text-[var(--ink-2)] ${
        columns ? "md:columns-2 md:gap-10 [&>p]:mb-4 [&>p]:break-inside-avoid" : "space-y-4"
      } ${className}`}
    >
      {c.bio.map((p, i) => (
        <p key={i} className={lede && i === 0 ? "text-xl leading-relaxed text-[var(--ink)] md:text-[1.375rem]" : undefined}>
          {p}
        </p>
      ))}
    </div>
  )
}

const isExternal = (href: string) => /^https?:\/\//.test(href)
const external = (href: string) => (isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})
const DOWNLOAD_NAMES: Record<string, string> = {
  "/cv.pdf": "Christian-Fonseca-CV.pdf",
  "/cv-research.pdf": "Christian-Fonseca-CV-Research.pdf",
}
const download = (href: string) => (DOWNLOAD_NAMES[href] ? { download: DOWNLOAD_NAMES[href] } : {})

function LinksInline({ c, className = "" }: { c: Ctx; className?: string }) {
  if (!c.profile.links.length) return null
  return (
    <p className={`flex flex-wrap gap-y-1 font-mono text-[0.8125rem] text-[var(--ink-3)] ${className}`}>
      {c.profile.links.map((l, i) => (
        <span key={l.label + l.url} className="whitespace-nowrap">
          {i > 0 && <span className="mx-2">/</span>}
          <a href={l.url} className="ink-link text-[var(--ink)]" {...external(l.url)} {...download(l.url)}>
            {l.label}
          </a>
        </span>
      ))}
    </p>
  )
}

// En la ficha lateral: uno por línea en escritorio, en fila en el móvil
function LinksList({ c, className = "" }: { c: Ctx; className?: string }) {
  if (!c.profile.links.length) return null
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[0.8125rem] lg:block lg:space-y-1.5 ${className}`}>
      {c.profile.links.map((l) => (
        <li key={l.label + l.url} className="whitespace-nowrap">
          <a href={l.url} className="ink-link text-[var(--ink)]" {...external(l.url)} {...download(l.url)}>
            {l.label}
          </a>
          {isExternal(l.url) && (
            <span aria-hidden className="ml-1 text-[var(--ink-3)]">
              ↗
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

function Metrics({
  c,
  variant,
  hid = "metrics",
  className = "",
}: {
  c: Ctx
  variant: "card" | "plain" | "compact"
  hid?: string
  className?: string
}) {
  const m = c.metrics
  if (!m) return null
  const t = c.t
  const since = m.sinceYear ? t.since(m.sinceYear) : ""
  const items = [
    { n: m.citations, label: t.citations, sub: m.citationsSince },
    { n: m.hIndex, label: t.hIndex, sub: m.hIndexSince },
    { n: m.i10, label: t.i10, sub: m.i10Since },
    { n: String(c.pubs.length), label: t.pubs, sub: "" },
  ].filter((x) => x.n !== "")
  const compact = variant === "compact"
  const source = `${t.source}${c.updated ? ` · ${t.updated} ${c.updated}` : ""}`
  const numbers = (
    <dl className={compact ? "grid grid-cols-2 gap-x-6 gap-y-5" : "grid grid-cols-2 gap-6 sm:grid-cols-4 md:gap-8"}>
      {items.map((x) => (
        <div key={x.label} className="flex flex-col">
          <dt className="order-2 mt-2 font-mono text-[0.6875rem] uppercase tracking-wider text-[var(--ink-3)]">{x.label}</dt>
          <dd className={`order-1 font-semibold tabular-nums leading-none ${compact ? "text-3xl" : "text-4xl"}`}>{x.n}</dd>
          {x.sub && since && !compact && (
            <dd className="order-3 mt-0.5 font-mono text-[0.6875rem] text-[var(--ink-3)]">
              {x.sub} {since}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
  return (
    <section aria-labelledby={hid} className={`${variant === "card" ? "rounded-sm border border-[var(--rule)] p-6" : ""} ${className}`}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={hid} className="font-mono text-xs uppercase tracking-wider text-[var(--ink-3)]">
          {c.titles.metrics}
        </h2>
        {m.url ? (
          <a href={m.url} target="_blank" rel="noopener noreferrer" className="ink-link font-mono text-xs text-[var(--ink-3)]">
            {source}
          </a>
        ) : (
          <span className="font-mono text-xs text-[var(--ink-3)]">{source}</span>
        )}
      </div>
      {compact ? (
        <>
          {numbers}
          <CitationChart c={c} barH={36} className="mt-6" />
        </>
      ) : (
        <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-end">
          {numbers}
          <CitationChart c={c} barH={variant === "plain" ? 72 : 56} />
        </div>
      )}
    </section>
  )
}

function CitationChart({ c, barH, className = "" }: { c: Ctx; barH: number; className?: string }) {
  const t = c.t
  const data = (c.metrics?.perYear ?? []).map((x) => [num(x.year), num(x.count)] as const).sort((a, b) => a[0] - b[0])
  if (!data.length) return null
  const max = Math.max(1, ...data.map(([, n]) => n))
  return (
    <figure className={className}>
      <div role="img" aria-label={`${t.perYear}: ${data.map(([y, n]) => `${y}: ${n}`).join(", ")}`}>
        <div className="flex items-end gap-1.5" style={{ height: `${(barH + 24) / 16}rem` }} aria-hidden>
          {data.map(([y, n]) => (
            <div key={y} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="font-mono text-[0.625rem] tabular-nums text-[var(--ink-3)]">{n || ""}</span>
              <div
                className="w-full rounded-[1px] bg-[var(--ink)]"
                style={{ height: `${Math.max(n ? 3 : 1, (n / max) * barH) / 16}rem`, opacity: n ? 1 : 0.25 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5 border-t border-[var(--rule)] pt-1" aria-hidden>
          {data.map(([y]) => (
            <span key={y} className="flex-1 text-center font-mono text-[0.5625rem] tabular-nums text-[var(--ink-3)]">
              {y % 2 === 0 ? `'${String(y).slice(2)}` : ""}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-1 font-mono text-[0.625rem] uppercase tracking-wider text-[var(--ink-3)]">{t.perYear}</figcaption>
    </figure>
  )
}

function Interests({ c, variant, className = "" }: { c: Ctx; variant: "inline" | "chips" | "list"; className?: string }) {
  const list = c.profile.interests
  if (!list.length) return null
  return (
    <section aria-labelledby="interests" className={className}>
      <h2 id="interests" className="font-mono text-xs uppercase tracking-wider text-[var(--ink-3)]">
        {c.t.interests}
      </h2>
      {variant === "inline" && (
        <p className="mt-3 text-lg leading-relaxed">
          {list.map((x, i) => (
            <span key={x}>
              {i > 0 && <span className="mx-2 text-[var(--ink-3)]">·</span>}
              {x}
            </span>
          ))}
        </p>
      )}
      {variant === "chips" && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {list.map((x) => (
            <li key={x} className="rounded-full border border-[var(--rule)] px-3 py-1 text-[0.95rem] text-[var(--ink-2)]">
              {x}
            </li>
          ))}
        </ul>
      )}
      {variant === "list" && (
        <ol className="mt-5 space-y-3 text-lg leading-snug">
          {list.map((x, i) => (
            <li key={x} className="flex items-baseline gap-4">
              <span className="font-mono text-[0.6875rem] tabular-nums text-[var(--ink-3)]">{String(i + 1).padStart(2, "0")}</span>
              {x}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/* ───────────────────────────── Publicaciones ───────────────────────────── */

function Authors({ names, me }: { names: string[]; me: string }) {
  return (
    <>
      {names.map((n, i) => (
        <span key={`${n}-${i}`}>
          {i > 0 && ", "}
          {me && n === me ? <strong className="font-semibold text-[var(--ink)]">{n}</strong> : n}
        </span>
      ))}
    </>
  )
}

function PubBody({ pub, c, size }: { pub: Publication; c: Ctx; size: "sm" | "lg" }) {
  const t = c.t
  const lg = size === "lg"
  const cites = num(pub.citations)
  const mostCited = cites > 0 && cites === c.maxCites
  const kindLabel = t.kinds[pub.kind]
  const href = pub.doi ? `https://doi.org/${pub.doi}` : pub.pdf
  return (
    <>
      <p className="mb-1.5 flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-wide">
        <span className="rounded-sm bg-[var(--ink)] px-1.5 py-0.5 text-[var(--paper)]">
          {[pub.short, pub.year].filter(Boolean).join(" ")}
        </span>
        {kindLabel && <span className="text-[var(--ink-3)]">{kindLabel}</span>}
        {pub.selected && <span className="text-[var(--ink-3)]">★ {mostCited ? t.mostCited : t.featured}</span>}
      </p>
      <h3 className={`font-semibold leading-snug ${lg ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="ink-link">
            {pub.title}
          </a>
        ) : (
          pub.title
        )}
      </h3>
      <p className={`mt-1 leading-snug text-[var(--ink-2)] ${lg ? "text-base" : "text-[0.95rem]"}`}>
        <Authors names={pub.authors} me={c.profile.authorName} />
      </p>
      <p className={`mt-0.5 text-[var(--ink-2)] ${lg ? "text-base" : "text-[0.95rem]"}`}>
        <em>{pub.venue}</em>
        {pub.place && `, ${pub.place}`}
        {pub.pages && (
          <>
            , <span className="whitespace-nowrap">pp. {pub.pages}</span>
          </>
        )}
        , {pub.year}
      </p>
      {pub.tldr && <p className={`mt-2.5 leading-relaxed ${lg ? "text-[1.0625rem]" : ""}`}>{pub.tldr}</p>}
      <PubActions
        doi={pub.doi}
        pdf={pub.pdf}
        scholarUrl={c.metrics?.url}
        citesLabel={pub.citations !== "" ? t.cites(cites) : ""}
        abstract={pub.abstract}
        bibtex={pub.bibtex}
        labels={{ abstract: t.abstract, bibtex: t.bibtex, copy: t.copy, copied: t.copied }}
      />
    </>
  )
}

// Filas: figura a la izquierda (más grande en "lg")
function PubRows({ c, size }: { c: Ctx; size: "sm" | "lg" }) {
  const grid =
    size === "lg"
      ? "gap-6 p-5 sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]"
      : "gap-5 p-4 sm:grid-cols-[10rem_1fr]"
  return (
    <ol className="space-y-3">
      {c.pubs.map((pub) => (
        <li key={pub.key} id={pub.key} className={`group grid scroll-mt-20 rounded-sm ${grid} ${pub.selected ? "bg-[var(--wash)]" : ""}`}>
          <PubFigure pub={pub} locale={c.locale} />
          <div className="min-w-0">
            <PubBody pub={pub} c={c} size={size} />
          </div>
        </li>
      ))}
    </ol>
  )
}

// Tarjetas en rejilla: figura arriba
function PubCards({ c }: { c: Ctx }) {
  return (
    <ol className="grid gap-6 md:grid-cols-2">
      {c.pubs.map((pub) => (
        <li
          key={pub.key}
          id={pub.key}
          className={`group flex scroll-mt-20 flex-col rounded-sm border border-[var(--rule)] p-5 ${pub.selected ? "bg-[var(--wash)]" : ""}`}
        >
          <PubFigure pub={pub} locale={c.locale} aspect="16/9" />
          <div className="mt-5 min-w-0">
            <PubBody pub={pub} c={c} size="lg" />
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ───────────────────────────── Proyectos ───────────────────────────── */

type ResearchItem = ResearchData["items"][number]

function ProjectThumb({ item, className = "" }: { item: ResearchItem; className?: string }) {
  const image = item.images?.[0]
  return (
    <div className={`relative aspect-video w-full self-start overflow-hidden rounded-sm border border-[var(--rule)] bg-[var(--wash)] ${className}`}>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover grayscale transition duration-500 group-hover:grayscale-0 motion-reduce:transition-none"
        />
      )}
    </div>
  )
}

function ProjectBody({ item, c, size, card = false }: { item: ResearchItem; c: Ctx; size: "sm" | "lg"; card?: boolean }) {
  const t = c.t
  const haystack = `${item.title} ${item.institution} ${item.department}`
  // Una publicación va con el proyecto cuyo título, institución o centro contiene su campo "proyecto"
  const hay = haystack.toLowerCase()
  const related = c.pubs.filter((p) => p.project.trim() && hay.includes(p.project.trim().toLowerCase()))
  const start = item.startDate ? fmtDate(item.startDate, c.locale) : ""
  const end = item.endDate ? fmtDate(item.endDate, c.locale) : t.present
  const lg = size === "lg"
  return (
    <>
      <h3 className={`font-semibold leading-snug ${lg ? "text-[1.1875rem]" : "text-[1.0625rem]"}`}>{item.title}</h3>
      <p className="mt-1 text-[0.95rem] text-[var(--ink-2)]">
        {[[item.institution, item.department].filter(Boolean).join(" · "), start && `${start} – ${end}`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className={`mt-2.5 leading-relaxed text-[var(--ink-2)] ${lg ? "text-[1.0625rem]" : ""}`}>{item.description}</p>
      {item.bullets.length > 0 && (
        <details className="group/hl mt-2">
          <summary className="inline-flex items-center gap-1 font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]">
            <span className="transition-transform group-open/hl:rotate-90">›</span> {t.highlights}
          </summary>
          {/* Viñeta cuadrada en tinta tenue, centrada en la primera línea; el texto que
              sigue queda alineado con la primera (sangría francesa) */}
          <ul className="mt-3 space-y-2 text-[0.95rem] leading-relaxed text-[var(--ink-2)]">
            {item.bullets.map((b) => (
              <li key={b} className="flex gap-3">
                <span aria-hidden className="mt-[0.66em] h-[5px] w-[5px] shrink-0 bg-[var(--ink-3)]" />
                <span className="min-w-0">{b}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className={`font-mono text-[0.6875rem] uppercase tracking-wide text-[var(--ink-3)] ${card ? "mt-auto pt-4" : "mt-3"}`}>
        {t.related}:{" "}
        {related.length
          ? related.map((p, i) => (
              <span key={p.key}>
                {i > 0 && " · "}
                <a href={`#${p.key}`} className="ink-link text-[var(--ink-2)]">
                  {p.short} {p.year}
                </a>
              </span>
            ))
          : t.noPubs}
      </p>
    </>
  )
}

function ProjectRows({ c, size }: { c: Ctx; size: "sm" | "lg" }) {
  const grid = size === "lg" ? "gap-6 sm:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]" : "gap-5 sm:grid-cols-[12rem_1fr]"
  return (
    <ol className="space-y-10">
      {c.projects.map((item, i) => (
        <li key={`${item.title}-${i}`} className={`group grid ${grid}`}>
          <ProjectThumb item={item} />
          <div className="min-w-0">
            <ProjectBody item={item} c={c} size={size} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function ProjectCards({ c }: { c: Ctx }) {
  return (
    <ol className="grid gap-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {c.projects.map((item, i) => (
        <li key={`${item.title}-${i}`} className="group flex flex-col">
          <ProjectThumb item={item} />
          <div className="mt-4 flex min-w-0 flex-1 flex-col">
            <ProjectBody item={item} c={c} size="lg" card />
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ─────────────────────── Trayectoria, formación y más ─────────────────────── */

function Timeline({
  c,
  compact = false,
  limit,
  dateCol = "6.5rem",
  className = "",
}: {
  c: Ctx
  compact?: boolean
  limit?: number
  dateCol?: string
  className?: string
}) {
  const items = limit ? c.timeline.slice(0, limit) : c.timeline
  if (compact) {
    return (
      <ol className={`space-y-4 ${className}`}>
        {items.map((e) => (
          <li key={e.date + e.text}>
            <p className="font-mono text-[0.6875rem] uppercase tabular-nums tracking-wide text-[var(--ink-3)]">{fmtDate(e.date, c.locale)}</p>
            <p className="mt-0.5 text-[0.95rem] leading-snug text-[var(--ink-2)]">
              <Strong text={e.text} />
            </p>
          </li>
        ))}
      </ol>
    )
  }
  return (
    <ol className={`space-y-3 ${className}`}>
      {items.map((e) => (
        <li key={e.date + e.text} className="grid gap-4 leading-relaxed" style={{ gridTemplateColumns: `${dateCol} 1fr` }}>
          <span className="pt-0.5 font-mono text-[0.8125rem] tabular-nums text-[var(--ink-3)]">{fmtDate(e.date, c.locale)}</span>
          <span className="text-[var(--ink-2)]">
            <Strong text={e.text} />
          </span>
        </li>
      ))}
    </ol>
  )
}

function Education({ c }: { c: Ctx }) {
  return (
    <ul className="space-y-4">
      {c.education.map((e) => (
        <li key={e.degree + e.years} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <div>
            <p className="font-semibold">{e.degree}</p>
            {e.place && <p className="text-[var(--ink-2)]">{e.place}</p>}
            {/* Detalle (tesis, enfoque); los cursos solo van en la landing */}
            {e.details.map((d) => (
              <p key={d} className="mt-1 text-[0.9rem] leading-snug text-[var(--ink-3)]">
                {d}
              </p>
            ))}
          </div>
          <span className="font-mono text-[0.8125rem] tabular-nums text-[var(--ink-3)]">{e.years}</span>
        </li>
      ))}
    </ul>
  )
}

function Teaching({ c }: { c: Ctx }) {
  return (
    <ul className="space-y-6">
      {c.teaching.map((item) => (
        <li key={item.org}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p>
              <span className="font-semibold">{item.role}</span>
              <span className="text-[var(--ink-2)]"> · {item.org}</span>
            </p>
            <span className="font-mono text-[0.8125rem] text-[var(--ink-3)]">{item.period}</span>
          </div>
          <ul className="mt-2 space-y-1 text-[var(--ink-2)]">
            {item.bullets.slice(0, 2).map((b) => (
              <li key={b} className="flex gap-2.5">
                <span aria-hidden className="text-[var(--ink-3)]">
                  –
                </span>
                {b}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}

function Industry({ c }: { c: Ctx }) {
  return (
    <>
      <p className="leading-relaxed text-[var(--ink-2)]">{c.t.industryText}</p>
      <ul className="mt-3 space-y-1">
        {c.nowRoles.map((r) => (
          <li key={r.org} className="flex flex-wrap items-baseline justify-between gap-x-6">
            <span>
              <span className="font-semibold">{r.role}</span>
              <span className="text-[var(--ink-2)]"> · {r.org}</span>
            </span>
            <span className="font-mono text-[0.8125rem] text-[var(--ink-3)]">{r.period}</span>
          </li>
        ))}
      </ul>
      <Link href={c.locale === "es" ? "/es" : "/"} className="ink-link mt-5 inline-block font-mono text-[0.8125rem]">
        {c.t.seeEngineering} →
      </Link>
    </>
  )
}
