import { useLocation } from 'react-router-dom'
import type { SupportedLanguage } from './config'

export type PageLocale = SupportedLanguage
export type SkuSlug =
  | 'gtm-os'
  | 'store-os'
  | 'nexus-os'
  | 'business-os'
  | 'learn-os'

export const HUB_PATHS = { en: '/', es: '/es' } as const
export const GTM_PATHS = { en: '/gtm-os', es: '/es/gtm-os' } as const
export const STORE_PATHS = { en: '/store-os', es: '/es/store-os' } as const
export const NEXUS_PATHS = { en: '/nexus-os', es: '/es/nexus-os' } as const
export const BUSINESS_PATHS = { en: '/business-os', es: '/es/business-os' } as const
export const LEARN_PATHS = { en: '/learn-os', es: '/es/learn-os' } as const
/** Official LOCAL OS pair. `/negocios-locales` stays as a published Spanish alias. */
export const LOCAL_OS_PATHS = {
  en: '/local-os',
  es: '/es/local-os',
} as const
/** Legacy Spanish LOCAL OS URL. Still served; language switch EN goes to /local-os. */
export const LOCAL_OS_LEGACY_ES_PATH = '/negocios-locales'
/** Spanish LOCAL OS landing (official `/es/local-os`). */
export const LOCAL_OS_PATH = LOCAL_OS_PATHS.es
/** AI maturity diagnostic: EN slug is not the Spanish slug with /es. */
export const DIAGNOSTIC_PATHS = {
  en: '/ai-check',
  es: '/es/diagnostico-ia',
} as const

/** Public OS lines in hub-card order. Official LOCAL OS ES is `/es/local-os`. */
export const OS_NAV = [
  { key: 'gtmOs', path: '/gtm-os' },
  { key: 'storeOs', path: '/store-os' },
  { key: 'nexusOs', path: '/nexus-os' },
  { key: 'localOs', path: '/local-os' },
  { key: 'businessOs', path: '/business-os' },
  { key: 'learnOs', path: '/learn-os' },
] as const

export const BLOG_PATHS = { en: '/blog', es: '/es/blog' } as const
export const AGENTS_PATHS = { en: '/agents', es: '/es/agents' } as const
export const AGENTS_AUTH_PATHS = {
  en: '/agents/auth',
  es: '/es/agents/auth',
} as const
export const ARTICLE01_PATHS = {
  en: '/blog/icp-gated-cold-outbound-without-rented-sdr',
  es: '/es/blog/outbound-frio-con-icp-sin-sdr-rentado',
} as const
export const ARTICLE02_PATHS = {
  en: '/blog/shopify-admin-audit-before-ads',
  es: '/es/blog/auditoria-panel-shopify-antes-de-anuncios',
} as const
export const ARTICLE03_PATHS = {
  en: '/blog/agentic-marketing-paper-first-before-ads',
  es: '/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
} as const

const ARTICLE_PAIRS = [
  ARTICLE01_PATHS,
  ARTICLE02_PATHS,
  ARTICLE03_PATHS,
] as const

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.split('?')[0]?.replace(/\/$/, '') ?? ''
  return trimmed === '' ? '/' : trimmed
}

export function isLocalOsPath(pathname: string): boolean {
  const path = normalizePathname(pathname)
  return (
    path === LOCAL_OS_PATHS.es ||
    path === LOCAL_OS_PATHS.en ||
    path === LOCAL_OS_LEGACY_ES_PATH
  )
}

export function isDiagnosticPath(pathname: string): boolean {
  const path = normalizePathname(pathname)
  return path === DIAGNOSTIC_PATHS.en || path === DIAGNOSTIC_PATHS.es
}

export function htmlLangFromPathname(pathname: string): string {
  const path = normalizePathname(pathname)
  return path === LOCAL_OS_PATHS.es || path === LOCAL_OS_LEGACY_ES_PATH
    ? 'es-MX'
    : languageFromPathname(pathname)
}

export function languageFromPathname(pathname: string): PageLocale {
  const path = normalizePathname(pathname)
  if (path === LOCAL_OS_LEGACY_ES_PATH) return 'es'
  if (path === LOCAL_OS_PATHS.es) return 'es'
  if (path === LOCAL_OS_PATHS.en) return 'en'
  return path === '/es' || path.startsWith('/es/') ? 'es' : 'en'
}

export function stripLocalePrefix(pathname: string): string {
  const path = normalizePathname(pathname)
  if (path === '/es') return '/'
  if (path.startsWith('/es/')) return path.slice(3) || '/'
  return path
}

export function withLocale(pathname: string, lang: PageLocale): string {
  const bare = stripLocalePrefix(pathname)
  if (
    bare === LOCAL_OS_PATHS.es ||
    bare === LOCAL_OS_PATHS.en ||
    bare === LOCAL_OS_LEGACY_ES_PATH
  ) {
    return LOCAL_OS_PATHS[lang]
  }
  if (bare === DIAGNOSTIC_PATHS.en || bare === '/diagnostico-ia') {
    return DIAGNOSTIC_PATHS[lang]
  }
  if (lang === 'en') return bare
  return bare === '/' ? '/es' : `/es${bare}`
}

/** Map the current URL onto the same page in `lang`. Article slugs differ by locale. */
export function localePath(pathname: string, lang: PageLocale): string {
  const normalized = normalizePathname(pathname)
  if (normalized === LOCAL_OS_LEGACY_ES_PATH) {
    return lang === 'es' ? LOCAL_OS_LEGACY_ES_PATH : LOCAL_OS_PATHS.en
  }
  if (normalized === LOCAL_OS_PATHS.es || normalized === LOCAL_OS_PATHS.en) {
    return LOCAL_OS_PATHS[lang]
  }
  if (normalized === DIAGNOSTIC_PATHS.es || normalized === DIAGNOSTIC_PATHS.en) {
    return DIAGNOSTIC_PATHS[lang]
  }
  for (const pair of ARTICLE_PAIRS) {
    if (normalized === pair.en || normalized === pair.es) return pair[lang]
  }
  return withLocale(normalized, lang)
}

export function hubPath(lang: PageLocale): string {
  return HUB_PATHS[lang]
}

export function skuPath(sku: SkuSlug, lang: PageLocale): string {
  return withLocale(`/${sku}`, lang)
}

export function osNavHref(
  item: (typeof OS_NAV)[number],
  lang: PageLocale,
): string {
  return withLocale(item.path, lang)
}

export function isOsNavActive(
  item: (typeof OS_NAV)[number],
  pathname: string,
): boolean {
  if (item.key === 'localOs') return isLocalOsPath(pathname)
  return stripLocalePrefix(pathname) === item.path
}

export function useLocale() {
  const { pathname } = useLocation()
  const lang = languageFromPathname(pathname)
  return {
    lang,
    isEs: lang === 'es',
    hubPath: withLocale('/', lang),
    blogPath: withLocale('/blog', lang),
    skuPath: (sku: SkuSlug) => skuPath(sku, lang),
    localePath: (next: PageLocale) => localePath(pathname, next),
  }
}
