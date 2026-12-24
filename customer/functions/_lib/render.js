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
const CHEVRON = svg('<path d="m6 9 6 6 6-6"/>', 18, 'chev')
const PIN = svg('<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5Z"/><circle cx="12" cy="10" r="2.5"/>')
const GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>', 17)
const PLAY_ICON = svg('<path d="M8 5v14l11-7Z"/>', 16)
const NET = svg('<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/>', 40)
const SHUT = `<svg class="shut" viewBox="0 0 220 170" aria-hidden="true"><rect x="22" y="42" width="176" height="116" rx="6" fill="#15305f" stroke="#5a7bb5" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M34 ${74 + i * 12}H186" stroke="#5a7bb5" stroke-width="3"/>`).join('')}<path d="M12 42 30 12H190L208 42Z" fill="#1c63c4"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${12 + i * 28} 42a14 14 0 0 0 28 0z" fill="${i % 2 ? '#eef3ff' : '#3d9bff'}"/>`).join('')}<rect x="96" y="138" width="28" height="8" rx="4" fill="#ffbe7b"/></svg>`
const SHARE = svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>', 18)
// Our own drawing, in our blues: where there is no picture, or none loaded. No people, nothing that looks like a photo
const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${r ? ` rx="${r}"` : ''}/>`
// A window with a mirror, and a salon chair in front of it
const bay = (x) => `${rect(x - 4, 40, 100, 116, '#0f2752', 8)}${rect(x, 44, 92, 108, '#7fb2ee', 5)}<path d="M${x + 18} 44 ${x} 88V44ZM${x + 66} 44 ${x + 22} 152H${x + 8}L${x + 52} 44Z" fill="#fff" opacity=".3"/>${rect(x + 30, 78, 32, 38, '#15305f', 12)}${rect(x + 24, 112, 44, 14, '#15305f', 6)}${rect(x + 18, 104, 8, 20, '#15305f', 3)}${rect(x + 66, 104, 8, 20, '#15305f', 3)}${rect(x + 43, 126, 6, 18, '#15305f')}${rect(x + 28, 143, 36, 6, '#15305f', 3)}`
export const FRONT = `<svg class="front" viewBox="0 0 360 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${rect(0, 0, 360, 240, '#2b5ca6')}${bay(20)}${bay(248)}${rect(132, 36, 96, 134, '#0f2752', 6)}${rect(140, 44, 80, 126, '#1f4683', 3)}${rect(150, 54, 60, 72, '#7fb2ee', 30)}<circle cx="208" cy="140" r="4" fill="#ffbe7b"/>${rect(0, 170, 360, 70, '#15305f')}${rect(0, 170, 360, 4, '#3d77c4')}</svg>`
const iconName = (s) => {
  const asked = iconOf({ name: String(s.name), icon: s.icon })
  return ICON_DRAWINGS[asked] ? asked : 'OTHER'
}
function serviceIcon(s) {
  const name = iconName(s)
  if (name === 'OTHER' && nameKey(s.name) === 'saree draping') return '<span class="ic"></span>'
  const body = ICON_DRAWINGS[name].map(([tag, attrs]) => `<${tag}${Object.entries(attrs).map(([k, v]) => ` ${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${esc(v)}"`).join('')}/>`).join('')
  return `<span class="ic">${svg(body, 22)}</span>`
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
  // An open service stays in view in the new language
  const link = (l) => `${address(view, {}, l)}${view.service ? `#s-${view.service}` : ''}`
  return `<header class="top"><a class="brand" href="/"><img src="/brand/logo-on-dark.svg?v=f5be5f57" alt="Clozest" width="116" height="30"></a><details class="lang"><summary aria-label="${esc(`${t('language')}: ${LANG_NAMES[view.lang]}`)}">${GLOBE} <span>${LANG_NAMES[view.lang]}</span> <span aria-hidden="true">▾</span></summary><ul>${Object.keys(LANG_NAMES).map((l) => `<li><a href="${esc(link(l))}" lang="${l}" hreflang="${l}" data-setlang="${l}"${l === view.lang ? ' aria-current="true"' : ''}>${LANG_NAMES[l]}</a></li>`).join('')}</ul></details></header>`
}

async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

async function doc(view, { title, head = '', body, scripts = '' }) {
  const css = CSS(view.lang)
  const csp = `default-src 'none'; script-src 'self'; style-src 'sha256-${await hash(css)}'; img-src 'self' https://photos.clozest.in data:; font-src 'self'; connect-src 'self' https://photos.clozest.in; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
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
<template id="failed"><div class="failed" role="status"><span class="dot">${NET}</span><b>${esc(t('picFailed'))}</b><span>${esc(t('checkNet'))}</span><a class="btn second" href="">${esc(t('common.retry'))}</a></div></template>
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
  const home = kind === 'android' ? '' : `<a class="btn act" href="/">${esc(t('goHome'))}</a>`
  return doc(view, { title: `${title} | Clozest`, body: `<main class="gone">${SHUT}<h1>${esc(title)}</h1>${under}${home}</main>` })
}

export const indiaToday = (now = Date.now()) => istDay(now)
const pausedNow = (d, now) => d.takingBookings === false && !(d.pausedUntil && Date.parse(d.pausedUntil) <= now)
/** A service can be tapped for its times: not while bookings are paused, nor before the salon has given any hours. */
export const canTap = (d, now = Date.now()) => !pausedNow(d, now) && !(Array.isArray(d.week) && d.week.length === 0)

const list = (v) => (Array.isArray(v) ? v : [])
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10)
// 1 is Monday
const weekday = (date) => ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1
const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `misc.weekday${d}`)
const weekdayName = (lang, n) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, n, 6)))
/** Closed for everybody that day: a holiday, or the weekly off. Never from one service's staff. */
export const shutOn = (d, date) => list(d.holidays).includes(date) || list(d.week).some((w) => w?.day === weekday(date) && !w.open)

/** The same page with another day or service; the language and the walk-in's number stay. */
function address(view, { day: d = view.day, service = view.service } = {}, lang = view.lang) {
  const q = new URLSearchParams()
  if (d) q.set('day', d)
  if (service) q.set('service', service)
  if (view.from) q.set('from', view.from)
  q.set('lang', lang)
  return `${view.path}?${q}`
}

/* ---- services ---- */
const GROUPS = {
  gHair: ['HAIRCUT', 'TRIM', 'HAIR_WASH', 'HAIR_SPA', 'HEAD_MASSAGE', 'HAIR_COLOUR', 'STYLING', 'STRAIGHTENING', 'CURLS', 'BRAIDS', 'KIDS'],
  gBeard: ['BEARD', 'MOUSTACHE', 'SHAVE'],
  gSkin: ['FACIAL', 'THREADING', 'WAXING', 'EYELASH', 'MASSAGE', 'BODY_SPA', 'PIERCING'],
  gHands: ['MANICURE', 'PEDICURE'],
  gMakeup: ['MAKEUP', 'BRIDAL', 'MEHENDI'],
}
const GROUP_FROM = 9
const TWO_FROM = 6
/** A long list under simple headings, in the salon's order within each. */
function grouped(services) {
  if (services.length < GROUP_FROM) return [[null, services]]
  const out = new Map()
  for (const s of services) {
    const key = Object.keys(GROUPS).find((k) => GROUPS[k].includes(iconName(s))) ?? 'gMore'
    out.set(key, [...(out.get(key) ?? []), s])
  }
  const groups = [...out].sort((a, b) => (a[0] === 'gMore') - (b[0] === 'gMore'))
  return groups.length > 1 ? groups : [[null, services]]
}

function price(t, s) {
  const figure = rupees(t, count(s.pricePaise), false)
  if (!s.priceIsFrom) return esc(figure)
  return t('misc.priceFrom', { price: '\u0000' }).split('\u0000').map((w) => (w.trim() ? `<i>${esc(w.trim())}</i>` : '')).join(` ${esc(figure)} `).trim()
}

function servicesPart(view, t, today, now, solo) {
  const d = view.data
  const { lang } = view
  const part = (body, more = '') => `<section class="services" id="services"${more}><h2>${esc(t('salon.services'))}</h2>${body}</section>`
  if (!d.services.length) return part(`<p class="hint">${esc(t('salon.noServices'))}</p>`)
  const tap = canTap(d, now)
  const row = (s) => {
    const offer = offerOf(s)
    const dated = offer
      ? `<span class="dated">${esc(t('salon.priceOn', { when: offerWhen(t, offer), price: '\u0000' })).replace('\u0000', wasNow(t, offer))}<small>${esc(lowestLine(t, offer))}</small></span>`
      : ''
    const inner = `${serviceIcon(s)}<span class="name">${esc(serviceName(lang, s.name))}${count(s.durationMinutes) > 0 ? `<small>${esc(minutes(t, s.durationMinutes))}</small>` : ''}</span><span class="price">${price(t, s)}</span>`
    const id = /^[0-9a-f-]{36}$/.test(s.id ?? '') ? s.id : null
    if (!tap || !id) return `<li><div class="row">${inner}${dated}</div></li>`
    const open = view.service === id
    const href = `${address(view, { service: open ? null : id })}#s-${id}`
    return `<li id="s-${id}"${open ? ' class="open"' : ''}><a class="row" data-r href="${esc(href)}" aria-expanded="${open}">${inner}${CHEVRON}${dated}<span class="vh">. ${esc(t(open ? 'hideTimes' : 'seeTimes'))}</span></a>${open ? timesPart(view, t, id, today, now) : ''}</li>`
  }

  const line = pausedNow(d, now) ? `<p class="warn" role="status">${esc(t('notTaking'))}</p>`
    : tap && !view.service && !view.day ? `<p class="hint">${esc(t('tapTimes'))}</p>`
    : ''
  const groups = grouped(d.services)
  const block = ([key, of], more = '') => `${key ? `<h3>${esc(t(key))}</h3>` : ''}<ul class="list${more}">${of.map(row).join('')}</ul>`
  let lists
  if (!solo || d.services.length < TWO_FROM) lists = groups.map((g) => block(g)).join('')
  else if (groups.length === 1) {
    const [key, of] = groups[0]
    const half = Math.ceil(of.length / 2)
    lists = `<div class="cols one"><div>${block([key, of.slice(0, half)])}</div><div>${block([null, of.slice(half)])}</div></div>`
  } else {
    // The break that leaves the two sides closest in rows
    const rows = groups.map(([, of]) => of.length)
    const left = (n) => rows.slice(0, n).reduce((a, b) => a + b, 0)
    let at = 1
    for (let n = 2; n < groups.length; n++) if (Math.abs(left(n) * 2 - d.services.length) < Math.abs(left(at) * 2 - d.services.length)) at = n
    lists = `<div class="cols"><div>${groups.slice(0, at).map((g) => block(g)).join('')}</div><div>${groups.slice(at).map((g) => block(g)).join('')}</div></div>`
  }
  if (!tap) return part(line + lists)
  // For page.js, which opens a row in place: its words, what it says when the times don't come, and where it announces them
  const script = `<template id="oops"><div class="when"><p class="warn">${esc(t('timesFailed'))}</p><a class="next" href="">${esc(t('common.retry'))}</a></div></template><p class="vh" id="said" role="status"></p>`
  const said = { see: 'seeTimes', hide: 'hideTimes', minutely: 'minutely', check: 'checkFail', retry: 'common.retry', gone1: 'gone1', gone: 'goneN', changed: 'someChanged' }
  return part(line + lists + script, Object.entries(said).map(([name, key]) => ` data-${name}="${esc(t(key))}"`).join(''))
}

/** What the link's day means, said under the name. */
function dayLine(view, t, today, now) {
  const d = view.data
  const asked = view.day
  if (!asked || view.service || !canTap(d, now) || !d.services.length) return ''
  const full = d.services.find((s) => s.id === view.fullFor)
  const key = asked < today ? 'dayOver'
    : day(d.bookableUntil) && asked > d.bookableUntil ? 'dayFar'
    : shutOn(d, asked) ? 'dayClosed'
    : full ? 'fullFor'
    : 'tapDay'
  return `<p class="${key === 'tapDay' ? 'dayline' : 'dayline warn'}">${esc(t(key, { day: longDay(view.lang, asked), service: full ? serviceName(view.lang, full.name) : '' }))}</p>`
}

/** When a closed salon next opens, from its week's hours and holidays. */
function nextOpening(d, today, now) {
  const time = new Date(now + IST).toISOString().slice(11, 16)
  // Closed days are held back until the owner agrees, so a later day could be one: then only today, which the server vouches for
  const reach = Array.isArray(d.holidays) ? 14 : d.hours?.closedToday ? 0 : 1
  for (let i = 0; i < reach; i++) {
    const date = addDays(today, i)
    const w = list(d.week).find((x) => x?.day === weekday(date))
    if (w?.open && !list(d.holidays).includes(date) && (i > 0 || w.open > time)) return { date, open: w.open }
  }
  return null
}

/** The open row: the days, and every free time of the chosen one. */
function timesPart(view, t, serviceId, today, now) {
  const d = view.data
  const { lang } = view
  const say = (cls, text) => `<p class="${cls}" role="status">${esc(text)}</p>`
  if (view.failed || view.stale || !d.day) {
    return `<div class="when">${say('warn', t('timesFailed'))}<a class="next" href="${esc(address(view))}">${esc(t('common.retry'))}</a></div>`
  }
  const state = d.day.state
  // The link's own day: a made-up one is asked for under a stand-in date
  const asked = view.day ?? day(d.day.asked) ?? today
  const free = d.day.free && day(d.day.free.date) && d.day.free.service ? d.day.free : null
  // A day that was asked for and is full stays chosen; else the first day with a free time
  const stays = state === 'FULL' && view.day === asked
  const chosen = stays ? asked : (free?.date ?? asked)

  let line = ''
  if (state === 'CLOSED') line = say('warn', t('closedOn', { day: longDay(lang, asked) }))
  else if (state === 'NOT_YET') line = say('warn', t('farOn', { day: longDay(lang, asked) }))
  else if (state === 'OVER') line = say('warn', asked < today ? t('over', { day: longDay(lang, asked) }) : t('noMore'))
  else if (state === 'FULL' && !stays) line = say('warn', t('noMore'))

  // The days: the server's, else the next two weeks with the salon's own closed days
  const given = list(d.day.days).filter((x) => day(x?.date)).slice(0, 14)
  const days = given.length ? given : Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((date) => ({ date, state: shutOn(d, date) ? 'CLOSED' : 'FREE' }))
  const to = (date) => esc(`${address(view, { day: date })}#s-${serviceId}`)
  const cells = days.map((x) => {
    const full = longDay(lang, x.date)
    const word = x.state === 'CLOSED' ? t('dayShutShort') : x.state === 'FULL' ? t('dayFullShort') : ''
    const inside = `<span aria-hidden="true"><small>${esc(t(DAY_KEYS[weekday(x.date) - 1]))}</small><b>${Number(x.date.slice(8))}</b>${word ? `<em>${esc(word)}</em>` : ''}</span>`
    if (x.state === 'CLOSED' || x.state === 'OVER') {
      const closed = x.state === 'CLOSED'
      return `<li><span class="day ${closed ? 'shutday' : 'past'}">${inside}<span class="vh">${esc(closed ? `${full}, ${t('dClosed')}` : t('over', { day: full }))}</span></span></li>`
    }
    const isFull = x.state === 'FULL'
    const cur = x.date === chosen
    return `<li><a class="day${isFull ? ' fullday' : ''}${cur ? ' cur' : ''}" data-r href="${to(x.date)}"${cur ? ' aria-current="date"' : ''}>${inside}<span class="vh">${esc(isFull ? `${full}, ${t('dFull')}` : full)}</span></a></li>`
  }).join('')
  const calendar = `<ul class="days">${cells}</ul>`
  const box = (body) => `<div class="when">${calendar}${body}</div>`

  if (stays) {
    // "Next" is after the full day when there is one, else the server's first free day
    const after = free && (days.find((x) => x.state === 'FREE' && x.date > asked)?.date ?? free.date)
    const next = after ? `<a class="next" data-r href="${to(after)}">${esc(t('nextFree', { day: longDay(lang, after) }))}</a>` : say('hint', t('noNext'))
    return box(say('warn', t('fullDay')) + next)
  }
  // Never a time that has passed: an answer may be a few minutes old
  const nowDay = istDay(now)
  const nowTime = new Date(now + IST).toISOString().slice(11, 16)
  const sent = list(free?.starts?.length ? free.starts : free?.times).filter((x) => /^\d{2}:\d{2}$/.test(x?.time ?? '')).slice(0, 100)
  const times = sent.filter((x) => chosen > nowDay || (chosen === nowDay && x.time > nowTime))
  if (!free || !sent.length) return box(line + say('hint', t('noNext')))
  if (!times.length) {
    const after = days.find((x) => x.state === 'FREE' && x.date > chosen)?.date
    return box(say('warn', t('noMore')) + (after ? `<a class="next" data-r href="${to(after)}">${esc(t('nextFree', { day: longDay(lang, after) }))}</a>` : say('hint', t('noNext'))))
  }
  const s = free.service
  const o = offerOf(s)
  const offer = o && chosen >= o.startsOn && chosen <= o.endsOn && times.some((x) => !o.from || !o.until || (x.time >= o.from && x.time < o.until)) ? o : null
  let offerHtml = ''
  if (offer) {
    const h = hoursOf(t, offer)
    const range = h ? t('misc.dayTimes', { date: '\u0000', ...h }).replace(/^\u0000,\s*/, '') : ''
    offerHtml = `<p class="offer">${range ? `${esc(range)}: ` : ''}${wasNow(t, offer)}<small>${esc(lowestLine(t, offer))}</small></p>`
  }
  const differ = new Set(times.map((x) => x.pricePaise)).size > 1
  const ul = (of) => `<ul class="times">${of.map((x) => `<li data-t="${x.time}">${esc(clock(t, x.time)).replace(/[^\d:\u00a0]+/, '<i>$&</i>')}${differ && Number.isFinite(x.pricePaise) ? `<small>${esc(rupees(t, x.pricePaise, s.priceIsFrom))}</small>` : ''}</li>`).join('')}</ul>`
  // Until the owner agrees, the server sends no `starts`, only a few times spread over the day
  const parts = !free.starts?.length ? `<p class="some">${esc(t('someTimes'))}</p>${ul(times)}`
    : [['salon.morning', '00:00', '12:00'], ['salon.afternoon', '12:00', '17:00'], ['salon.evening', '17:00', '24:00']]
      .map(([key, a, b]) => {
        const of = times.filter((x) => x.time >= a && x.time < b)
        return of.length ? `<h4>${esc(t(key))}</h4>${ul(of)}` : ''
      }).join('')
  const title = chosen === today ? `${t('misc.dayToday')}, ${longDay(lang, chosen)}` : longDay(lang, chosen)
  const note = how(view) === 'android' ? 'freeBook' : 'freeAsk'
  return box(`${line}<p class="date">${esc(title)}</p>${offerHtml}${parts}<p class="hint">${esc(t(note))}</p>`)
}

/* ---- photos: the main one at the top, the others under "Inside the salon", each one large. Links only ---- */
function viewers(t, photos, name) {
  const step = (to, cls, label, sign) => (to >= 0 && to < photos.length ? `<a class="${cls}" data-r href="#v${to + 1}" aria-label="${esc(t(label))}">${sign}</a>` : '')
  return photos.map((p, i) => `<div class="view" id="v${i + 1}" role="dialog" aria-label="${esc(t('look.photoOf', { at: i + 1, total: photos.length }))}"><a class="shutview" data-r href="#photos">✕ <span>${esc(t('close'))}</span></a><div data-pic="small"><img src="${esc(p)}" loading="lazy" alt=""></div><p><span>${esc(name)}</span> <b>${i + 1} / ${photos.length}</b></p>${step(i - 1, 'prev', 'prevPhoto', '‹')}${step(i + 1, 'nxt', 'nextPhoto', '›')}</div>`).join('')
}

/* ---- two short lines under the name: who it is, and whether it is open ---- */
function facts(view, t, { rating, rated, praise, category, brand, open, today, now, share }) {
  const d = view.data
  const where = d.area || d.city
  const kind = where ? t('kindIn', { kind: category ?? t('salonWord'), area: where }).replace(/[.।]\s*$/, '') : (category ?? '')
  const stars = rated ? `<b class="star">★ ${rating.average.toFixed(1)}</b> (${count(rating.count)})` : ''
  const first = [!rated ? esc(t('newOnClozest')) : praise ? `<a href="#praise">${stars}</a>` : stars, esc(kind)].filter(Boolean).join(' · ')
  const h = d.hours ?? {}
  const state = !open ? '' : h.openNow && h.openUntil ? t('openToday', { time: clock(t, h.openUntil, true) }) : h.openNow ? '' : [t(h.closedToday ? 'shutToday' : 'shutNow'), opens(view, t, today, now)].filter(Boolean).join(' ')
  const all = state && list(d.week).length ? `<a class="all" href="#hours">${esc(t('allHours'))}</a>` : ''
  return `<p class="who1">${first}</p>${brand ? `<p class="brandline">${esc(brand)}</p>` : ''}<div class="who2">${state ? `<p><b class="${h.openNow ? 'good' : 'later'}">${esc(state)}</b></p>${all}` : ''}${share}</div>`
}
/** "Opens Friday at 10 AM.", or nothing when we don't know. */
function opens(view, t, today, now) {
  const d = view.data
  if (d.hours?.opensAt) return t('opensToday', { time: clock(t, d.hours.opensAt, true) })
  const next = nextOpening(d, today, now)
  return !next ? ''
    : next.date === today ? t('opensToday', { time: clock(t, next.open, true) })
    : t('opensNext', { day: weekdayName(view.lang, weekday(next.date)), time: clock(t, next.open, true) })
}

export async function renderSalon(view) {
  const { data: d, lang, stale } = view
  const t = words(lang)
  const now = view.now ?? Date.now()
  const today = day(d.today) ?? istDay(now)
  const kind = how(view)
  const name = String(d.name)
  const area = [d.area, d.city].filter(Boolean).join(', ')
  const front = photo(d.frontPhotoUrl)
  const photos = [front, ...list(d.insidePhotoUrls).map(photo)].filter(Boolean).slice(0, 7)
  const map = https(d.mapLink)
  const paused = pausedNow(d, now)

  /* who it is */
  const r = d.rating ?? {}
  const rated = !r.fewerThan5 && count(r.count) > 0 && Number.isFinite(r.average)
  const category = KINDS[d.category] ? t(KINDS[d.category]) : null
  const brand = d.brand?.name ? [d.brand.name, d.brand.branchName, count(d.brand.branches) > 1 ? t('look.branchOf', { count: d.brand.branches }) : null].filter(Boolean).join(' · ') : ''
  const open = !(stale || (d.hours ?? {}).openNow == null)

  /* the salon's card (when the server sends one) and its video or page link */
  const card = d.card && Number.isInteger(d.card.design) ? d.card : null
  const cardPhoto = card ? photo(card.photoUrl) : null
  const link = d.link ?? card?.link
  const watch = link && SITES[link.site] && https(link.url)
    ? `<a class="watch" href="${esc(link.url)}" rel="noreferrer nofollow">${PLAY_ICON} <b>${esc(t({ VIDEO: 'watch', POST: 'post' }[link.page] ?? 'page'))}</b> <span>${esc(t('opens', { site: SITES[link.site] }))}</span></a>`
    : ''
  let cardHtml = ''
  let scripts = ''
  // Not a second time the picture that is already at the top, unless a video goes with it
  if (card && (watch || !photos.length || (cardPhoto ?? front) !== photos[0])) {
    const fallback = cardPhoto ?? front
    const data = {
      design: card.design, lang, salon: name, area, line: card.line ?? null, text: card.words ?? null, photo: cardPhoto,
      services: list(card.services).map((s) => serviceName(lang, s)), ai: Boolean(card.madeWithAi),
    }
    const ai = card.madeWithAi && cardPhoto ? `<span id="ai" class="ai">${esc(t('card.ai'))}</span>` : ''
    // His own picture is shown as it is: his words, or the ready line he picked, go under it
    const said = card.design === 0 && cardPhoto ? data.text?.trim() || (typeof data.line === 'string' && /^[A-Z]+$/.test(data.line) ? lineText(data.line, lang, data.services) : '') : ''
    cardHtml = `<div class="cardbox${card.design === 0 ? ' own' : ''}"><div id="card" data-pic="card">${fallback ? `<img src="${esc(fallback)}" alt="${esc(name)}">` : FRONT}</div>${ai}</div>${said ? `<p class="said">${esc(said)}</p>` : ''}`
    scripts = `\n<script type="application/json" id="card-data">${json(data)}</script><script type="module" src="/web/card.js?v=${V.card}"></script>`
  }

  /* the top: one picture of the salon (its front, else the first from inside) with its name on it; with none, or one
     that doesn't load, a drawn shop front. The others are all under "Inside the salon" */
  const main = photos.length ? `<div data-pic="small"><a class="topphoto" href="#v1"><img src="${esc(photos[0])}" alt="${esc(`${name}. ${t('look.photoOf', { at: 1, total: photos.length })}`)}" fetchpriority="high"></a></div><template id="front">${FRONT}</template>` : FRONT
  const toInside = photos.length > 1 ? `<a class="toinside" href="#inside">${esc(t('inside'))} <span aria-hidden="true">↓</span></a>` : ''
  const hero = `<div class="hero${photos.length ? '' : ' plain'}" id="photos"><div class="awning" aria-hidden="true"></div>${main}${toInside}<div class="nameplate${[...name].length > 24 ? ' long' : ''}"><h1>${esc(name)}</h1>${area ? `<p>${PIN} ${esc(area)}</p>` : ''}</div></div>`
  const booking = kind === 'android' && !paused
  const directions = map ? `<a class="btn second" href="${esc(map)}" rel="noreferrer">${PIN} ${esc(t('bookings.getDirections'))}</a>` : ''
  // Whether to walk in, said once: nothing while bookings are paused. "Now" only as far as we know it is open
  const barNote = booking || paused ? ''
    : !open ? t('walkAny')
    : d.hours.openNow ? t('walkNow')
    : [t('shutNow'), opens(view, t, today, now)].filter(Boolean).join(' ')
  // Orange where it is the only thing to do
  const topSide = `${booking ? directions : directions.replace('btn second', 'btn act')}${barNote ? `<p class="small">${esc(barNote)}</p>` : ''}`

  /* the rest of the salon's own page */
  const part = (cls, title, body, id = '') => `<section class="${cls}"${id ? ` id="${id}"` : ''}><h2>${esc(title)}</h2>${body}</section>`
  const inside = photos.length > 1
    ? part('inside', t('inside'), `<ul>${photos.slice(1).map((p, i) => `<li data-pic="small"><a href="#v${i + 2}"><img src="${esc(p)}" loading="lazy" alt="${esc(t('look.photoOf', { at: i + 2, total: photos.length }))}"></a></li>`).join('')}</ul>`, 'inside')
    : ''
  const own = cardHtml || watch ? part('mycard', t('fromSalon'), `${cardHtml}${watch}`) : ''
  const a = d.address ?? {}
  const lines = [a.line, [a.area ?? d.area, [a.city ?? d.city, a.pincode].filter(Boolean).join(' ')].filter(Boolean).join(', ')].filter(Boolean)
  // The area alone is already under the name: the part is there for a fuller address, or for directions beside a Book button
  const button = booking && directions ? `<div class="narrowdir">${directions}</div>` : ''
  const find = a.line || a.pincode ? part('find', t('findUs'), `<address>${lines.map(esc).join('<br>')}</address>${button}`)
    : button ? part('find narrow', t('findUs'), button) : ''
  const week = list(d.week).filter((w) => w?.day >= 1 && w.day <= 7)
  // Each weekday's row stands for its next date: a holiday is said on the row, later ones under the table
  const onRow = (w) => addDays(today, (w.day - weekday(today) + 7) % 7)
  const off = list(d.holidays)
  const afterWeek = off.filter((x) => day(x) && x > addDays(today, 6) && x <= addDays(today, 13)).slice(0, 7)
  const hoursOn = (w) => (off.includes(onRow(w)) ? `${t('salon.closed')} · ${shortDate(t, onRow(w))}` : w.open && w.close ? `${clock(t, w.open, true)} – ${clock(t, w.close, true)}` : t('salon.closed'))
  const hours = week.length
    ? part('hours', t('salon.openingHours'), `<dl>${week.map((w) => `<div${w.day === weekday(today) ? ' class="now"' : ''}><dt>${esc(weekdayName(lang, w.day))}</dt><dd>${esc(hoursOn(w))}</dd></div>`).join('')}</dl>${afterWeek.map((x) => `<p class="warn">${esc(t('closedOn', { day: longDay(lang, x) }))}</p>`).join('')}`, 'hours')
    : ''
  const TAGS = { ON_TIME: 'ratings.tagOnTime', CLEAN: 'ratings.tagClean', FRIENDLY: 'ratings.tagFriendly', SKILLED: 'ratings.tagSkilled', GOOD_VALUE: 'ratings.tagGoodValue' }
  const tags = list(d.praise).filter((p) => TAGS[p?.tag] && count(p.count) > 0)
  const praise = rated && tags.length
    ? part('praise', t('praised'), `<div class="box"><p class="score"><b class="star">★ ${r.average.toFixed(1)}</b> ${esc(t('nRatings', { count: r.count }))}</p><ul>${tags.map((p) => `<li>${esc(t(TAGS[p.tag]))} <span>(${count(p.count)})</span></li>`).join('')}</ul></div>`, 'praise')
    : ''

  /* registration: only once the owner has answered, and then whatever the answer. The kind only, never the number:
     this page is open to anyone. The app shows the line for every salon, before booking */
  const regKey = { GST: 'salon.regGst', UDYAM: 'salon.regUdyam', COMPANY: 'salon.regCompany', TRADE_LICENCE: 'salon.regTrade', SHOP_REGISTRATION: 'salon.regShop', NONE_GIVEN: 'salon.regNone' }[d.registration?.paper]
  const registration = regKey ? `<p class="reg">${esc(t(regKey).replace(/,?\s*\{number\}/, ''))}</p>` : ''
  const contact = `<p class="reg"><!--email_off-->${esc(t('wrong')).replace('{email}', '<a href="mailto:support@clozest.in">support@clozest.in</a>')}<!--/email_off--></p>`

  /* the one button */
  const free = view.service && !view.failed ? d.day?.free : null
  const stays = d.day?.state === 'FULL' && view.day
  const buttonDay = day(stays ? view.day : free?.date) ?? (view.day && view.day >= today ? view.day : null)
  const q = buttonDay ? `day=${buttonDay}` : ''
  const shop = /^[0-9]{4,12}$/.test(String(d.shopNumber ?? '')) ? String(d.shopNumber) : view.from
  const referrer = shop ? `from=${shop}${buttonDay ? `&day=${buttonDay}` : ''}` : ''
  let bar
  if (booking) {
    // Without the salon's shop number a new install can't be sent to this salon: don't say it will be
    const under = shop ? t(buttonDay ? 'openDay' : 'openSalon') : t('install')
    bar = `<a class="btn act" href="${esc(appLink(view, `/salons/${d.id}`, q, referrer))}">${esc(t('book'))}</a><p class="small">${esc(under)}</p>`
  } else {
    const note = barNote ? `<p class="small">${esc(barNote)}</p>` : ''
    bar = note + (map ? `<a class="btn act" href="${esc(map)}" rel="noreferrer">${PIN} ${esc(t('bookings.getDirections'))}</a>` : '')
  }

  const canonical = `${HOST}/salons/${d.id}`
  const shared = new URLSearchParams()
  if (view.day) shared.set('day', view.day)
  if (view.service) shared.set('service', view.service)
  // What a shared link shows under the name: two prices and the area. Never "open now": a preview is kept for days
  const description = [...d.services.slice(0, 2).map((x) => `${serviceName(lang, x.name)} ${rupees(t, count(x.pricePaise), x.priceIsFrom)}`), d.area || d.city].filter(Boolean).join(' · ')
  const url = `${HOST}${view.path}${shared.size ? `?${shared}` : ''}`
  const share = `<a class="share" href="${esc(`https://wa.me/?text=${encodeURIComponent(`${name}. ${url}`)}`)}" rel="noreferrer" data-url="${esc(url)}" data-name="${esc(name)}">${SHARE} <span>${esc(t('cards.share'))}</span></a>`
  const praised = Boolean(praise)
  const lines2 = facts(view, t, { rating: r, rated, praise: praised, category, brand, open, today, now, share })
  const side = `${find}${own}${praise}`
  // A Book button's own copy of "Get directions" is for phones: on a wide screen it is nothing to stand beside the list
  const beside = Boolean(a.line || a.pincode || own || praise)
  // Until the app is on Google Play, a small card near the end leads to it. Not to Google from an iPhone
  const sign = '<img src="/icon.svg?v=1331be5d" alt="" width="44" height="44">'
  const appCard = kind === 'soon' ? `<a class="appcard" href="/#get">${sign}<span><b>${esc(t('soonBook'))}</b><small>${esc(t('home.soon'))}</small></span></a>`
    : kind === 'iphone' ? `<p class="appcard">${sign}<b>${esc(t('androidOnly'))}</b></p>`
    : ''
  // Hours stand once: beside the photos on a wide screen, further down on a phone
  const panel = `<div class="panel"><div class="intro">${dayLine(view, t, today, now)}${lines2}${topSide ? `<div class="widedir">${topSide}</div>` : ''}</div>${hours}</div>`
  // Only the server's preview picture: it is the approved front photo, never one marked as made with AI
  const head = `<link rel="canonical" href="${esc(canonical)}">
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(photo(d.previewPhotoUrl) ?? PREVIEW)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
`
  return doc(view, {
    title: `${name}, ${d.area} | Clozest`,
    head,
    body: `<main class="salon${beside ? '' : ' solo'}"><div class="who">${hero}${panel}</div><div class="what">${servicesPart(view, t, today, now, !beside)}</div>${inside}<div class="side">${side}${appCard}</div><footer>${contact}${registration}<p class="reg by"><a href="/">${esc(t('pageBy', { brand: 'Clozest' }))}</a></p></footer></main>\n<div class="bar${booking ? '' : ' nobook'}">${bar}</div>${viewers(t, photos, name)}`,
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
