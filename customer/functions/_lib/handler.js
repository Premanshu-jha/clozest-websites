/*
 * The page behind a salon's shared link: clozest.in/salons/<id> and clozest.in/s/<code>. Asks the backend (from here
 * only, never from the browser), keeps the answer for as long as the backend says, keeps a last good copy for an hour,
 * and falls back to the general "open this in the app" page (404.html) for everything that goes wrong.
 *
 * Pages settings (names only): SALON_WEB_PAGE_SECRET (without it this page is off), EDGE_SECRET (optional),
 * SALON_WEB_PAGE_PLAY_LISTED ("true" once the app is on Google Play). Never log a secret or an answer.
 */
import { renderGone, renderSalon, respond } from './render.js'

const API = 'https://api.clozest.in'
const HOST = 'https://clozest.in'
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const CODE = /^[2-9a-z]{7}$/
const LANGS = ['en', 'hi', 'te', 'ta', 'kn', 'mr']
export const TIME_LIMIT_MS = 3000
const LAST_GOOD_S = 3600
const GONE_S = 60
const MAX_ANSWER = 200_000

export async function handle(context) {
  const { request } = context
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  try {
    return await page(context)
  } catch (e) {
    // Only the kind of error: a message could carry part of an answer
    console.log('salon page: failed', e?.name)
    return general(context)
  }
}

/** Today's general page, status 200: a printed poster never lands on an error. */
async function general({ request, env }) {
  const found = await env.ASSETS.fetch(new URL('/404', request.url))
  const headers = new Headers(found.headers)
  headers.set('Cache-Control', 'no-store')
  return new Response(found.body, { status: 200, headers })
}

export function realDay(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const at = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === s ? s : null
}

/** The language: the link's ?lang=, else the phone's own first one of the six, else English. */
export function language(url, request) {
  const asked = url.searchParams.get('lang')
  if (LANGS.includes(asked)) return asked
  for (const part of (request.headers.get('Accept-Language') ?? '').split(',')) {
    const l = part.trim().slice(0, 2).toLowerCase()
    if (LANGS.includes(l)) return l
  }
  return 'en'
}

async function page(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const [, kind, raw] = /^\/(salons|s)\/([^/]+)\/?$/.exec(url.pathname) ?? []
  const ref = raw?.toLowerCase()
  const ok = kind === 'salons' ? UUID.test(ref) : kind === 's' ? CODE.test(ref) : false
  if (!ok || !env.SALON_WEB_PAGE_SECRET) return general(context)

  const day = realDay(url.searchParams.get('day'))
  const asked = url.searchParams.get('service')?.toLowerCase()
  const service = asked && UUID.test(asked) ? asked : null
  const from = url.searchParams.get('from')
  const view = {
    lang: language(url, request),
    ua: request.headers.get('User-Agent') ?? '',
    day,
    service,
    // The shop number of a walk-in's link: for Google Play only, never sent to the backend
    from: /^[0-9]{4,12}$/.test(from ?? '') ? from : null,
    path: `/${kind}/${ref}`,
    playListed: env.SALON_WEB_PAGE_PLAY_LISTED === 'true',
  }

  const found = await look(context, ref, day, service)
  if (found.gone) return respond(await renderGone(view), 404)
  if (found.data) return respond(await renderSalon({ ...view, data: found.data, stale: found.stale }), 200)
  return general(context)
}

/** { data, stale } | { gone } | {} (the general page) */
async function look(context, ref, day, service) {
  const cache = caches.default
  const key = `${HOST}/_salon/${ref}?day=${day ?? ''}&service=${service ?? ''}`
  const lastKey = `${HOST}/_salon_last/${ref}`
  const later = (p) => context.waitUntil(p.catch(() => {}))
  const keep = (k, value, seconds) =>
    later(cache.put(k, new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${seconds}` } })))

  const hit = await cache.match(key)
  if (hit) return await hit.json()

  let answer = await ask(context.env, ref, day, service)
  // A day or service the backend won't take: the salon's page without them
  if (answer.status === 400 && (day || service)) answer = await ask(context.env, ref, null, null)

  if (answer.status === 200 && isSalon(answer.body)) {
    const data = answer.body
    const seconds = Math.min(300, Math.max(0, Math.floor(Number(data.keepSeconds) || 0)))
    if (seconds > 0) keep(key, { data }, seconds)
    keep(lastKey, { data: { ...data, day: null } }, LAST_GOOD_S)
    return { data }
  }
  const code = answer.body?.code
  if (answer.status === 404 && code === 'SALON_NOT_FOUND') {
    later(cache.delete(lastKey))
    keep(key, { gone: true }, GONE_S)
    return { gone: true }
  }
  if (answer.status === 503 && code === 'WEB_PAGE_OFF') {
    later(cache.delete(lastKey))
    return {}
  }
  if (answer.status === 403) {
    console.log('salon page: BAD_SECRET')
    return {}
  }
  if (answer.status === 400) return {}
  const last = await cache.match(lastKey)
  return last ? { data: (await last.json()).data, stale: true } : {}
}

/** One try, 3 seconds. Nothing of the visitor's goes along. status 0: no answer, or not JSON. */
async function ask(env, ref, day, service) {
  // Another address only for tests on this computer
  const api = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.SALON_WEB_PAGE_API ?? '') ? env.SALON_WEB_PAGE_API : API
  const query = new URLSearchParams()
  if (day) query.set('day', day)
  if (service) query.set('service', service)
  const headers = { Accept: 'application/json', 'X-Clozest-Web-Page': env.SALON_WEB_PAGE_SECRET }
  if (env.EDGE_SECRET) headers['X-Clozest-Edge'] = env.EDGE_SECRET
  try {
    const res = await fetch(`${api}/api/v1/web/salons/${ref}${query.size ? `?${query}` : ''}`, {
      headers, redirect: 'manual', signal: AbortSignal.timeout(TIME_LIMIT_MS),
    })
    const text = await res.text()
    if (text.length > MAX_ANSWER) return { status: 0 }
    return { status: res.status, body: JSON.parse(text) }
  } catch {
    return { status: 0 }
  }
}

const isSalon = (d) => Boolean(d && UUID.test(d.id ?? '') && typeof d.name === 'string' && d.name && Array.isArray(d.services))
