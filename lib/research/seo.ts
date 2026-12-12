import type { Metadata } from "next"
import type { LandingContent } from "@/lib/content/schemas"
import type { Locale } from "@/lib/i18n/dictionaries"

const SITE = "https://christianfonseca.dev"

const META: Record<Locale, { title: string; description: string }> = {
  en: {
    title: "Christian Fonseca Rodriguez — Research",
    description:
      "Research profile: brain–computer interfaces, EEG signal processing, medical image segmentation and Bayesian computation. Publications, citations from Google Scholar and research projects.",
  },
  es: {
    title: "Christian Fonseca Rodriguez — Investigación",
    description:
      "Perfil de investigación: interfaces cerebro-computadora, procesamiento de señales EEG, segmentación de imágenes médicas y computación bayesiana. Publicaciones, citas de Google Scholar y proyectos de investigación.",
  },
}

export function researchMetadata(locale: Locale): Metadata {
  const path = locale === "es" ? "/es/research" : "/research"
  return {
    title: META[locale].title,
    description: META[locale].description,
    alternates: { canonical: path, languages: { en: "/research", es: "/es/research" } },
    openGraph: {
      title: META[locale].title,
      description: META[locale].description,
      url: path,
      type: "profile",
      locale: locale === "es" ? "es_PE" : "en_US",
    },
  }
}

const IS_PART_OF = { conference: "PublicationEvent", journal: "Periodical", chapter: "Book", preprint: "Periodical", thesis: "CreativeWork" } as const

// Schema.org: la persona como investigadora y cada publicación como ScholarlyArticle
// (sale del mismo contenido del admin que dibuja la página)
export function researchJsonLd(locale: Locale, content: LandingContent) {
  const profile = content.academicProfile.data
  const scholar = content.citations.visible ? content.citations.data.url : ""
  const sameAs = [...new Set([scholar, ...profile.links.map((l) => l.url)].filter((u) => /^https?:\/\//.test(u)))]
  const person = {
    "@type": "Person",
    "@id": `${SITE}/#person`,
    name: profile.name,
    ...(profile.affiliation ? { affiliation: { "@type": "CollegeOrUniversity", name: profile.affiliation } } : {}),
    knowsAbout: profile.interests,
    sameAs,
    url: `${SITE}${locale === "es" ? "/es/research" : "/research"}`,
  }
  const pubs = content.publications.visible ? content.publications.data.items : []
  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      ...pubs.map((p) => ({
        "@type": "ScholarlyArticle",
        headline: p.title,
        name: p.title,
        author: p.authors.map((name) =>
          profile.authorName && name === profile.authorName ? { "@id": `${SITE}/#person` } : { "@type": "Person", name },
        ),
        datePublished: `${p.year}${p.month ? `-${p.month.padStart(2, "0")}` : ""}`,
        isPartOf: { "@type": IS_PART_OF[p.kind], name: p.venue },
        ...(p.publisher ? { publisher: { "@type": "Organization", name: p.publisher } } : {}),
        ...(p.doi
          ? {
              sameAs: `https://doi.org/${p.doi}`,
              identifier: { "@type": "PropertyValue", propertyID: "DOI", value: p.doi },
            }
          : {}),
        ...(p.abstract ? { abstract: p.abstract } : {}),
      })),
    ],
  }
}
