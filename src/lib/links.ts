export const EMAIL = 'strategy@rutinhq.com'
export const CALENDLY_URL = 'https://calendly.com/rutinhq/30min'
export const LINKEDIN_URL = 'https://www.linkedin.com/company/rutinhq'
export const MAILTO_EMAIL = `mailto:${EMAIL}`
export const SITE_URL = 'https://www.rutinhq.com'
export const WWW_GTM_URL = `${SITE_URL}/gtm-os`
export const WWW_STORE_URL = `${SITE_URL}/store-os`
export const WWW_NEXUS_URL = `${SITE_URL}/nexus-os`
export const WWW_BUSINESS_URL = `${SITE_URL}/business-os`
export const WWW_LEARN_URL = `${SITE_URL}/learn-os`
export const WWW_GTM_ES_URL = `${SITE_URL}/es/gtm-os`
export const WWW_STORE_ES_URL = `${SITE_URL}/es/store-os`
export const WWW_NEXUS_ES_URL = `${SITE_URL}/es/nexus-os`
export const WWW_BUSINESS_ES_URL = `${SITE_URL}/es/business-os`
export const WWW_LEARN_ES_URL = `${SITE_URL}/es/learn-os`
export const WWW_LOCAL_OS_URL = `${SITE_URL}/es/local-os`
export const WWW_LOCAL_OS_LEGACY_ES_URL = `${SITE_URL}/negocios-locales`
export const WWW_LOCAL_OS_EN_URL = `${SITE_URL}/local-os`
export const AGENTS_URL = `${SITE_URL}/agents`
export const AGENTS_AUTH_URL = `${SITE_URL}/agents/auth`
export const AUTH_MD_URL = `${SITE_URL}/auth.md`
export const API_CATALOG_URL = `${SITE_URL}/.well-known/api-catalog`
export const LLMS_URL = `${SITE_URL}/llms.txt`
export const LLMS_FULL_URL = `${SITE_URL}/llms-full.txt`
export const SITEMAP_URL = `${SITE_URL}/sitemap.xml`
export const DOCS_URL = 'https://docs.rutinhq.com/'
export const DOCS_CATALOG_URL = 'https://docs.rutinhq.com/catalog/'
export const DOCS_GTM_URL = 'https://docs.rutinhq.com/catalog/gtm-os/'
export const DOCS_STORE_URL = 'https://docs.rutinhq.com/catalog/store-os/'
export const DOCS_NEXUS_URL = 'https://docs.rutinhq.com/catalog/nexus-os/'
export const ONE_PAGER_URL =
  'https://app.notion.com/p/3d0e84e8546a81f88107e5a8ea2adc5a'

function mailto(subject: string) {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`
}

export const MAILTO_HUB = mailto('RutinHQ')
export const MAILTO_GTM = mailto('GTM OS — fit call')
export const MAILTO_STORE = mailto('STORE OS — fit call')
export const MAILTO_NEXUS = mailto('NEXUS OS — fit call')
export const MAILTO_GTM_ES = mailto('GTM OS — llamada de encaje')
export const MAILTO_STORE_ES = mailto('STORE OS — llamada de encaje')
export const MAILTO_NEXUS_ES = mailto('NEXUS OS — llamada de encaje')
export const MAILTO_BUSINESS = mailto('BUSINESS OS — fit call')
export const MAILTO_LEARN = mailto('LEARN OS — fit call')
export const MAILTO_BUSINESS_ES = mailto('BUSINESS OS — llamada de encaje')
export const MAILTO_LEARN_ES = mailto('LEARN OS — llamada de encaje')
export const MAILTO_LOCAL = mailto('LOCAL OS — diagnóstico')
export const MAILTO_LOCAL_EN = mailto('LOCAL OS — diagnosis')

export function talkMailtoForPath(pathname: string): string {
  const path = pathname.split('?')[0]?.replace(/\/$/, '') || '/'
  const es =
    path === '/es' || path.startsWith('/es/') || path === '/negocios-locales'
  if (path.includes('/gtm-os')) return es ? MAILTO_GTM_ES : MAILTO_GTM
  if (path.includes('/store-os')) return es ? MAILTO_STORE_ES : MAILTO_STORE
  if (path.includes('/nexus-os')) return es ? MAILTO_NEXUS_ES : MAILTO_NEXUS
  if (path.includes('/business-os')) return es ? MAILTO_BUSINESS_ES : MAILTO_BUSINESS
  if (path.includes('/learn-os')) return es ? MAILTO_LEARN_ES : MAILTO_LEARN
  if (path === '/negocios-locales' || path === '/es/local-os') return MAILTO_LOCAL
  if (path === '/local-os') return MAILTO_LOCAL_EN
  if (path === '/' || path === '/es') return MAILTO_HUB
  return MAILTO_EMAIL
}
