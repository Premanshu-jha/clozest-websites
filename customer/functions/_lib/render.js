/*
 * The HTML of the salon page. Everything that came from the server or the link is escaped here; links and pictures are
 * taken only when they are https (pictures only from our photo store).
 */
import { iconOf, ICON_DRAWINGS } from './icons.js'
import { lineText } from './lines.js'
import { CSS } from './style.js'
import { V } from './versions.js'
import { WORDS } from './words.js'

const HOST = 'https://clozest.in'
const PHOTOS = 'https://photos.clozest.in/'
const PLAY = 'https://play.google.com/store/apps/details?id=com.clozest.customer'
const APP = 'com.clozest.customer'
// Our own picture for a salon that has none to show: the logo, no people
const PREVIEW = `${HOST}/web/share.png`
const LANG_NAMES = { en: 'English', hi: 'हिन्दी', te: 'తెలుగు', ta: 'தமிழ்', kn: 'ಕನ್ನಡ', mr: 'मराठी' }
const KINDS = { MENS_SALON: 'kind.mens', BEAUTY_PARLOUR: 'kind.beauty', UNISEX_SALON: 'kind.unisex', SPA_WELLNESS: 'kind.spa' }
const SITES = { YOUTUBE: 'YouTube', INSTAGRAM: 'Instagram', FACEBOOK: 'Facebook', THREADS: 'Threads', X: 'X', SNAPCHAT: 'Snapchat', SHARECHAT: 'ShareChat', MOJ: 'Moj', PINTEREST: 'Pinterest', LINKEDIN: 'LinkedIn' }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c')
const https = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>\\]+$/.test(u) ? u : null)
const photo = (u) => (https(u)?.startsWith(PHOTOS) ? u : null)
const day = (s) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null)
const count = (n) => (Number.isFinite(n) ? n : 0)

/** The words of one language, with {placeholders} filled. */
const words = (lang) => (key, values = {}) => (WORDS[lang][key] ?? WORDS.en[key]).replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m)

/* ---- numbers, times and dates, written as the app writes them ---- */
export function rupees(t, paise, isFrom) {
  const digits = paise % 100 === 0 ? 0 : 2
  const price = `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
  return isFrom ? t('misc.priceFrom', { price }) : price
}
/** "8:00 PM"; with `short`, "8 PM". */
export function clock(t, hhmm, short) {
  if (!/^\d{2}:\d{2}$/.test(hhmm ?? '')) return ''
  if (hhmm === '24:00') return t('misc.midnight')
  const [h, m] = hhmm.split(':').map(Number)
  const h12 = h % 12 === 0 ? 12 : h % 12
  return t(h >= 12 ? 'misc.clockPm' : 'misc.clockAm', { time: short && m === 0 ? String(h12) : `${h12}:${String(m).padStart(2, '0')}` }).replaceAll(' ', '\u00a0')
}
const longDay = (lang, date) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN-u-nu-latn`, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T06:00:00Z`))
const shortDate = (t, date) => t('misc.shortDate', { day: Number(date.slice(8)), month: t(`misc.month${MONTHS[Number(date.slice(5, 7)) - 1]}`) })
const hoursOf = (t, o) => (o.from && o.until ? { from: clock(t, o.from, true), to: clock(t, o.until, true) } : null)
function offerWhen(t, o) {
  const days = o.startsOn === o.endsOn ? shortDate(t, o.startsOn) : `${shortDate(t, o.startsOn)} – ${shortDate(t, o.endsOn)}`
  const h = hoursOf(t, o)
  return h ? t('misc.dayTimes', { date: days, ...h }) : days
}
const IST = 330 * 60_000
const istDay = (at) => new Date(at + IST).toISOString().slice(0, 10)
const minutes = (t, n) => (n < 60 ? t('misc.durationMin', { minutes: n }) : n % 60 === 0 ? t('misc.durationHours', { hours: n / 60 }) : t('misc.durationHoursMin', { hours: Math.floor(n / 60), minutes: n % 60 }))

const CATALOG = Object.entries(WORDS.en).filter(([k]) => k.startsWith('service.'))
const nameKey = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase()
/** A name from the service list is spelt in the reader's script; a name the salon typed stays as typed. */
export function serviceName(lang, name) {
  const found = lang !== 'en' && CATALOG.find(([, v]) => nameKey(v) === nameKey(name))
  return found ? WORDS[lang][found[0]] : String(name)
}

/* ---- small drawings ---- */
const svg = (body, size = 20, cls = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${body}</svg>`
const PIN = svg('<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5Z"/><circle cx="12" cy="10" r="2.5"/>')
const GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>', 17)
const PLAY_ICON = svg('<path d="M8 5v14l11-7Z"/>', 16)
const NET = svg('<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/>', 40)
const SHUT = `<svg class="shut" viewBox="0 0 220 170" aria-hidden="true"><rect x="22" y="42" width="176" height="116" rx="6" fill="#15305f" stroke="#5a7bb5" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M34 ${74 + i * 12}H186" stroke="#5a7bb5" stroke-width="3"/>`).join('')}<path d="M12 42 30 12H190L208 42Z" fill="#1c63c4"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${12 + i * 28} 42a14 14 0 0 0 28 0z" fill="${i % 2 ? '#eef3ff' : '#3d9bff'}"/>`).join('')}<rect x="96" y="138" width="28" height="8" rx="4" fill="#ffbe7b"/></svg>`
function serviceIcon(s) {
  const asked = iconOf({ name: String(s.name), icon: s.icon })
  const name = ICON_DRAWINGS[asked] ? asked : 'OTHER'
  if (name === 'OTHER' && nameKey(s.name) === 'saree draping') return '<span class="ic"></span>'
  const body = ICON_DRAWINGS[name].map(([tag, attrs]) => `<${tag}${Object.entries(attrs).map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${esc(v)}"`).join('')}/>`).join('')
  return svg(body, 22, 'ic')
}

/* ---- who is reading, and where the one button goes ---- */
export function phoneOf(ua) {
  return /iPhone|iPad|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'other'
}
/**
 * The app, on this address of ours. On Android in an ordinary browser an intent link does both: opens the app where it
 * is installed, else Google Play. Inside another app's own browser, and on computers, the plain Play link.
 */
export function appLink(view, path, query, referrer) {
  const play = referrer ? `${PLAY}&referrer=${encodeURIComponent(referrer)}` : PLAY
  if (phoneOf(view.ua) !== 'android' || /; wv\)|FBAN|FBAV|Instagram|Line\//.test(view.ua)) return play
  return `intent://clozest.in${path}${query ? `?${query}` : ''}#Intent;scheme=https;package=${APP};S.browser_fallback_url=${encodeURIComponent(play)};end`
}
const how = (view) => (phoneOf(view.ua) === 'iphone' ? 'iphone' : view.playListed ? 'android' : 'soon')

/* ---- the page's parts ---- */
function languages(view, t) {
  const link = (l) => {
    const q = new URLSearchParams()
    if (view.day) q.set('day', view.day)
    if (view.service) q.set('service', view.service)
    if (view.from) q.set('from', view.from)
    q.set('lang', l)
    return `${view.path}?${q}`
  }
  return `<header class="top"><a class="brand" href="/"><img src="/brand/logo-on-dark.svg?v=f5be5f57" alt="Clozest" width="116" height="30"></a><details class="lang"><summary aria-label="${esc(`${t('language')}: ${LANG_NAMES[view.lang]}`)}">${GLOBE} <span>${LANG_NAMES[view.lang]}</span> <span aria-hidden="true">▾</span></summary><ul>${Object.keys(LANG_NAMES).map((l) => `<li><a href="${esc(link(l))}" lang="${l}" hreflang="${l}" data-setlang="${l}"${l === view.lang ? ' aria-current="true"' : ''}>${LANG_NAMES[l]}</a></li>`).join('')}</ul></details></header>`
}

async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

async function doc(view, { title, head = '', body, scripts = '' }) {
  const css = CSS(view.lang)
  const csp = `default-src 'none'; script-src 'self'; style-src 'sha256-${await hash(css)}'; img-src 'self' https://photos.clozest.in data:; font-src 'self'; connect-src https://photos.clozest.in; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
  const t = words(view.lang)
  const html = `<!DOCTYPE html>
<html lang="${view.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0a1f44">
<link rel="icon" type="image/svg+xml" href="/icon.svg?v=1331be5d">
${head}<style>${css}</style>
</head>
<body>
${languages(view, t)}
${body}
<template id="failed"><div class="failed" role="status"><span class="dot">${NET}</span><b>${esc(t('picFailed'))}</b><span>${esc(t('checkNet'))}</span><a class="btn act" href="">${esc(t('common.retry'))}</a></div></template>
<script type="module" src="/web/page.js?v=${V.page}"></script>${scripts}
</body>
</html>
`
  return { html, csp }
}

export function respond({ html, csp }, status) {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': csp,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  })
}

export async function renderGone(view) {
  const t = words(view.lang)
  const title = `${t('saved.goneTitle')}.`
  const kind = how(view)
  const under =
    kind === 'iphone' ? `<p>${esc(t('androidOnly'))}</p>`
    : kind === 'soon' ? `<p>${esc(t('notOnPlay'))}</p>`
    : `<p>${esc(t('others'))}</p><a class="btn act" href="${esc(appLink(view, '/', '', ''))}">${esc(t('places.findSalonsNearYou'))}</a><p class="small">${esc(t('inTheApp'))}</p>`
  return doc(view, { title: `${title} | Clozest`, body: `<main class="gone">${SHUT}<h1>${esc(title)}</h1>${under}</main>` })
}

export async function renderSalon(view) {
  const { data: d, lang, stale } = view
  const t = words(lang)
  const now = view.now ?? Date.now()
  const kind = how(view)
  const name = d.name
  const area = [d.area, d.city].filter(Boolean).join(', ')
  const front = photo(d.frontPhotoUrl)
  const inside = (Array.isArray(d.insidePhotoUrls) ? d.insidePhotoUrls : []).map(photo).filter(Boolean)
  const map = https(d.mapLink)
  const paused = d.takingBookings === false && !(d.pausedUntil && Date.parse(d.pausedUntil) <= now)
  const asked = view.day

  /* rating, kind, hours */
  const r = d.rating ?? {}
  const rating = r.fewerThan5 ? `<span class="muted">${esc(t('misc.ratingNew'))}</span>`
    : count(r.count) && Number.isFinite(r.average) ? `<b class="star">★ ${r.average.toFixed(1)} (${count(r.count)})</b>`
    : `<span class="muted">${esc(t('noRatings'))}</span>`
  const category = KINDS[d.category] ? t(KINDS[d.category]) : null
  const h = d.hours ?? {}
  const open = stale || paused || h.openNow == null ? null
    : h.openNow && h.openUntil ? t('look.openTill', { time: clock(t, h.openUntil, true) })
    : h.opensAt ? t('misc.opensAt', { time: clock(t, h.opensAt, true) })
    : h.closedToday ? t('misc.closedToday')
    : t('misc.closedNow')
  const openHtml = open ? `<span class="${h.openNow ? 'good' : 'muted'}">${esc(open)}</span>` : ''

  /* the card (when the server sends one) and the video or page link */
  const card = d.card && Number.isInteger(d.card.design) ? d.card : null
  const cardPhoto = card ? photo(card.photoUrl) : null
  const link = d.link ?? card?.link
  const watch = link && SITES[link.site] && https(link.url)
    ? `<a class="watch" href="${esc(link.url)}" rel="noreferrer nofollow">${PLAY_ICON} <b>${esc(t({ VIDEO: 'watch', POST: 'post' }[link.page] ?? 'page'))}</b> <span>${esc(t('opens', { site: SITES[link.site] }))}</span></a>`
    : ''
  const letter = `<span class="letter" aria-hidden="true">${esc([...name.trim()][0] ?? '')}</span>`

  /* photos */
  const row = (list) => list.length
    ? `<ul class="photos" aria-label="${esc(t('photos'))}">${list.map((p, i) => `<li data-pic="small"><a href="${esc(p)}"><img src="${esc(p)}" width="80" height="64" loading="lazy" alt="${esc(t('look.photoOf', { at: i + 1, total: list.length }))}"></a></li>`).join('')}</ul>`
    : ''

  /* the day that was asked for */
  let box = ''
  if (asked && !paused && stale) box = `<section class="free"><h2>${esc(t('inApp', { day: longDay(lang, asked) }))}</h2></section>`
  else if (asked && !paused && d.day) box = freeBox(view, t, now)

  /* services */
  const services = d.services.length
    ? `<section class="services"><h2>${esc(t('salon.services'))}</h2><ul>${d.services.map((s) => {
        const offer = offerOf(s)
        const dated = offer
          ? `<span class="dated">${esc(t('salon.priceOn', { when: offerWhen(t, offer), price: '\u0000' })).replace('\u0000', wasNow(t, offer))}<small>${esc(lowestLine(t, offer))}</small></span>`
          : ''
        return `<li>${serviceIcon(s)}<span class="name">${esc(serviceName(lang, s.name))}</span><span class="price">${esc(rupees(t, count(s.pricePaise), s.priceIsFrom))}</span>${dated}</li>`
      }).join('')}</ul></section>`
    : ''

  /* registration: always one line, at the very end */
  const reg = d.registration ?? {}
  const regKey = { GST: 'salon.regGst', UDYAM: 'salon.regUdyam', COMPANY: 'salon.regCompany', TRADE_LICENCE: 'salon.regTrade', SHOP_REGISTRATION: 'salon.regShop', NONE_GIVEN: 'salon.regNone' }[reg.paper]
  // The kind only, never the number: this page is open to anyone
  const registration = `<p class="reg">${esc(t(regKey ?? 'salon.regNotTold').replace(/,?\s*\{number\}/, ''))}</p>`
  const contact = `<p class="reg"><!--email_off-->${esc(t('wrong')).replace('{email}', '<a href="mailto:support@clozest.in">support@clozest.in</a>')}<!--/email_off--></p>`

  /* the one button */
  const buttonDay = day(d.day?.free?.date) ?? asked
  const q = buttonDay ? `day=${buttonDay}` : ''
  const shop = /^[0-9]{4,12}$/.test(String(d.shopNumber ?? '')) ? String(d.shopNumber) : view.from
  const referrer = shop ? `from=${shop}${buttonDay ? `&day=${buttonDay}` : ''}` : ''
  const directions = map ? `<a class="btn second" href="${esc(map)}" rel="noreferrer">${PIN} ${esc(t('bookings.getDirections'))}</a>` : ''
  let bar
  if (kind === 'android') {
    let warn = ''
    if (paused) {
      let until = null
      const at = Date.parse(d.pausedUntil ?? '')
      if (!Number.isNaN(at)) {
        const time = clock(t, new Date(at + IST).toISOString().slice(11, 16))
        until = istDay(at) === istDay(now) ? time : `${longDay(lang, istDay(at))}, ${time}`
      }
      warn = `<p class="warn" role="status">${esc(until ? t('salon.pausedUntil', { time: until }) : t('notTaking'))}</p>`
    }
    // Without the salon's shop number a new install can't be sent to this salon: don't say it will be
    const under = shop ? t(buttonDay ? 'openDay' : 'openSalon') : t('install')
    bar = `${warn}<a class="btn act" href="${esc(appLink(view, `/salons/${d.id}`, q, referrer))}">${esc(t('book'))}</a><p class="small">${esc(under)}</p>`
  } else {
    const note = `<p class="note">${esc(t(kind === 'iphone' ? 'androidOnly' : 'notOnPlay'))}</p>`
    bar = note + (map ? `<a class="btn act" href="${esc(map)}" rel="noreferrer">${PIN} ${esc(t('bookings.getDirections'))}</a>` : '')
  }

  /* top of the page: a compact head for a day's link, else the card or the photo, then the name */
  let top
  let scripts = ''
  if (box) {
    top = `<div class="head">${front ? `<span data-pic="small"><img src="${esc(front)}" width="64" height="64" alt=""></span>` : letter}<div><h1>${esc(name)}</h1><p class="muted">${esc(area)}</p><p>${rating}${openHtml ? ` · ${openHtml}` : ''}</p></div></div>`
  } else {
    let hero
    if (card) {
      const fallback = cardPhoto ?? front
      const data = {
        design: card.design, lang, salon: name, area, line: card.line ?? null, text: card.words ?? null, photo: cardPhoto,
        services: (Array.isArray(card.services) ? card.services : []).map((s) => serviceName(lang, s)), ai: Boolean(card.madeWithAi),
      }
      const ai = card.madeWithAi && cardPhoto ? `<span id="ai" class="ai">${esc(t('card.ai'))}</span>` : ''
      // His own picture is shown as it is: his words, or the ready line he picked, go under it
      const said = card.design === 0 && cardPhoto ? data.text?.trim() || (typeof data.line === 'string' && /^[A-Z]+$/.test(data.line) ? lineText(data.line, lang, data.services) : '') : ''
      hero = `<div class="hero glow"><div class="cardbox${card.design === 0 ? ' own' : ''}"><div id="card" data-pic="card">${fallback ? `<img src="${esc(fallback)}" alt="${esc(name)}">` : letter}</div>${ai}</div>${said ? `<p class="said">${esc(said)}</p>` : ''}${watch}</div>`
      scripts = `\n<script type="application/json" id="card-data">${json(data)}</script><script type="module" src="/web/card.js?v=${V.card}"></script>`
    } else {
      hero = front
        ? `<div class="hero"><div class="front" data-pic="hero"><img src="${esc(front)}" alt="${esc(name)}" fetchpriority="high"></div>${watch}</div>`
        : `<div class="hero glow">${letter}${watch}</div>`
    }
    top = `${hero}${row(card ? [front, ...inside].filter(Boolean).slice(0, 3) : inside.slice(0, 3))}<div class="title"><h1>${esc(name)}</h1><p class="muted">${esc(area)}</p><p>${rating}${category ? `<span class="muted"> · ${esc(category)}</span>` : ''}</p>${openHtml ? `<p>${openHtml}</p>` : ''}</div>`
  }

  const canonical = `${HOST}/salons/${d.id}`
  const shared = new URLSearchParams()
  if (view.day) shared.set('day', view.day)
  if (view.service) shared.set('service', view.service)
  const description = `${area}. ${t('card.before')}`
  // Only the server's preview picture: it is the approved front photo, never one marked as made with AI
  const head = `<link rel="canonical" href="${esc(canonical)}">
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(photo(d.previewPhotoUrl) ?? PREVIEW)}">
<meta property="og:url" content="${esc(`${HOST}${view.path}${shared.size ? `?${shared}` : ''}`)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
`
  const actions = kind === 'android' && directions ? `<div class="actions">${directions}</div>` : ''
  return doc(view, {
    title: `${name}, ${d.area} | Clozest`,
    head,
    body: `<main>${top}${box}${actions}${services}${contact}${registration}</main>\n<div class="bar">${bar}</div>`,
    scripts,
  })
}

/** An offer is said only when the server gives one with both prices: really lower. */
function offerOf(s) {
  const o = s?.offer
  const p = o?.price
  return p && Number.isFinite(p.offerPricePaise) && Number.isFinite(p.lowestPricePaise) && p.lower !== false && p.lowestPeriod && day(o.startsOn) && day(o.endsOn) ? o : null
}
function wasNow(t, offer) {
  const p = offer.price
  const was = rupees(t, p.lowestPricePaise, p.lowestPriceIsFrom)
  const now = rupees(t, p.offerPricePaise, p.priceIsFrom)
  return `<span aria-hidden="true"><s>${esc(was)}</s> <b class="star">${esc(now)}</b></span><span class="vh">${esc(t('salon.wasNow', { was, now }))}</span>`
}
const lowestLine = (t, offer) =>
  t(offer.price.lowestPeriod === 'BEFORE_OFFER' ? 'salon.lowestBefore' : 'salon.lowest30', { price: rupees(t, offer.price.lowestPricePaise, offer.price.lowestPriceIsFrom) })

function freeBox(view, t, now) {
  const { data: d, lang } = view
  const { state, free } = d.day
  const asked = day(d.day.asked) ?? view.day
  const said = { FULL: 'full', OVER: 'over', CLOSED: 'salon.linkClosed' }[state]
  const line = said ? `<p class="warn" role="status">${esc(t(said, { day: longDay(lang, asked) }))}</p>` : ''
  const kind = how(view)
  const date = day(free?.date)
  const times = (Array.isArray(free?.times) ? free.times : []).filter((x) => /^\d{2}:\d{2}$/.test(x?.time ?? '')).slice(0, 3)
  if (!date || !times.length || !free.service) {
    const more = kind === 'android' ? `<p class="muted">${esc(t('everyDay'))}</p>` : ''
    return line || more ? `<section class="free">${line}${more}</section>` : ''
  }
  const s = free.service
  const offer = offerOf(s)
  const differ = new Set(times.map((x) => x.pricePaise)).size > 1
  const one = !offer && !differ && Number.isFinite(times[0].pricePaise) ? ` · ${rupees(t, times[0].pricePaise, s.priceIsFrom)}` : ''
  let offerHtml = ''
  if (offer) {
    const h = hoursOf(t, offer)
    const range = h ? t('misc.dayTimes', { date: '\u0000', ...h }).replace(/^\u0000,\s*/, '') : ''
    offerHtml = `<p class="offer">${range ? `${esc(range)}: ` : ''}${wasNow(t, offer)}<small>${esc(lowestLine(t, offer))}</small></p>`
  }
  const note = kind === 'android' ? 'rightNow' : 'rightNowOnly'
  return `<section class="free">${line}<h2>${esc(t(date === istDay(now) ? 'freeToday' : 'freeOn', { day: longDay(lang, date) }))}</h2><p class="muted for">${esc(`${serviceName(lang, s.name)}, ${minutes(t, count(s.durationMinutes))}${one}`)}</p>${offerHtml}<ul class="times">${times.map((x) => `<li>${esc(clock(t, x.time))}${differ && Number.isFinite(x.pricePaise) ? `<small>${esc(rupees(t, x.pricePaise, s.priceIsFrom))}</small>` : ''}</li>`).join('')}</ul><p class="muted">${esc(t(note))}</p></section>`
}
