// A fake backend, cache and static files for the salon page's Function. Sample salons only.
import { readFile } from 'node:fs/promises'
import { handle } from '../customer/functions/_lib/handler.js'

export const ID = '11111111-2222-4333-8444-555555555555'
export const SERVICE = '99999999-2222-4333-8444-555555555555'
export const PHOTO = (n) => `https://photos.clozest.in/sample/${n}.jpg`
const today = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)
export const later = (days) => new Date(Date.parse(`${today()}T00:00:00Z`) + days * 86400_000).toISOString().slice(0, 10)

export const haircut = { id: SERVICE, name: 'Haircut', icon: 'HAIRCUT', durationMinutes: 30, pricePaise: 20000, priceIsFrom: false, offer: null }
export const offer = () => ({
  startsOn: later(0), endsOn: later(9), from: '10:00', until: '12:00',
  price: { offerPricePaise: 16000, priceIsFrom: false, lowestPricePaise: 20000, lowestPriceIsFrom: false, lowestPeriod: 'LAST_30_DAYS', lower: true },
})
export const salon = (more = {}) => ({
  id: ID, name: 'Sri Lakshmi Hair Studio', area: 'Yapral', city: 'Secunderabad', category: 'MENS_SALON',
  rating: { average: 4.6, count: 12, fewerThan5: false }, hours: { openNow: true, openUntil: '20:00', opensAt: null, closedToday: false },
  takingBookings: true, pausedUntil: null, mapLink: 'https://www.google.com/maps/search/?api=1&query=17.5,78.5',
  services: [haircut, { ...haircut, id: ID, name: 'Beard trim', icon: 'BEARD', pricePaise: 8000, durationMinutes: 15, priceIsFrom: true }],
  registration: { paper: 'UDYAM' }, frontPhotoUrl: PHOTO('front'), insidePhotoUrls: [PHOTO('in1'), PHOTO('in2')],
  previewPhotoUrl: PHOTO('preview'), day: null, keepSeconds: 60, ...more,
})
export const freeDay = (state = 'FREE', more = {}) => ({
  asked: later(1), state,
  free: { date: state === 'FREE' ? later(1) : later(2), service: haircut, times: ['10:00', '14:30', '18:00'].map((time) => ({ startAt: 'x', time, pricePaise: 20000 })) },
  ...more,
})

export const ANDROID = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36'
export const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'

export const memoryCache = () => {
  const store = new Map()
  return {
    store,
    match: async (k) => store.get(k)?.clone(),
    put: async (k, r) => void store.set(k, r),
    delete: async (k) => store.delete(k),
  }
}
export const assets = { fetch: async () => new Response(await readFile(new URL('../customer/404.html', import.meta.url), 'utf8'), { status: 200, headers: { 'Content-Type': 'text/html' } }) }

/** One visit. `backend` is what the backend answers: [status, body], or a function, or nothing (it can't be reached). */
export async function visit(path, { backend = [200, salon()], env = {}, ua = ANDROID, headers = {}, cache = memoryCache(), method = 'GET', host = 'clozest.in', at = '06:00' } = {}) {
  const asked = []
  const waits = []
  globalThis.caches = { default: cache }
  globalThis.fetch = async (url, init) => {
    asked.push({ url: String(url), init })
    const answer = typeof backend === 'function' ? await backend(String(url), init) : backend
    if (!answer) throw new TypeError('unreachable')
    const [status, body] = answer
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
  }
  // The page is read at this time of today in India
  const real = Date.now
  const now = Date.parse(`${today()}T${at}:00+05:30`)
  Date.now = () => now
  const res = await handle({
    request: new Request(`https://${host}${path}`, { method, headers: { 'User-Agent': ua, ...headers } }),
    env: { SALON_WEB_PAGE_SECRET: 'test-value', SALON_WEB_PAGE_PLAY_LISTED: 'true', ASSETS: assets, ...env },
    waitUntil: (p) => waits.push(p),
  })
  await Promise.all(waits)
  Date.now = real
  const html = await res.text()
  return { status: res.status, headers: res.headers, html, text: html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>|<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, ' '), asked, cache }
}
export const isGeneral = (r) => r.html.includes('Open this in the Clozest app') || !r.html.includes('class="top"')

/* ---- a backend that answers as the complete page's contract says (sample salons only) ---- */
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10)
const weekday = (date) => ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1
export const serviceId = (n) => `0000000${n}-2222-4333-8444-555555555555`
export const service = (n, name, icon, pricePaise, durationMinutes, more = {}) => ({ id: serviceId(n), name, icon, pricePaise, durationMinutes, priceIsFrom: false, offer: null, ...more })
export const NINE = [
  service(1, 'Haircut', 'HAIRCUT', 15000, 30), service(2, 'Beard trim', 'BEARD', 8000, 15), service(3, 'Clean shave', 'SHAVE', 7000, 20),
  service(4, 'Hair colour', 'HAIR_COLOUR', 50000, 60, { priceIsFrom: true }), service(5, 'Hair spa', 'HAIR_SPA', 60000, 45),
  service(6, 'Facial', 'FACIAL', 70000, 45), service(7, 'Threading', 'THREADING', 4000, 10), service(8, 'Manicure', 'MANICURE', 30000, 30),
  service(9, 'Bridal make-up', 'BRIDAL', 500000, 120, { priceIsFrom: true }),
]
const starts = (price) => {
  const out = []
  for (let m = 600; m <= 1215; m += 15) {
    if (m >= 780 && m < 870) continue
    const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    out.push({ startAt: 'x', time, pricePaise: price })
  }
  return out
}
/**
 * `closed` and `full` are days after today; `over`: nothing left today. Returns the backend function for `visit`.
 * `more` changes the salon.
 */
export function contract(more = {}, { closed = [], full = [], over = false } = {}) {
  const today = later(0)
  const holidays = closed.map((n) => addDays(today, n))
  const base = salon({
    services: NINE, today, bookableUntil: addDays(today, 30), holidays,
    week: [1, 2, 3, 4, 5, 6, 7].map((day) => ({ day, open: '10:00', close: '21:00' })),
    address: { line: 'Shop 4, Sample Road', area: 'Yapral', city: 'Secunderabad', pincode: '500087' },
    level: 'NEIGHBOURHOOD', brand: null, praise: [{ tag: 'CLEAN', count: 9 }, { tag: 'ON_TIME', count: 4 }], ...more,
  })
  return (url) => {
    const q = new URL(url).searchParams
    const wanted = q.get('service')
    if (!wanted) return [200, base]
    const s = base.services.find((x) => x.id === wanted) ?? base.services[0]
    const state = (date) => (date < today ? 'OVER' : holidays.includes(date) ? 'CLOSED' : full.map((n) => addDays(today, n)).includes(date) ? 'FULL' : over && date === today ? 'OVER' : 'FREE')
    const days = Array.from({ length: 14 }, (_, i) => ({ date: addDays(today, i), state: state(addDays(today, i)) }))
    const asked = q.get('day') ?? today
    const asState = asked > base.bookableUntil ? 'NOT_YET' : state(asked)
    const date = asState === 'FREE' ? asked : days.find((d) => d.state === 'FREE')?.date
    const all = starts(s.pricePaise)
    const free = date ? { date, service: s, times: all.slice(0, 3), starts: all } : null
    return [200, { ...base, day: { asked, state: asState, days, free }, keepSeconds: 60 }]
  }
}
