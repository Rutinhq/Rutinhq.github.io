/*
 * RutinHQ — Google Consent Mode v2 + minimal opt-in cookie banner.
 * Vanilla JS, first-party, no CMP library, no inline script (CSP script-src 'self').
 *
 * Behaviour (matches the privacy/cookies notice drafted by Writing, v1.4):
 *  - Consent Mode v2 default: every signal "denied" (set BEFORE any Google script exists).
 *  - gtag/js (GA4 G-J87NPL88VJ) is NOT requested until the visitor presses Accept.
 *  - Accept  -> consent update: analytics_storage "granted" ONLY (ads signals stay denied),
 *               then gtag/js is loaded and GA4 is configured.
 *  - Reject  -> nothing from Google loads; any _ga cookies are removed.
 *  - Choice is stored in localStorage (no cookie). "Preferencias de cookies" link in the
 *    footer calls window.rutinhqConsent.open() to change it at any time.
 */
(function () {
  'use strict'

  var GA_ID = 'G-J87NPL88VJ'
  var KEY = 'rutinhq_consent_v1'
  var DENIED = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  }

  window.dataLayer = window.dataLayer || []
  function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag = window.gtag || gtag

  // 1) Consent Mode v2 default — always first, always denied.
  gtag('consent', 'default', DENIED)

  var COPY = {
    es: {
      region: 'Aviso de cookies',
      title: 'Cookies de medición',
      body:
        'Usamos cookies analíticas de Google Analytics para saber cuántas personas visitan este sitio y qué páginas les sirven. Solo se activan si usted las acepta; si las acepta, sus datos de uso se envían a Google LLC (Estados Unidos). Si las rechaza, no se carga Google Analytics y el sitio funciona igual.',
      privacy: 'Aviso de privacidad',
      cookies: 'Política de cookies',
      accept: 'Aceptar cookies analíticas',
      reject: 'Rechazar cookies analíticas',
      stateOn: 'Su decisión actual: aceptadas.',
      stateOff: 'Su decisión actual: rechazadas.',
      savedOn: 'Listo. Guardamos su decisión.',
      savedOff:
        'Listo. Dejamos de medir su visita y borramos las cookies analíticas de este sitio.',
    },
    en: {
      region: 'Cookie notice',
      title: 'Measurement cookies',
      body:
        'We use Google Analytics cookies to understand how many people visit this site and which pages help them. They only turn on if you accept; if you accept, your usage data is sent to Google LLC (United States). If you reject them, Google Analytics does not load and the site works the same.',
      privacy: 'Privacy notice',
      cookies: 'Cookie policy',
      accept: 'Accept analytics cookies',
      reject: 'Reject analytics cookies',
      stateOn: 'Your current choice: accepted.',
      stateOff: 'Your current choice: rejected.',
      savedOn: 'Done. Your choice is saved.',
      savedOff:
        'Done. We stopped measuring your visit and deleted this site’s analytics cookies.',
    },
  }

  function lang() {
    if (/^\/negocios-locales(\/|$)/.test(location.pathname)) return 'es'
    if (/^\/local-os(\/|$)/.test(location.pathname)) return 'en'
    return /^\/es(\/|$)/.test(location.pathname) ? 'es' : 'en'
  }

  function isEsPrefix() {
    return /^\/es(\/|$)/.test(location.pathname)
  }

  function privacyPath() {
    return isEsPrefix() ? '/es/privacidad' : '/privacidad'
  }

  function cookiesPath() {
    return isEsPrefix() ? '/es/cookies' : '/cookies'
  }

  // --- storage (localStorage only; falls back to memory if blocked) ---------
  var memory = null
  function readChoice() {
    try {
      var raw = localStorage.getItem(KEY)
      if (raw) {
        var v = JSON.parse(raw)
        if (v && typeof v.analytics === 'boolean') return v.analytics
      }
    } catch (e) {
      /* storage blocked */
    }
    return memory
  }
  function writeChoice(analytics) {
    memory = analytics
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ analytics: analytics, ts: new Date().toISOString() }),
      )
    } catch (e) {
      /* storage blocked: choice lives for this page view only */
    }
  }

  // --- GA4 ------------------------------------------------------------------
  var gaLoaded = false
  function enableAnalytics() {
    window['ga-disable-' + GA_ID] = false
    gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    if (gaLoaded) return
    gaLoaded = true
    gtag('js', new Date())
    gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
    var s = document.createElement('script')
    s.async = true
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID
    document.head.appendChild(s)
  }

  function expireCookie(name) {
    var host = location.hostname
    var parts = host.split('.')
    var domains = [undefined, host]
    for (var i = 1; i < parts.length - 1; i++) {
      domains.push('.' + parts.slice(i).join('.'))
    }
    domains.push('.' + host)
    domains.forEach(function (d) {
      document.cookie =
        name +
        '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax' +
        (d ? '; domain=' + d : '')
    })
  }
  function disableAnalytics() {
    window['ga-disable-' + GA_ID] = true
    gtag('consent', 'update', DENIED)
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].replace(/^\s+/, '')
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid') {
        expireCookie(name)
      }
    })
  }

  // --- banner ---------------------------------------------------------------
  var CSS =
    '#rhq-consent{position:fixed;left:0;right:0;bottom:0;z-index:120;padding:1rem;display:flex;pointer-events:none;font-family:Inter,system-ui,sans-serif}' +
    '#rhq-consent .rhq-card{pointer-events:auto;width:100%;max-width:30rem;box-sizing:border-box;background:#0a0a0a;color:#f5f5f5;border:1px solid #3a3a3a;box-shadow:0 0 0 1px #111;padding:1rem 1.1rem;font-size:14px;line-height:1.55;outline:none}' +
    '#rhq-consent .rhq-title{margin:0 0 .4rem;font-size:15px;font-weight:700}' +
    '#rhq-consent p{margin:0 0 .6rem}' +
    '#rhq-consent a{color:#f5f5f5;text-decoration:underline;text-underline-offset:3px}' +
    '#rhq-consent a:hover{color:#2ecc8f}' +
    '#rhq-consent .rhq-state{color:#a3a3a3;font-size:12px}' +
    '#rhq-consent .rhq-actions{display:flex;gap:.6rem;margin-top:.8rem}' +
    '#rhq-consent button{flex:1 1 0;min-height:44px;padding:.55rem .8rem;background:#0a0a0a;color:#f5f5f5;border:1px solid #f5f5f5;border-radius:0;font:inherit;font-weight:600;cursor:pointer}' +
    '#rhq-consent button:hover{background:#1c1c1c}' +
    '#rhq-consent a:focus-visible,#rhq-consent button:focus-visible{outline:2px solid #2ecc8f;outline-offset:2px}' +
    '@media (max-width:480px){#rhq-consent{padding:.6rem}#rhq-consent .rhq-actions{flex-direction:column}}' +
    '@media (prefers-reduced-motion:no-preference){#rhq-consent .rhq-card{animation:rhq-in .18s ease-out}@keyframes rhq-in{from{opacity:0}to{opacity:1}}}'

  var box = null
  var opener = null

  function closeBanner(returnFocus) {
    if (box && box.parentNode) box.parentNode.removeChild(box)
    box = null
    if (returnFocus && opener && document.contains(opener)) opener.focus()
    opener = null
  }

  function announce(text) {
    var live = document.getElementById('rhq-consent-live')
    if (!live) {
      live = document.createElement('div')
      live.id = 'rhq-consent-live'
      live.setAttribute('role', 'status')
      live.setAttribute('aria-live', 'polite')
      live.style.cssText =
        'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'
      document.body.appendChild(live)
    }
    live.textContent = ''
    setTimeout(function () {
      live.textContent = text
    }, 50)
  }

  function choose(analytics, reopened) {
    var t = COPY[lang()]
    var was = readChoice()
    writeChoice(analytics)
    if (analytics) enableAnalytics()
    else if (was === true || gaLoaded) disableAnalytics()
    closeBanner(reopened)
    if (reopened) announce(analytics ? t.savedOn : t.savedOff)
  }

  function open(fromUser) {
    if (box) {
      var existing = box.querySelector('.rhq-card')
      if (existing) existing.focus()
      return
    }
    var t = COPY[lang()]
    var current = readChoice()
    if (!document.getElementById('rhq-consent-css')) {
      var st = document.createElement('style')
      st.id = 'rhq-consent-css'
      st.textContent = CSS
      document.head.appendChild(st)
    }
    if (fromUser) opener = document.activeElement

    box = document.createElement('div')
    box.id = 'rhq-consent'
    box.setAttribute('role', 'region')
    box.setAttribute('aria-label', t.region)

    var card = document.createElement('div')
    card.className = 'rhq-card'
    card.tabIndex = -1

    var title = document.createElement('p')
    title.className = 'rhq-title'
    title.textContent = t.title
    var body = document.createElement('p')
    body.textContent = t.body
    var link = document.createElement('a')
    link.href = privacyPath()
    link.textContent = t.privacy
    var sep = document.createTextNode(' · ')
    var cookies = document.createElement('a')
    cookies.href = cookiesPath()
    cookies.textContent = t.cookies
    var linkP = document.createElement('p')
    linkP.appendChild(link)
    linkP.appendChild(sep)
    linkP.appendChild(cookies)

    card.appendChild(title)
    card.appendChild(body)
    card.appendChild(linkP)

    if (fromUser && current !== null) {
      var state = document.createElement('p')
      state.className = 'rhq-state'
      state.textContent = current ? t.stateOn : t.stateOff
      card.appendChild(state)
    }

    var actions = document.createElement('div')
    actions.className = 'rhq-actions'
    var accept = document.createElement('button')
    accept.type = 'button'
    accept.textContent = t.accept
    var reject = document.createElement('button')
    reject.type = 'button'
    reject.textContent = t.reject
    accept.addEventListener('click', function () {
      choose(true, !!fromUser)
    })
    reject.addEventListener('click', function () {
      choose(false, !!fromUser)
    })
    actions.appendChild(reject)
    actions.appendChild(accept)
    card.appendChild(actions)

    if (fromUser) {
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeBanner(true)
      })
    }

    box.appendChild(card)
    document.body.appendChild(box)
    if (fromUser) card.focus()
  }

  window.rutinhqConsent = {
    open: function () {
      open(true)
    },
    get: readChoice,
  }

  // 2) Apply stored choice, or ask on first visit.
  function init() {
    var choice = readChoice()
    if (choice === true) enableAnalytics()
    else if (choice === null) open(false)
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
