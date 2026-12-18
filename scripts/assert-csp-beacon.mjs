/**
 * CSP3 path-part matching for the Cloudflare Web Analytics beacon.
 * Spec: https://www.w3.org/TR/CSP3/#match-paths
 *
 * A source path WITHOUT a trailing slash is an exact path (same number of
 * segments). `/beacon.min.js` therefore does NOT allow
 * `/beacon.min.js/vce7018…`. A source path WITH a trailing slash is a
 * directory prefix after dropping the empty final segment.
 *
 * Browser half: talk to Chrome over CDP (not `--dump-dom`). On this box,
 * `google-chrome --headless=new --dump-dom` never exits — no renderer is
 * created, and Chrome's own `--timeout` / `--virtual-time-budget` do not
 * kill the process — so a Node `child.on('close')` waiter hung the build.
 * Enterprise policy LoopbackNetworkBlockedForUrls=["*"] also blocks
 * http://127.0.0.1, so the test server binds a non-loopback IPv4 when one
 * exists. A hard Node timeout always kills the Chrome process group.
 *
 * Chrome launch (GitHub Actions ubuntu-26.04 / Chrome 159): do NOT pre-bind
 * an ephemeral port and pass it as `--remote-debugging-port`. That socket
 * sits in TIME_WAIT after close(), Chrome fails to bind DevTools, and
 * `/json/version` fetch-fails. Let Chrome pick (`port=0`) and read
 * `DevToolsActivePort`. `--remote-allow-origins=*` is required since
 * Chrome 111. Probe DevTools over `http.get` (not `fetch`): Chrome 158+
 * can keep the HTTP socket open after the JSON body.
 */
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const VERSIONED =
  'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092'
const UNRELATED = 'https://static.cloudflareinsights.com/not-beacon.min.js'
const UNVERSIONED = 'https://static.cloudflareinsights.com/beacon.min.js'
const PREFIX = '/beacon.min.js/'
const EXACT = '/beacon.min.js'
const CHROME_TIMEOUT_MS = Number(process.env.CSP_BEACON_TIMEOUT_MS || 40_000)

/** CSP3 §6.7.2.12 path-part matching. pathA is the source; pathB is the URL path. */
function cspPathPartMatches(pathA, pathB) {
  if (pathA === '') return true
  if (pathA === '/' && pathB === '') return true
  const exactMatch = !pathA.endsWith('/')
  const listA = pathA.split('/')
  const listB = pathB.split('/')
  if (listA.length > listB.length) return false
  if (exactMatch && listA.length !== listB.length) return false
  if (!exactMatch) {
    if (listA[listA.length - 1] !== '') {
      throw new Error(`prefix path-part must end with empty segment: ${pathA}`)
    }
    listA.pop()
  }
  for (let i = 0; i < listA.length; i++) {
    if (decodeURIComponent(listA[i]) !== decodeURIComponent(listB[i])) return false
  }
  return true
}

function urlPath(url) {
  const { pathname } = new URL(url)
  return pathname
}

function assert(cond, message) {
  if (!cond) {
    console.error(message)
    process.exit(1)
  }
}

assert(
  !cspPathPartMatches(EXACT, urlPath(VERSIONED)),
  'CSP3: exact /beacon.min.js must NOT match versioned /beacon.min.js/v…',
)
assert(
  cspPathPartMatches(EXACT, urlPath(UNVERSIONED)),
  'CSP3: exact /beacon.min.js must match unversioned /beacon.min.js',
)
assert(
  cspPathPartMatches(PREFIX, urlPath(VERSIONED)),
  'CSP3: /beacon.min.js/ prefix must match versioned /beacon.min.js/v…',
)
assert(
  !cspPathPartMatches(PREFIX, urlPath(UNVERSIONED)),
  'CSP3: /beacon.min.js/ prefix does NOT match unversioned /beacon.min.js (empty trailing segment makes A longer) — both sources are required',
)
assert(
  !cspPathPartMatches(PREFIX, urlPath(UNRELATED)),
  'CSP3: /beacon.min.js/ must not match unrelated /not-beacon.min.js',
)
assert(
  !cspPathPartMatches(PREFIX, '/other.js'),
  'CSP3: /beacon.min.js/ must not match /other.js',
)
assert(
  !cspPathPartMatches(PREFIX, '/beacon.min.js.bak'),
  'CSP3: /beacon.min.js/ must not match /beacon.min.js.bak',
)

const headers = fs.readFileSync('public/_headers', 'utf8')
const cspLine = headers.match(/Content-Security-Policy:\s*(.+)/i)
assert(cspLine, `public/_headers must set Content-Security-Policy`)
const scriptSrc = cspLine[1].match(/script-src\s+([^;]+)/i)?.[1]?.trim() || ''
assert(
  /https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\s|$)/.test(scriptSrc),
  'public/_headers script-src must include exact unversioned beacon.min.js',
)
assert(
  scriptSrc.includes('https://static.cloudflareinsights.com/beacon.min.js/'),
  'public/_headers script-src must include /beacon.min.js/ directory prefix',
)
assert(!/'unsafe-inline'/.test(scriptSrc), 'public/_headers script-src must not include unsafe-inline')
assert(!/unsafe-eval/.test(cspLine[1]), 'public/_headers CSP must not include unsafe-eval')
assert(!/\*/.test(scriptSrc), 'public/_headers script-src must not use wildcards')
assert(
  !/https:\/\/static\.cloudflareinsights\.com(?:\s|;|$)/.test(cspLine[1]),
  'public/_headers must not allow the whole static.cloudflareinsights.com host',
)

const chrome =
  process.env.CHROME_BIN ||
  [
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/opt/google/chrome/chrome',
    '/usr/local/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].find((bin) => fs.existsSync(bin))
assert(chrome, 'google-chrome is required for CSP enforcement (no box attach)')

const collectorJs = `
const blocked = [];
document.addEventListener('securitypolicyviolation', (event) => {
  const directive = String(event.effectiveDirective || event.violatedDirective || '');
  if (directive.startsWith('script-src')) blocked.push(event.blockedURI);
  render();
});
const targets = ${JSON.stringify({ VERSIONED, UNRELATED })};
function render() {
  document.documentElement.dataset.csp = JSON.stringify({ blocked });
  const out = document.getElementById('out');
  if (out) out.textContent = document.documentElement.dataset.csp;
}
function load(src) {
  const script = document.createElement('script');
  script.type = 'module';
  script.src = src;
  script.onload = render;
  script.onerror = render;
  document.head.appendChild(script);
}
load(targets.VERSIONED);
load(targets.UNRELATED);
setTimeout(render, 2500);
render();
`

function advertiseHost() {
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs || []) {
      const family = addr.family === 4 || addr.family === 'IPv4'
      if (family && !addr.internal) return addr.address
    }
  }
  return '127.0.0.1'
}

function serve(csp, host) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url === '/collector.js') {
        res.writeHead(200, {
          'content-type': 'application/javascript; charset=utf-8',
          'cache-control': 'no-store',
        })
        res.end(collectorJs)
        return
      }
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'content-security-policy': csp,
        'cache-control': 'no-store',
      })
      res.end(`<!doctype html><html><head>
<script src="/collector.js"></script>
</head><body><pre id="out">{}</pre></body></html>`)
    })
    server.listen(0, host, () => {
      const { port } = server.address()
      resolve({ server, url: `http://${host}:${port}/` })
    })
  })
}

function cdpHttpJson(port, pathname, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const req = http.get(
      {
        host: '127.0.0.1',
        port,
        path: pathname,
        timeout: timeoutMs,
        headers: { Host: `127.0.0.1:${port}` },
      },
      (res) => {
        const chunks = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('end', () => {
          req.destroy()
          const body = Buffer.concat(chunks).toString('utf8')
          if (res.statusCode !== 200) {
            reject(new Error(`${pathname} → ${res.statusCode}`))
            return
          }
          try {
            resolve(JSON.parse(body))
          } catch (err) {
            reject(err)
          }
        })
      },
    )
    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error(`timeout ${pathname} on 127.0.0.1:${port}`))
    })
  })
}

function readDevToolsActivePort(userDataDir) {
  const file = path.join(userDataDir, 'DevToolsActivePort')
  if (!fs.existsSync(file)) return null
  const [portLine, wsPath] = fs.readFileSync(file, 'utf8').trim().split('\n')
  const port = Number(portLine)
  if (!Number.isInteger(port) || port <= 0) return null
  return { port, wsPath: wsPath || '' }
}

function portFromStderr(stderr) {
  const match = String(stderr).match(/DevTools listening on ws:\/\/(?:127\.0\.0\.1|localhost):(\d+)\//i)
  if (!match) return null
  return Number(match[1])
}

async function waitForCdp(userDataDir, stderrRef, deadline) {
  let last = 'no attempt'
  while (Date.now() < deadline) {
    const fromFile = readDevToolsActivePort(userDataDir)
    const fromStderr = portFromStderr(stderrRef.value)
    const port = fromFile?.port || fromStderr
    if (port) {
      try {
        await cdpHttpJson(port, '/json/version')
        return port
      } catch (err) {
        last = err?.message || String(err)
      }
    } else {
      last = 'no DevToolsActivePort yet'
    }
    await delay(100)
  }
  throw new Error(
    `Chrome DevTools never came up (${last}). stderr: ${String(stderrRef.value).slice(-800)}`,
  )
}

function maskKey(keyBuf) {
  return crypto.randomBytes(4)
}

function encodeFrame(opcode, payload) {
  const data = Buffer.from(payload)
  const mid = data.length < 126 ? 1 : data.length < 65536 ? 3 : 9
  const frame = Buffer.alloc(1 + mid + 4 + data.length)
  frame[0] = 0x80 | opcode
  if (data.length < 126) {
    frame[1] = 0x80 | data.length
  } else if (data.length < 65536) {
    frame[1] = 0x80 | 126
    frame.writeUInt16BE(data.length, 2)
  } else {
    frame[1] = 0x80 | 127
    frame.writeUInt32BE(0, 2)
    frame.writeUInt32BE(data.length, 6)
  }
  const mask = maskKey()
  const maskOff = 1 + mid
  mask.copy(frame, maskOff)
  for (let i = 0; i < data.length; i++) {
    frame[maskOff + 4 + i] = data[i] ^ mask[i % 4]
  }
  return frame
}

function openCdp(wsUrl) {
  const url = new URL(wsUrl)
  const key = crypto.randomBytes(16).toString('base64')
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: url.hostname,
      port: url.port,
      path: `${url.pathname}${url.search}`,
      headers: {
        Upgrade: 'websocket',
        Connection: 'Upgrade',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13',
        Host: `${url.hostname}:${url.port}`,
        Origin: 'http://127.0.0.1',
      },
    })
    req.on('error', reject)
    req.on('upgrade', (_res, socket) => {
      socket.setNoDelay(true)
      let buf = Buffer.alloc(0)
      const pending = new Map()
      let nextId = 1
      const session = {
        send(method, params = {}) {
          const id = nextId++
          const body = JSON.stringify({ id, method, params })
          return new Promise((ok, fail) => {
            pending.set(id, { ok, fail })
            socket.write(encodeFrame(0x1, body))
          })
        },
        close() {
          try {
            socket.write(encodeFrame(0x8, ''))
          } catch {
            /* already closed */
          }
          socket.destroy()
        },
      }
      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk])
        while (buf.length >= 2) {
          const opcode = buf[0] & 0x0f
          const masked = (buf[1] & 0x80) !== 0
          let len = buf[1] & 0x7f
          let off = 2
          if (len === 126) {
            if (buf.length < 4) return
            len = buf.readUInt16BE(2)
            off = 4
          } else if (len === 127) {
            if (buf.length < 10) return
            len = Number(buf.readBigUInt64BE(2))
            off = 10
          }
          const maskOff = masked ? off : off
          const dataOff = maskOff + (masked ? 4 : 0)
          if (buf.length < dataOff + len) return
          let payload = buf.subarray(dataOff, dataOff + len)
          if (masked) {
            const mask = buf.subarray(maskOff, maskOff + 4)
            const out = Buffer.alloc(payload.length)
            for (let i = 0; i < payload.length; i++) out[i] = payload[i] ^ mask[i % 4]
            payload = out
          }
          buf = buf.subarray(dataOff + len)
          if (opcode === 0x8) {
            socket.destroy()
            return
          }
          if (opcode === 0x1 || opcode === 0x0) {
            let msg
            try {
              msg = JSON.parse(payload.toString())
            } catch {
              continue
            }
            if (msg.id && pending.has(msg.id)) {
              const { ok, fail } = pending.get(msg.id)
              pending.delete(msg.id)
              if (msg.error) fail(new Error(msg.error.message || JSON.stringify(msg.error)))
              else ok(msg.result)
            }
          }
        }
      })
      socket.on('error', (err) => {
        for (const { fail } of pending.values()) fail(err)
        pending.clear()
      })
      resolve(session)
    })
    req.end()
  })
}

async function evaluateBlocked(session, pageUrl, waitMs = 3500) {
  await session.send('Page.enable')
  await session.send('Runtime.enable')
  await session.send('Page.navigate', { url: pageUrl })
  const deadline = Date.now() + waitMs
  let parsed = { blocked: [] }
  while (Date.now() < deadline) {
    const result = await session.send('Runtime.evaluate', {
      expression: `document.documentElement.dataset.csp || document.getElementById('out')?.textContent || '{}'`,
      returnByValue: true,
    })
    const raw = result?.result?.value || '{}'
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = { blocked: [] }
    }
    const list = parsed.blocked || []
    if (list.includes(UNRELATED) || list.some((item) => item.startsWith(UNRELATED))) {
      return parsed
    }
    await delay(150)
  }
  return parsed
}

function blocked(result, uri) {
  return (result.blocked || []).some((item) => item === uri || item.startsWith(uri))
}

function killChrome(child, userDataDir) {
  const pid = child?.pid
  if (pid) {
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      /* not a process group */
    }
    try {
      process.kill(pid, 'SIGKILL')
    } catch {
      /* already gone */
    }
  }
  try {
    spawn('pkill', ['-9', '-f', `--user-data-dir=${userDataDir}`], {
      stdio: 'ignore',
    })
  } catch {
    /* best effort */
  }
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true })
  } catch {
    /* leftover tmp is ok */
  }
}

const productionCsp =
  "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js https://static.cloudflareinsights.com/beacon.min.js/"
const exactOnlyCsp =
  "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js"

const host = advertiseHost()
const prod = await serve(productionCsp, host)
const old = await serve(exactOnlyCsp, host)
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'csp-beacon-'))
let child
const started = Date.now()

try {
  const stderrRef = { value: '' }
  child = spawn(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--disable-background-networking',
      '--disable-sync',
      '--mute-audio',
      `--user-data-dir=${userDataDir}`,
      '--remote-debugging-port=0',
      '--remote-allow-origins=*',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], detached: true },
  )
  child.stderr?.on('data', (chunk) => {
    stderrRef.value += chunk
  })
  child.stdout?.on('data', (chunk) => {
    stderrRef.value += chunk
  })
  child.on('error', (err) => {
    console.error(`chrome spawn failed: ${err.message}`)
    process.exit(1)
  })

  const work = (async () => {
    const port = await waitForCdp(userDataDir, stderrRef, Date.now() + 20_000)
    const targets = await cdpHttpJson(port, '/json/list')
    const page = (targets || []).find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
    if (!page) throw new Error(`no page target in /json/list: ${JSON.stringify(targets)}`)
    const session = await openCdp(page.webSocketDebuggerUrl)
    try {
      const prodResult = await evaluateBlocked(session, prod.url)
      const oldResult = await evaluateBlocked(session, old.url)
      return { prodResult, oldResult }
    } finally {
      session.close()
    }
  })()

  let timedOut = false
  let timer
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      timedOut = true
      resolve(null)
    }, CHROME_TIMEOUT_MS)
  })
  let outcome
  try {
    outcome = await Promise.race([work, timeout])
  } catch (err) {
    console.error(
      `assert-csp-beacon: ${err instanceof Error ? err.message : String(err)} ` +
        `(host=${host}, chrome=${chrome}). stderr: ${stderrRef.value.slice(-800)}`,
    )
    process.exit(1)
  } finally {
    clearTimeout(timer)
  }
  const stderr = stderrRef.value
  if (timedOut || !outcome) {
    console.error(
      `assert-csp-beacon: timed out after ${CHROME_TIMEOUT_MS}ms (host=${host}, chrome=${chrome}). ` +
        `This check uses CDP because --dump-dom does not exit on some environments (headless=new ignores --timeout). ` +
        `stderr: ${stderr.slice(-800)}`,
    )
    process.exit(1)
  }
  const { prodResult, oldResult } = outcome
  assert(
    !blocked(prodResult, VERSIONED),
    `Chrome must ALLOW versioned beacon under /beacon.min.js/ prefix (blocked=${JSON.stringify(prodResult.blocked)})`,
  )
  assert(
    blocked(prodResult, UNRELATED),
    `Chrome must DENY unrelated script on the insights host (blocked=${JSON.stringify(prodResult.blocked)})`,
  )
  assert(
    blocked(oldResult, VERSIONED),
    `Chrome must DENY versioned beacon under exact /beacon.min.js with no trailing slash (blocked=${JSON.stringify(oldResult.blocked)})`,
  )
  console.log(
    `CSP beacon: spec path-part + Chrome CDP — versioned /vce7018… allowed by /beacon.min.js/; unrelated script denied; exact-only policy still blocks versioned. (${Date.now() - started}ms, host=${host})`,
  )
} finally {
  killChrome(child, userDataDir)
  await new Promise((resolve) => prod.server.close(() => resolve()))
  await new Promise((resolve) => old.server.close(() => resolve()))
}
