import fs from 'node:fs'
import { CONTENT_STAMP } from './content-stamp.mjs'

function rootInner(html) {
  const match = html.match(/<div id="root">([\s\S]*)<\/div>\s*<\/body>/i)
  return match ? match[1] : ''
}

function robotsContents(html) {
  return [...html.matchAll(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi)].map(
    (m) => {
      const content = m[0].match(/\bcontent=["']([^"']+)["']/i)
      return content ? content[1] : ''
    },
  )
}

function crawlTagCount(html, pattern) {
  return [...html.matchAll(pattern)].length
}

function assertSingleCrawlTags(file, html) {
  const titles = crawlTagCount(html, /<title\b[^>]*>/gi)
  const descriptions = crawlTagCount(
    html,
    /<meta\b[^>]*\bname=["']description["'][^>]*>/gi,
  )
  const canonicals = crawlTagCount(
    html,
    /<link\b[^>]*\brel=["']canonical["'][^>]*>/gi,
  )
  if (titles !== 1 || descriptions !== 1 || canonicals !== 1) {
    console.error(
      `${file} must emit one title, description, and canonical (got title=${titles} description=${descriptions} canonical=${canonicals}).`,
    )
    process.exit(1)
  }
}

function assertBlogPublishRobots(file) {
  if (!fs.existsSync(file)) {
    console.error(`${file} missing — blog publish shell must prerender.`)
    process.exit(1)
  }
  const html = fs.readFileSync(file, 'utf8')
  const values = robotsContents(html)
  if (values.length !== 1 || values[0] !== 'index, follow') {
    console.error(
      `${file} must emit exactly one robots meta "index, follow" (got ${JSON.stringify(values)}).`,
    )
    process.exit(1)
  }
  if (/content=["']noindex/i.test(html)) {
    console.error(`${file} must not emit noindex after Capo publish GO.`)
    process.exit(1)
  }
  const prerenderIdx = html.indexOf('<!-- prerender:')
  const helmetRegion = prerenderIdx >= 0 ? html.slice(0, prerenderIdx) : ''
  if (robotsContents(helmetRegion)[0] !== 'index, follow') {
    console.error(
      `${file} must emit Seo/Helmet robots "index, follow" in SSR head (<!--ssr-head-->), not only the seoHead fallback.`,
    )
    process.exit(1)
  }
}

function assertRealBody(file, needles) {
  if (!fs.existsSync(file)) {
    console.error(`${file} missing — crawlers would get an empty SPA shell.`)
    process.exit(1)
  }
  const html = fs.readFileSync(file, 'utf8')
  const inner = rootInner(html)
  if (!inner.trim() || inner.includes('<!--ssr-outlet-->')) {
    console.error(
      `${file} #root must contain SSR marketing HTML, not <!--ssr-outlet-->.`,
    )
    process.exit(1)
  }
  for (const needle of needles) {
    if (!inner.includes(needle)) {
      console.error(`${file} #root must include existing copy: ${needle}`)
      process.exit(1)
    }
  }
}

const AGENT_DISCOVERY_CACHE =
  'public, max-age=3600, stale-while-revalidate=86400'

const AGENT_DISCOVERY_PATHS = [
  '/llms.txt',
  '/llms-full.txt',
  '/agents.md',
  '/sitemap.xml',
  '/.well-known/api-catalog',
  '/auth.md',
]

const HTML_CACHE_REQUEST_PATHS = [
  '/',
  '/index.html',
  '/404.html',
  '/gtm-os',
  '/gtm-os/',
  '/store-os',
  '/nexus-os',
  '/es',
  '/es/gtm-os',
  '/es/store-os',
  '/es/nexus-os',
  '/es/local-os',
  '/es/local-os/',
  '/negocios-locales',
  '/negocios-locales/',
  '/local-os',
  '/local-os/',
  '/business-os',
  '/business-os/',
  '/learn-os',
  '/learn-os/',
  '/es/business-os',
  '/es/business-os/',
  '/es/learn-os',
  '/es/learn-os/',
  '/ai-check',
  '/ai-check/',
  '/es/blog',
  '/blog',
  '/blog/icp-gated-cold-outbound-without-rented-sdr',
  '/blog/shopify-admin-audit-before-ads',
  '/es/blog/outbound-frio-con-icp-sin-sdr-rentado',
  '/es/blog/auditoria-panel-shopify-antes-de-anuncios',
  '/blog/agentic-marketing-paper-first-before-ads',
  '/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
  '/agents',
  '/agents/auth',
  '/es/agents',
  '/es/agents/auth',
  '/privacidad',
  '/privacidad/',
  '/cookies',
  '/es/privacidad',
  '/es/cookies',
  '/prerender/gtm-os',
]

function parseHeaderRules(headers) {
  const lines = headers
    .split('\n')
    .filter((line) => line.trim() && !line.trim().startsWith('#'))
  const rules = []
  let current = null
  for (const line of lines) {
    if (line.startsWith('/')) {
      current = { path: line, headers: [] }
      rules.push(current)
      continue
    }
    if (current) current.headers.push(line)
  }
  return rules
}

function headerRuleMatches(rulePath, requestPath) {
  if (rulePath === '/*') return true
  if (rulePath === requestPath) return true
  if (rulePath.endsWith('/*')) {
    return requestPath.startsWith(rulePath.slice(0, -1))
  }
  return false
}

function headerPathBlock(headers, path) {
  const rule = parseHeaderRules(headers).find((entry) => entry.path === path)
  return rule ? rule.headers.join('\n') : ''
}

/** Pages inherits every matching rule and comma-joins the same header name. */
function mergedCacheControl(headers, requestPath) {
  return parseHeaderRules(headers)
    .filter((rule) => headerRuleMatches(rule.path, requestPath))
    .flatMap((rule) =>
      rule.headers.flatMap((line) => {
        const match = line.match(/^\s*Cache-Control:\s*(.+)\s*$/i)
        return match ? [match[1].trim()] : []
      }),
    )
    .join(', ')
}

function assertAgentDiscoveryCache(headers, label) {
  const splat = headerPathBlock(headers, '/*')
  if (/Cache-Control:/i.test(splat)) {
    console.error(
      `${label} /* must not set Cache-Control — Pages appends it onto discovery + assets.`,
    )
    process.exit(1)
  }
  if (/immutable/i.test(splat)) {
    console.error(`${label} /* must not set immutable cache on HTML routes.`)
    process.exit(1)
  }
  if (
    !/Content-Signal:\s*search=yes,\s*ai-train=no,\s*use=reference/i.test(splat)
  ) {
    console.error(
      `${label} /* must keep Content-Signal search=yes, ai-train=no, use=reference.`,
    )
    process.exit(1)
  }
  if (
    !/Link:\s*<\/sitemap\.xml>;\s*rel="sitemap".*<\/llms\.txt>;\s*rel="describedby".*api-catalog.*<\/auth\.md>/i.test(
      splat,
    )
  ) {
    console.error(
      `${label} /* must keep RFC 8288 Link to sitemap + llms.txt + api-catalog + auth.md.`,
    )
    process.exit(1)
  }

  for (const path of AGENT_DISCOVERY_PATHS) {
    const block = headerPathBlock(headers, path)
    if (
      !/Cache-Control:\s*public,\s*max-age=3600,\s*stale-while-revalidate=86400/i.test(
        block,
      )
    ) {
      console.error(
        `${label} must set Cache-Control: ${AGENT_DISCOVERY_CACHE} on ${path}.`,
      )
      process.exit(1)
    }
    if (/max-age=31536000|immutable/i.test(block)) {
      console.error(`${label} must not set long immutable cache on ${path}.`)
      process.exit(1)
    }

    const merged = mergedCacheControl(headers, path)
    if (/max-age=0/i.test(merged) && /max-age=3600/i.test(merged)) {
      console.error(
        `${label} ${path} Cache-Control must not contain both max-age=0 and max-age=3600 (got ${merged}).`,
      )
      process.exit(1)
    }
    if ((merged.match(/max-age=/gi) || []).length !== 1) {
      console.error(
        `${label} ${path} must emit exactly one Cache-Control max-age (got ${merged}).`,
      )
      process.exit(1)
    }
    if (
      !/^public,\s*max-age=3600,\s*stale-while-revalidate=86400$/i.test(merged)
    ) {
      console.error(
        `${label} ${path} merged Cache-Control must be only ${AGENT_DISCOVERY_CACHE} (got ${merged}).`,
      )
      process.exit(1)
    }
  }

  for (const path of HTML_CACHE_REQUEST_PATHS) {
    const merged = mergedCacheControl(headers, path)
    if (!/max-age=0/i.test(merged) || !/must-revalidate/i.test(merged)) {
      console.error(
        `${label} ${path} must keep HTML Cache-Control max-age=0, must-revalidate (got ${merged || 'none'}).`,
      )
      process.exit(1)
    }
    if (/max-age=3600/i.test(merged)) {
      console.error(
        `${label} ${path} HTML Cache-Control must not include max-age=3600 (got ${merged}).`,
      )
      process.exit(1)
    }
    if (/immutable/i.test(merged)) {
      console.error(`${label} ${path} HTML must not set immutable cache.`)
      process.exit(1)
    }
  }
}

const publicHeadersPath = 'public/_headers'
if (!fs.existsSync(publicHeadersPath)) {
  console.error('public/_headers missing — Pages would lose custom headers.')
  process.exit(1)
}
assertAgentDiscoveryCache(
  fs.readFileSync(publicHeadersPath, 'utf8'),
  'public/_headers',
)

if (process.argv.includes('--headers-only')) {
  if (fs.existsSync('dist/_headers')) {
    assertAgentDiscoveryCache(
      fs.readFileSync('dist/_headers', 'utf8'),
      'dist/_headers',
    )
  }
  console.log('agent-discovery Cache-Control headers OK')
  process.exit(0)
}

if (!fs.existsSync('dist/404.html')) {
  console.error(
    'dist/404.html must ship — Cloudflare Pages serves it with HTTP 404 for unknown paths.',
  )
  process.exit(1)
}

for (const route of [
  'gtm-os',
  'store-os',
  'nexus-os',
  'local-os',
  'business-os',
  'learn-os',
  'ai-check',
  'blog',
  'es',
  'agents',
]) {
  const folderPage = `dist/${route}/index.html`
  if (fs.existsSync(folderPage)) {
    console.error(
      `${folderPage} must not ship — folder assets make /${route} 308 instead of 200.`,
    )
    process.exit(1)
  }
  const htmlPage = `dist/${route}.html`
  if (fs.existsSync(htmlPage)) {
    console.error(
      `${htmlPage} must not ship — html-handling 308s pretty /${route}.`,
    )
    process.exit(1)
  }
}

if (fs.existsSync('dist/blog/icp-gated-cold-outbound-without-rented-sdr/index.html')) {
  console.error(
    'dist/blog/<slug>/index.html must not ship — pretty /blog/<slug> would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/blog/shopify-admin-audit-before-ads/index.html')) {
  console.error(
    'dist/blog/<slug>/index.html must not ship — pretty /blog/<slug> would 308.',
  )
  process.exit(1)
}
if (
  fs.existsSync(
    'dist/es/blog/auditoria-panel-shopify-antes-de-anuncios/index.html',
  )
) {
  console.error(
    'dist/es/blog/<slug>/index.html must not ship — pretty /es/blog/<slug> would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/blog/agentic-marketing-paper-first-before-ads/index.html')) {
  console.error(
    'dist/blog/<slug>/index.html must not ship — pretty /blog/<slug> would 308.',
  )
  process.exit(1)
}
if (
  fs.existsSync(
    'dist/es/blog/marketing-agentico-en-papel-antes-de-anuncios/index.html',
  )
) {
  console.error(
    'dist/es/blog/<slug>/index.html must not ship — pretty /es/blog/<slug> would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/blog/index.html')) {
  console.error(
    'dist/es/blog/index.html must not ship — pretty /es/blog would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/agents/auth/index.html')) {
  console.error(
    'dist/agents/auth/index.html must not ship — pretty /agents/auth would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/agents/index.html')) {
  console.error(
    'dist/es/agents/index.html must not ship — pretty /es/agents would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/agents/auth/index.html')) {
  console.error(
    'dist/es/agents/auth/index.html must not ship — pretty /es/agents/auth would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/blog.html')) {
  console.error(
    'dist/blog.html must not ship — html-handling 308s /blog.html → /blog and a /blog /blog.html rewrite self-loops.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/blog.html')) {
  console.error(
    'dist/es/blog.html must not ship — html-handling 308s /es/blog onto itself.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es.html')) {
  console.error(
    'dist/es.html must not ship — html-handling 308s /es onto itself.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/index.html')) {
  console.error(
    'dist/es/index.html must not ship — pretty /es would 308.',
  )
  process.exit(1)
}
for (const sku of ['gtm-os', 'store-os', 'nexus-os', 'business-os', 'learn-os']) {
  if (fs.existsSync(`dist/es/${sku}/index.html`)) {
    console.error(
      `dist/es/${sku}/index.html must not ship — pretty /es/${sku} would 308.`,
    )
    process.exit(1)
  }
}
if (fs.existsSync('dist/negocios-locales/index.html')) {
  console.error(
    'dist/negocios-locales/index.html must not ship — pretty /negocios-locales would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/negocios-locales.html')) {
  console.error(
    'dist/negocios-locales.html must not ship — html-handling 308s the pretty URL.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/diagnostico-ia/index.html')) {
  console.error(
    'dist/es/diagnostico-ia/index.html must not ship — pretty /es/diagnostico-ia would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/diagnostico-ia.html')) {
  console.error(
    'dist/es/diagnostico-ia.html must not ship — html-handling 308s the pretty URL.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/local-os/index.html')) {
  console.error(
    'dist/es/local-os/index.html must not ship — pretty /es/local-os would 308.',
  )
  process.exit(1)
}
if (fs.existsSync('dist/es/local-os.html')) {
  console.error(
    'dist/es/local-os.html must not ship — html-handling 308s the pretty URL.',
  )
  process.exit(1)
}

if (!fs.existsSync('dist/_redirects')) {
  console.error(
    'dist/_redirects missing — exact 200 rewrites for known routes are required.',
  )
  process.exit(1)
}

const redirects = fs.readFileSync('dist/_redirects', 'utf8')
if (/\/\*\s+\/index\.html\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must not include `/* /index.html 200` — that is the soft-404.',
  )
  process.exit(1)
}
if (/\/blog\s+\/blog\.html\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must not rewrite /blog to /blog.html — Pages 308 self-loop.',
  )
  process.exit(1)
}
if (/\/es\/blog\s+\/es\/blog\.html\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must not rewrite /es/blog to /es/blog.html — Pages 308 self-loop.',
  )
  process.exit(1)
}
if (/\/es\s+\/es\/blog\s+301/.test(redirects)) {
  console.error(
    'dist/_redirects must not 301 /es to /es/blog — /es is the Spanish hub.',
  )
  process.exit(1)
}
if (!/\/es\s+\/prerender\/es\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /es to /prerender/es.')
  process.exit(1)
}
if (!/\/es\/\s+\/prerender\/es\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /es/ to /prerender/es.')
  process.exit(1)
}
for (const sku of ['gtm-os', 'store-os', 'nexus-os', 'business-os', 'learn-os']) {
  if (!new RegExp(`/${sku}\\s+/prerender/${sku}\\s+200`).test(redirects)) {
    console.error(`dist/_redirects must 200-rewrite /${sku} to /prerender/${sku}.`)
    process.exit(1)
  }
  if (
    !new RegExp(`/es/${sku}\\s+/prerender/es-${sku}\\s+200`).test(redirects)
  ) {
    console.error(
      `dist/_redirects must 200-rewrite /es/${sku} to /prerender/es-${sku}.`,
    )
    process.exit(1)
  }
}
if (
  !/\/negocios-locales\s+\/prerender\/negocios-locales\s+200/.test(redirects)
) {
  console.error(
    'dist/_redirects must 200-rewrite /negocios-locales to /prerender/negocios-locales.',
  )
  process.exit(1)
}
if (
  !/\/negocios-locales\/\s+\/prerender\/negocios-locales\s+200/.test(redirects)
) {
  console.error(
    'dist/_redirects must 200-rewrite /negocios-locales/ to /prerender/negocios-locales.',
  )
  process.exit(1)
}
if (!/\/local-os\s+\/prerender\/local-os\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /local-os to /prerender/local-os.')
  process.exit(1)
}
if (!/\/ai-check\s+\/prerender\/ai-check\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /ai-check to /prerender/ai-check.')
  process.exit(1)
}
if (!/\/ai-check\/\s+\/prerender\/ai-check\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /ai-check/ to /prerender/ai-check.')
  process.exit(1)
}
if (
  !/\/es\/diagnostico-ia\s+\/prerender\/es-diagnostico-ia\s+200/.test(redirects)
) {
  console.error(
    'dist/_redirects must 200-rewrite /es/diagnostico-ia to /prerender/es-diagnostico-ia.',
  )
  process.exit(1)
}
if (
  !/\/es\/diagnostico-ia\/\s+\/prerender\/es-diagnostico-ia\s+200/.test(redirects)
) {
  console.error(
    'dist/_redirects must 200-rewrite /es/diagnostico-ia/ to /prerender/es-diagnostico-ia.',
  )
  process.exit(1)
}
if (/\/es\/local-os\s+\/negocios-locales\s+301/.test(redirects)) {
  console.error(
    'dist/_redirects must not 301 /es/local-os to /negocios-locales — /es/local-os is the official Spanish LOCAL OS page.',
  )
  process.exit(1)
}
if (!/\/es\/local-os\s+\/prerender\/es-local-os\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /es/local-os to /prerender/es-local-os.',
  )
  process.exit(1)
}
if (!/\/es\/local-os\/\s+\/prerender\/es-local-os\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /es/local-os/ to /prerender/es-local-os.',
  )
  process.exit(1)
}
if (!/\/blog\s+\/prerender\/blog\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /blog to /prerender/blog (extensionless).',
  )
  process.exit(1)
}
if (!/\/blog\/\s+\/prerender\/blog\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /blog/ to /prerender/blog.',
  )
  process.exit(1)
}
if (
  !/\/blog\/icp-gated-cold-outbound-without-rented-sdr\s+\/prerender\/blog-icp-gated-cold-outbound-without-rented-sdr\s+200/.test(
    redirects,
  )
) {
  console.error(
    'dist/_redirects must 200-rewrite Article01 to /prerender/<slug> (not .html).',
  )
  process.exit(1)
}
if (
  !/\/blog\/shopify-admin-audit-before-ads\s+\/prerender\/blog-shopify-admin-audit-before-ads\s+200/.test(
    redirects,
  )
) {
  console.error(
    'dist/_redirects must 200-rewrite Article02 to /prerender/<slug> (not .html).',
  )
  process.exit(1)
}
if (
  !/\/es\/blog\/auditoria-panel-shopify-antes-de-anuncios\s+\/prerender\/es-blog-auditoria-panel-shopify-antes-de-anuncios\s+200/.test(
    redirects,
  )
) {
  console.error(
    'dist/_redirects must 200-rewrite Article02 ES to /prerender/<slug> (not .html).',
  )
  process.exit(1)
}
if (
  !/\/blog\/agentic-marketing-paper-first-before-ads\s+\/prerender\/blog-agentic-marketing-paper-first-before-ads\s+200/.test(
    redirects,
  )
) {
  console.error(
    'dist/_redirects must 200-rewrite Article03 to /prerender/<slug> (not .html).',
  )
  process.exit(1)
}
if (
  !/\/es\/blog\/marketing-agentico-en-papel-antes-de-anuncios\s+\/prerender\/es-blog-marketing-agentico-en-papel-antes-de-anuncios\s+200/.test(
    redirects,
  )
) {
  console.error(
    'dist/_redirects must 200-rewrite Article03 ES to /prerender/<slug> (not .html).',
  )
  process.exit(1)
}
if (!/\/es\/blog\s+\/prerender\/es-blog\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /es/blog to /prerender/es-blog.',
  )
  process.exit(1)
}
if (!/\/es\/blog\/\s+\/prerender\/es-blog\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /es/blog/ to /prerender/es-blog.',
  )
  process.exit(1)
}
if (!/\/llms\.txt\s+\/llms\.txt\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /llms.txt onto itself so it cannot be served as HTML.',
  )
  process.exit(1)
}
if (!/\/llms-full\.txt\s+\/llms-full\.txt\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /llms-full.txt onto itself so it cannot be served as HTML.',
  )
  process.exit(1)
}
if (!/\/\.well-known\/api-catalog\s+\/\.well-known\/api-catalog\s+200/.test(redirects)) {
  console.error(
    'dist/_redirects must 200-rewrite /.well-known/api-catalog onto itself.',
  )
  process.exit(1)
}
if (!/\/auth\.md\s+\/auth\.md\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /auth.md onto itself.')
  process.exit(1)
}
if (!/\/agents\.md\s+\/agents\.md\s+200/.test(redirects)) {
  console.error('dist/_redirects must 200-rewrite /agents.md onto itself.')
  process.exit(1)
}
for (const pair of [
  ['/agents', '/prerender/agents'],
  ['/agents/auth', '/prerender/agents-auth'],
  ['/privacidad', '/prerender/privacidad'],
  ['/privacidad/', '/prerender/privacidad'],
  ['/cookies', '/prerender/cookies'],
  ['/cookies/', '/prerender/cookies'],
  ['/es/privacidad', '/prerender/es-privacidad'],
  ['/es/privacidad/', '/prerender/es-privacidad'],
  ['/es/cookies', '/prerender/es-cookies'],
  ['/es/cookies/', '/prerender/es-cookies'],
  ['/es/agents', '/prerender/es-agents'],
  ['/es/agents/auth', '/prerender/es-agents-auth'],
]) {
  const [from, to] = pair
  const escaped = `${from.replaceAll('/', '\\/')}\\s+${to.replaceAll('/', '\\/')}\\s+200`
  if (!new RegExp(escaped).test(redirects)) {
    console.error(`dist/_redirects must 200-rewrite ${from} to ${to}.`)
    process.exit(1)
  }
}
for (const identity of [
  '/favicon.ico',
  '/favicon.svg',
  '/favicon-48x48.png',
  '/favicon-192x192.png',
  '/apple-touch-icon.png',
  '/apple-touch-icon-180x180.png',
  '/apple-touch-icon-precomposed.png',
  '/site.webmanifest',
]) {
  const escaped = identity.replaceAll('.', '\\.')
  if (!new RegExp(`${escaped}\\s+${escaped}\\s+200`).test(redirects)) {
    console.error(
      `dist/_redirects must 200-rewrite ${identity} onto itself so crawlers cannot receive SPA HTML.`,
    )
    process.exit(1)
  }
}

const sitemap = 'dist/sitemap.xml'
if (!fs.existsSync(sitemap)) {
  console.error(`${sitemap} missing — Google would receive SPA HTML at /sitemap.xml.`)
  process.exit(1)
}
const sitemapBody = fs.readFileSync(sitemap, 'utf8')
if (/<!doctype html|<html[\s>]/i.test(sitemapBody)) {
  console.error(`${sitemap} must be XML, not HTML.`)
  process.exit(1)
}
if (!sitemapBody.includes('<urlset') || !sitemapBody.includes('https://www.rutinhq.com/')) {
  console.error(`${sitemap} must be a urlset with www.rutinhq.com loc entries.`)
  process.exit(1)
}
if (!sitemapBody.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')) {
  console.error(`${sitemap} must declare the xhtml namespace for hreflang links.`)
  process.exit(1)
}

const locs = [...sitemapBody.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const expectedLocs = [
  'https://www.rutinhq.com/',
  'https://www.rutinhq.com/gtm-os',
  'https://www.rutinhq.com/store-os',
  'https://www.rutinhq.com/nexus-os',
  'https://www.rutinhq.com/es',
  'https://www.rutinhq.com/es/gtm-os',
  'https://www.rutinhq.com/es/store-os',
  'https://www.rutinhq.com/es/nexus-os',
  'https://www.rutinhq.com/negocios-locales',
  'https://www.rutinhq.com/local-os',
  'https://www.rutinhq.com/es/local-os',
  'https://www.rutinhq.com/business-os',
  'https://www.rutinhq.com/es/business-os',
  'https://www.rutinhq.com/learn-os',
  'https://www.rutinhq.com/es/learn-os',
  'https://www.rutinhq.com/ai-check',
  'https://www.rutinhq.com/es/diagnostico-ia',
  'https://www.rutinhq.com/agents',
  'https://www.rutinhq.com/agents/auth',
  'https://www.rutinhq.com/es/agents',
  'https://www.rutinhq.com/es/agents/auth',
  'https://www.rutinhq.com/blog',
  'https://www.rutinhq.com/blog/icp-gated-cold-outbound-without-rented-sdr',
  'https://www.rutinhq.com/blog/shopify-admin-audit-before-ads',
  'https://www.rutinhq.com/es/blog',
  'https://www.rutinhq.com/es/blog/outbound-frio-con-icp-sin-sdr-rentado',
  'https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios',
  'https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads',
  'https://www.rutinhq.com/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
  'https://www.rutinhq.com/privacidad',
  'https://www.rutinhq.com/cookies',
  'https://www.rutinhq.com/es/privacidad',
  'https://www.rutinhq.com/es/cookies',
]
const xhtmlCount = (sitemapBody.match(/xhtml:link rel="alternate"/g) || [])
  .length
if (xhtmlCount !== expectedLocs.length * 3) {
  console.error(
    `${sitemap} must emit xhtml:link hreflang (en + es + x-default) on every URL.`,
  )
  process.exit(1)
}
if (
  locs.length !== expectedLocs.length ||
  expectedLocs.some((url) => !locs.includes(url))
) {
  console.error(
    `${sitemap} must list exactly the ${expectedLocs.length} indexable www URLs (hub + OS lines + AI check + agents/auth + blog EN/ES + /privacidad + /cookies).`,
  )
  process.exit(1)
}
if (locs.some((url) => !url.startsWith('https://www.rutinhq.com'))) {
  console.error(`${sitemap} must stay www-only.`)
  process.exit(1)
}
const lastmods = [...sitemapBody.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(
  (m) => m[1],
)
if (lastmods.length !== expectedLocs.length) {
  console.error(`${sitemap} must include <lastmod> on every URL.`)
  process.exit(1)
}
if (lastmods.some((value) => !/^\d{4}-\d{2}-\d{2}$/.test(value))) {
  console.error(`${sitemap} lastmod values must be YYYY-MM-DD.`)
  process.exit(1)
}
if (!/\/blog/.test(sitemapBody)) {
  console.error(`${sitemap} must include blog URLs after Capo publish GO.`)
  process.exit(1)
}
if (!sitemapBody.includes('<lastmod>2026-11-13</lastmod>')) {
  console.error(`${sitemap} must lastmod hub/OS/agents after the 13 Nov SEO pass.`)
  process.exit(1)
}

const sitemapUrlBlocks = [...sitemapBody.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(
  (m) => m[1],
)
function sitemapLastmodFor(loc) {
  const block = sitemapUrlBlocks.find((entry) =>
    entry.includes(`<loc>${loc}</loc>`),
  )
  return (block?.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1]
}
if (sitemapLastmodFor('https://www.rutinhq.com/') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for / must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/es') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /es must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/blog') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /blog must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/es/blog') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /es/blog must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/store-os') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /store-os must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/es/store-os') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /es/store-os must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/nexus-os') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /nexus-os must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (sitemapLastmodFor('https://www.rutinhq.com/es/nexus-os') !== CONTENT_STAMP) {
  console.error(
    `${sitemap} lastmod for /es/nexus-os must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
if (
  sitemapLastmodFor('https://www.rutinhq.com/negocios-locales') !== CONTENT_STAMP
) {
  console.error(
    `${sitemap} lastmod for /negocios-locales must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
  )
  process.exit(1)
}
for (const loc of [
  'https://www.rutinhq.com/local-os',
  'https://www.rutinhq.com/es/local-os',
  'https://www.rutinhq.com/business-os',
  'https://www.rutinhq.com/es/business-os',
  'https://www.rutinhq.com/learn-os',
  'https://www.rutinhq.com/es/learn-os',
  'https://www.rutinhq.com/ai-check',
  'https://www.rutinhq.com/es/diagnostico-ia',
]) {
  if (sitemapLastmodFor(loc) !== CONTENT_STAMP) {
    console.error(
      `${sitemap} lastmod for ${loc} must equal the build CONTENT_STAMP (${CONTENT_STAMP}).`,
    )
    process.exit(1)
  }
}
const expectedPostLastmods = {
  'https://www.rutinhq.com/blog/icp-gated-cold-outbound-without-rented-sdr':
    '2026-09-08',
  'https://www.rutinhq.com/es/blog/outbound-frio-con-icp-sin-sdr-rentado':
    '2026-09-08',
  'https://www.rutinhq.com/blog/shopify-admin-audit-before-ads': CONTENT_STAMP,
  'https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios':
    '2026-11-22',
  'https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads':
    '2026-11-22',
  'https://www.rutinhq.com/es/blog/marketing-agentico-en-papel-antes-de-anuncios':
    '2026-11-22',
}
for (const [loc, date] of Object.entries(expectedPostLastmods)) {
  if (sitemapLastmodFor(loc) !== date) {
    console.error(
      `${sitemap} lastmod for ${loc} must equal that post's JSON-LD dateModified (${date}).`,
    )
    process.exit(1)
  }
}

const crawlHtml = [
  'dist/index.html',
  'dist/prerender/gtm-os.html',
  'dist/prerender/store-os.html',
  'dist/prerender/nexus-os.html',
  'dist/prerender/es.html',
  'dist/prerender/negocios-locales.html',
  'dist/prerender/es-local-os.html',
  'dist/prerender/local-os.html',
  'dist/prerender/business-os.html',
  'dist/prerender/es-business-os.html',
  'dist/prerender/learn-os.html',
  'dist/prerender/es-learn-os.html',
  'dist/prerender/ai-check.html',
  'dist/prerender/es-diagnostico-ia.html',
  'dist/sitemap.xml',
]
for (const file of crawlHtml) {
  if (!fs.existsSync(file)) continue
  const body = fs.readFileSync(file, 'utf8')
  if (/http:\/\/(?:www\.)?rutinhq\.com/.test(body) || /https:\/\/rutinhq\.com/.test(body)) {
    console.error(`${file} must not emit apex or http:// rutinhq.com URLs.`)
    process.exit(1)
  }
}

if (fs.existsSync('dist/_headers')) {
  const headers = fs.readFileSync('dist/_headers', 'utf8')
  const active = headers
    .split('\n')
    .filter((line) => line.trim() && !line.trim().startsWith('#'))
    .join('\n')
  if (!/\/llms\.txt[\s\S]*?Content-Type:\s*text\/plain/i.test(headers)) {
    console.error('dist/_headers must set text/plain on /llms.txt.')
    process.exit(1)
  }
  if (!/\/llms-full\.txt[\s\S]*?Content-Type:\s*text\/plain/i.test(headers)) {
    console.error('dist/_headers must set text/plain on /llms-full.txt.')
    process.exit(1)
  }
  const splat = active.match(/^\/\*[\s\S]*?(?=\n\/[^*\n]|\n#[^\n]*\n\/|$)/)
  const splatBlock = splat ? splat[0] : active
  if (/X-Robots-Tag:\s*noindex/i.test(splatBlock)) {
    console.error(
      'dist/_headers /* must not noindex published hub, OS, or agents (blog uses page robots meta).',
    )
    process.exit(1)
  }
  const blogPretty = headers.match(/^\/blog\/\*[\s\S]*?(?=\n\/[^*\n]|\n#[^\n]*\n\/|$)/m)
  if (blogPretty && /X-Robots-Tag:\s*noindex/i.test(blogPretty[0])) {
    console.error(
      'dist/_headers /blog/* must not send X-Robots-Tag noindex (Article02 is indexable).',
    )
    process.exit(1)
  }
  if (
    !/\/prerender\/\*[\s\S]*?X-Robots-Tag:\s*noindex,\s*nofollow/i.test(headers)
  ) {
    console.error(
      'dist/_headers must noindex /prerender/* (internal crawl shells only).',
    )
    process.exit(1)
  }
  if (
    !/\/guide-kb\.json[\s\S]*?X-Robots-Tag:\s*noindex,\s*nofollow/i.test(headers)
  ) {
    console.error('dist/_headers must noindex /guide-kb.json.')
    process.exit(1)
  }
  if (!/X-Content-Type-Options:\s*nosniff/i.test(headers)) {
    console.error('dist/_headers must set X-Content-Type-Options: nosniff.')
    process.exit(1)
  }
  if (!/Referrer-Policy:\s*strict-origin-when-cross-origin/i.test(headers)) {
    console.error(
      'dist/_headers must set Referrer-Policy: strict-origin-when-cross-origin.',
    )
    process.exit(1)
  }
  if (/Access-Control-Allow-Origin/i.test(splatBlock)) {
    console.error(
      'dist/_headers /* must not set Access-Control-Allow-Origin (scope ACAO * to fonts/assets/discovery).',
    )
    process.exit(1)
  }
  if (!/X-Frame-Options:\s*DENY/i.test(headers)) {
    console.error('dist/_headers must set X-Frame-Options: DENY on /*.')
    process.exit(1)
  }
  if (
    !/Permissions-Policy:\s*camera=\(\),\s*microphone=\(\),\s*geolocation=\(\),\s*payment=\(\),\s*usb=\(\),\s*interest-cohort=\(\)/i.test(
      headers,
    )
  ) {
    console.error(
      'dist/_headers must set Permissions-Policy disabling unused camera/microphone/geolocation/payment/usb/interest-cohort.',
    )
    process.exit(1)
  }
  const cspLine = headers.match(/Content-Security-Policy:\s*(.+)/i)
  if (!cspLine) {
    console.error('dist/_headers must set Content-Security-Policy on /*.')
    process.exit(1)
  }
  const csp = cspLine[1].trim()
  if (!/^default-src 'self';/.test(csp)) {
    console.error("dist/_headers CSP must start with default-src 'self'.")
    process.exit(1)
  }
  const scriptSrcMatch = csp.match(/script-src\s+([^;]+)/i)
  const connectSrcMatch = csp.match(/connect-src\s+([^;]+)/i)
  if (!scriptSrcMatch || !connectSrcMatch) {
    console.error('dist/_headers CSP must declare script-src and connect-src.')
    process.exit(1)
  }
  const scriptSrc = scriptSrcMatch[1].trim()
  const connectSrc = connectSrcMatch[1].trim()
  const expectedScript =
    "'self' https://challenges.cloudflare.com https://www.googletagmanager.com https://static.cloudflareinsights.com/beacon.min.js https://static.cloudflareinsights.com/beacon.min.js/"
  if (scriptSrc !== expectedScript) {
    console.error(
      `dist/_headers script-src must be exactly ${expectedScript} (Turnstile + GA4 gtag loader + unversioned beacon.min.js + CSP3 /beacon.min.js/ prefix for /v…; no host wildcard). Got: ${scriptSrc}`,
    )
    process.exit(1)
  }
  if (
    !scriptSrc.includes('https://static.cloudflareinsights.com/beacon.min.js/') ||
    !/(?:^|\s)https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\s|$)/.test(
      scriptSrc,
    )
  ) {
    console.error(
      'dist/_headers script-src must list both exact /beacon.min.js and directory prefix /beacon.min.js/.',
    )
    process.exit(1)
  }
  const expectedConnect =
    "'self' https://challenges.cloudflare.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com"
  if (connectSrc !== expectedConnect) {
    console.error(
      `dist/_headers connect-src must stay ${expectedConnect} (automatic Web Analytics POSTs to same-origin /cdn-cgi/rum; do not add cloudflareinsights.com). Got: ${connectSrc}`,
    )
    process.exit(1)
  }
  if (/unsafe-eval/.test(csp)) {
    console.error('dist/_headers CSP must not include unsafe-eval.')
    process.exit(1)
  }
  if (/script-src[^;]*'unsafe-inline'/.test(csp)) {
    console.error("dist/_headers script-src must not include 'unsafe-inline'.")
    process.exit(1)
  }
  // GA4 needs exactly two wildcard connect-src hosts (regional collectors).
  const connectNoGa4Wildcards = connectSrc
    .replace('https://*.google-analytics.com', '')
    .replace('https://*.analytics.google.com', '')
  if (/\*/.test(scriptSrc) || /\*/.test(connectNoGa4Wildcards)) {
    console.error('dist/_headers script-src/connect-src must not use wildcards.')
    process.exit(1)
  }
  if (/\bdata:/.test(connectSrc) || /alg13|brunhild|hagen/.test(connectSrc)) {
    console.error(
      'dist/_headers connect-src must not add data: or Turnstile iframe probe hosts to silence third-party console noise.',
    )
    process.exit(1)
  }
  if (/cloudflareinsights\.com(?!\/beacon\.min\.js)/.test(csp)) {
    console.error(
      'dist/_headers CSP must not allow the cloudflareinsights.com host; only the official /beacon.min.js script URL.',
    )
    process.exit(1)
  }
  if (
    !/frame-src https:\/\/challenges\.cloudflare\.com/.test(headers)
  ) {
    console.error(
      'dist/_headers CSP must allow Turnstile frame-src on challenges.cloudflare.com.',
    )
    process.exit(1)
  }
  if (
    !/font-src 'self'/.test(headers) ||
    !/frame-ancestors 'none'/.test(headers)
  ) {
    console.error(
      "dist/_headers CSP must keep font-src 'self' and frame-ancestors 'none'.",
    )
    process.exit(1)
  }
  if (
    /fonts\.googleapis\.com|fonts\.gstatic\.com/.test(headers)
  ) {
    console.error('dist/_headers CSP must not open Google Fonts hosts.')
    process.exit(1)
  }
  if (
    !/\/fonts\/\*[\s\S]*?Access-Control-Allow-Origin:\s*\*/i.test(headers)
  ) {
    console.error(
      'dist/_headers must scope Access-Control-Allow-Origin: * to /fonts/* (crossorigin preload).',
    )
    process.exit(1)
  }
  if (
    !/\/assets\/\*[\s\S]*?Access-Control-Allow-Origin:\s*\*/i.test(headers)
  ) {
    console.error(
      'dist/_headers must scope Access-Control-Allow-Origin: * to /assets/*.',
    )
    process.exit(1)
  }
  if (
    !/Strict-Transport-Security:\s*max-age=31536000;\s*includeSubDomains;\s*preload/i.test(
      splatBlock,
    )
  ) {
    console.error(
      'dist/_headers /* must set Strict-Transport-Security: max-age=31536000; includeSubDomains; preload.',
    )
    process.exit(1)
  }
  if (!/^\/\s*\n\s*Cache-Control:\s*public,\s*max-age=0/m.test(headers)) {
    console.error('dist/_headers must short-cache HTML entry `/` (max-age=0).')
    process.exit(1)
  }
  if (
    !/\/assets\/\*[\s\S]*?Cache-Control:\s*public,\s*max-age=31536000,\s*immutable/i.test(
      headers,
    )
  ) {
    console.error('dist/_headers must long-cache hashed /assets/* as immutable.')
    process.exit(1)
  }
  if (
    !/Link:\s*<\/sitemap\.xml>;\s*rel="sitemap".*<\/llms\.txt>;\s*rel="describedby".*api-catalog.*<\/auth\.md>;\s*rel="describedby"/i.test(
      headers,
    )
  ) {
    console.error(
      'dist/_headers must keep RFC 8288 Link to sitemap + llms.txt + api-catalog + auth.md.',
    )
    process.exit(1)
  }
  if (
    !/\/\.well-known\/api-catalog[\s\S]*?Content-Type:\s*application\/linkset\+json/i.test(
      headers,
    )
  ) {
    console.error(
      'dist/_headers must set application/linkset+json on /.well-known/api-catalog.',
    )
    process.exit(1)
  }
  if (!/\/auth\.md[\s\S]*?Content-Type:\s*text\/markdown/i.test(headers)) {
    console.error('dist/_headers must set text/markdown on /auth.md.')
    process.exit(1)
  }
  if (!/\/agents\.md[\s\S]*?Content-Type:\s*text\/markdown/i.test(headers)) {
    console.error('dist/_headers must set text/markdown on /agents.md.')
    process.exit(1)
  }
  if (
    !/\/\*[\s\S]*?Content-Signal:\s*search=yes,\s*ai-train=no,\s*use=reference/i.test(
      headers,
    )
  ) {
    console.error(
      'dist/_headers must set Content-Signal search=yes, ai-train=no, use=reference on /*.',
    )
    process.exit(1)
  }
  if (!/\/favicon-48x48\.png[\s\S]*?Content-Type:\s*image\/png/i.test(headers)) {
    console.error('dist/_headers must set image/png on /favicon-48x48.png.')
    process.exit(1)
  }
  if (!/\/favicon-192x192\.png[\s\S]*?Content-Type:\s*image\/png/i.test(headers)) {
    console.error('dist/_headers must set image/png on /favicon-192x192.png.')
    process.exit(1)
  }
  if (
    !/\/site\.webmanifest[\s\S]*?Content-Type:\s*application\/manifest\+json/i.test(
      headers,
    )
  ) {
    console.error(
      'dist/_headers must set application/manifest+json on /site.webmanifest.',
    )
    process.exit(1)
  }
  if (
    !/\/og\/\*[\s\S]*?Cache-Control:\s*public,\s*max-age=86400/i.test(headers)
  ) {
    console.error('dist/_headers must cache /og/* at max-age=86400.')
    process.exit(1)
  }
  if (
    !/\/site\.webmanifest[\s\S]*?Cache-Control:\s*public,\s*max-age=3600/i.test(
      headers,
    )
  ) {
    console.error('dist/_headers must cache /site.webmanifest at max-age=3600.')
    process.exit(1)
  }
  assertAgentDiscoveryCache(headers, 'dist/_headers')
}

const blogSource = 'src/lib/blog.ts'
if (!fs.existsSync(blogSource)) {
  console.error(`${blogSource} missing — published blog flags cannot be checked.`)
  process.exit(1)
}
const blogFlags = fs.readFileSync(blogSource, 'utf8')
if (
  !blogFlags.includes("BLOG_ROBOTS = 'index, follow'") ||
  !/noindex:\s*false/.test(blogFlags) ||
  blogFlags.includes("BLOG_ROBOTS = 'noindex, follow'")
) {
  console.error(
    `${blogSource} must publish the blog with BLOG_ROBOTS index, follow and noindex:false.`,
  )
  process.exit(1)
}
const article02Flag = blogFlags.match(
  /export const ARTICLE02 = \{[\s\S]*?\n\} as const/,
)?.[0]
if (
  !article02Flag ||
  !/noindex:\s*false/.test(article02Flag) ||
  /noindex:\s*true/.test(article02Flag)
) {
  console.error(
    `${blogSource} Article02 must stay indexable (noindex: false) — Capo 4 Nov 2026.`,
  )
  process.exit(1)
}
const article02Page = 'src/pages/blog-store-os-admin-audit.tsx'
if (!fs.existsSync(article02Page)) {
  console.error(`${article02Page} missing — Article02 route cannot stay indexable.`)
  process.exit(1)
}
const article02PageSrc = fs.readFileSync(article02Page, 'utf8')
if (
  !article02PageSrc.includes('robots={BLOG_ROBOTS}') ||
  !article02PageSrc.includes('noindex={ARTICLE02.noindex}') ||
  /robots=["']noindex/i.test(article02PageSrc)
) {
  console.error(
    `${article02Page} must pass BLOG_ROBOTS (index, follow) — Capo 4 Nov 2026 keeps Article02 indexable.`,
  )
  process.exit(1)
}
const article03Flag = blogFlags.match(
  /export const ARTICLE03 = \{[\s\S]*?\n\} as const/,
)?.[0]
if (
  !article03Flag ||
  !/noindex:\s*false/.test(article03Flag) ||
  /noindex:\s*true/.test(article03Flag)
) {
  console.error(
    `${blogSource} Article03 must stay indexable (noindex: false).`,
  )
  process.exit(1)
}
const article03Page = 'src/pages/blog-nexus-paper-first.tsx'
if (!fs.existsSync(article03Page)) {
  console.error(`${article03Page} missing — Article03 route cannot stay indexable.`)
  process.exit(1)
}
const article03PageSrc = fs.readFileSync(article03Page, 'utf8')
if (
  !article03PageSrc.includes('robots={BLOG_ROBOTS}') ||
  !article03PageSrc.includes('noindex={ARTICLE03.noindex}') ||
  /robots=["']noindex/i.test(article03PageSrc)
) {
  console.error(
    `${article03Page} must pass BLOG_ROBOTS (index, follow).`,
  )
  process.exit(1)
}

const homepageTitle = 'RutinHQ Tijuana: AI, automation and e-commerce'
const homepageDescription =
  'RutinHQ builds AI systems, automation and e-commerce for businesses in Mexico. Based in Tijuana. Founder: Rafael Mejia.'
const blogShell = 'dist/prerender/blog.html'
const articleShell =
  'dist/prerender/blog-icp-gated-cold-outbound-without-rented-sdr.html'
if (!fs.existsSync(blogShell)) {
  console.error(`${blogShell} missing — crawlers would get the homepage SPA shell at /blog.`)
  process.exit(1)
}
if (!fs.existsSync(articleShell)) {
  console.error(
    `${articleShell} missing — crawlers would get the homepage SPA shell at Article01.`,
  )
  process.exit(1)
}

const blogHtml = fs.readFileSync(blogShell, 'utf8')
const articleHtml = fs.readFileSync(articleShell, 'utf8')
const articleTitle = 'RutinHQ — ICP-gated cold outbound without a rented SDR'
const blogTitle = 'Blog — systems you own'

if (!blogHtml.includes(`<title>${blogTitle}</title>`)) {
  console.error(`${blogShell} must ship unique <title>${blogTitle}</title>.`)
  process.exit(1)
}
if (blogHtml.includes(`<title>${homepageTitle}</title>`)) {
  console.error(`${blogShell} must not keep the homepage <title>.`)
  process.exit(1)
}
if (!blogHtml.includes('rel="canonical" href="https://www.rutinhq.com/blog"')) {
  console.error(`${blogShell} must canonical https://www.rutinhq.com/blog.`)
  process.exit(1)
}
if (/\bficha\b/i.test(rootInner(blogHtml))) {
  console.error(`${blogShell} EN index must not contain "ficha" (use GTM system sheet).`)
  process.exit(1)
}
if (!rootInner(blogHtml).includes('GTM system sheet')) {
  console.error(`${blogShell} EN index must link GTM system sheet, not GTM ficha.`)
  process.exit(1)
}

if (!articleHtml.includes(`<title>${articleTitle}</title>`)) {
  console.error(`${articleShell} must ship unique <title>${articleTitle}</title>.`)
  process.exit(1)
}
if (articleHtml.includes(`<title>${homepageTitle}</title>`)) {
  console.error(`${articleShell} must not keep the homepage <title>.`)
  process.exit(1)
}
if (
  !articleHtml.includes(
    'rel="canonical" href="https://www.rutinhq.com/blog/icp-gated-cold-outbound-without-rented-sdr"',
  )
) {
  console.error(`${articleShell} must canonical the Article01 www URL.`)
  process.exit(1)
}
if (!articleHtml.includes('property="og:title" content="' + articleTitle + '"')) {
  console.error(`${articleShell} must ship unique og:title for Article01.`)
  process.exit(1)
}
if (
  !articleHtml.includes(
    'hreflang="es" href="https://www.rutinhq.com/es/blog/outbound-frio-con-icp-sin-sdr-rentado"',
  )
) {
  console.error(`${articleShell} must hreflang to the ES Article01 URL.`)
  process.exit(1)
}

const esBlogShell = 'dist/prerender/es-blog.html'
const esArticleShell =
  'dist/prerender/es-blog-outbound-frio-con-icp-sin-sdr-rentado.html'
if (!fs.existsSync(esBlogShell) || !fs.existsSync(esArticleShell)) {
  console.error('ES blog prerender shells missing.')
  process.exit(1)
}
const esBlogHtml = fs.readFileSync(esBlogShell, 'utf8')
const esBlogTitle = 'Blog — sistemas que usted posee'
if (!esBlogHtml.includes(`<title>${esBlogTitle}</title>`)) {
  console.error(`${esBlogShell} must ship unique ES index <title>.`)
  process.exit(1)
}
if (esBlogHtml.includes(`<title>${homepageTitle}</title>`)) {
  console.error(`${esBlogShell} must not keep the homepage <title>.`)
  process.exit(1)
}
if (!esBlogHtml.includes('rel="canonical" href="https://www.rutinhq.com/es/blog"')) {
  console.error(`${esBlogShell} must canonical https://www.rutinhq.com/es/blog.`)
  process.exit(1)
}
if (/\bficha\b/i.test(rootInner(esBlogHtml))) {
  console.error(
    `${esBlogShell} ES index must not contain "ficha" (use hoja de sistema GTM).`,
  )
  process.exit(1)
}
if (!rootInner(esBlogHtml).includes('hoja de sistema GTM')) {
  console.error(`${esBlogShell} ES index must link hoja de sistema GTM.`)
  process.exit(1)
}
const esArticleHtml = fs.readFileSync(esArticleShell, 'utf8')
const esArticleTitle = 'RutinHQ — Prospección en frío con perfil de cliente ideal (ICP) — sin SDR rentado'
if (!esArticleHtml.includes(`<title>${esArticleTitle}</title>`)) {
  console.error(`${esArticleShell} must ship unique ES Article01 <title>.`)
  process.exit(1)
}
if (esArticleHtml.includes(`<title>${homepageTitle}</title>`)) {
  console.error(`${esArticleShell} must not keep the homepage <title>.`)
  process.exit(1)
}

const article02Shell = 'dist/prerender/blog-shopify-admin-audit-before-ads.html'
const article02EsShellEarly =
  'dist/prerender/es-blog-auditoria-panel-shopify-antes-de-anuncios.html'
const article03Shell =
  'dist/prerender/blog-agentic-marketing-paper-first-before-ads.html'
const article03EsShell =
  'dist/prerender/es-blog-marketing-agentico-en-papel-antes-de-anuncios.html'
for (const file of [
  blogShell,
  articleShell,
  article02Shell,
  article03Shell,
  esBlogShell,
  esArticleShell,
  article02EsShellEarly,
  article03EsShell,
]) {
  assertBlogPublishRobots(file)
}

const esMarketing = [
  {
    file: 'dist/prerender/es.html',
    path: '/es',
    title: 'RutinHQ Tijuana: IA, automatización y e-commerce',
    description:
      'RutinHQ: sistemas de IA, automatización y e-commerce para negocios en México. Tijuana. Fundador: Rafael Mejia.',
  },
  {
    file: 'dist/prerender/es-gtm-os.html',
    path: '/es/gtm-os',
    title: 'RutinHQ — GTM OS — prospección en frío que se queda con usted',
    description:
      'Prospección en frío que se queda con usted. Un sistema de prospección B2B en frío instalado en su equipo.',
  },
  {
    file: 'dist/prerender/es-store-os.html',
    path: '/es/store-os',
    title: 'RutinHQ — STORE OS — la tienda convierte, se encuentra y recupera ventas',
    description:
      'Haga que la tienda convierta, se encuentre y recupere ventas. Conversión, catálogo, velocidad y visibilidad en Google y buscadores de IA para Shopify en México.',
  },
  {
    file: 'dist/prerender/es-local-os.html',
    path: '/es/local-os',
    title: 'RutinHQ — LOCAL OS — visibilidad local y citas en México',
    description:
      'Visibilidad real en Google Maps y en la búsqueda local, ficha clara, y un camino a citas o mensajes para negocios locales en México. Sin anuncios y sin iguala inflada.',
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    path: '/es/nexus-os',
    title: 'RutinHQ — NEXUS OS — marketing agéntico en papel primero',
    description:
      'Marketing agéntico — primero en papel, anuncios solo con aprobación explícita. Estrategia → Social → Ads.',
  },
  {
    file: 'dist/prerender/es-business-os.html',
    path: '/es/business-os',
    title: 'RutinHQ — BUSINESS OS — valide su idea con datos',
    description:
      'Antes de invertir, sepa con datos si su idea tiene futuro. Análisis, fuentes y un plan de negocios a la medida. Nace de LEARN OS.',
  },
  {
    file: 'dist/prerender/es-learn-os.html',
    path: '/es/learn-os',
    title: 'RutinHQ — LEARN OS — aprenda IA para operar su negocio',
    description:
      'Rama educativa de RutinHQ: capacitación práctica en IA, agentes y sistemas reales de trabajo. De usar la IA por encima a operar flujos que ahorran horas.',
  },
  {
    file: 'dist/prerender/es-diagnostico-ia.html',
    path: '/es/diagnostico-ia',
    title: 'RutinHQ — Diagnóstico de madurez en inteligencia artificial',
    description:
      'Dos minutos para ver cómo usa hoy su negocio la inteligencia artificial y qué línea de RutinHQ le encaja después. No se guarda nada.',
  },
]

const esTitles = new Set()
for (const route of esMarketing) {
  if (!fs.existsSync(route.file)) {
    console.error(`${route.file} missing — crawlers would get the EN homepage shell at ${route.path}.`)
    process.exit(1)
  }
  const html = fs.readFileSync(route.file, 'utf8')
  if (!html.includes(`<title>${route.title}</title>`)) {
    console.error(`${route.file} must ship unique <title>${route.title}</title>.`)
    process.exit(1)
  }
  if (html.includes(`<title>${homepageTitle}</title>`)) {
    console.error(`${route.file} must not keep the homepage <title>.`)
    process.exit(1)
  }
  if (
    !html.includes(
      `rel="canonical" href="https://www.rutinhq.com${route.path}"`,
    )
  ) {
    console.error(`${route.file} must canonical https://www.rutinhq.com${route.path}.`)
    process.exit(1)
  }
  if (!html.includes(`content="${route.description}"`)) {
    console.error(`${route.file} must ship unique ES description.`)
    process.exit(1)
  }
  if (!html.includes('property="og:locale" content="es_MX"')) {
    console.error(`${route.file} must set og:locale es_MX.`)
    process.exit(1)
  }
  const expectedLang =
    route.path === '/es/local-os' ? '<html lang="es-MX">' : '<html lang="es">'
  if (!html.includes(expectedLang)) {
    console.error(`${route.file} must set ${expectedLang}.`)
    process.exit(1)
  }
  esTitles.add(route.title)
}
if (esTitles.size !== esMarketing.length) {
  console.error('ES hub + LP prerender titles must be unique from each other.')
  process.exit(1)
}

const enJson = JSON.parse(fs.readFileSync('src/locales/en.json', 'utf8'))
const esJson = JSON.parse(fs.readFileSync('src/locales/es.json', 'utf8'))

function keyTree(value, prefix = '') {
  if (Array.isArray(value)) {
    return value.flatMap((_, index) => keyTree(value[index], `${prefix}[${index}]`))
  }
  if (value && typeof value === 'object') {
    return Object.keys(value).flatMap((key) =>
      keyTree(value[key], prefix ? `${prefix}.${key}` : key),
    )
  }
  return [prefix]
}

function lookup(obj, path) {
  return path.split('.').reduce((acc, key) => acc?.[key], obj)
}

const enKeys = keyTree(enJson).sort()
const esKeys = keyTree(esJson).sort()
const enOnly = enKeys.filter((key) => !esKeys.includes(key))
const esOnly = esKeys.filter((key) => !enKeys.includes(key))
if (enOnly.length || esOnly.length) {
  console.error('src/locales/es.json must have the same key tree as en.json.')
  for (const key of enOnly) console.error(`  missing on ES: ${key}`)
  for (const key of esOnly) console.error(`  extra on ES: ${key}`)
  process.exit(1)
}
if (enKeys.includes('store.how.items[4]') || esKeys.includes('store.how.items[4]')) {
  console.error(
    'store.how must not keep ads/creatives as a fifth how-step; that exclusion lives in notWhat/FAQ.',
  )
  process.exit(1)
}

const mustDiffer = [
  'common.ctaPrimary',
  'common.ctaPrimaryShort',
  'common.ctaPrimarySuffix',
  'common.ctaDocs',
  'common.ctaEmailSecondary',
  'hub.eyebrow',
  'hub.headline',
  'hub.subhead',
  'gtm.hero.headline',
  'gtm.hero.subhead',
  'store.hero.headline',
  'store.hero.subhead',
  'nexus.hero.headline',
  'nexus.hero.subhead',
  'cards.gtm.thesis',
  'cards.gtm.cta',
  'cards.store.thesis',
  'cards.store.cta',
  'cards.nexus.thesis',
  'cards.nexus.cta',
  'cards.local.thesis',
  'cards.business.thesis',
  'cards.learn.thesis',
  'seo.hubTitle',
  'seo.hubDescription',
  'seo.gtmTitle',
  'seo.gtmDescription',
  'seo.storeTitle',
  'seo.storeDescription',
  'seo.nexusTitle',
  'seo.nexusDescription',
  'seo.localTitle',
  'seo.localDescription',
  'seo.businessTitle',
  'seo.learnTitle',
  'seo.diagnosticTitle',
  'diagnostic.headline',
  'hub.faq.title',
  'gtm.faq.title',
  'store.faq.title',
  'nexus.faq.title',
  'common.skipToContent',
  'common.agents',
  'seo.agentsTitle',
  'seo.agentsDescription',
  'seo.agentsAuthTitle',
  'agents.headline',
  'agentsAuth.headline',
]
for (const key of mustDiffer) {
  if (lookup(enJson, key) === lookup(esJson, key)) {
    console.error(`${key} must not fall back to the English marketing string on ES.`)
    process.exit(1)
  }
}

const linksSource = fs.readFileSync('src/lib/links.ts', 'utf8')
if (!linksSource.includes('https://calendly.com/rutinhq/30min')) {
  console.error('Guide/blog may keep https://calendly.com/rutinhq/30min in links.ts.')
  process.exit(1)
}
const pathsSource = fs.readFileSync('src/lib/i18n/paths.ts', 'utf8')
if (
  !pathsSource.includes('ARTICLE01_PATHS') ||
  !pathsSource.includes('ARTICLE02_PATHS') ||
  !pathsSource.includes('ARTICLE03_PATHS')
) {
  console.error(
    'src/lib/i18n/paths.ts localePath must map all three EN/ES blog article slug pairs.',
  )
  process.exit(1)
}
const headerSource = fs.readFileSync('src/layouts/parts/Header.tsx', 'utf8')
const ctasSource = fs.readFileSync('src/components/Ctas.tsx', 'utf8')
const footerSource = fs.readFileSync('src/layouts/parts/Footer.tsx', 'utf8')
for (const [name, source] of [
  ['Header', headerSource],
  ['Footer', footerSource],
  ['Ctas', ctasSource],
]) {
  if (!source.includes('CALENDLY_URL')) {
    console.error(`${name} primary Talk CTA must use CALENDLY_URL.`)
    process.exit(1)
  }
  if (!source.includes('target="_blank"') || !source.includes('rel="noopener noreferrer"')) {
    console.error(`${name} Calendly CTA must open in a new tab with rel=noopener noreferrer.`)
    process.exit(1)
  }
}
if (headerSource.includes('talkMailtoForPath') || footerSource.includes('talkMailtoForPath')) {
  console.error('Header/Footer Talk CTA must not use talkMailtoForPath (Calendly is primary).')
  process.exit(1)
}
if (!ctasSource.includes('CALENDLY_URL') || !ctasSource.includes('ctaEmailSecondary')) {
  console.error('Ctas primary Talk button must be Calendly, with a secondary email line.')
  process.exit(1)
}
if (!ctasSource.includes('mailtoHref') || !ctasSource.includes('MAILTO_EMAIL')) {
  console.error('Ctas must keep mailtoHref as the secondary email (default MAILTO_EMAIL).')
  process.exit(1)
}
if (!footerSource.includes('MAILTO_EMAIL') || !footerSource.includes('EmailLink')) {
  console.error('Footer email line must use MAILTO_EMAIL inside EmailLink (email_off).')
  process.exit(1)
}

const robots = 'dist/robots.txt'
if (!fs.existsSync(robots)) {
  console.error(`${robots} missing — deploy would fall back to SPA HTML at /robots.txt.`)
  process.exit(1)
}
const robotsBody = fs.readFileSync(robots, 'utf8')
if (/<!doctype html|<html[\s>]/i.test(robotsBody)) {
  console.error(`${robots} must be text, not HTML.`)
  process.exit(1)
}
if (!robotsBody.includes('Sitemap: https://www.rutinhq.com/sitemap.xml')) {
  console.error(`${robots} must include the www sitemap line.`)
  process.exit(1)
}
if (!robotsBody.includes('Disallow: /prerender/')) {
  console.error(`${robots} must Disallow /prerender/ (internal crawl shells).`)
  process.exit(1)
}
if (!robotsBody.includes('Disallow: /guide-kb.json')) {
  console.error(`${robots} must Disallow /guide-kb.json.`)
  process.exit(1)
}
if (!robotsBody.includes('Content-Signal: search=yes,ai-train=no,use=reference')) {
  console.error(`${robots} must keep Content-Signal search=yes,ai-train=no,use=reference.`)
  process.exit(1)
}
for (const bot of ['GPTBot', 'ClaudeBot', 'Google-Extended']) {
  if (!new RegExp(`User-agent:\\s*${bot}\\s*Allow:\\s*/`, 'i').test(robotsBody)) {
    console.error(`${robots} must Allow: / for ${bot} (AI Crawl Allow).`)
    process.exit(1)
  }
  if (new RegExp(`User-agent:\\s*${bot}\\s*Disallow:\\s*/\\s*$`, 'im').test(robotsBody)) {
    console.error(`${robots} must not Disallow: / for ${bot}.`)
    process.exit(1)
  }
}
if (/Disallow:\s*\/blog/i.test(robotsBody)) {
  console.error(
    `${robots} must not Disallow /blog — Article02 and the rest of the blog stay crawlable.`,
  )
  process.exit(1)
}

const htmlShell = /<!doctype html|<html[\s>]/i
const forbiddenLlms = /fzf\.dev|fuzzyflags|\bfzf\b|\bcapo\b|\$\d[\d,]*/i
const llmsRequired = [
  'https://www.rutinhq.com/',
  'https://www.rutinhq.com/gtm-os',
  'https://www.rutinhq.com/store-os',
  'https://www.rutinhq.com/nexus-os',
  'https://www.rutinhq.com/local-os',
  'https://www.rutinhq.com/es/local-os',
  'https://www.rutinhq.com/es/store-os',
  'https://www.rutinhq.com/negocios-locales',
  'https://www.rutinhq.com/business-os',
  'https://www.rutinhq.com/learn-os',
  'https://www.rutinhq.com/blog',
  'https://www.rutinhq.com/blog/icp-gated-cold-outbound-without-rented-sdr',
  'https://www.rutinhq.com/blog/shopify-admin-audit-before-ads',
  'https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads',
  'https://www.rutinhq.com/ai-check',
  'https://docs.rutinhq.com/catalog/',
  'strategy@rutinhq.com',
  'https://calendly.com/rutinhq/30min',
  'https://www.rutinhq.com/agents',
  'https://www.rutinhq.com/agents.md',
  'https://www.rutinhq.com/auth.md',
  'https://www.rutinhq.com/.well-known/api-catalog',
]
const llmsFullRequired = [
  ...llmsRequired,
  'https://www.rutinhq.com/es/blog',
  'https://www.rutinhq.com/es/blog/outbound-frio-con-icp-sin-sdr-rentado',
  'https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios',
  'https://www.rutinhq.com/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
  'https://www.rutinhq.com/es/business-os',
  'https://www.rutinhq.com/es/learn-os',
  'https://www.rutinhq.com/es/local-os',
  'https://www.rutinhq.com/es/diagnostico-ia',
  'https://docs.rutinhq.com/catalog/gtm-os/',
  'https://docs.rutinhq.com/catalog/store-os/',
  'https://docs.rutinhq.com/catalog/nexus-os/',
  'https://www.rutinhq.com/llms.txt',
  'https://www.rutinhq.com/agents/auth',
]

for (const spec of [
  {
    file: 'dist/llms.txt',
    required: [...llmsRequired, 'https://www.rutinhq.com/llms-full.txt'],
  },
  { file: 'dist/llms-full.txt', required: llmsFullRequired },
]) {
  if (!fs.existsSync(spec.file)) {
    console.error(
      `${spec.file} missing — deploy would fall back to SPA HTML at that path.`,
    )
    process.exit(1)
  }
  const body = fs.readFileSync(spec.file, 'utf8')
  if (htmlShell.test(body)) {
    console.error(`${spec.file} must be plain text, not HTML.`)
    process.exit(1)
  }
  if (forbiddenLlms.test(body)) {
    console.error(
      `${spec.file} must not invent prices or mention fzf / FuzzyFlags / Capo.`,
    )
    process.exit(1)
  }
  if (/DRAFT outline/i.test(body)) {
    console.error(`${spec.file} must not label the Shopify article as a DRAFT outline.`)
    process.exit(1)
  }
  for (const needle of spec.required) {
    if (!body.includes(needle)) {
      console.error(`${spec.file} must include ${needle}.`)
      process.exit(1)
    }
  }
}
const builtTextRoots = [
  'dist/llms.txt',
  'dist/llms-full.txt',
  ...fs
    .readdirSync('dist/prerender')
    .filter((name) => name.endsWith('.html'))
    .map((name) => `dist/prerender/${name}`),
]
for (const file of builtTextRoots) {
  const body = fs.readFileSync(file, 'utf8')
  if (/draft outline/i.test(body)) {
    console.error(`${file} must not contain "draft outline".`)
    process.exit(1)
  }
}

const skuShells = [
  {
    file: 'dist/prerender/gtm-os.html',
    title: 'RutinHQ — GTM OS — outbound that stays yours',
    canonical: 'https://www.rutinhq.com/gtm-os',
  },
  {
    file: 'dist/prerender/store-os.html',
    title: 'RutinHQ — STORE OS — convert, get found, and recover sales',
    canonical: 'https://www.rutinhq.com/store-os',
  },
  {
    file: 'dist/prerender/nexus-os.html',
    title: 'RutinHQ — NEXUS OS — paper first, Ads only when signed',
    canonical: 'https://www.rutinhq.com/nexus-os',
  },
  {
    file: 'dist/prerender/es.html',
    title: 'RutinHQ Tijuana: IA, automatización y e-commerce',
    canonical: 'https://www.rutinhq.com/es',
  },
  {
    file: 'dist/prerender/es-gtm-os.html',
    title: 'RutinHQ — GTM OS — prospección en frío que se queda con usted',
    canonical: 'https://www.rutinhq.com/es/gtm-os',
  },
  {
    file: 'dist/prerender/es-store-os.html',
    title: 'RutinHQ — STORE OS — la tienda convierte, se encuentra y recupera ventas',
    canonical: 'https://www.rutinhq.com/es/store-os',
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    title: 'RutinHQ — NEXUS OS — marketing agéntico en papel primero',
    canonical: 'https://www.rutinhq.com/es/nexus-os',
  },
  {
    file: 'dist/prerender/negocios-locales.html',
    title: 'RutinHQ — LOCAL OS — visibilidad local y citas en México',
    canonical: 'https://www.rutinhq.com/negocios-locales',
  },
  {
    file: 'dist/prerender/es-local-os.html',
    title: 'RutinHQ — LOCAL OS — visibilidad local y citas en México',
    canonical: 'https://www.rutinhq.com/es/local-os',
  },
  {
    file: 'dist/prerender/local-os.html',
    title: 'RutinHQ — LOCAL OS — local visibility and bookings in Mexico',
    canonical: 'https://www.rutinhq.com/local-os',
  },
  {
    file: 'dist/prerender/business-os.html',
    title: 'RutinHQ — BUSINESS OS — validate the idea with data',
    canonical: 'https://www.rutinhq.com/business-os',
  },
  {
    file: 'dist/prerender/es-business-os.html',
    title: 'RutinHQ — BUSINESS OS — valide su idea con datos',
    canonical: 'https://www.rutinhq.com/es/business-os',
  },
  {
    file: 'dist/prerender/learn-os.html',
    title: 'RutinHQ — LEARN OS — learn AI to run the business',
    canonical: 'https://www.rutinhq.com/learn-os',
  },
  {
    file: 'dist/prerender/es-learn-os.html',
    title: 'RutinHQ — LEARN OS — aprenda IA para operar su negocio',
    canonical: 'https://www.rutinhq.com/es/learn-os',
  },
  {
    file: 'dist/prerender/ai-check.html',
    title: 'RutinHQ — AI maturity check',
    canonical: 'https://www.rutinhq.com/ai-check',
  },
  {
    file: 'dist/prerender/es-diagnostico-ia.html',
    title: 'RutinHQ — Diagnóstico de madurez en inteligencia artificial',
    canonical: 'https://www.rutinhq.com/es/diagnostico-ia',
  },
]

for (const shell of skuShells) {
  if (!fs.existsSync(shell.file)) {
    console.error(`${shell.file} missing — crawlers would get the homepage SPA shell.`)
    process.exit(1)
  }
  const html = fs.readFileSync(shell.file, 'utf8')
  if (!html.includes(`<title>${shell.title}</title>`)) {
    console.error(`${shell.file} must ship unique <title>${shell.title}</title>.`)
    process.exit(1)
  }
  if (html.includes(`<title>${homepageTitle}</title>`)) {
    console.error(`${shell.file} must not keep the homepage <title>.`)
    process.exit(1)
  }
  if (!html.includes(`rel="canonical" href="${shell.canonical}"`)) {
    console.error(`${shell.file} must canonical ${shell.canonical}.`)
    process.exit(1)
  }
  if (!html.includes(`property="og:title" content="${shell.title}"`)) {
    console.error(`${shell.file} must ship unique og:title.`)
    process.exit(1)
  }
  if (!html.includes(`property="og:url" content="${shell.canonical}"`)) {
    console.error(`${shell.file} must ship unique og:url.`)
    process.exit(1)
  }
  if (!html.includes(`name="twitter:title" content="${shell.title}"`)) {
    console.error(`${shell.file} must keep twitter:title.`)
    process.exit(1)
  }
  if (!html.includes('property="og:site_name" content="RutinHQ"')) {
    console.error(`${shell.file} must keep og:site_name.`)
    process.exit(1)
  }
}

const localOsShell = 'dist/prerender/negocios-locales.html'
const localOsHtml = fs.readFileSync(localOsShell, 'utf8')
if (!localOsHtml.includes('<html lang="es-MX">')) {
  console.error(`${localOsShell} must set <html lang="es-MX">.`)
  process.exit(1)
}
if (!localOsHtml.includes('property="og:locale" content="es_MX"')) {
  console.error(`${localOsShell} must set og:locale es_MX.`)
  process.exit(1)
}
if (
  !localOsHtml.includes(
    'content="Visibilidad real en Google Maps y en la búsqueda local, ficha clara, y un camino a citas o mensajes para negocios locales en México. Sin anuncios y sin iguala inflada."',
  )
) {
  console.error(`${localOsShell} must ship the approved meta description.`)
  process.exit(1)
}
const officialLocalOsEsShell = 'dist/prerender/es-local-os.html'
const officialLocalOsEsHtml = fs.readFileSync(officialLocalOsEsShell, 'utf8')
if (!officialLocalOsEsHtml.includes('<html lang="es-MX">')) {
  console.error(`${officialLocalOsEsShell} must set <html lang="es-MX">.`)
  process.exit(1)
}
if (!officialLocalOsEsHtml.includes('href="/local-os"')) {
  console.error(`${officialLocalOsEsShell} language switch must point EN to /local-os.`)
  process.exit(1)
}
if (!fs.readFileSync('dist/prerender/local-os.html', 'utf8').includes('href="/es/local-os"')) {
  console.error('dist/prerender/local-os.html language switch must point ES to /es/local-os.')
  process.exit(1)
}
if (!fs.readFileSync('dist/prerender/store-os.html', 'utf8').includes('href="/es/store-os"')) {
  console.error('dist/prerender/store-os.html language switch must point ES to /es/store-os.')
  process.exit(1)
}
if (!fs.readFileSync('dist/prerender/es-store-os.html', 'utf8').includes('href="/store-os"')) {
  console.error('dist/prerender/es-store-os.html language switch must point EN to /store-os.')
  process.exit(1)
}
if (
  /\bCapo\b/i.test(localOsHtml) ||
  /Gutiérrez Legal/i.test(localOsHtml) ||
  /Raíz Estudio/i.test(localOsHtml)
) {
  console.error(
    `${localOsShell} must not mention Capo, Gutiérrez Legal, or Raíz Estudio.`,
  )
  process.exit(1)
}
if (/TalkTalk to RutinHQ/.test(fs.readFileSync('dist/index.html', 'utf8'))) {
  console.error('dist/index.html must not concatenate Talk + Talk to RutinHQ.')
  process.exit(1)
}
if (!fs.readFileSync('dist/index.html', 'utf8').includes('href="/local-os"')) {
  console.error('dist/index.html must link the LOCAL OS card to /local-os.')
  process.exit(1)
}
if (!fs.readFileSync('dist/prerender/es.html', 'utf8').includes('href="/es/local-os"')) {
  console.error('dist/prerender/es.html must link the LOCAL OS card to /es/local-os.')
  process.exit(1)
}
for (const href of [
  '/es/gtm-os',
  '/es/store-os',
  '/es/nexus-os',
  '/es/business-os',
  '/es/learn-os',
  '/es/diagnostico-ia',
]) {
  if (!localOsHtml.includes(`href="${href}"`)) {
    console.error(`${localOsShell} header/footer must link LOCAL OS visitors to ${href}.`)
    process.exit(1)
  }
  if (!officialLocalOsEsHtml.includes(`href="${href}"`)) {
    console.error(`${officialLocalOsEsShell} header/footer must link LOCAL OS visitors to ${href}.`)
    process.exit(1)
  }
}
if (
  /\bCapo\b/i.test(officialLocalOsEsHtml) ||
  /Gutiérrez Legal/i.test(officialLocalOsEsHtml) ||
  /Raíz Estudio/i.test(officialLocalOsEsHtml)
) {
  console.error(
    `${officialLocalOsEsShell} must not mention Capo, Gutiérrez Legal, or Raíz Estudio.`,
  )
  process.exit(1)
}
const reverseLocalOsEnShells = [
  'dist/index.html',
  'dist/prerender/gtm-os.html',
  'dist/prerender/store-os.html',
  'dist/prerender/nexus-os.html',
  'dist/prerender/business-os.html',
  'dist/prerender/learn-os.html',
  'dist/prerender/ai-check.html',
]
for (const file of reverseLocalOsEnShells) {
  if (!fs.readFileSync(file, 'utf8').includes('href="/local-os"')) {
    console.error(`${file} must keep a reverse link to /local-os.`)
    process.exit(1)
  }
}
const reverseLocalOsEsShells = [
  'dist/prerender/es.html',
  'dist/prerender/es-gtm-os.html',
  'dist/prerender/es-store-os.html',
  'dist/prerender/es-nexus-os.html',
  'dist/prerender/es-business-os.html',
  'dist/prerender/es-learn-os.html',
  'dist/prerender/es-diagnostico-ia.html',
]
for (const file of reverseLocalOsEsShells) {
  if (!fs.readFileSync(file, 'utf8').includes('href="/es/local-os"')) {
    console.error(`${file} must keep a reverse link to /es/local-os.`)
    process.exit(1)
  }
}
if (
  headerSource.includes('OS_NAV') ||
  headerSource.includes("t('nav.systems')") ||
  /<details/.test(headerSource)
) {
  console.error(
    'Header must not render a Systems menu — OS lines live in hub cards and Footer.',
  )
  process.exit(1)
}
if (!footerSource.includes('OS_NAV')) {
  console.error('Footer must keep OS_NAV for the public OS lines.')
  process.exit(1)
}

const hubHtml = fs.readFileSync('dist/index.html', 'utf8')
if (/TalkTalk/i.test(hubHtml)) {
  console.error('dist/index.html must not contain TalkTalk.')
  process.exit(1)
}

function headerInner(html) {
  return (html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i) || [])[1] || ''
}
for (const spec of [
  { file: 'dist/index.html', html: hubHtml, cta: 'Talk to us' },
  {
    file: 'dist/prerender/es.html',
    html: fs.readFileSync('dist/prerender/es.html', 'utf8'),
    cta: 'Hablar con nosotros',
  },
]) {
  const bar = headerInner(spec.html)
  if (!bar) {
    console.error(`${spec.file} must render a <header>.`)
    process.exit(1)
  }
  if (
    /Systems|Sistemas|GTM OS|STORE OS|NEXUS OS|LOCAL OS|BUSINESS OS|LEARN OS/.test(
      bar,
    )
  ) {
    console.error(
      `${spec.file} header must be logo + ES|EN + primary CTA only — no Systems menu or OS buttons.`,
    )
    process.exit(1)
  }
  if (!bar.includes(spec.cta)) {
    console.error(`${spec.file} header must show the primary CTA «${spec.cta}».`)
    process.exit(1)
  }
}

const articleLocalePairs = [
  {
    file: article02Shell,
    esHref: '/es/blog/auditoria-panel-shopify-antes-de-anuncios',
    badHref: '/es/blog/shopify-admin-audit-before-ads',
  },
  {
    file: article02EsShellEarly,
    enHref: '/blog/shopify-admin-audit-before-ads',
  },
  {
    file: article03Shell,
    esHref: '/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
    badHref: '/es/blog/agentic-marketing-paper-first-before-ads',
  },
  {
    file: article03EsShell,
    enHref: '/blog/agentic-marketing-paper-first-before-ads',
  },
]
for (const pair of articleLocalePairs) {
  const bar = headerInner(fs.readFileSync(pair.file, 'utf8'))
  if (pair.esHref && !bar.includes(`href="${pair.esHref}"`)) {
    console.error(
      `${pair.file} header ES switcher must point to ${pair.esHref}.`,
    )
    process.exit(1)
  }
  if (pair.enHref && !bar.includes(`href="${pair.enHref}"`)) {
    console.error(
      `${pair.file} header EN switcher must point to ${pair.enHref}.`,
    )
    process.exit(1)
  }
  if (pair.badHref && bar.includes(`href="${pair.badHref}"`)) {
    console.error(
      `${pair.file} header must not invent a prefixed EN slug ${pair.badHref}.`,
    )
    process.exit(1)
  }
}
if (
  !hubHtml.includes('Installable operating systems') ||
  !hubHtml.includes('BUSINESS OS') ||
  !hubHtml.includes('LEARN OS')
) {
  console.error('dist/index.html must describe the public OS lines including BUSINESS OS and LEARN OS.')
  process.exit(1)
}
if (!/href="\/es"[^>]*>\s*ES\s*</.test(hubHtml) && !hubHtml.includes('href="/es"')) {
  console.error('dist/index.html language selector must link ES to /es.')
  process.exit(1)
}
const gtmHtml = fs.readFileSync('dist/prerender/gtm-os.html', 'utf8')
if (/\bHoD\b/.test(gtmHtml) || /Commercial Architect/.test(gtmHtml) || /\bM0\b/.test(gtmHtml)) {
  console.error('dist/prerender/gtm-os.html must not keep internal jargon (HoD, Commercial Architect, M0).')
  process.exit(1)
}
if (!gtmHtml.includes('>Home<') && !gtmHtml.includes('>Home</a>')) {
  console.error('dist/prerender/gtm-os.html must show a Home breadcrumb, not a bare slash.')
  process.exit(1)
}
const gtmSource = fs.readFileSync('src/pages/gtm-os.tsx', 'utf8')
if ((gtmSource.match(/<Ctas\b/g) || []).length !== 1) {
  console.error('src/pages/gtm-os.tsx must keep a single Ctas block (no duplicate CTA).')
  process.exit(1)
}
const storeHtml = fs.readFileSync('dist/prerender/store-os.html', 'utf8')
if (/\bDawn\b/.test(storeHtml) || /\bscorecard\b/i.test(storeHtml) || /\bDTC\b/.test(storeHtml)) {
  console.error('dist/prerender/store-os.html must not keep internal jargon (Dawn, scorecard, DTC).')
  process.exit(1)
}

const relatedReadingNeedles = [
  {
    file: 'dist/prerender/gtm-os.html',
    href: '/blog/icp-gated-cold-outbound-without-rented-sdr',
    label: 'Related reading:',
    title: 'ICP-gated cold outbound without a rented SDR',
  },
  {
    file: 'dist/prerender/es-gtm-os.html',
    href: '/es/blog/outbound-frio-con-icp-sin-sdr-rentado',
    label: 'Lectura relacionada:',
    title:
      'Prospección en frío con perfil de cliente ideal (ICP) — sin SDR rentado',
  },
  {
    file: 'dist/prerender/store-os.html',
    href: '/blog/shopify-admin-audit-before-ads',
    label: 'Related reading:',
    title: 'Shopify Admin audit before you buy ads',
  },
  {
    file: 'dist/prerender/es-store-os.html',
    href: '/es/blog/auditoria-panel-shopify-antes-de-anuncios',
    label: 'Lectura relacionada:',
    title: 'Auditoría del panel de Shopify antes de comprar anuncios',
  },
  {
    file: 'dist/prerender/nexus-os.html',
    href: '/blog/agentic-marketing-paper-first-before-ads',
    label: 'Related reading:',
    title: 'Agentic marketing: paper first, Ads only when signed',
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    href: '/es/blog/marketing-agentico-en-papel-antes-de-anuncios',
    label: 'Lectura relacionada:',
    title: 'Marketing agéntico en papel antes de comprar anuncios',
  },
]
for (const spec of relatedReadingNeedles) {
  const html = fs.readFileSync(spec.file, 'utf8')
  if (
    !html.includes(spec.label) ||
    !html.includes(`href="${spec.href}"`) ||
    !html.includes(spec.title)
  ) {
    console.error(
      `${spec.file} must include a related-reading link to ${spec.href}.`,
    )
    process.exit(1)
  }
}
const esStoreRelatedHtml = fs.readFileSync(
  'dist/prerender/es-store-os.html',
  'utf8',
)
if (esStoreRelatedHtml.includes('/blog/shopify-admin-audit-before-ads')) {
  console.error(
    'dist/prerender/es-store-os.html must link the ES STORE OS article, not the EN URL.',
  )
  process.exit(1)
}

const talkClusters = [
  {
    file: 'dist/prerender/gtm-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=GTM%20OS%20%E2%80%94%20fit%20call',
    docs: 'https://docs.rutinhq.com/catalog/gtm-os/',
    read: 'Read the system',
    emailLine: 'or email',
  },
  {
    file: 'dist/prerender/store-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=STORE%20OS%20%E2%80%94%20fit%20call',
    docs: 'https://docs.rutinhq.com/catalog/store-os/',
    read: 'Read the system',
    emailLine: 'or email',
  },
  {
    file: 'dist/prerender/nexus-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=NEXUS%20OS%20%E2%80%94%20fit%20call',
    docs: 'https://docs.rutinhq.com/catalog/nexus-os/',
    read: 'Read the system',
    emailLine: 'or email',
  },
  {
    file: 'dist/prerender/es-gtm-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=GTM%20OS%20%E2%80%94%20llamada%20de%20encaje',
    docs: 'https://docs.rutinhq.com/catalog/gtm-os/',
    read: 'Leer el sistema',
    emailLine: 'o escríbanos a',
  },
  {
    file: 'dist/prerender/es-store-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=STORE%20OS%20%E2%80%94%20llamada%20de%20encaje',
    docs: 'https://docs.rutinhq.com/catalog/store-os/',
    read: 'Leer el sistema',
    emailLine: 'o escríbanos a',
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    mailto: 'mailto:strategy@rutinhq.com?subject=NEXUS%20OS%20%E2%80%94%20llamada%20de%20encaje',
    docs: 'https://docs.rutinhq.com/catalog/nexus-os/',
    read: 'Leer el sistema',
    emailLine: 'o escríbanos a',
  },
]
const calendlyHref = 'https://calendly.com/rutinhq/30min'
for (const shell of talkClusters) {
  const html = fs.readFileSync(shell.file, 'utf8')
  if (!html.includes(`href="${calendlyHref}"`)) {
    console.error(`${shell.file} must use Talk Calendly ${calendlyHref}.`)
    process.exit(1)
  }
  if (!html.includes(`href="${shell.mailto}"`)) {
    console.error(`${shell.file} must keep secondary email ${shell.mailto}.`)
    process.exit(1)
  }
  if (!html.includes(shell.emailLine)) {
    console.error(`${shell.file} must keep «${shell.emailLine}» as the secondary email line.`)
    process.exit(1)
  }
  if (!html.includes(`href="${shell.docs}"`)) {
    console.error(`${shell.file} must keep Read the system → ${shell.docs}.`)
    process.exit(1)
  }
  if (!html.includes(shell.read)) {
    console.error(`${shell.file} must keep «${shell.read}» on the LP cluster.`)
    process.exit(1)
  }
}

const homepage = fs.readFileSync('dist/index.html', 'utf8')
if (!homepage.includes(`<title>${homepageTitle}</title>`)) {
  console.error('dist/index.html must keep the hub <title>.')
  process.exit(1)
}
if (!homepage.includes('rel="canonical" href="https://www.rutinhq.com/"')) {
  console.error('dist/index.html must canonical the hub.')
  process.exit(1)
}
assertSingleCrawlTags('dist/index.html', homepage)
if (!homepage.includes(`name="twitter:title" content="${homepageTitle}"`)) {
  console.error('dist/index.html must emit twitter:title matching the hub title.')
  process.exit(1)
}
if (
  !homepage.includes(`name="twitter:description" content="${homepageDescription}"`)
) {
  console.error('dist/index.html must emit twitter:description matching the hub description.')
  process.exit(1)
}
if (!homepage.includes('property="og:url" content="https://www.rutinhq.com/"')) {
  console.error('dist/index.html must emit og:url for the hub canonical.')
  process.exit(1)
}
if (!homepage.includes('property="og:site_name" content="RutinHQ"')) {
  console.error('dist/index.html must emit og:site_name RutinHQ.')
  process.exit(1)
}
if (
  !homepage.includes('ProfessionalService') ||
  !homepage.includes('"Organization"') ||
  !homepage.includes('strategy@rutinhq.com')
) {
  console.error(
    'dist/index.html must emit merged ProfessionalService + Organization JSON-LD with strategy@rutinhq.com.',
  )
  process.exit(1)
}
if (
  !homepage.includes('"@type":"ImageObject"') ||
  !homepage.includes(`${'https://www.rutinhq.com'}/apple-touch-icon.png`)
) {
  console.error(
    'dist/index.html Organization.logo must be the HQ PNG ImageObject, not SVG.',
  )
  process.exit(1)
}
if (/"logo":"https:\/\/www\.rutinhq\.com\/airo-assets/.test(homepage)) {
  console.error('dist/index.html Organization.logo must not be the wordmark SVG.')
  process.exit(1)
}
if (!homepage.includes('"@type":"ContactPoint"')) {
  console.error('dist/index.html Organization must emit ContactPoint.')
  process.exit(1)
}
if (/"@type":"ItemList"/.test(homepage) || homepage.includes('#os-landings')) {
  console.error(
    'dist/index.html must not emit navigation ItemList / #os-landings (Rich Results reject it).',
  )
  process.exit(1)
}
const prerenderSource = fs.readFileSync('scripts/prerender-blog.mjs', 'utf8')
if (prerenderSource.includes('#os-landings')) {
  console.error(
    'scripts/prerender-blog.mjs HUB_JSON_LD must not restore ItemList #os-landings (PR #43).',
  )
  process.exit(1)
}
if (
  !homepage.includes('GTM OS') ||
  !homepage.includes('STORE OS') ||
  !homepage.includes('NEXUS OS') ||
  !homepage.includes('LOCAL OS') ||
  !homepage.includes('BUSINESS OS') ||
  !homepage.includes('LEARN OS')
) {
  console.error(
    'dist/index.html JSON-LD must name the public OS lines: GTM OS, STORE OS, NEXUS OS, LOCAL OS, BUSINESS OS, LEARN OS.',
  )
  process.exit(1)
}

const favicon = 'dist/favicon.ico'
if (!fs.existsSync(favicon)) {
  console.error(`${favicon} missing — crawlers would receive SPA HTML at /favicon.ico.`)
  process.exit(1)
}
const ico = fs.readFileSync(favicon)
if (ico.includes(Buffer.from('<html')) || ico.includes(Buffer.from('<!doctype'))) {
  console.error(`${favicon} must be an icon, not HTML.`)
  process.exit(1)
}
if (ico[0] !== 0 || ico[1] !== 0 || ico[2] !== 1 || ico[3] !== 0) {
  console.error(`${favicon} must be a Windows ICO (16/32/48).`)
  process.exit(1)
}
if (ico[4] < 3) {
  console.error(`${favicon} must contain at least 16/32/48 sizes.`)
  process.exit(1)
}

function assertPngSize(file, width, height) {
  if (!fs.existsSync(file)) {
    console.error(`${file} missing — Google SERP needs a square PNG raster icon.`)
    process.exit(1)
  }
  const buf = fs.readFileSync(file)
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    console.error(`${file} must be a PNG, not HTML.`)
    process.exit(1)
  }
  const w = buf.readUInt32BE(16)
  const h = buf.readUInt32BE(20)
  if (w !== width || h !== height) {
    console.error(`${file} must be ${width}×${height} (got ${w}×${h}).`)
    process.exit(1)
  }
}

assertPngSize('dist/favicon-48x48.png', 48, 48)
assertPngSize('dist/favicon-192x192.png', 192, 192)

const manifestPath = 'dist/site.webmanifest'
if (!fs.existsSync(manifestPath)) {
  console.error(`${manifestPath} missing — Google/PWA icon discovery 404s without it.`)
  process.exit(1)
}
let manifest
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
} catch {
  console.error(`${manifestPath} must be valid JSON.`)
  process.exit(1)
}
const manifestIcons = Array.isArray(manifest.icons) ? manifest.icons : []
for (const icon of [
  { src: '/favicon-48x48.png', sizes: '48x48' },
  { src: '/favicon-192x192.png', sizes: '192x192' },
]) {
  if (
    !manifestIcons.some(
      (entry) => entry.src === icon.src && entry.sizes === icon.sizes && entry.type === 'image/png',
    )
  ) {
    console.error(
      `${manifestPath} must list ${icon.src} as a ${icon.sizes} PNG icon.`,
    )
    process.exit(1)
  }
}

const seoSource = fs.readFileSync('src/components/Seo.tsx', 'utf8')
const png48Href = '/favicon-48x48.png'
const png192Href = '/favicon-192x192.png'
const svgHref = '/favicon.svg'
if (!seoSource.includes("'/favicon-48x48.png'") || !seoSource.includes("'/favicon-192x192.png'")) {
  console.error('src/components/Seo.tsx must link same-origin PNG 48 and 192 HQ icons.')
  process.exit(1)
}
if (seoSource.includes('https://www.rutinhq.com/favicon')) {
  console.error('src/components/Seo.tsx must not load favicons from www (preview CSP img-src self).')
  process.exit(1)
}
if (seoSource.indexOf('favicon-48x48.png') > seoSource.indexOf('image/svg+xml')) {
  console.error('src/components/Seo.tsx must link PNG before SVG for Google SERP.')
  process.exit(1)
}

function assertGoogleFaviconLinks(file) {
  const html = fs.readFileSync(file, 'utf8')
  for (const needle of [
    `type="image/png" sizes="48x48" href="${png48Href}"`,
    `type="image/png" sizes="192x192" href="${png192Href}"`,
    `href="/favicon.ico"`,
    `type="image/svg+xml" href="${svgHref}"`,
    `rel="apple-touch-icon" href="/apple-touch-icon.png"`,
    `rel="manifest" href="/site.webmanifest"`,
  ]) {
    if (!html.includes(needle)) {
      console.error(`${file} must include same-origin icon link: ${needle}`)
      process.exit(1)
    }
  }
  if (
    /<link[^>]+(?:rel="(?:icon|apple-touch-icon|manifest)")[^>]+https:\/\/www\.rutinhq\.com\/(?:favicon|apple-touch-icon|site\.webmanifest)/.test(
      html,
    ) ||
    /<link[^>]+https:\/\/www\.rutinhq\.com\/(?:favicon|apple-touch-icon|site\.webmanifest)[^>]+rel="(?:icon|apple-touch-icon|manifest)"/.test(
      html,
    )
  ) {
    console.error(`${file} must not fetch favicon/manifest from www (CSP img-src 'self' on preview).`)
    process.exit(1)
  }
  if (!html.includes('rel="canonical" href="https://www.rutinhq.com/')) {
    console.error(`${file} must keep www canonicals while icons stay same-origin.`)
    process.exit(1)
  }
  if (html.indexOf(png48Href) > html.indexOf(svgHref)) {
    console.error(`${file} must link PNG 48×48 before SVG so Google can pick a raster icon.`)
    process.exit(1)
  }
}

assertGoogleFaviconLinks('dist/index.html')
assertGoogleFaviconLinks('index.html')

const hubShell = fs.readFileSync('index.html', 'utf8')
if (!hubShell.includes(`name="twitter:title" content="${homepageTitle}"`)) {
  console.error('index.html must ship twitter:title on the EN hub shell.')
  process.exit(1)
}
if (!hubShell.includes('property="og:url" content="https://www.rutinhq.com/"')) {
  console.error('index.html must ship og:url on the EN hub shell.')
  process.exit(1)
}
if (!hubShell.includes('property="og:site_name" content="RutinHQ"')) {
  console.error('index.html must ship og:site_name on the EN hub shell.')
  process.exit(1)
}
if (homepage.includes('Read the system') || homepage.includes('Leer el sistema')) {
  console.error('dist/index.html hub must not show Read the system (SKU LPs only).')
  process.exit(1)
}

const appSource = fs.readFileSync('src/App.tsx', 'utf8')
for (const route of [
  '/es',
  '/es/gtm-os',
  '/es/store-os',
  '/es/nexus-os',
  '/es/local-os',
  '/negocios-locales',
  '/local-os',
  '/business-os',
  '/es/business-os',
  '/learn-os',
  '/es/learn-os',
  '/ai-check',
  '/es/diagnostico-ia',
  '/agents',
  '/es/agents',
  '/agents/auth',
  '/es/agents/auth',
]) {
  if (!appSource.includes(`path="${route}"`)) {
    console.error(`src/App.tsx must route ${route} for the EN/ES toggle.`)
    process.exit(1)
  }
}

const mailto = fs.readFileSync('src/lib/links.ts', 'utf8')
if (!mailto.includes("mailto('STORE OS — fit call')")) {
  console.error('src/lib/links.ts must use STORE OS — fit call.')
  process.exit(1)
}
if (
  !mailto.includes("mailto('GTM OS — llamada de encaje')") ||
  !mailto.includes("mailto('STORE OS — llamada de encaje')") ||
  !mailto.includes("mailto('NEXUS OS — llamada de encaje')")
) {
  console.error('src/lib/links.ts must use ES mailto subjects with llamada de encaje.')
  process.exit(1)
}

if (footerSource.includes('ONE_PAGER_URL') || /\bDOCS_URL\b/.test(footerSource)) {
  console.error('Footer must drop standalone Docs and One-pager.')
  process.exit(1)
}
if (
  !footerSource.includes('DOCS_CATALOG_URL') ||
  !footerSource.includes('OS_NAV') ||
  !footerSource.includes("localized('/blog')") ||
  !footerSource.includes("localized('/agents')") ||
  !footerSource.includes('CALENDLY_URL') ||
  !footerSource.includes('MAILTO_EMAIL') ||
  !footerSource.includes('LINKEDIN_URL')
) {
  console.error(
    'Footer must keep Catalog (docs), locale Blog, Agents, Talk Calendly, mailto email, and LinkedIn.',
  )
  process.exit(1)
}

const bodyRoutes = [
  {
    file: 'dist/index.html',
    needles: [
      'Systems you own — not retainers that vanish.',
      'GTM OS',
      'STORE OS',
      'NEXUS OS',
      'LOCAL OS',
      'BUSINESS OS',
      'LEARN OS',
      'For brick-and-mortar local businesses that want to show up on Google, take calls and inquiries, and let clients book without extra steps.',
      'What does RutinHQ install?',
      'Tijuana, Baja California, México',
      'strategy@rutinhq.com',
      'https://www.linkedin.com/company/rutinhq',
    ],
  },
  {
    file: 'dist/prerender/gtm-os.html',
    needles: ['Outbound that stays yours.', 'What is GTM OS?'],
  },
  {
    file: 'dist/prerender/store-os.html',
    needles: [
      'Make the store convert, get found, and recover sales.',
      'What is STORE OS?',
      '$3,900 MXN + IVA',
      'from $14,900 MXN + IVA',
      'Current IVA is 16%',
    ],
  },
  {
    file: 'dist/prerender/nexus-os.html',
    needles: [
      'Agentic marketing — paper first, Ads only when signed.',
      'What is NEXUS OS?',
    ],
  },
  {
    file: 'dist/prerender/es.html',
    needles: [
      'Sistemas que usted posee — no iguala mensual que desaparece.',
      'LOCAL OS',
      'BUSINESS OS',
      'LEARN OS',
      'Para negocios locales físicos que quieren aparecer en Google, recibir llamadas o contactos y agendar sin complicaciones.',
      '¿Qué instala RutinHQ?',
      'Tijuana, Baja California, México',
      'strategy@rutinhq.com',
      'https://www.linkedin.com/company/rutinhq',
    ],
  },
  {
    file: 'dist/prerender/es-gtm-os.html',
    needles: ['Prospección en frío que se queda con usted.', '¿Qué es GTM OS?'],
  },
  {
    file: 'dist/prerender/es-store-os.html',
    needles: [
      'Haga que la tienda convierta, se encuentre y recupere ventas.',
      '¿Qué es STORE OS?',
      '1) Diagnóstico de conversión, catálogo, velocidad y visibilidad',
      'Anuncios y creatividades (fuera de alcance; viven en NEXUS OS)',
      '$3,900 MXN + IVA',
      'desde $14,900 MXN + IVA',
      'El IVA vigente es 16 %',
    ],
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    needles: [
      'Marketing agéntico — primero en papel, anuncios solo con aprobación explícita.',
      '¿Qué es NEXUS OS?',
    ],
  },
  {
    file: 'dist/prerender/negocios-locales.html',
    needles: [
      'Sus clientes ya lo recomiendan. Hagamos que los nuevos puedan agendar.',
      'Hablar con nosotros',
      'strategy@rutinhq.com',
      'https://calendly.com/rutinhq/30min',
      'LOCAL OS (implementación completa)',
      '$3,900 MXN + IVA',
      'desde $14,900 MXN + IVA',
      'El IVA vigente es 16 %',
    ],
  },
  {
    file: 'dist/prerender/es-local-os.html',
    needles: [
      'Sus clientes ya lo recomiendan. Hagamos que los nuevos puedan agendar.',
      'Hablar con nosotros',
      'strategy@rutinhq.com',
      'https://calendly.com/rutinhq/30min',
      'LOCAL OS (implementación completa)',
      '$3,900 MXN + IVA',
      'desde $14,900 MXN + IVA',
      'El IVA vigente es 16 %',
    ],
  },
  {
    file: 'dist/prerender/local-os.html',
    needles: [
      'Your clients already recommend you. Let’s make it possible for new ones to book.',
      'Talk to us',
      'LOCAL OS',
      '$3,900 MXN + IVA',
      'from $14,900 MXN + IVA',
      'Current IVA is 16%',
    ],
  },
  {
    file: 'dist/prerender/business-os.html',
    needles: [
      'Before you invest, know with data whether the idea has a future.',
      'Business OS',
      'BUSINESS OS',
      'LEARN OS',
      'Scorecard v1',
      '$3,900 MXN + IVA',
      '$14,900 MXN + IVA',
      '$29,900 MXN + IVA',
      '$49,900 MXN + IVA',
      '$4,900 MXN/mes + IVA',
      'Go (≥ 75)',
      'Adjust (50–74)',
      'No-Go',
      '25 % / 20 % / 20 % / 15 % / 10 % / 10 %',
      'href="/business-os"',
      'href="/es/business-os"',
    ],
  },
  {
    file: 'dist/prerender/es-business-os.html',
    needles: [
      'Antes de invertir, sepa con datos si su idea tiene futuro.',
      'Business OS',
      'BUSINESS OS',
      'LEARN OS',
      'Scorecard v1',
      '$3,900 MXN + IVA',
      '$14,900 MXN + IVA',
      '$29,900 MXN + IVA',
      '$49,900 MXN + IVA',
      '$4,900 MXN/mes + IVA',
      'Go (≥ 75)',
      'Ajustar (50–74)',
      'No-Go',
      '25 % / 20 % / 20 % / 15 % / 10 % / 10 %',
      'href="/business-os"',
      'href="/es/business-os"',
    ],
  },
  {
    file: 'dist/prerender/learn-os.html',
    needles: [
      'Learn AI to run the business, not to collect theory.',
      'ChatGPT',
      'Claude',
      'Grok',
      'Gemini',
      'Cursor',
      'Make',
      'Zapier',
      'ElevenLabs',
      'Notion',
      'Google Workspace',
      'Shopify',
      'Canva',
      'GitHub',
      'Cloudflare',
      'BUSINESS OS',
    ],
  },
  {
    file: 'dist/prerender/es-learn-os.html',
    needles: [
      'Aprenda IA para operar su negocio, no para coleccionar teoría.',
      'ChatGPT',
      'Claude',
      'Grok',
      'Gemini',
      'Cursor',
      'Make',
      'Zapier',
      'ElevenLabs',
      'Notion',
      'Google Workspace',
      'Shopify',
      'Canva',
      'GitHub',
      'Cloudflare',
      'BUSINESS OS',
    ],
  },
  {
    file: 'dist/prerender/ai-check.html',
    needles: [
      'Two minutes to see where the business stands with AI.',
      'First, which describes you best?',
      'Online store (Shopify or another platform)',
      'strategy@rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/es-diagnostico-ia.html',
    needles: [
      'Dos minutos para ver en qué punto está su operación con inteligencia artificial.',
      'Primero, ¿cuál le describe mejor?',
      'Tienda en línea (Shopify u otra plataforma)',
      'strategy@rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/blog.html',
    needles: [
      'Systems you own — filtered for founders who install, not rent',
      'What is the RutinHQ blog?',
      'Shopify Admin audit before you buy ads',
      'Agentic marketing: paper first, Ads only when signed',
    ],
  },
  {
    file: 'dist/prerender/blog-icp-gated-cold-outbound-without-rented-sdr.html',
    needles: ['ICP-gated cold outbound without a rented SDR'],
  },
  {
    file: 'dist/prerender/blog-shopify-admin-audit-before-ads.html',
    needles: [
      'Shopify Admin audit before you buy ads',
      'What is STORE OS?',
      'system sheet',
      'Book 30 min',
      'strategy@rutinhq.com',
      'calendly.com/rutinhq/30min',
    ],
  },
  {
    file: 'dist/prerender/es-blog.html',
    needles: [
      'Sistemas que usted posee — filtrados para fundadores que instalan, no rentan',
      '¿Qué es el blog de RutinHQ?',
      'llamada de encaje',
      'Encaje de perfil de cliente ideal (ICP)',
      'Auditoría del panel de Shopify antes de comprar anuncios',
      'Marketing agéntico en papel antes de comprar anuncios',
    ],
  },
  {
    file: 'dist/prerender/es-blog-auditoria-panel-shopify-antes-de-anuncios.html',
    needles: [
      'Auditoría del panel de Shopify antes de comprar anuncios',
      '¿Qué es STORE OS?',
      'Agendar 30 min',
    ],
  },
  {
    file: 'dist/prerender/es-blog-outbound-frio-con-icp-sin-sdr-rentado.html',
    needles: [
      'Prospección en frío con perfil de cliente ideal (ICP) — sin SDR rentado',
      'Guía de ventas y criterio de avance',
    ],
  },
  {
    file: 'dist/prerender/blog-agentic-marketing-paper-first-before-ads.html',
    needles: [
      'Agentic marketing: paper first, Ads only when signed',
      'What is NEXUS OS?',
      'creatives, mix, and budget',
      'system sheet',
      'Book 30 min',
      'strategy@rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/es-blog-marketing-agentico-en-papel-antes-de-anuncios.html',
    needles: [
      'Marketing agéntico en papel antes de comprar anuncios',
      '¿Qué es NEXUS OS?',
      'Agendar 30 min',
    ],
  },
  {
    file: 'dist/404.html',
    needles: ['Page not found', 'That route does not exist.'],
  },
  {
    file: 'dist/prerender/agents.html',
    needles: [
      'Public surfaces agents can read.',
      'docs.rutinhq.com/catalog',
      'strategy@rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/agents-auth.html',
    needles: ['Public vs authenticated.', '/auth.md'],
  },
  {
    file: 'dist/prerender/es-agents.html',
    needles: ['Superficies públicas que un agente puede leer.'],
  },
  {
    file: 'dist/prerender/es-agents-auth.html',
    needles: ['Qué es público y qué pide acceso.'],
  },
  {
    file: 'dist/prerender/privacidad.html',
    needles: [
      'Aviso de privacidad integral de rutinhq.com',
      'strategy@rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/cookies.html',
    needles: [
      'Política de cookies de rutinhq.com',
      'rutinhq_consent_v1',
    ],
  },
  {
    file: 'dist/prerender/es-privacidad.html',
    needles: [
      'Aviso de privacidad integral de rutinhq.com',
    ],
  },
  {
    file: 'dist/prerender/es-cookies.html',
    needles: ['Política de cookies de rutinhq.com', 'rutinhq_consent_v1'],
  },
]

for (const route of bodyRoutes) {
  assertRealBody(route.file, route.needles)
}

const notFoundHtml = fs.readFileSync('dist/404.html', 'utf8')
if (
  robotsContents(notFoundHtml).length !== 1 ||
  robotsContents(notFoundHtml)[0] !== 'noindex, nofollow'
) {
  console.error(
    `dist/404.html must emit exactly one robots meta "noindex, nofollow" (got ${JSON.stringify(robotsContents(notFoundHtml))}).`,
  )
  process.exit(1)
}
if (notFoundHtml.includes('<!--ssr-outlet-->')) {
  console.error('dist/404.html must not keep the empty ssr-outlet.')
  process.exit(1)
}

const MONOLITH_BYTES = 400_000
const assetJs = fs
  .readdirSync('dist/assets')
  .filter((name) => name.endsWith('.js'))
  .map((name) => ({
    name,
    size: fs.statSync(`dist/assets/${name}`).size,
  }))
  .sort((a, b) => b.size - a.size)

if (assetJs.length < 4) {
  console.error(
    `dist/assets must ship route-level JS chunks (found ${assetJs.length}: ${assetJs
      .map((f) => f.name)
      .join(', ')}).`,
  )
  process.exit(1)
}

const assetNames = assetJs.map((f) => f.name).join(' ')
for (const needle of [
  'page-hub',
  'page-gtm-os',
  'page-store-os',
  'page-nexus-os',
  'page-blog',
  'page-agents',
  'GuideWidget',
]) {
  if (!assetNames.includes(needle)) {
    console.error(
      `dist/assets must include a ${needle} chunk after route/guide code-split. Files: ${assetNames}`,
    )
    process.exit(1)
  }
}

const TURNSTILE_SITE_KEY = '0x4AAAAAAF6-kFpM12bv15mT'
const guideWidgetAsset = assetJs.find((file) => file.name.includes('GuideWidget'))
if (!guideWidgetAsset) {
  console.error('dist/assets must include a GuideWidget chunk to bake Turnstile.')
  process.exit(1)
}
const guideWidgetJs = fs.readFileSync(`dist/assets/${guideWidgetAsset.name}`, 'utf8')
if (!guideWidgetJs.includes(TURNSTILE_SITE_KEY)) {
  console.error(
    'GuideWidget chunk must inline VITE_TURNSTILE_SITE_KEY (vite.config.ts reads wrangler.toml [vars] at build).',
  )
  process.exit(1)
}

const layoutSource = fs.readFileSync('src/layouts/RootLayout.tsx', 'utf8')
if (
  !layoutSource.includes('href="#main-content"') ||
  !layoutSource.includes('id="main-content"') ||
  !layoutSource.includes("t('common.skipToContent')")
) {
  console.error(
    'RootLayout must keep a skip-to-content link targeting #main-content.',
  )
  process.exit(1)
}
if (
  !layoutSource.includes('<Suspense') ||
  !layoutSource.includes('<Outlet />')
) {
  console.error(
    'RootLayout must wrap <Outlet /> in Suspense so header/footer stay mounted while route chunks load.',
  )
  process.exit(1)
}
if (fs.existsSync('src/lib/resolveLazy.ts')) {
  console.error('src/lib/resolveLazy.ts must not ship (no React.lazy private-field mutation).')
  process.exit(1)
}
const lazyPageSource = fs.readFileSync('src/lib/lazyPage.ts', 'utf8')
if (!lazyPageSource.includes('lazy(factory)')) {
  console.error('src/lib/lazyPage.ts must wrap React.lazy(factory) so route chunks stay split.')
  process.exit(1)
}
if (
  lazyPageSource.includes('_payload') ||
  /_status/.test(lazyPageSource) ||
  lazyPageSource.includes('_result')
) {
  console.error('src/lib/lazyPage.ts must not mutate React.lazy private fields.')
  process.exit(1)
}
if (
  !appSource.includes("() => import('@/pages/index')") ||
  !appSource.includes("() => import('@/pages/gtm-os')") ||
  !appSource.includes("() => import('@/pages/negocios-locales')") ||
  !appSource.includes("() => import('@/pages/business-os')") ||
  !appSource.includes("() => import('@/pages/learn-os')") ||
  !appSource.includes("() => import('@/pages/ai-check')") ||
  !appSource.includes('lazyPage(')
) {
  console.error('src/App.tsx must keep route-level dynamic import() via lazyPage().')
  process.exit(1)
}

const oversized = assetJs.filter((f) => f.size >= MONOLITH_BYTES)
if (oversized.length) {
  console.error(
    `JS monolith still present: ${oversized
      .map((f) => `${f.name} (${f.size} B)`)
      .join(', ')}. Expected chunks below ${MONOLITH_BYTES} B.`,
  )
  process.exit(1)
}

const twitterShells = [
  'dist/index.html',
  'dist/prerender/gtm-os.html',
  'dist/prerender/store-os.html',
  'dist/prerender/nexus-os.html',
  'dist/prerender/es.html',
  'dist/prerender/es-gtm-os.html',
  'dist/prerender/es-store-os.html',
  'dist/prerender/es-nexus-os.html',
  'dist/prerender/negocios-locales.html',
  'dist/prerender/es-local-os.html',
  'dist/prerender/local-os.html',
  'dist/prerender/business-os.html',
  'dist/prerender/es-business-os.html',
  'dist/prerender/learn-os.html',
  'dist/prerender/es-learn-os.html',
  'dist/prerender/ai-check.html',
  'dist/prerender/es-diagnostico-ia.html',
  'dist/prerender/blog.html',
  'dist/prerender/es-blog.html',
  articleShell,
  'dist/prerender/blog-shopify-admin-audit-before-ads.html',
  'dist/prerender/es-blog-outbound-frio-con-icp-sin-sdr-rentado.html',
  'dist/prerender/es-blog-auditoria-panel-shopify-antes-de-anuncios.html',
  'dist/prerender/blog-agentic-marketing-paper-first-before-ads.html',
  'dist/prerender/es-blog-marketing-agentico-en-papel-antes-de-anuncios.html',
  'dist/prerender/agents.html',
  'dist/prerender/agents-auth.html',
  'dist/prerender/es-agents.html',
  'dist/prerender/es-agents-auth.html',
  'dist/prerender/privacidad.html',
  'dist/prerender/cookies.html',
  'dist/prerender/es-privacidad.html',
  'dist/prerender/es-cookies.html',
]
const ogSvg = 'airo-assets/images/logo/horizontal.svg'
for (const file of twitterShells) {
  if (!fs.existsSync(file)) {
    console.error(`${file} missing — twitter:card cannot be checked.`)
    process.exit(1)
  }
  const html = fs.readFileSync(file, 'utf8')
  if (!html.includes('name="twitter:card" content="summary_large_image"')) {
    console.error(`${file} must set twitter:card=summary_large_image.`)
    process.exit(1)
  }
  if (html.includes('name="twitter:card" content="summary"')) {
    console.error(`${file} must not keep twitter:card=summary.`)
    process.exit(1)
  }
  if (html.includes(`property="og:image" content="https://www.rutinhq.com/${ogSvg}"`)) {
    console.error(`${file} must not wire SVG as og:image (PNG pack only).`)
    process.exit(1)
  }
  if (html.includes(`name="twitter:image" content="https://www.rutinhq.com/${ogSvg}"`)) {
    console.error(`${file} must not wire SVG as twitter:image (PNG pack only).`)
    process.exit(1)
  }
  if (
    html.includes('fonts.googleapis.com') ||
    html.includes('fonts.gstatic.com')
  ) {
    console.error(`${file} must not render-block Google Fonts.`)
    process.exit(1)
  }
}

if (
  !homepage.includes('href="/fonts/inter-latin.woff2"') ||
  !homepage.includes('href="/fonts/space-grotesk-latin-700.woff2"')
) {
  console.error('dist/index.html must preload self-hosted Inter + Space Grotesk.')
  process.exit(1)
}
if (!homepage.includes('fetchpriority="high"')) {
  console.error('dist/index.html must fetchpriority=high the heading font preloads.')
  process.exit(1)
}

const osServiceShells = [
  { file: 'dist/prerender/gtm-os.html', type: 'GTM OS' },
  { file: 'dist/prerender/store-os.html', type: 'STORE OS' },
  { file: 'dist/prerender/nexus-os.html', type: 'NEXUS OS' },
  { file: 'dist/prerender/es-gtm-os.html', type: 'GTM OS' },
  { file: 'dist/prerender/es-store-os.html', type: 'STORE OS' },
  { file: 'dist/prerender/es-nexus-os.html', type: 'NEXUS OS' },
  { file: 'dist/prerender/negocios-locales.html', type: 'LOCAL OS' },
  { file: 'dist/prerender/es-local-os.html', type: 'LOCAL OS' },
  { file: 'dist/prerender/local-os.html', type: 'LOCAL OS' },
  { file: 'dist/prerender/business-os.html', type: 'BUSINESS OS' },
  { file: 'dist/prerender/es-business-os.html', type: 'BUSINESS OS' },
  { file: 'dist/prerender/learn-os.html', type: 'LEARN OS' },
  { file: 'dist/prerender/es-learn-os.html', type: 'LEARN OS' },
]
function ldNodes(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap((match) => {
      try {
        const data = JSON.parse(match[1])
        return data['@graph'] || [data]
      } catch {
        return []
      }
    })
}

function faqEntities(html) {
  return ldNodes(html).filter((node) => node['@type'] === 'FAQPage')
}

function assertFaqPageMatchesVisible(file, html) {
  const pages = faqEntities(html)
  if (pages.length === 0) {
    console.error(`${file} must emit FAQPage JSON-LD for the on-page FAQ.`)
    process.exit(1)
  }
  const inner = rootInner(html)
  for (const page of pages) {
    const entities = page.mainEntity || []
    if (entities.length < 3 || entities.length > 5) {
      console.error(
        `${file} FAQPage must have 3–5 questions (found ${entities.length}).`,
      )
      process.exit(1)
    }
    for (const entity of entities) {
      const question = entity.name
      const answer = entity.acceptedAnswer?.text
      if (!question || !answer) {
        console.error(`${file} FAQPage Question is missing name or acceptedAnswer.text.`)
        process.exit(1)
      }
      if (!inner.includes(question) || !inner.includes(answer)) {
        console.error(
          `${file} FAQPage must match visible FAQ 1:1: ${question}`,
        )
        process.exit(1)
      }
    }
  }
}

for (const shell of osServiceShells) {
  const html = fs.readFileSync(shell.file, 'utf8')
  if (!html.includes('"@type":"Service"') || !html.includes(shell.type)) {
    console.error(`${shell.file} must emit JSON-LD Service for ${shell.type}.`)
    process.exit(1)
  }
  const serviceBlob = JSON.stringify(
    ldNodes(html).filter((node) => node['@type'] === 'Service'),
  )
  if (/"price"|offers/i.test(serviceBlob)) {
    console.error(`${shell.file} Service JSON-LD must not invent pricing.`)
    process.exit(1)
  }
  assertFaqPageMatchesVisible(shell.file, html)
}

assertFaqPageMatchesVisible(blogShell, blogHtml)
assertFaqPageMatchesVisible(esBlogShell, esBlogHtml)
if (blogHtml.includes('#os-landings') || esBlogHtml.includes('#os-landings')) {
  console.error('Blog index must not emit hub ItemList #os-landings.')
  process.exit(1)
}
assertFaqPageMatchesVisible('dist/index.html', homepage)
const esHubHtml = fs.readFileSync('dist/prerender/es.html', 'utf8')
assertFaqPageMatchesVisible('dist/prerender/es.html', esHubHtml)
if (/"@type":"ItemList"/.test(esHubHtml) || esHubHtml.includes('#os-landings')) {
  console.error(
    'dist/prerender/es.html must not emit navigation ItemList / #os-landings (Rich Results reject it).',
  )
  process.exit(1)
}
if (!articleHtml.includes('"@type":"FAQPage"')) {
  console.error(`${articleShell} must keep FAQPage for the real Article01 FAQ.`)
  process.exit(1)
}
if (!esArticleHtml.includes('"@type":"FAQPage"')) {
  console.error(`${esArticleShell} must keep FAQPage for the real Article01 ES FAQ.`)
  process.exit(1)
}
if (!articleHtml.includes('"@type":"BreadcrumbList"')) {
  console.error(`${articleShell} must emit BreadcrumbList matching the visible crumbs.`)
  process.exit(1)
}
if (!esArticleHtml.includes('"@type":"BreadcrumbList"')) {
  console.error(`${esArticleShell} must emit BreadcrumbList matching the visible crumbs.`)
  process.exit(1)
}
if (!esArticleHtml.includes('"datePublished":"2026-09-08"')) {
  console.error(`${esArticleShell} BlogPosting must include datePublished.`)
  process.exit(1)
}
if (!esArticleHtml.includes('"Organization"')) {
  console.error(`${esArticleShell} must emit the Organization publisher node.`)
  process.exit(1)
}
if (!articleHtml.includes('property="article:published_time" content="2026-09-08"')) {
  console.error(`${articleShell} must emit article:published_time.`)
  process.exit(1)
}
if (
  !esArticleHtml.includes('property="article:published_time" content="2026-09-08"')
) {
  console.error(`${esArticleShell} must emit article:published_time.`)
  process.exit(1)
}

if (!fs.existsSync(article02Shell)) {
  console.error(`${article02Shell} missing — Article02 shell must prerender.`)
  process.exit(1)
}
const article02Html = fs.readFileSync(article02Shell, 'utf8')
if (!/"@type":"FAQPage"/.test(article02Html)) {
  console.error(`${article02Shell} must emit FAQPage for the STORE OS article FAQ.`)
  process.exit(1)
}
if (!article02Html.includes('"@type":"BreadcrumbList"')) {
  console.error(`${article02Shell} must emit BreadcrumbList matching the visible crumbs.`)
  process.exit(1)
}
if (article02Html.includes('DRAFT outline — catalog language only.')) {
  console.error(
    `${article02Shell} must not show the public DRAFT outline label.`,
  )
  process.exit(1)
}
if (/\bDRAFT\b/.test(rootInner(article02Html))) {
  console.error(`${article02Shell} must not show DRAFT in the article body.`)
  process.exit(1)
}
if (
  !article02Html.includes(
    'rel="canonical" href="https://www.rutinhq.com/blog/shopify-admin-audit-before-ads"',
  )
) {
  console.error(`${article02Shell} must canonical the Article02 www URL.`)
  process.exit(1)
}
if (/not for index/i.test(article02Html) || /content=["']noindex/i.test(article02Html)) {
  console.error(
    `${article02Shell} must stay indexable (Capo 4 Nov 2026) — no noindex meta or "not for index" copy.`,
  )
  process.exit(1)
}
if (
  !article02Html.includes(
    'hreflang="en" href="https://www.rutinhq.com/blog/shopify-admin-audit-before-ads"',
  ) ||
  !article02Html.includes(
    'hreflang="x-default" href="https://www.rutinhq.com/blog/shopify-admin-audit-before-ads"',
  )
) {
  console.error(`${article02Shell} must emit EN + x-default hreflang.`)
  process.exit(1)
}
if (
  !article02Html.includes(
    'hreflang="es" href="https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios"',
  )
) {
  console.error(`${article02Shell} must hreflang to the ES STORE OS article.`)
  process.exit(1)
}
const article02EsShell =
  'dist/prerender/es-blog-auditoria-panel-shopify-antes-de-anuncios.html'
if (!fs.existsSync(article02EsShell)) {
  console.error(`${article02EsShell} missing — Article02 ES twin must prerender.`)
  process.exit(1)
}
const article02EsHtml = fs.readFileSync(article02EsShell, 'utf8')
assertBlogPublishRobots(article02EsShell)
if (!/"@type":"FAQPage"/.test(article02EsHtml)) {
  console.error(`${article02EsShell} must emit FAQPage for the STORE OS ES FAQ.`)
  process.exit(1)
}
if (!article02EsHtml.includes('"@type":"BreadcrumbList"')) {
  console.error(`${article02EsShell} must emit BreadcrumbList matching the visible crumbs.`)
  process.exit(1)
}
if (
  !article02EsHtml.includes(
    'rel="canonical" href="https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios"',
  )
) {
  console.error(`${article02EsShell} must canonical the Article02 ES www URL.`)
  process.exit(1)
}
if (
  !article02EsHtml.includes(
    'hreflang="en" href="https://www.rutinhq.com/blog/shopify-admin-audit-before-ads"',
  ) ||
  !article02EsHtml.includes(
    'hreflang="es" href="https://www.rutinhq.com/es/blog/auditoria-panel-shopify-antes-de-anuncios"',
  ) ||
  !article02EsHtml.includes(
    'hreflang="x-default" href="https://www.rutinhq.com/blog/shopify-admin-audit-before-ads"',
  )
) {
  console.error(`${article02EsShell} must emit en/es/x-default hreflang.`)
  process.exit(1)
}
if (/\bDRAFT\b|\bborrador\b/i.test(rootInner(article02EsHtml))) {
  console.error(`${article02EsShell} must not show DRAFT/borrador in the article body.`)
  process.exit(1)
}

function ldGraph(html) {
  const scripts = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ]
  if (scripts.length !== 1) {
    console.error('article must emit exactly one JSON-LD block')
    process.exit(1)
  }
  return JSON.parse(scripts[0][1])['@graph']
}
function visibleText(html) {
  return rootInner(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
function assertFaq4MatchesVisible(file, html) {
  const faq = ldGraph(html).find((n) => n['@type'] === 'FAQPage')
  const last = faq?.mainEntity?.at(-1)?.acceptedAnswer?.text
  if (!last || !visibleText(html).includes(last)) {
    console.error(
      `${file} FAQ #4 JSON-LD must match the visible FAQ text exactly (${last}).`,
    )
    process.exit(1)
  }
}
function assertPostingDates(file, html, { published, modified }) {
  const posting = ldGraph(html).find((n) => n['@type'] === 'BlogPosting')
  if (posting?.datePublished !== published) {
    console.error(
      `${file} datePublished must be ${published} (got ${posting?.datePublished}).`,
    )
    process.exit(1)
  }
  if (posting?.dateModified !== modified) {
    console.error(
      `${file} dateModified must be ${modified} (got ${posting?.dateModified}).`,
    )
    process.exit(1)
  }
}

assertPostingDates(article02Shell, article02Html, {
  published: '2026-09-13',
  modified: CONTENT_STAMP,
})
assertPostingDates(article02EsShell, article02EsHtml, {
  published: '2026-11-22',
  modified: '2026-11-22',
})
assertFaq4MatchesVisible(article02Shell, article02Html)
assertFaq4MatchesVisible(article02EsShell, article02EsHtml)
if (/\bficha\b/i.test(rootInner(article02Html))) {
  console.error(`${article02Shell} EN copy must say "system sheet", not "ficha".`)
  process.exit(1)
}
if (
  !article02EsHtml.includes('"item":"https://www.rutinhq.com/es"') ||
  !rootInner(article02EsHtml).includes('href="/es"')
) {
  console.error(
    `${article02EsShell} ES breadcrumb Inicio must point to /es (visible + JSON-LD).`,
  )
  process.exit(1)
}

if (!fs.existsSync(article03Shell) || !fs.existsSync(article03EsShell)) {
  console.error('Article03 EN/ES prerender shells missing.')
  process.exit(1)
}
const article03Html = fs.readFileSync(article03Shell, 'utf8')
const article03EsHtml = fs.readFileSync(article03EsShell, 'utf8')
if (!/"@type":"FAQPage"/.test(article03Html) || !/"@type":"BreadcrumbList"/.test(article03Html)) {
  console.error(`${article03Shell} must emit FAQPage and BreadcrumbList.`)
  process.exit(1)
}
if (!/"@type":"FAQPage"/.test(article03EsHtml) || !/"@type":"BreadcrumbList"/.test(article03EsHtml)) {
  console.error(`${article03EsShell} must emit FAQPage and BreadcrumbList.`)
  process.exit(1)
}
if (
  !article03Html.includes(
    'rel="canonical" href="https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads"',
  )
) {
  console.error(`${article03Shell} must canonical the Article03 www URL.`)
  process.exit(1)
}
if (
  !article03EsHtml.includes(
    'rel="canonical" href="https://www.rutinhq.com/es/blog/marketing-agentico-en-papel-antes-de-anuncios"',
  )
) {
  console.error(`${article03EsShell} must canonical the Article03 ES www URL.`)
  process.exit(1)
}
if (
  !article03Html.includes(
    'hreflang="es" href="https://www.rutinhq.com/es/blog/marketing-agentico-en-papel-antes-de-anuncios"',
  ) ||
  !article03Html.includes(
    'hreflang="x-default" href="https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads"',
  )
) {
  console.error(`${article03Shell} must emit en/es/x-default hreflang.`)
  process.exit(1)
}
if (
  !article03EsHtml.includes(
    'hreflang="en" href="https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads"',
  ) ||
  !article03EsHtml.includes(
    'hreflang="x-default" href="https://www.rutinhq.com/blog/agentic-marketing-paper-first-before-ads"',
  )
) {
  console.error(`${article03EsShell} must emit en/es/x-default hreflang.`)
  process.exit(1)
}
assertPostingDates(article03Shell, article03Html, {
  published: '2026-11-22',
  modified: '2026-11-22',
})
assertPostingDates(article03EsShell, article03EsHtml, {
  published: '2026-11-22',
  modified: '2026-11-22',
})
assertFaq4MatchesVisible(article03Shell, article03Html)
assertFaq4MatchesVisible(article03EsShell, article03EsHtml)
if (
  !article03EsHtml.includes('"item":"https://www.rutinhq.com/es"') ||
  !rootInner(article03EsHtml).includes('href="/es"')
) {
  console.error(
    `${article03EsShell} ES breadcrumb Inicio must point to /es (visible + JSON-LD).`,
  )
  process.exit(1)
}
if (!article03Html.includes('creatives, mix, and budget')) {
  console.error(
    `${article03Shell} must use the exact phrase "creatives, mix, and budget".`,
  )
  process.exit(1)
}
if (/\bficha\b/i.test(rootInner(article03Html))) {
  console.error(`${article03Shell} EN copy must say "system sheet", not "ficha".`)
  process.exit(1)
}

const OG_PACK = [
  'og-hub.png',
  'og-gtm.png',
  'og-store.png',
  'og-nexus.png',
  'og-blog.png',
]
for (const name of OG_PACK) {
  const file = `dist/og/${name}`
  if (!fs.existsSync(file)) {
    console.error(`${file} missing — OG PNG pack must ship from public/og/.`)
    process.exit(1)
  }
  const buf = fs.readFileSync(file)
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    console.error(`${file} must be a PNG.`)
    process.exit(1)
  }
  const width = buf.readUInt32BE(16)
  const height = buf.readUInt32BE(20)
  if (width !== 1200 || height !== 630) {
    console.error(`${file} must be 1200×630 (got ${width}×${height}).`)
    process.exit(1)
  }
}

const ogShells = [
  { file: 'dist/index.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  { file: 'dist/prerender/es.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  { file: 'dist/prerender/gtm-os.html', image: 'https://www.rutinhq.com/og/og-gtm.png' },
  {
    file: 'dist/prerender/es-gtm-os.html',
    image: 'https://www.rutinhq.com/og/og-gtm.png',
  },
  {
    file: 'dist/prerender/store-os.html',
    image: 'https://www.rutinhq.com/og/og-store.png',
  },
  {
    file: 'dist/prerender/es-store-os.html',
    image: 'https://www.rutinhq.com/og/og-store.png',
  },
  {
    file: 'dist/prerender/nexus-os.html',
    image: 'https://www.rutinhq.com/og/og-nexus.png',
  },
  {
    file: 'dist/prerender/es-nexus-os.html',
    image: 'https://www.rutinhq.com/og/og-nexus.png',
  },
  {
    file: 'dist/prerender/negocios-locales.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-local-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/local-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/business-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-business-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/learn-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-learn-os.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/ai-check.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-diagnostico-ia.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  { file: 'dist/prerender/blog.html', image: 'https://www.rutinhq.com/og/og-blog.png' },
  {
    file: 'dist/prerender/es-blog.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: articleShell,
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: 'dist/prerender/blog-shopify-admin-audit-before-ads.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: 'dist/prerender/es-blog-outbound-frio-con-icp-sin-sdr-rentado.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: 'dist/prerender/es-blog-auditoria-panel-shopify-antes-de-anuncios.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: 'dist/prerender/blog-agentic-marketing-paper-first-before-ads.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  {
    file: 'dist/prerender/es-blog-marketing-agentico-en-papel-antes-de-anuncios.html',
    image: 'https://www.rutinhq.com/og/og-blog.png',
  },
  { file: 'dist/prerender/agents.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  {
    file: 'dist/prerender/agents-auth.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-agents.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  {
    file: 'dist/prerender/es-agents-auth.html',
    image: 'https://www.rutinhq.com/og/og-hub.png',
  },
  { file: 'dist/prerender/privacidad.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  { file: 'dist/prerender/cookies.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  { file: 'dist/prerender/es-privacidad.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
  { file: 'dist/prerender/es-cookies.html', image: 'https://www.rutinhq.com/og/og-hub.png' },
]
for (const shell of ogShells) {
  const html = fs.readFileSync(shell.file, 'utf8')
  if (!html.includes(`property="og:image" content="${shell.image}"`)) {
    console.error(`${shell.file} must set og:image to ${shell.image}.`)
    process.exit(1)
  }
  if (!html.includes(`name="twitter:image" content="${shell.image}"`)) {
    console.error(`${shell.file} must set twitter:image to ${shell.image}.`)
    process.exit(1)
  }
  if (!html.includes('property="og:image:width" content="1200"')) {
    console.error(`${shell.file} must set og:image:width=1200.`)
    process.exit(1)
  }
  if (!html.includes('property="og:image:height" content="630"')) {
    console.error(`${shell.file} must set og:image:height=630.`)
    process.exit(1)
  }
  if (!html.includes('property="og:image:type" content="image/png"')) {
    console.error(`${shell.file} must set og:image:type=image/png.`)
    process.exit(1)
  }
}

const catalogFile = 'dist/.well-known/api-catalog'
if (!fs.existsSync(catalogFile)) {
  console.error(`${catalogFile} missing — RFC 9727 catalog must ship from public/.`)
  process.exit(1)
}
const catalogBody = fs.readFileSync(catalogFile, 'utf8')
if (htmlShell.test(catalogBody)) {
  console.error(`${catalogFile} must be linkset JSON, not HTML.`)
  process.exit(1)
}
let catalogJson
try {
  catalogJson = JSON.parse(catalogBody)
} catch {
  console.error(`${catalogFile} must be valid JSON.`)
  process.exit(1)
}
if (!Array.isArray(catalogJson.linkset) || catalogJson.linkset.length === 0) {
  console.error(`${catalogFile} must be an RFC 9264 linkset with a linkset array.`)
  process.exit(1)
}
for (const needle of [
  'https://docs.rutinhq.com/catalog/',
  'https://www.rutinhq.com/llms.txt',
  'https://www.rutinhq.com/sitemap.xml',
  'https://www.rutinhq.com/auth.md',
  'https://www.rutinhq.com/agents.md',
]) {
  if (!catalogBody.includes(needle)) {
    console.error(`${catalogFile} must list ${needle}.`)
    process.exit(1)
  }
}
if (forbiddenLlms.test(catalogBody)) {
  console.error(`${catalogFile} must not invent prices or mention fzf / FuzzyFlags / Capo.`)
  process.exit(1)
}

const authMd = 'dist/auth.md'
if (!fs.existsSync(authMd)) {
  console.error(`${authMd} missing — agents need a public auth.md.`)
  process.exit(1)
}
const authBody = fs.readFileSync(authMd, 'utf8')
if (htmlShell.test(authBody)) {
  console.error(`${authMd} must be markdown, not HTML.`)
  process.exit(1)
}
for (const needle of [
  'https://docs.rutinhq.com/catalog/',
  'strategy@rutinhq.com',
  'Cloudflare Access',
  'https://www.rutinhq.com/.well-known/api-catalog',
]) {
  if (!authBody.includes(needle)) {
    console.error(`${authMd} must include ${needle}.`)
    process.exit(1)
  }
}
if (forbiddenLlms.test(authBody)) {
  console.error(`${authMd} must not invent prices or mention fzf / FuzzyFlags / Capo.`)
  process.exit(1)
}
if (/sk-[A-Za-z0-9]|api[_-]?key\s*[:=]|Bearer\s+[A-Za-z0-9]/i.test(authBody)) {
  console.error(`${authMd} must not publish secrets.`)
  process.exit(1)
}

const agentsMd = 'dist/agents.md'
if (!fs.existsSync(agentsMd)) {
  console.error(`${agentsMd} missing — agents need a public agents.md.`)
  process.exit(1)
}
const agentsBody = fs.readFileSync(agentsMd, 'utf8')
if (htmlShell.test(agentsBody)) {
  console.error(`${agentsMd} must be markdown, not HTML.`)
  process.exit(1)
}
for (const needle of [
  'https://www.rutinhq.com/agents',
  'https://docs.rutinhq.com/catalog/',
  'strategy@rutinhq.com',
  'https://www.rutinhq.com/.well-known/api-catalog',
]) {
  if (!agentsBody.includes(needle)) {
    console.error(`${agentsMd} must include ${needle}.`)
    process.exit(1)
  }
}
if (forbiddenLlms.test(agentsBody)) {
  console.error(`${agentsMd} must not invent prices or mention fzf / FuzzyFlags / Capo.`)
  process.exit(1)
}
if (/sk-[A-Za-z0-9]|api[_-]?key\s*[:=]|Bearer\s+[A-Za-z0-9]/i.test(agentsBody)) {
  console.error(`${agentsMd} must not publish secrets.`)
  process.exit(1)
}

const agentShells = [
  {
    file: 'dist/prerender/agents.html',
    title: 'RutinHQ — agent catalog',
    canonical: 'https://www.rutinhq.com/agents',
  },
  {
    file: 'dist/prerender/agents-auth.html',
    title: 'RutinHQ — agent auth surfaces',
    canonical: 'https://www.rutinhq.com/agents/auth',
  },
  {
    file: 'dist/prerender/es-agents.html',
    title: 'RutinHQ — catálogo para agentes',
    canonical: 'https://www.rutinhq.com/es/agents',
  },
  {
    file: 'dist/prerender/es-agents-auth.html',
    title: 'RutinHQ — auth para agentes',
    canonical: 'https://www.rutinhq.com/es/agents/auth',
  },
]
for (const shell of agentShells) {
  const html = fs.readFileSync(shell.file, 'utf8')
  if (!html.includes(`<title>${shell.title}</title>`)) {
    console.error(`${shell.file} must ship unique <title>${shell.title}</title>.`)
    process.exit(1)
  }
  if (!html.includes(`rel="canonical" href="${shell.canonical}"`)) {
    console.error(`${shell.file} must canonical ${shell.canonical}.`)
    process.exit(1)
  }
  if (!html.includes('rel="api-catalog" href="https://www.rutinhq.com/.well-known/api-catalog"')) {
    console.error(`${shell.file} must advertise api-catalog in HTML link tags.`)
    process.exit(1)
  }
  if (/"@type":"FAQPage"/.test(html)) {
    console.error(`${shell.file} must not invent FAQPage.`)
    process.exit(1)
  }
}

if (
  !homepage.includes('rel="api-catalog" href="https://www.rutinhq.com/.well-known/api-catalog"')
) {
  console.error('dist/index.html must advertise api-catalog in HTML link tags.')
  process.exit(1)
}

const beaconHtmlFiles = [
  'dist/index.html',
  'dist/404.html',
  ...fs
    .readdirSync('dist/prerender')
    .filter((name) => name.endsWith('.html'))
    .map((name) => `dist/prerender/${name}`),
]
for (const file of beaconHtmlFiles) {
  const html = fs.readFileSync(file, 'utf8')
  if (
    /static\.cloudflareinsights\.com/i.test(html) ||
    /data-cf-beacon/i.test(html) ||
    /beacon\.min\.js/i.test(html)
  ) {
    console.error(
      `${file} must not embed a Web Analytics beacon or token (automatic inject on prod only; no duplicate snippet).`,
    )
    process.exit(1)
  }
  if (html.includes('/cdn-cgi/l/email-protection')) {
    console.error(
      `${file} must not emit Cloudflare email-protection hrefs (wrap emails in email_off).`,
    )
    process.exit(1)
  }
  const hreflangHits = [
    ...html.matchAll(/hreflang="([^"]+)"\s+href="([^"]+)"/gi),
  ]
  const seen = new Map()
  for (const match of hreflangHits) {
    const key = `${match[1]}:${match[2]}`
    seen.set(key, (seen.get(key) || 0) + 1)
  }
  for (const [key, count] of seen) {
    if (count > 1) {
      console.error(`${file} must not duplicate hreflang ${key} (${count}×).`)
      process.exit(1)
    }
  }
  const jsonLdScripts = [
    ...html.matchAll(
      /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>/gi,
    ),
  ]
  if (jsonLdScripts.length !== 1) {
    console.error(
      `${file} must emit exactly one JSON-LD graph (found ${jsonLdScripts.length}).`,
    )
    process.exit(1)
  }
}

const esStoreHtml = fs.readFileSync('dist/prerender/es-store-os.html', 'utf8')
if (!esStoreHtml.includes('1) Diagnóstico de conversión, catálogo, velocidad y visibilidad')) {
  console.error('es-store-os must list conversion diagnosis as STORE how-step 1.')
  process.exit(1)
}
if (!esStoreHtml.includes('4) Entrega del sistema a su equipo, con resultados medibles')) {
  console.error('es-store-os must list delivery to the team as STORE how-step 4.')
  process.exit(1)
}
if (!esStoreHtml.includes('Anuncios y creatividades (fuera de alcance; viven en NEXUS OS)')) {
  console.error('es-store-os must name ads/creatives as an exclusion, not a deliverable.')
  process.exit(1)
}
if (!esStoreHtml.includes('No incluye anuncios ni creatividades')) {
  console.error('es-store-os FAQ must say STORE does not include ads or creatives.')
  process.exit(1)
}
if (/5\)\s*Ads\b/i.test(esStoreHtml) || /Ads \/ creatives/i.test(esStoreHtml)) {
  console.error('es-store-os must not keep source how-step 5 (ads/creatives) as a deliverable.')
  process.exit(1)
}

for (const file of [
  'dist/index.html',
  'dist/404.html',
  ...fs
    .readdirSync('dist/prerender')
    .filter((name) => name.endsWith('.html'))
    .map((name) => `dist/prerender/${name}`),
]) {
  if (!fs.existsSync(file)) continue
  assertSingleCrawlTags(file, fs.readFileSync(file, 'utf8'))
}

console.log(
  `code-split: ${assetJs.length} JS chunks; largest ${assetJs[0].name} ${assetJs[0].size} B`,
)

console.log(
  'SSR bodies in #root; 404.html ships (no SPA catch-all); blog + SKU + ES shells unique; favicon.ico + PNG 48/192 + manifest real; Talk Calendly primary CTA.',
)
