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
  registration: { paper: 'UDYAM', number: 'UDYAM-TS-02-0000000' }, frontPhotoUrl: PHOTO('front'), insidePhotoUrls: [PHOTO('in1'), PHOTO('in2')],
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
export async function visit(path, { backend = [200, salon()], env = {}, ua = ANDROID, headers = {}, cache = memoryCache(), method = 'GET', host = 'clozest.in' } = {}) {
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
  const res = await handle({
    request: new Request(`https://${host}${path}`, { method, headers: { 'User-Agent': ua, ...headers } }),
    env: { SALON_WEB_PAGE_SECRET: 'test-value', SALON_WEB_PAGE_PLAY_LISTED: 'true', ASSETS: assets, ...env },
    waitUntil: (p) => waits.push(p),
  })
  await Promise.all(waits)
  const html = await res.text()
  return { status: res.status, headers: res.headers, html, text: html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<template[\s\S]*?<\/template>|<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, ' '), asked, cache }
}
export const isGeneral = (r) => r.html.includes('Open this in the Clozest app') || !r.html.includes('class="top"')
