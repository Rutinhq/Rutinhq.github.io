import { Helmet } from '@dr.pogodin/react-helmet'
import { CALENDLY_URL, EMAIL, LINKEDIN_URL } from '@/lib/links'

export const SITE = 'https://www.rutinhq.com'
/** HQ brand mark (green square + arrow). PNG/ICO before SVG for Google SERP. */
/** Same-origin icons so preview (pages.dev) is not blocked by img-src 'self'. Canonicals stay www. */
const FAVICON_PNG_48 = '/favicon-48x48.png'
const FAVICON_PNG_192 = '/favicon-192x192.png'
const FAVICON_ICO = '/favicon.ico'
const FAVICON_SVG = '/favicon.svg'
const APPLE_TOUCH_ICON = '/apple-touch-icon.png'
const WEB_MANIFEST = '/site.webmanifest'
/** Existing HQ mark raster (180×180). Google Organization.logo wants a square PNG, not SVG. */
export const LOGO_PNG = `${SITE}/apple-touch-icon.png`
const LOGO_WIDTH = 180
const LOGO_HEIGHT = 180

/** Absolute PNG 1200×630 rasterized from `public/favicon.svg` onto `#0A0A0A`. */
export const OG_IMAGE = {
  hub: `${SITE}/og/og-hub.png`,
  gtm: `${SITE}/og/og-gtm.png`,
  store: `${SITE}/og/og-store.png`,
  nexus: `${SITE}/og/og-nexus.png`,
  blog: `${SITE}/og/og-blog.png`,
} as const

const AREA_SERVED_CITIES = [
  'Tijuana',
  'Playas de Rosarito',
  'Tecate',
  'Mexicali',
  'Ensenada',
  'San Diego',
  'Ciudad de México',
  'Guadalajara',
  'Monterrey',
  'Querétaro',
  'Puebla',
  'León',
  'Mérida',
  'Chihuahua',
  'Hermosillo',
  'Culiacán',
] as const

const OFFER_CATALOG_NAMES = [
  'Diagnóstico STORE OS',
  'Instalación STORE OS',
  'Sprint GTM OS',
  'Operación mensual',
  'LOCAL OS',
  'BUSINESS OS',
  'LEARN OS',
] as const

const FOUNDER_NAME = 'Rafael Mejia Flores'
const FOUNDER_SAME_AS = [
  'https://contra.com/rutin_hq_b5btvofp/about',
  'https://www.superme.ai/rmejia',
  'https://mx.linkedin.com/in/rmejia-mx',
] as const

export function organizationNode(locale: 'en' | 'es' = 'en') {
  const es = locale === 'es'
  return {
    '@type': ['ProfessionalService', 'Organization'],
    '@id': `${SITE}/#organization`,
    name: 'RutinHQ',
    alternateName: 'Rutin HQ',
    url: `${SITE}/`,
    email: EMAIL,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_PNG,
      width: LOGO_WIDTH,
      height: LOGO_HEIGHT,
    },
    image: OG_IMAGE.hub,
    description: es
      ? 'RutinHQ diseña sistemas de IA, automatización y e-commerce para negocios en México, desde Tijuana. Fundador: Rafael Mejia Flores. Instalamos GTM OS, STORE OS, NEXUS OS, LOCAL OS, BUSINESS OS y LEARN OS — sistemas operativos que los equipos poseen, no iguala mensual que desaparece.'
      : 'RutinHQ builds AI systems, automation, and e-commerce for businesses in Mexico, from Tijuana. Founder: Rafael Mejia Flores. We install GTM OS, STORE OS, NEXUS OS, LOCAL OS, BUSINESS OS, and LEARN OS — operating systems teams own, not retainers that vanish.',
    knowsAbout: [
      'GTM OS',
      'STORE OS',
      'NEXUS OS',
      'LOCAL OS',
      'BUSINESS OS',
      'LEARN OS',
      es ? 'prospección en frío B2B' : 'B2B outbound',
    ],
    sameAs: [LINKEDIN_URL, ...FOUNDER_SAME_AS],
    founder: {
      '@type': 'Person',
      '@id': `${SITE}/#founder`,
      name: FOUNDER_NAME,
      jobTitle: es ? 'Fundador' : 'Founder',
      worksFor: { '@id': `${SITE}/#organization` },
      sameAs: [...FOUNDER_SAME_AS],
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Tijuana',
      addressRegion: 'Baja California',
      addressCountry: 'MX',
    },
    areaServed: [
      { '@type': 'Country', name: 'Mexico' },
      ...AREA_SERVED_CITIES.map((name) => ({ '@type': 'City', name })),
      { '@type': 'Country', name: 'MX' },
      { '@type': 'Country', name: 'US' },
    ],
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '09:00',
      closes: '18:00',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: EMAIL,
      url: CALENDLY_URL,
      contactType: 'sales',
      availableLanguage: ['English', 'Spanish'],
    },
    potentialAction: {
      '@type': 'ReserveAction',
      name: es ? 'Agendar 30 min' : 'Book a 30-min fit call',
      target: {
        '@type': 'EntryPoint',
        url: CALENDLY_URL,
      },
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: es ? 'Servicios RutinHQ' : 'RutinHQ services',
      itemListElement: OFFER_CATALOG_NAMES.map((name) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name,
        },
      })),
    },
  }
}

export type HreflangLink = { hreflang: string; href: string }

type SeoProps = {
  title: string
  description: string
  path: string
  jsonLd?: Record<string, unknown>
  noindex?: boolean
  /** Override robots. Published blog uses index,follow; 404 stays noindex,nofollow. */
  robots?: 'index, follow' | 'noindex, follow' | 'noindex, nofollow'
  ogType?: 'website' | 'article'
  locale?: 'en' | 'es'
  /** Override <html lang>. LOCAL OS uses es-MX; other ES pages stay "es". */
  htmlLang?: string
  alternates?: readonly HreflangLink[]
  /** Absolute PNG 1200×630 from `OG_IMAGE`. Do not pass SVG. */
  image?: string
  datePublished?: string
  dateModified?: string
}

export function hreflangPair(enPath: string, esPath: string): HreflangLink[] {
  return [
    { hreflang: 'en', href: `${SITE}${enPath}` },
    { hreflang: 'es', href: `${SITE}${esPath}` },
    { hreflang: 'x-default', href: `${SITE}${enPath}` },
  ]
}

export function Seo({
  title,
  description,
  path,
  jsonLd,
  noindex = false,
  robots,
  ogType = 'website',
  locale = 'en',
  htmlLang,
  alternates,
  image,
  datePublished,
  dateModified,
}: SeoProps) {
  const url = `${SITE}${path}`
  const ogLocale = locale === 'es' ? 'es_MX' : 'en_US'
  const ogLocaleAlternate = locale === 'es' ? 'en_US' : 'es_MX'
  const hasOtherLocale = (alternates ?? []).some(
    (alt) => alt.hreflang === (locale === 'es' ? 'en' : 'es'),
  )
  const modified = dateModified ?? datePublished
  const robotsContent =
    robots ?? (noindex ? 'noindex, nofollow' : 'index, follow')
  // robots must land in prerender HTML via Helmet SSR → <!--ssr-head-->.
  // Do not treat this as client-only: crawlers read the static shell.
  return (
    <Helmet>
      <html lang={htmlLang ?? locale} />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <link rel="icon" type="image/png" sizes="48x48" href={FAVICON_PNG_48} />
      <link rel="icon" type="image/png" sizes="192x192" href={FAVICON_PNG_192} />
      <link rel="icon" href={FAVICON_ICO} sizes="any" />
      <link rel="icon" type="image/svg+xml" href={FAVICON_SVG} />
      <link rel="apple-touch-icon" href={APPLE_TOUCH_ICON} />
      <link rel="manifest" href={WEB_MANIFEST} />
      <link
        rel="api-catalog"
        href={`${SITE}/.well-known/api-catalog`}
        type="application/linkset+json"
      />
      <link rel="describedby" href={`${SITE}/llms.txt`} type="text/plain" />
      <link rel="describedby" href={`${SITE}/auth.md`} type="text/markdown" />
      <link rel="sitemap" href={`${SITE}/sitemap.xml`} type="application/xml" />
      {alternates?.map((alt) => (
        <link
          key={alt.hreflang}
          rel="alternate"
          hrefLang={alt.hreflang}
          href={alt.href}
        />
      ))}
      <meta name="robots" content={robotsContent} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="RutinHQ" />
      <meta property="og:locale" content={ogLocale} />
      {hasOtherLocale ? (
        <meta property="og:locale:alternate" content={ogLocaleAlternate} />
      ) : null}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      {image ? <meta property="og:image" content={image} /> : null}
      {image ? <meta property="og:image:width" content="1200" /> : null}
      {image ? <meta property="og:image:height" content="630" /> : null}
      {image ? <meta property="og:image:type" content="image/png" /> : null}
      {image ? <meta property="og:image:alt" content={title} /> : null}
      {ogType === 'article' && datePublished ? (
        <meta property="article:published_time" content={datePublished} />
      ) : null}
      {ogType === 'article' && modified ? (
        <meta property="article:modified_time" content={modified} />
      ) : null}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {image ? <meta name="twitter:image" content={image} /> : null}
      {image ? <meta name="twitter:image:alt" content={title} /> : null}
      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  )
}

export type FaqItem = { q: string; a: string }

export function faqPageNode(path: string, faq: readonly FaqItem[]) {
  if (faq.length === 0) return null
  const pageUrl = `${SITE}${path === '/' ? '/' : path}`
  return {
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}

export function hubJsonLd(
  path = '/',
  name = 'RutinHQ Tijuana: AI, automation and e-commerce',
  faq: readonly FaqItem[] = [],
  locale: 'en' | 'es' = 'en',
) {
  const pageUrl = `${SITE}${path === '/' ? '/' : path}`
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: `${SITE}/`,
      name: 'RutinHQ',
      description:
        locale === 'es'
          ? 'RutinHQ: sistemas de IA, automatización y e-commerce para negocios en México. Tijuana. Fundador: Rafael Mejia Flores.'
          : 'RutinHQ builds AI systems, automation and e-commerce for businesses in Mexico. Tijuana. Founder: Rafael Mejia Flores.',
      inLanguage: ['en', 'es'],
      publisher: { '@id': `${SITE}/#organization` },
    },
    organizationNode(locale),
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name,
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` },
    },
  ]
  const faqNode = faqPageNode(path, faq)
  if (faqNode) graph.push(faqNode)
  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

export function skuJsonLd(
  path: string,
  name: string,
  description: string,
  service?: { serviceType: string },
  faq: readonly FaqItem[] = [],
) {
  const pageUrl = `${SITE}${path}`
  const webpage = {
    '@type': 'WebPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name,
    description,
    isPartOf: { '@id': `${SITE}/#website` },
    about: { '@id': `${SITE}/#organization` },
    ...(service ? { mainEntity: { '@id': `${pageUrl}#service` } } : {}),
  }
  const faqNode = faqPageNode(path, faq)

  if (!service) {
    if (!faqNode) {
      return {
        '@context': 'https://schema.org',
        ...webpage,
      }
    }
    return {
      '@context': 'https://schema.org',
      '@graph': [webpage, faqNode],
    }
  }

  const graph: Record<string, unknown>[] = [
    webpage,
    {
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name: service.serviceType,
      description,
      url: pageUrl,
      provider: { '@id': `${SITE}/#organization` },
      serviceType: service.serviceType,
    },
  ]
  if (faqNode) graph.push(faqNode)

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

export function articleJsonLd({
  path,
  headline,
  description,
  datePublished,
  dateModified,
  faq,
  inLanguage = 'en',
  breadcrumbHome = 'Home',
  breadcrumbBlog = 'Blog',
}: {
  path: string
  headline: string
  description: string
  datePublished: string
  dateModified?: string
  faq: readonly FaqItem[]
  inLanguage?: 'en' | 'es'
  breadcrumbHome?: string
  breadcrumbBlog?: string
}) {
  const url = `${SITE}${path}`
  const blogPath = inLanguage === 'es' ? '/es/blog' : '/blog'
  const graph: Record<string, unknown>[] = [
    organizationNode(inLanguage),
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline,
      description,
      datePublished,
      dateModified: dateModified ?? datePublished,
      inLanguage,
      url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@id': `${SITE}/#organization` },
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: breadcrumbHome,
          item: inLanguage === 'es' ? `${SITE}/es` : `${SITE}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: breadcrumbBlog,
          item: `${SITE}${blogPath}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: headline,
          item: url,
        },
      ],
    },
  ]

  const faqNode = faqPageNode(path, faq)
  if (faqNode) graph.push(faqNode)

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}

export function blogIndexJsonLd({
  path = '/blog',
  name = 'Blog — systems you own',
  description = 'Radar for founders who install GTM and ops systems — not rented seats.',
  inLanguage = 'en',
  faq = [],
}: {
  path?: string
  name?: string
  description?: string
  inLanguage?: 'en' | 'es'
  faq?: readonly FaqItem[]
} = {}) {
  const url = `${SITE}${path}`
  const graph: Record<string, unknown>[] = [
    {
      '@type': ['CollectionPage', 'Blog'],
      '@id': `${url}#blog`,
      url,
      name,
      description,
      inLanguage,
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` },
    },
  ]
  const faqNode = faqPageNode(path, faq)
  if (faqNode) graph.push(faqNode)
  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}
