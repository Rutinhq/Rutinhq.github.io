import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const policy = JSON.parse(
  fs.readFileSync(path.join(root, 'src/guide/policy.json'), 'utf8'),
)
const mirrorsDir = path.join(root, 'src/guide/mirrors')
const localesEn = JSON.parse(fs.readFileSync(path.join(root, 'src/locales/en.json'), 'utf8'))
const localesEs = JSON.parse(fs.readFileSync(path.join(root, 'src/locales/es.json'), 'utf8'))

const documents = []
const sources = []

function normalizeBrandNames(value) {
  return String(value)
    .replace(/\bStoreOS\b/g, 'STORE OS')
    .replace(/\bStore-OS\b/g, 'STORE OS')
    .replace(/\bStore OS\b/g, 'STORE OS')
    .replace(/\bNexusOS\b/g, 'NEXUS OS')
    .replace(/\bNexus-OS\b/g, 'NEXUS OS')
    .replace(/\bNexus OS\b/g, 'NEXUS OS')
    .replace(/\bGtmOS\b/g, 'GTM OS')
    .replace(/\bGTMOS\b/g, 'GTM OS')
    .replace(/\bGtm-OS\b/g, 'GTM OS')
    .replace(/\bGTM-OS\b/g, 'GTM OS')
    .replace(/\bGtm OS\b/g, 'GTM OS')
}

function addDoc(id, url, title, text, source) {
  const clean = normalizeBrandNames(text.replace(/\s+/g, ' ').trim())
  if (!clean) return
  documents.push({
    id,
    url,
    title: normalizeBrandNames(title),
    text: clean.slice(0, 6000),
    source,
  })
  sources.push({ url, ok: true, source })
}

for (const file of fs.readdirSync(mirrorsDir).filter((f) => f.endsWith('.md'))) {
  const text = fs.readFileSync(path.join(mirrorsDir, file), 'utf8')
  const id = file.replace(/\.md$/, '')
  const title = text.split('\n')[0]?.replace(/^#\s*/, '') || id
  const urlMatch = text.match(/https:\/\/(?:www|docs)\.rutinhq\.com\/[^\s)]+/)
  addDoc(id, urlMatch?.[0] || policy.allowlistUrls[0], title, text, 'mirror')
}

function localeSku(pack, idPrefix, key, url, title) {
  const block = pack[key]
  if (!block) return
  const parts = [
    title,
    block.hero?.headline,
    block.hero?.subhead,
    block.who?.items?.join('; '),
    block.notFor?.items?.join('; '),
    block.how?.items?.join('; '),
    block.outcomes?.items?.join('; '),
    block.notWhat?.items?.join('; '),
  ].filter(Boolean)
  addDoc(`${idPrefix}-${key}`, url, `${title} (site copy)`, parts.join('\n'), 'locale')
}

localeSku(localesEn, 'locale', 'gtm', 'https://www.rutinhq.com/gtm-os', 'GTM OS')
localeSku(localesEn, 'locale', 'store', 'https://www.rutinhq.com/store-os', 'STORE OS')
localeSku(localesEn, 'locale', 'nexus', 'https://www.rutinhq.com/nexus-os', 'NEXUS OS')
localeSku(localesEn, 'locale', 'business', 'https://www.rutinhq.com/business-os', 'BUSINESS OS')
addDoc(
  'locale-learn',
  'https://www.rutinhq.com/learn-os',
  'LEARN OS (site copy)',
  [
    'LEARN OS',
    localesEn.learn?.hero?.headline,
    localesEn.learn?.hero?.subhead,
    localesEn.cards?.learn?.thesis,
  ]
    .filter(Boolean)
    .join('\n'),
  'locale',
)
addDoc(
  'locale-local-os',
  'https://www.rutinhq.com/negocios-locales',
  'LOCAL OS (site copy ES)',
  [
    'LOCAL OS',
    localesEs.cards?.local?.name,
    localesEs.cards?.local?.thesis,
    'Spanish alias for LOCAL OS. Official pair: https://www.rutinhq.com/es/local-os ↔ https://www.rutinhq.com/local-os. Google Maps, local search, and a path to appointments or messages for local businesses in Mexico. No ads.',
  ]
    .filter(Boolean)
    .join('\n'),
  'locale',
)
addDoc(
  'locale-local-os-es',
  'https://www.rutinhq.com/es/local-os',
  'LOCAL OS (site copy ES official)',
  [
    'LOCAL OS',
    localesEs.local?.hero?.headline,
    localesEs.local?.hero?.subhead,
    'Official Spanish landing. English pair: https://www.rutinhq.com/local-os. Alias: https://www.rutinhq.com/negocios-locales.',
  ]
    .filter(Boolean)
    .join('\n'),
  'locale',
)
addDoc(
  'locale-local-os-en',
  'https://www.rutinhq.com/local-os',
  'LOCAL OS (site copy EN)',
  [
    'LOCAL OS',
    localesEn.cards?.local?.name,
    localesEn.cards?.local?.thesis,
    localesEn.local?.hero?.headline,
    localesEn.local?.hero?.subhead,
  ]
    .filter(Boolean)
    .join('\n'),
  'locale',
)
addDoc(
  'locale-hub',
  'https://www.rutinhq.com/',
  'RutinHQ hub (site copy)',
  [localesEn.hub?.headline, localesEn.hub?.subhead, localesEn.cards?.gtm?.thesis, localesEn.cards?.store?.thesis, localesEn.cards?.nexus?.thesis, localesEn.cards?.local?.thesis, localesEn.cards?.business?.thesis, localesEn.cards?.learn?.thesis].filter(Boolean).join('\n'),
  'locale',
)
localeSku(localesEs, 'locale-es', 'gtm', 'https://www.rutinhq.com/es/gtm-os', 'GTM OS')
localeSku(localesEs, 'locale-es', 'store', 'https://www.rutinhq.com/es/store-os', 'STORE OS')
localeSku(localesEs, 'locale-es', 'nexus', 'https://www.rutinhq.com/es/nexus-os', 'NEXUS OS')
localeSku(localesEs, 'locale-es', 'business', 'https://www.rutinhq.com/es/business-os', 'BUSINESS OS')
addDoc(
  'locale-es-learn',
  'https://www.rutinhq.com/es/learn-os',
  'LEARN OS (site copy ES)',
  [
    'LEARN OS',
    localesEs.learn?.hero?.headline,
    localesEs.learn?.hero?.subhead,
    localesEs.cards?.learn?.thesis,
  ]
    .filter(Boolean)
    .join('\n'),
  'locale',
)
addDoc(
  'locale-es-hub',
  'https://www.rutinhq.com/es',
  'RutinHQ hub (site copy ES)',
  [localesEs.hub?.headline, localesEs.hub?.subhead, localesEs.cards?.gtm?.thesis, localesEs.cards?.store?.thesis, localesEs.cards?.nexus?.thesis, localesEs.cards?.local?.thesis, localesEs.cards?.business?.thesis, localesEs.cards?.learn?.thesis].filter(Boolean).join('\n'),
  'locale',
)

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function crawl(url) {
  try {
    const host = new URL(url).hostname
    if (!policy.allowlistHosts.includes(host)) {
      sources.push({ url, ok: false, source: 'crawl' })
      return
    }
    // Locale documents already cover www.rutinhq.com. Crawling production
    // while this branch is unmerged would freeze stale hub copy (TalkTalk,
    // three-systems) into the Guide KB shipped with the new site.
    if (host === 'www.rutinhq.com' || host === 'rutinhq.com') {
      sources.push({ url, ok: true, source: 'locale-preferred' })
      return
    }
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { 'user-agent': 'RutinHQ-GuideKB/1.0' },
    })
    if (!res.ok) {
      sources.push({ url, ok: false, source: 'crawl' })
      return
    }
    const text = htmlToText(await res.text())
    addDoc(`crawl-${host}${new URL(url).pathname}`, url, url, text, 'crawl')
  } catch {
    sources.push({ url, ok: false, source: 'crawl' })
  }
}

if (process.env.GUIDE_KB_SKIP_CRAWL !== '1') {
  await Promise.all(policy.allowlistUrls.map((url) => crawl(url)))
}

const out = {
  builtAt: new Date().toISOString(),
  documents,
  sources,
  policy,
}

const dest = path.join(root, 'public/guide-kb.json')
fs.writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`)
console.log(`guide-kb: ${documents.length} documents → ${dest}`)
