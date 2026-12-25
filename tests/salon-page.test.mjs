import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { ANDROID, ID, IPHONE, NINE, PHOTO, SERVICE, contract, freeDay, haircut, isGeneral, later, memoryCache, offer, salon, serviceId, visit } from './fake.mjs'

const PAGE = `/salons/${ID}`
const general = await readFile(new URL('../customer/404.html', import.meta.url), 'utf8')
const href = (r) => /<a class="btn act" href="([^"]*)"/.exec(r.html)?.[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))
// The plain answer has no day; a call with a service has one
const withDay = (state = 'FREE', more, about = {}) => (url) => [200, salon(url.includes('service=') ? { ...about, day: freeDay(state, more) } : about)]
const OPEN = `${PAGE}?service=${SERVICE}`
const link = (r, find) => [...r.html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>/g)].map((m) => m[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))).find(find)
const local = (href) => href.split('#')[0]

test('the salon page: name, area, rating, two lines, services, registration, one button', async () => {
  const r = await visit(PAGE)
  assert.equal(r.status, 200)
  for (const s of ['Sri Lakshmi Hair Studio', 'Yapral, Secunderabad', '★ 4.6 (12)', "★ 4.6 (12) · Men's Salon in Yapral", 'Open today till 8 PM.', '30 min', 'Tap a service to see its free times.', 'Business registration: Udyam', 'Something wrong on this page? Write to support@clozest.in', 'Get directions', 'Book in the Clozest app'])
    assert.ok(r.text.includes(s), s)
  assert.equal(r.html.match(/class="btn act" href="(?!")/g).length, 1)
})

test('the button: intent link with Play as fallback on Android, plain Play link elsewhere', async () => {
  const url = href(await visit(PAGE))
  assert.ok(url.startsWith(`intent://clozest.in/salons/${ID}#Intent;scheme=https;package=com.clozest.customer;`), url)
  assert.ok(url.includes(encodeURIComponent('https://play.google.com/store/apps/details?id=com.clozest.customer')))
  for (const ua of ['Mozilla/5.0 (Windows NT 10.0)', 'Mozilla/5.0 (Linux; Android 14; wv) Version/4.0 Instagram 300'])
    assert.ok(href(await visit(PAGE, { ua })).startsWith('https://play.google.com/'), ua)
})

test('install, then the same salon and day: from= and day= go to Play, from= never to the backend', async () => {
  const r = await visit(`${PAGE}?from=1001&day=${later(1)}`, { backend: withDay(), ua: 'Mozilla/5.0 (Windows)' })
  assert.equal(new URL(href(r)).searchParams.get('referrer'), `from=1001&day=${later(1)}`)
  assert.ok(!r.asked[0].url.includes('from='))
  assert.ok(r.text.includes('It opens on this day.'))
  const without = await visit(PAGE, { ua: 'Mozilla/5.0 (Windows)' })
  assert.equal(new URL(href(without)).searchParams.get('referrer'), null)
  assert.ok(!without.text.includes('It opens'), "can't promise the salon without its number")
  const fromAnswer = await visit(PAGE, { backend: [200, salon({ shopNumber: '2040' })], ua: 'Mozilla/5.0 (Windows)' })
  assert.equal(new URL(href(fromAnswer)).searchParams.get('referrer'), 'from=2040')
})

test('a link with a day: said under the name, no row open, the button carries the day', async () => {
  const r = await visit(`${PAGE}?day=${later(1)}`, { backend: withDay() })
  assert.match(r.text, /Tap a service to see free times on \w+/)
  assert.ok(!r.html.includes('class="times"') && href(r).includes(`?day=${later(1)}#Intent`))
  assert.ok(r.html.indexOf('class="dayline') < r.html.indexOf('<section class="services"'))
  assert.equal(r.asked.length, 2)
  assert.ok(r.asked[0].url.endsWith(`/api/v1/web/salons/${ID}`))
})

test('a row open: every free time of the day, by part of the day; today without a day in the link', async () => {
  const r = await visit(OPEN, { backend: contract({ services: [haircut, ...NINE] }) })
  assert.deepEqual(r.asked.map((a) => new URL(a.url).search), ['', `?day=${later(0)}&service=${SERVICE}`])
  for (const s of ['Morning', 'Afternoon', 'Evening', '10:00 AM', '12:45 PM', '2:30 PM', '8:15 PM', 'Today, ', 'Book in the app to keep one.']) assert.ok(r.text.includes(s), s)
  assert.equal([...r.html.matchAll(/<ul class="times">([\s\S]*?)<\/ul>/g)].map((m) => m[1]).join('').split('<li ').length - 1, 36)
  assert.equal(r.html.match(/aria-expanded="true"/g).length, 1)
  assert.ok(href(r).includes(`?day=${later(0)}#Intent`))
  // The same row closes it
  assert.equal(link(r, (h) => h.endsWith(`#s-${SERVICE}`) && !h.includes('service=')), `${PAGE}?lang=en#s-${SERVICE}`)
})

test("today's server: three times and no days: shown, with a calendar made here", async () => {
  const r = await visit(OPEN, { backend: withDay() })
  for (const s of ['10:00 AM', '2:30 PM', '6:00 PM']) assert.ok(r.text.includes(s), s)
  assert.equal(r.html.match(/class="day[ "]/g).length, 14)
})

test('tap every service, then several days: each shows its own times, and closed and full days are marked', async () => {
  const backend = contract({}, { closed: [1], full: [3] })
  const plain = await visit(PAGE, { backend })
  for (const s of NINE) {
    const open = link(plain, (h) => h.includes(`service=${s.id}`))
    assert.ok(open, s.name)
    const r = await visit(local(open), { backend })
    assert.ok(r.html.includes(`id="s-${s.id}" class="open"`) && r.html.includes('class="times"'), s.name)
    assert.ok(r.html.includes('<em>Closed</em>') && r.html.includes('<em>Full</em>'))
    assert.equal(r.html.match(/class="day shutday"/g).length, 1)
    for (const n of [2, 5, 13]) {
      const its = link(r, (h) => h.includes(`day=${later(n)}`) && h.includes(`service=${s.id}`))
      const day = await visit(local(its), { backend })
      assert.ok(day.html.includes('class="times"') && href(day).includes(`day=${later(n)}`), `${s.name} +${n}`)
      assert.ok(new RegExp(`class="day cur"[^>]*day=${later(n)}`).test(day.html))
    }
    assert.ok(!link(r, (h) => h.includes(`day=${later(1)}&`)), 'a closed day is no link')
    const full = await visit(local(link(r, (h) => h.includes(`day=${later(3)}`))), { backend })
    assert.ok(full.text.includes('Full on this day.') && !full.html.includes('class="times"'))
    assert.ok(link(full, (h) => h.includes(`day=${later(4)}`)), 'next free is after the full day')
  }
})

test('an offer that morning: both prices, the lowest line, no percent', async () => {
  const day = freeDay('FREE')
  day.free.service = { ...haircut, offer: offer() }
  const about = { services: [{ ...haircut, offer: offer() }, { ...haircut, id: ID, name: 'Beard trim' }] }
  const r = await visit(`${OPEN}&day=${later(1)}`, { backend: (url) => [200, salon(url.includes('service=') ? { ...about, day } : about)] })
  assert.ok(r.html.includes('<s>₹200</s>') && r.html.includes('₹160'))
  assert.ok(r.text.includes('Was ₹200, now ₹160'))
  assert.match(r.text, /10 AM/)
  assert.match(r.text, /30 days/)
  assert.ok(!r.text.includes('%'))
  const off = await visit(PAGE)
  assert.ok(!off.html.includes('<s>'))
})

for (const [state, words] of [['OVER', 'No more times today.'], ['CLOSED', 'Closed on'], ['NOT_YET', 'No times yet for']]) {
  test(`the asked day is ${state}: said, and the first free day's times shown`, async () => {
    const day = state === 'OVER' ? later(0) : later(1)
    const r = await visit(`${OPEN}&day=${day}`, { backend: withDay(state, { asked: day }) })
    assert.ok(r.text.includes(words), r.text)
    assert.ok(r.html.includes('class="times"') && href(r).includes(`day=${later(2)}`))
  })
}
test('a full day that was asked for stays chosen, with the next free one to tap', async () => {
  const r = await visit(`${OPEN}&day=${later(1)}`, { backend: withDay('FULL') })
  assert.ok(r.text.includes('Full on this day.') && r.text.includes('Next free:'))
  assert.ok(!r.html.includes('class="times"') && href(r).includes(`day=${later(1)}#Intent`))
})
test('over for today, no day in the link: the next free day', async () => {
  const r = await visit(OPEN, { backend: withDay('OVER', { asked: later(0) }) })
  assert.ok(r.text.includes('No more times today.') && r.html.includes('class="times"') && !r.text.includes(' is over.'))
})
test('nothing free in the next days', async () => {
  for (const state of ['FULL', 'NOT_YET', 'CLOSED']) {
    const r = await visit(`${OPEN}&day=${later(1)}`, { backend: withDay(state, { free: null }) })
    assert.ok(r.text.includes('No free times in the next days.'), state)
    assert.ok(!r.html.includes('class="times"'))
  }
})
test("the link's day, salon-wide: past, closed, too far", async () => {
  const about = contract({}, { closed: [2] })
  for (const [day, said] of [[later(-1), 'is over. Tap a service'], [later(2), 'Tap a service to see other days.'], [later(60), 'No times yet for']])
    assert.ok((await visit(`${PAGE}?day=${day}`, { backend: about })).text.includes(said), said)
})

test('iPhone: says Android only, no Play link, directions and our own download button; never a phone number', async () => {
  const r = await visit(PAGE, { ua: IPHONE, backend: [200, salon({ phone: '9000000000' })] })
  assert.ok(!r.html.includes('play.google.com') && !r.html.includes('intent://'))
  assert.ok(r.text.includes('Android phones for now'))
  assert.ok(r.html.includes('<a class="btn act getapp" href="/#get">'))
  assert.match(r.html, /<a class="btn second" href="https:\/\/www\.google\.com\/maps\//)
  assert.ok(!r.html.includes('tel:') && !r.html.includes('9000000000'))
})

test('app not on Google Play yet: no Play link', async () => {
  const r = await visit(PAGE, { env: { SALON_WEB_PAGE_PLAY_LISTED: '' } })
  assert.ok(!r.html.includes('play.google.com') && !r.html.includes('intent://'))
})

test('a Start salon (bare: no card, photos, video), a new salon, no front photo', async () => {
  const r = await visit(PAGE, { backend: [200, salon({ rating: { average: 0, count: 0 }, frontPhotoUrl: null, insidePhotoUrls: [], previewPhotoUrl: null, category: 'OTHER', mapLink: null })] })
  assert.ok(r.html.includes('class="hero plain"') && !r.html.includes('<svg class="front"') && !r.html.includes('class="topphoto"'), 'plain blue: no drawing, no picture')
  assert.ok(!r.html.includes('awning'), 'nothing is drawn over the top')
  assert.ok(r.text.includes('New on Clozest · Salon in Yapral'))
  assert.ok(r.html.includes('og:image" content="https://clozest.in/web/share.png"'))
  const fresh = await visit(PAGE, { backend: [200, salon({ rating: { average: 5, count: 2, fewerThan5: true } })] })
  assert.ok(fresh.text.includes('New on Clozest') && !fresh.text.includes('★'))
})

test('with a card and a video link; an AI picture is marked and never the preview', async () => {
  const card = { design: 1, line: 'APPOINT', words: null, services: ['Haircut'], photoUrl: PHOTO('ai'), madeWithAi: true }
  const link = { site: 'YOUTUBE', page: 'VIDEO', url: 'https://youtu.be/sample' }
  const r = await visit(PAGE, { backend: [200, salon({ card, link })] })
  assert.ok(r.html.includes('id="card-data"') && r.html.includes('/web/card.js?v='))
  assert.ok(r.html.includes('id="ai"') && r.text.includes('Made with AI'))
  assert.ok(r.text.includes('Watch the video') && r.text.includes('Opens YouTube'))
  assert.ok(r.html.includes(`og:image" content="${PHOTO('preview')}"`))
  const none = await visit(PAGE, { backend: [200, salon({ card, previewPhotoUrl: null })] })
  assert.ok(none.html.includes('og:image" content="https://clozest.in/web/share.png"'))
  const plain = await visit(PAGE, { backend: [200, salon({ card: { ...card, madeWithAi: false }, link: { ...link, url: 'javascript:alert(1)' } })] })
  assert.ok(!plain.html.includes('id="ai"') && !plain.html.includes('javascript:'))
})

test('paused: one line about online booking; open or closed and the hours stay; no Book button', async () => {
  const r = await visit(PAGE, { backend: contract({ takingBookings: false, pausedUntil: `${later(3)}T12:30:00Z` }) })
  assert.ok(r.text.includes('Not taking online bookings now.') && r.text.includes('Open today till 8 PM.') && r.text.includes('All hours'))
  assert.ok(!r.text.includes('Book in the Clozest app') && !r.text.includes("You can't book online yet"))
})

test('gone: 404, said plainly, the last good copy dropped, remembered for a minute', async () => {
  const cache = memoryCache()
  await visit(PAGE, { cache })
  cache.store.delete(`https://clozest.in/_salon/${ID}?day=&service=`)
  const r = await visit(PAGE, { cache, backend: [404, { code: 'SALON_NOT_FOUND' }] })
  assert.equal(r.status, 404)
  assert.ok(r.text.includes("This salon isn't on Clozest now.") && r.text.includes('Find salons near you'))
  assert.ok(!cache.store.has(`https://clozest.in/_salon_last/${ID}`))
  assert.equal((await visit(PAGE, { cache })).asked.length, 0)
})

test('kept for keepSeconds (at most 300), under a key of salon, day and service only', async () => {
  const cache = memoryCache()
  await visit(`${PAGE}?day=${later(1)}&service=${SERVICE}&utm=x&lang=te`, { cache, backend: [200, salon({ keepSeconds: 9999 })] })
  const key = `https://clozest.in/_salon/${ID}?day=${later(1)}&service=${SERVICE}`
  assert.equal(cache.store.get(key).headers.get('Cache-Control'), 'public, max-age=300')
  const again = await visit(`${PAGE}?day=${later(1)}&service=${SERVICE}`, { cache })
  assert.equal(again.asked.length, 0)
  assert.equal(again.headers.get('Cache-Control'), 'no-store')
})

for (const [name, backend] of [['unreachable', null], ['busy', [503, { code: 'SERVICE_BUSY' }]], ['too many', [429, {}]], ['500', [500, {}]], ['not JSON', [200, '<html>']]]) {
  test(`backend ${name}: the last good copy without free times, else the general page`, async () => {
    assert.equal((await visit(PAGE, { backend })).html, general)
    const cache = memoryCache()
    await visit(PAGE, { cache })
    cache.store.delete(`https://clozest.in/_salon/${ID}?day=&service=`)
    const r = await visit(`${PAGE}?day=${later(1)}`, { cache, backend })
    assert.equal(r.status, 200)
    assert.ok(r.text.includes('Sri Lakshmi Hair Studio'))
    assert.ok(!r.text.includes('Open today') && !r.html.includes('class="times"'))
    const row = await visit(`${PAGE}?service=${SERVICE}`, { cache, backend })
    assert.ok(row.text.includes("The times didn't load.") && row.text.includes('Try again'))
  })
}

test('switched off, refused, or no secret set: the general page', async () => {
  for (const options of [
    { backend: [503, { code: 'WEB_PAGE_OFF' }] },
    { backend: [403, { code: 'BAD_SECRET' }] },
    { env: { SALON_WEB_PAGE_SECRET: '' } },
    { backend: [200, { name: 'no id' }] },
  ]) {
    const r = await visit(PAGE, options)
    assert.equal(r.status, 200)
    assert.equal(r.html, general)
  }
})

test('a day or service the backend refuses: the salon without them', async () => {
  const r = await visit(OPEN, { backend: (url) => (url.includes('?') ? [400, { code: 'BAD_DAY' }] : [200, salon()]) })
  assert.equal(r.asked.length, 3)
  assert.ok(r.text.includes('Sri Lakshmi Hair Studio'))
})

test('bad addresses never reach the backend; the short code does', async () => {
  for (const path of ['/salons/123', '/salons/', `/salons/${ID}/x`, '/s/abc', '/s/ab01lmn', '/salons/..%2F..%2Fadmin', `/salons/${ID}%3Fx`]) {
    const r = await visit(path)
    assert.equal(r.asked.length, 0, path)
    assert.equal(r.html, general, path)
  }
  const short = await visit('/s/ABC2345')
  assert.ok(short.asked[0].url.endsWith('/web/salons/abc2345'))
  assert.ok(short.html.includes(`rel="canonical" href="https://clozest.in/salons/${ID}"`))
  assert.ok(short.html.includes('og:url" content="https://clozest.in/s/abc2345"'))
  assert.equal((await visit(PAGE, { method: 'POST' })).status, 405)
})

test('only the secret and the edge header go to the backend, nothing of the visitor', async () => {
  const r = await visit(PAGE, { headers: { Cookie: 'a=b', 'CF-Connecting-IP': '1.2.3.4' }, env: { EDGE_SECRET: 'edge-value' } })
  assert.deepEqual(Object.keys(r.asked[0].init.headers).sort(), ['Accept', 'X-Clozest-Edge', 'X-Clozest-Web-Page'])
  assert.ok(r.asked[0].url.startsWith('https://api.clozest.in/'))
  assert.ok(!r.html.includes('test-value') && !r.html.includes('edge-value'))
  const other = await visit(PAGE, { env: { SALON_WEB_PAGE_API: 'https://example.com' } })
  assert.ok(other.asked[0].url.startsWith('https://api.clozest.in/'))
})

test('registration: not shown until the owner has answered; then any answer', async () => {
  for (const paper of ['NOT_TOLD', undefined, 'SOMETHING']) {
    const r = await visit(PAGE, { backend: [200, salon({ registration: { paper } })] })
    assert.ok(!/registration|trade licence/i.test(r.text), String(paper))
  }
  assert.ok((await visit(PAGE, { backend: [200, salon({ registration: { paper: 'NONE_GIVEN' } })] })).html.match(/class="reg"/g).length === 2)
})

test('registration: the kind only, never the number', async () => {
  for (const [paper, said] of [['GST', 'Business registration: GST'], ['UDYAM', 'Business registration: Udyam'], ['COMPANY', 'Business registration: company'], ['TRADE_LICENCE', 'Trade licence: yes']]) {
    const r = await visit(PAGE, { backend: [200, salon({ registration: { paper, number: 'SECRET-NUMBER' } })] })
    assert.ok(r.text.includes(said) && !r.html.includes('SECRET-NUMBER') && !r.text.includes(`${said},`), paper)
    assert.ok((await visit(PAGE, { backend: [200, salon({ registration: { paper } })] })).text.includes(said), paper)
  }
})

test('the last good copy has no card and no link: our team may have taken them off', async () => {
  const card = { design: 1, words: 'Taken off words', photoUrl: PHOTO('card') }
  const link = { site: 'YOUTUBE', page: 'VIDEO', url: 'https://youtu.be/taken-off' }
  for (const backend of [[429, {}], [503, { code: 'SERVICE_BUSY' }]]) {
    const cache = memoryCache()
    await visit(PAGE, { cache, backend: [200, salon({ card, link })] })
    cache.store.delete(`https://clozest.in/_salon/${ID}?day=&service=`)
    const r = await visit(PAGE, { cache, backend })
    assert.ok(r.text.includes('Sri Lakshmi Hair Studio'))
    assert.ok(!r.html.includes('card-data') && !r.html.includes('Taken off') && !r.html.includes('taken-off'))
  }
})

for (const [gone, other] of [[PAGE, '/s/abc2345'], ['/s/abc2345', PAGE]]) {
  test(`a 404 on ${gone.slice(0, 3)} drops the last good copy of both addresses`, async () => {
    const cache = memoryCache()
    await visit(PAGE, { cache })
    await visit('/s/abc2345', { cache })
    for (const k of [...cache.store.keys()]) if (k.includes('/_salon/')) cache.store.delete(k)
    await visit(gone, { cache, backend: [404, { code: 'SALON_NOT_FOUND' }] })
    assert.equal((await visit(other, { cache, backend: null })).html, general)
  })
}

test('only a service the salon has is ever asked for or kept', async () => {
  const other = '77777777-2222-4333-8444-555555555555'
  const cache = memoryCache()
  const first = await visit(`${PAGE}?day=${later(1)}&service=${other}`, { cache, backend: withDay() })
  // The plain answer, and the salon's own first service for the day: never the unknown one
  assert.equal(first.asked.length, 2)
  assert.ok(first.asked.every((a) => !a.url.includes(other)) && !first.html.includes(other))
  const again = await visit(`${PAGE}?service=88888888-2222-4333-8444-555555555555`, { cache, backend: withDay() })
  assert.equal(again.asked.length, 0)
  assert.ok([...cache.store.keys()].every((k) => !k.includes('77777777') && !k.includes('88888888')))
  const second = await visit(`${PAGE}?service=${serviceId(2)}`, { backend: contract() })
  assert.deepEqual(second.asked.map((a) => new URL(a.url).searchParams.get('service')), [null, serviceId(2)])
})

test('a salon with one service shows its times without a tap', async () => {
  const r = await visit(PAGE, { backend: contract({ services: [NINE[0]] }) })
  assert.ok(r.html.includes('class="times"'))
})

test('paused, or no hours given: rows are not tappable and no times are asked for', async () => {
  for (const more of [{ takingBookings: false }, { week: [] }]) {
    const r = await visit(`${PAGE}?service=${serviceId(1)}`, { backend: contract(more) })
    assert.equal(r.asked.length, 1)
    assert.ok(!r.html.includes('data-r href="/salons/') && !r.text.includes('Tap a service'))
  }
})

test('a long list is grouped; photos, address, hours, praise and holidays are on the page', async () => {
  const inside = [1, 2, 3, 4, 5, 6].map((n) => PHOTO(`in${n}`))
  const r = await visit(PAGE, { backend: contract({ insidePhotoUrls: inside, brand: { name: 'Sample Salons', branchName: 'Yapral', branches: 3 } }, { closed: [2] }) })
  for (const s of ['Hair', 'Beard and shave', 'Face, skin and body', 'Hands and feet', 'Make-up and mehendi', 'Inside the salon', 'Shop 4, Sample Road', 'Page by Clozest', 'Yapral, Secunderabad 500087', 'Opening hours', 'Monday', '10 AM – 9 PM', 'Closed · ', 'What customers praise', 'Clean (9)', 'Sample Salons · Yapral · 3 branches'])
    assert.ok(r.text.includes(s), s)
  assert.ok(!r.text.includes('Neighbourhood'), 'no level: it says little to a stranger')
  assert.equal(r.text.split("Men's Salon").length - 1, 1, 'the kind is said once')
  assert.equal(r.html.match(/class="view" id="v\d"/g).length, 7)
  // One picture at the top (the front), and the six others under "Inside the salon"
  assert.equal(r.html.match(/class="topphoto"/g).length, 1)
  assert.ok(!r.html.includes('class="gal"'))
  assert.equal(/<section class="inside"[\s\S]*?<\/section>/.exec(r.html)[0].match(/<li /g).length, 6)
  const none = await visit(PAGE, { backend: contract({ frontPhotoUrl: null, insidePhotoUrls: inside }) })
  assert.ok(/class="topphoto" href="#v1"><img src="[^"]*in1/.test(none.html), 'no front photo: the first inside one')
  assert.equal(/<section class="inside"[\s\S]*?<\/section>/.exec(none.html)[0].match(/<li /g).length, 5)
})

test('only on clozest.in: another address redirects there; a preview without the secret shows the general page', async () => {
  const r = await visit('/s/abc2345?day=2026-12-29', { host: 'clozest.pages.dev' })
  assert.equal(r.status, 302)
  assert.equal(r.headers.get('Location'), 'https://clozest.in/s/abc2345?day=2026-12-29')
  assert.equal(r.asked.length, 0)
  assert.equal((await visit(PAGE, { host: 'x.clozest.pages.dev', env: { SALON_WEB_PAGE_SECRET: '' } })).html, general)
})

test('his own picture: his words, or the ready line, under it in the page', async () => {
  const own = (more) => ({ backend: [200, salon({ card: { design: 0, line: null, words: null, services: ['Haircut'], photoUrl: PHOTO('own'), madeWithAi: false, ...more } })] })
  assert.ok((await visit(PAGE, own({ words: 'Come for Sankranti <3' }))).html.includes('<p class="said">Come for Sankranti &#60;3</p>'))
  assert.ok((await visit(PAGE, own({ line: 'CHAIR' }))).html.includes('<p class="said">Your chair is waiting.</p>'))
  assert.match((await visit(`${PAGE}?lang=te`, own({ line: 'CHAIR' }))).html, /<p class="said">[^<]*[\u0C00-\u0C7F]/)
  for (const more of [{}, { line: 'nonsense' }, { words: 'x', design: 1 }, { words: 'x', photoUrl: null }])
    assert.ok(!(await visit(PAGE, own(more))).html.includes('class="said"'), JSON.stringify(more))
})

test('the card drawing is told when a picture was made with AI', async () => {
  for (const madeWithAi of [true, false]) {
    const r = await visit(PAGE, { backend: [200, salon({ card: { design: 1, photoUrl: PHOTO('x'), madeWithAi, services: [] } })] })
    assert.equal(JSON.parse(/<script type="application\/json" id="card-data">([^<]*)</.exec(r.html)[1]).ai, madeWithAi)
  }
})

test('kept as long as the backend says; the last good copy one hour', async () => {
  const cache = memoryCache()
  await visit(PAGE, { cache, backend: [200, salon({ keepSeconds: 60 })] })
  const age = (k) => cache.store.get(k).headers.get('Cache-Control')
  assert.equal(age(`https://clozest.in/_salon/${ID}?day=&service=`), 'public, max-age=60')
  assert.equal(age(`https://clozest.in/_salon_last/${ID}`), 'public, max-age=3600')
})

test('search engines are asked not to list the page: in the page and in the header', async () => {
  for (const backend of [[200, salon()], [404, { code: 'SALON_NOT_FOUND' }]]) {
    const r = await visit(PAGE, { backend })
    assert.ok(r.html.includes('<meta name="robots" content="noindex">'))
    assert.equal(r.headers.get('X-Robots-Tag'), 'noindex')
  }
})

test('switched off drops the last good copy: a busy backend afterwards gets the general page', async () => {
  const cache = memoryCache()
  await visit(PAGE, { cache })
  cache.store.delete(`https://clozest.in/_salon/${ID}?day=&service=`)
  await visit(PAGE, { cache, backend: [503, { code: 'WEB_PAGE_OFF' }] })
  assert.equal((await visit(PAGE, { cache, backend: [503, { code: 'SERVICE_BUSY' }] })).html, general)
})

test('the last good copy shows no offer: it may have ended', async () => {
  const cache = memoryCache()
  await visit(PAGE, { cache, backend: [200, salon({ services: [{ ...haircut, offer: offer() }] })] })
  cache.store.delete(`https://clozest.in/_salon/${ID}?day=&service=`)
  const r = await visit(PAGE, { cache, backend: [429, {}] })
  assert.ok(r.text.includes('₹200') && !r.text.includes('₹160') && !r.html.includes('<s>'))
})

test('an offer that is not lower is not one; a pause that has passed is over; the call has a time limit', async () => {
  const same = offer()
  same.price.lower = false
  assert.ok(!(await visit(PAGE, { backend: [200, salon({ services: [{ ...haircut, offer: same }] })] })).text.includes('₹160'))
  const past = await visit(PAGE, { backend: [200, salon({ takingBookings: false, pausedUntil: '2020-01-01T00:00:00Z' })] })
  assert.ok(!past.text.includes("isn't taking bookings"))
  assert.ok(past.asked[0].init.signal instanceof AbortSignal)
})

test('iPhone with free times: says we cannot keep one here', async () => {
  const r = await visit(OPEN, { ua: IPHONE, backend: withDay() })
  assert.ok(r.text.includes('Free right now, but someone may take one before you come.'))
})

test('everything is escaped; only our photo store and https links', async () => {
  const bad = '"><img src=x onerror=alert(1)></script><script>alert(2)</script>'
  const day = freeDay()
  day.free.service = { ...haircut, name: bad }
  const r = await visit(`${OPEN}&from=%3Cx%3E`, {
    backend: [200, salon({ name: bad, area: bad, city: bad, services: [{ ...haircut, name: bad, icon: bad }], registration: { paper: 'GST', number: bad }, day,
      mapLink: 'http://x.test', frontPhotoUrl: 'https://evil.test/a.jpg', previewPhotoUrl: 'https://evil.test/b.jpg', insidePhotoUrls: ['javascript:x'],
      card: { design: 1, words: bad, services: [bad], photoUrl: 'https://evil.test/c.jpg' }, link: { site: 'YOUTUBE', url: `https://x.test/${bad}` } })],
  })
  assert.ok(!r.html.includes('<img src=x') && !r.html.includes('<script>alert'))
  assert.ok(!r.html.includes('evil.test') && !r.html.includes('javascript:') && !r.html.includes('http://x.test'))
})

test('strict headers, and the style allowed is the one in the page', async () => {
  const r = await visit(PAGE)
  const csp = r.headers.get('Content-Security-Policy')
  const css = /<style>([\s\S]*)<\/style>/.exec(r.html)[1]
  assert.ok(csp.includes(`style-src 'sha256-${createHash('sha256').update(css).digest('base64')}'`))
  assert.ok(csp.startsWith("default-src 'none'; script-src 'self';") && csp.includes("frame-ancestors 'none'") && !csp.includes('unsafe'))
  assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff')
  assert.equal(r.headers.get('Referrer-Policy'), 'no-referrer')
  assert.ok(!/ style="| on[a-z]+="/.test(r.html), 'no inline styles or handlers')
})

test('six languages: by ?lang=, else the phone; the switch keeps the day', async () => {
  const words = { en: 'Book in the Clozest app', hi: 'Clozest', te: 'Clozest', ta: 'Clozest', kn: 'Clozest', mr: 'Clozest' }
  for (const lang of Object.keys(words)) {
    const r = await visit(`${PAGE}?lang=${lang}&day=${later(1)}&service=${SERVICE}`, { backend: contract({ services: [haircut, ...NINE] }, { closed: [2], full: [3] }) })
    assert.ok(r.html.includes(`<html lang="${lang}">`) && !/\{\w+\}|undefined|NaN/.test(r.text), `${lang}: ${r.text}`)
    assert.ok(r.html.includes(`?day=${later(1)}&#38;service=${SERVICE}&#38;lang=hi`))
    const gone = await visit(`${PAGE}?lang=${lang}`, { backend: [404, { code: 'SALON_NOT_FOUND' }] })
    assert.ok(!/\{\w+\}|undefined/.test(gone.text))
  }
  assert.ok((await visit(PAGE, { headers: { 'Accept-Language': 'fr-FR, te-IN;q=0.9' } })).html.includes('<html lang="te">'))
})

test('never a time that has passed, also from an answer a few minutes old', async () => {
  const r = await visit(OPEN, { backend: contract({ services: [haircut, ...NINE] }), at: '14:30' })
  assert.ok(!r.text.includes('10:00 AM') && !/ 2:30\s?PM/.test(r.text) && r.text.includes('2:45 PM'))
  const late = await visit(OPEN, { backend: contract({ services: [haircut, ...NINE] }), at: '23:00' })
  assert.ok(late.text.includes('No more times today.') && late.text.includes('Next free:') && !late.html.includes('class="times"'))
})

test('a service with no minutes told shows none; directions once, by the name, listed or not', async () => {
  for (const listed of ['true', '']) {
    const r = await visit(PAGE, { backend: [200, salon({ services: [{ ...haircut, durationMinutes: null }] })], env: { SALON_WEB_PAGE_PLAY_LISTED: listed } })
    assert.ok(!/\d min/.test(r.text))
    assert.equal(r.html.split('https://www.google.com/maps/').length, 2, 'once')
    assert.match(r.html, /<div class="go"><a class="btn second" href="https:\/\/www\.google\.com\/maps\//)
    assert.ok(r.html.indexOf('class="go"') < r.html.indexOf('<section class="services"'), 'above the services')
  }
})

test('no line sends anyone to ask the salon: there is no way to yet', async () => {
  const backend = contract({}, { full: [1] })
  for (const r of [await visit(OPEN, { backend }), await visit(PAGE, { backend, env: { SALON_WEB_PAGE_PLAY_LISTED: '' } }), await visit(PAGE, { backend, ua: IPHONE }), await visit(OPEN, { backend: withDay('FULL', { free: null }) })])
    assert.ok(!/ask (the salon|them)/i.test(r.text), r.text)
})

test('the card comes after the services on a phone, on a link with a day too', async () => {
  const card = { design: 1, photoUrl: PHOTO('card'), services: [] }
  for (const path of [PAGE, `${PAGE}?day=${later(1)}`, OPEN]) {
    const r = await visit(path, { backend: contract({ card }) })
    assert.ok(r.html.includes('class="mycard"') && r.html.includes('.what{order:1}') && r.html.includes('.mycard{order:6}'), path)
  }
})

test('a day link whose day is full says so, and for which service', async () => {
  const r = await visit(`${PAGE}?day=${later(2)}`, { backend: contract({}, { full: [2] }) })
  assert.ok(r.text.includes('is full for Haircut.') && !r.text.includes('to see free times on'))
})

test('closed with no opening time sent: the next one is worked out from the week', async () => {
  const week = [1, 2, 3, 4, 5, 6, 7].map((day) => ({ day, open: '10:00', close: '21:00' }))
  const shut = { hours: { openNow: false, closedToday: false }, week, holidays: [] }
  assert.ok((await visit(PAGE, { backend: [200, salon(shut)], at: '22:00' })).text.includes('Closed now. Opens '))
  assert.ok((await visit(PAGE, { backend: [200, salon(shut)], at: '08:00' })).text.includes('Opens today at 10 AM.'))
  const holiday = await visit(PAGE, { backend: [200, salon({ ...shut, holidays: [later(1)] })], at: '22:00' })
  const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${later(2)}T00:00:00Z`))
  assert.ok(holiday.text.includes(`Opens ${weekday} at 10 AM.`))
  const unknown = await visit(PAGE, { backend: [200, salon({ ...shut, holidays: null })], at: '22:00' })
  assert.ok(unknown.text.includes('Closed now.') && !unknown.text.includes('Opens '))
  assert.ok((await visit(PAGE, { backend: [200, salon({ ...shut, holidays: null })], at: '08:00' })).text.includes('Opens today at 10 AM.'))
})

test('an offer whose hours have passed is not shown with the times left', async () => {
  const day = freeDay('FREE', { asked: later(0) })
  day.free.date = later(0)
  day.free.service = { ...haircut, offer: offer() }
  const about = { services: [haircut, { ...haircut, id: ID }] }
  const backend = (url) => [200, salon(url.includes('service=') ? { ...about, day } : about)]
  assert.ok((await visit(OPEN, { backend, at: '09:00' })).html.includes('class="offer"'))
  assert.ok(!(await visit(OPEN, { backend, at: '13:00' })).html.includes('class="offer"'))
})

test('a holiday is marked on its own row of the hours', async () => {
  const r = await visit(PAGE, { backend: contract({}, { closed: [2] }) })
  assert.match(r.html, /<dd>Closed · \d+/)
})

test('changing the language keeps the open service in view; a removed salon is not a dead end', async () => {
  const r = await visit(OPEN, { backend: contract({ services: [haircut, ...NINE] }) })
  assert.ok(r.html.includes(`lang=hi#s-${SERVICE}"`))
  for (const options of [{ ua: IPHONE }, { env: { SALON_WEB_PAGE_PLAY_LISTED: '' } }])
    assert.ok((await visit(PAGE, { ...options, backend: [404, { code: 'SALON_NOT_FOUND' }] })).html.includes('class="btn act" href="/"'))
})

test('every link and control on the page does something', async () => {
  const card = { design: 1, photoUrl: PHOTO('card'), services: [] }
  const link = { site: 'YOUTUBE', page: 'VIDEO', url: 'https://youtu.be/sample' }
  const inside = [1, 2, 3].map((n) => PHOTO(`in${n}`))
  const backend = contract({ card, link, insidePhotoUrls: inside }, { closed: [1], full: [3] })
  for (const path of [PAGE, OPEN.replace(SERVICE, serviceId(1)), `${PAGE}?day=${later(3)}&service=${serviceId(2)}`, `${PAGE}?day=${later(1)}`]) {
    const r = await visit(path, { backend })
    const body = r.html.replace(/<template[\s\S]*?<\/template>/g, '')
    assert.ok(!/<button|<input|<select|<form/.test(body), 'no control that needs a script')
    const ids = new Set([...body.matchAll(/ id="([^"]*)"/g)].map((m) => m[1]))
    const hrefs = [...body.matchAll(/<a [^>]*?href="([^"]*)"/g)].map((m) => m[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)))
    assert.equal(hrefs.length, body.match(/<a /g).length, 'every link has an address')
    for (const href of new Set(hrefs)) {
      if (/^(https:|mailto:|intent:)/.test(href) || href === '/' || href === '/#get') continue
      if (href.startsWith('#')) assert.ok(ids.has(href.slice(1)), `${path}: ${href}`)
      else {
        const next = await visit(local(href), { backend })
        assert.equal(next.status, 200, href)
        // The chosen day and the current language are the two links that lead where the reader is
        const here = new RegExp(`(aria-current="[a-z]+"[^>]*href|href)="${href.replace(/[?.]/g, '\\$&').replace(/&/g, '&#38;')}"[^>]*aria-current`).test(body)
        if (!here) assert.notEqual(next.html, r.html, `${path}: ${href} changes nothing`)
      }
    }
  }
})

test('made-up days share two entries and calls, and the page still names the day of the link', async () => {
  const cache = memoryCache()
  const backend = contract()
  const asked = []
  for (const day of ['2001-05-05', '2002-06-06', '2090-01-01', '2091-02-02']) {
    const r = await visit(`/salons/${ID}?day=${day}&service=${serviceId(1)}`, { backend, cache })
    asked.push(...r.asked.map((x) => new URL(x.url).searchParams.get('day')).filter(Boolean))
    assert.ok(!/2000|9999/.test(r.text), day)
  }
  assert.deepEqual(asked, ['2000-01-01', '9999-01-01'])
  assert.deepEqual([...cache.store.keys()].filter((k) => k.includes('/_salon/') && !k.includes('day=&')).map((k) => new URL(k).searchParams.get('day')).sort(), ['2000-01-01', '9999-01-01'])
})

test('times over a limit: the row stays open, says they did not load and offers to try again', async () => {
  const backend = (url) => {
    const [status, body] = contract()(url)
    return [status, new URL(url).searchParams.has('service') ? { ...body, day: null, timesBusy: true, keepSeconds: 5 } : body]
  }
  const r = await visit(`/salons/${ID}?service=${serviceId(2)}`, { backend })
  assert.match(r.text, /The times didn.t load/)
  assert.match(r.html, /<a class="next" href="[^"]*service=/)
  assert.equal(r.asked.length, 2)
  assert.match(r.text, /Beard trim/)
})

test('before the owner agrees the page has no address, level, brand, praise or closed days, and nothing says so', async () => {
  const backend = contract({ address: null, level: null, brand: null, praise: null, holidays: null })
  for (const path of [`/salons/${ID}`, `/salons/${ID}?service=${serviceId(1)}`, `/salons/${ID}?day=${later(2)}`]) {
    const r = await visit(path, { backend })
    assert.equal(r.status, 200)
    assert.ok(!/null|undefined|Shop 4|500087|praise|branch/i.test(r.text), path)
    assert.match(r.text, /Get directions|Book in the app/)
    assert.match(r.text, /Opening hours/)
  }
  const line = await visit(`/salons/${ID}`, { backend: contract({ address: { line: null, area: 'Yapral', city: 'Secunderabad', pincode: '500087' } }) })
  assert.match(line.text, /Yapral, Secunderabad 500087/)
})

test('a kept entry that cannot be read is treated as none', async () => {
  const cache = memoryCache()
  await cache.put(`https://clozest.in/_salon/${ID}?day=&service=`, new Response('<html>'))
  await cache.put(`https://clozest.in/_salon_last/${ID}`, new Response('<html>'))
  const r = await visit(`/salons/${ID}`, { backend: contract(), cache })
  assert.match(r.text, /Sri Lakshmi/)
  await cache.put(`https://clozest.in/_salon/${ID}?day=&service=`, new Response('<html>'))
  assert.ok(isGeneral(await visit(`/salons/${ID}`, { backend: [500, {}], cache: (await cache.delete(`https://clozest.in/_salon_last/${ID}`), cache) })))
})

// Until the owner agrees: no closed days, and no full list of starts
const held = (starts, more = {}) => (url) => {
  const [status, body] = contract({ holidays: null, address: null, level: null, brand: null, praise: null, ...more })(url)
  const free = body.day?.free
  return [status, free ? { ...body, day: { ...body.day, free: { ...free, starts } } } : body]
}

test('with only a few times: no parts of the day, and the page says there may be more, for every service', async () => {
  for (const starts of [null, undefined]) {
    for (const s of NINE) {
      const r = await visit(`/salons/${ID}?service=${s.id}&day=${later(1)}`, { backend: held(starts) })
      assert.match(r.text, /Some of the free times\. There may be more\./, s.name)
      assert.ok(!r.html.includes('<h4>'), s.name)
      assert.equal(/<ul class="times">([\s\S]*?)<\/ul>/.exec(r.html)[1].split('<li ').length - 1, 3, s.name)
    }
  }
  const all = await visit(`/salons/${ID}?service=${serviceId(1)}&day=${later(1)}`, { backend: contract() })
  assert.match(all.html, /<h4>Afternoon<\/h4>|<h4>Morning<\/h4>/)
  assert.ok(!all.text.includes('Some of the free times'))
})

test('closed with the closed days unknown: no later day is named', async () => {
  const shut = { hours: { openNow: false, openUntil: null, opensAt: null, closedToday: false } }
  const r = await visit(`/salons/${ID}`, { backend: held(null, shut), at: '23:00' })
  assert.match(r.text, /Closed now\./)
  assert.ok(!/Opens (at|Mon|Tue|Wed|Thu|Fri|Sat|Sun|today|tomorrow)/.test(r.text))
  assert.match(r.text, /All hours/)
  // An opening later today that the server itself names stays
  const soon = await visit(`/salons/${ID}`, { backend: held(null, { hours: { ...shut.hours, opensAt: '10:00' } }) })
  assert.match(soon.text, /10/)
  assert.match(soon.html, /class="later">[^<]*10/)
})

const barOf = (r) => /<div class="bar">([\s\S]*?)<\/div>/.exec(r.html)[1]
const plain = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))

test('the walk-in line stands once, by directions, only as far as the salon is known to be open', async () => {
  const states = [
    [{ openNow: true, openUntil: '20:00', opensAt: null, closedToday: false }, /^Open now\. Just walk in\./],
    [{ openNow: false, openUntil: null, opensAt: '10:00', closedToday: false }, /^Closed now\. Opens today at 10/],
    [{ openNow: null, openUntil: null, opensAt: null, closedToday: false }, /^Walk in when the salon is open\./],
  ]
  for (const [hours, says] of states) {
    for (const ua of [ANDROID, IPHONE]) {
      const r = await visit(PAGE, { backend: [200, salon({ hours })], ua, env: { SALON_WEB_PAGE_PLAY_LISTED: '' } })
      const notes = [...r.html.matchAll(/<p class="small">([^<]*)<\/p>/g)].map((m) => plain(m[1]).replaceAll('\u00a0', ' '))
      assert.equal(notes.filter((n) => says.test(n)).length, 1, ua === IPHONE ? 'iPhone' : 'Android')
      assert.match(/<div class="go">([\s\S]*?)<\/div>/.exec(r.html)[1], /<p class="small">/)
      assert.ok(!barOf(r).includes('walk') && !r.text.includes('book online'))
    }
  }
})

test("the bar has the home page's download button, in its words; never to Google before it is listed, or from an iPhone", async () => {
  const home = await readFile(new URL('../customer/index.html', import.meta.url), 'utf8')
  assert.ok(home.includes('id="get"'), 'the link has somewhere to go')
  const all = JSON.parse(/^const T=(\{.*\});$/m.exec(home)[1])
  const soon = { env: { SALON_WEB_PAGE_PLAY_LISTED: '' }, backend: contract() }
  for (const lang of ['en', 'hi', 'te', 'ta', 'kn', 'mr']) {
    for (const ua of [ANDROID, IPHONE]) {
      const r = await visit(`${PAGE}?lang=${lang}`, { ...soon, ua })
      const [, button, under] = /^<a class="btn act getapp" href="\/#get">([^<]*)<\/a><p class="small">([^<]*)<\/p>$/.exec(barOf(r))
      assert.equal(plain(button), lang === 'en' ? 'Download the app' : all[lang].heroDl, lang)
      assert.equal(plain(under), lang === 'en' ? 'Coming soon on Google Play' : all[lang].soon1, lang)
    }
  }
  // The small card that said the same is gone; an iPhone is still told the app is for Android phones
  assert.ok(!(await visit(PAGE, soon)).html.includes('class="appcard"'))
  assert.ok((await visit(PAGE, { ...soon, ua: IPHONE })).html.includes('<p class="appcard">'))
})

test('once listed: Book on Android; an iPhone and a paused salon get the download button, without "coming soon"', async () => {
  const listed = { env: { SALON_WEB_PAGE_PLAY_LISTED: 'true' } }
  assert.match(barOf(await visit(PAGE, listed)), /^<a class="btn act" href="intent:/)
  const iphone = await visit(PAGE, { ...listed, ua: IPHONE })
  assert.match(barOf(iphone), /^<a class="btn act getapp" href="\/#get">Download the app<\/a>$/)
  const paused = await visit(PAGE, { ...listed, backend: [200, salon({ takingBookings: false, pausedUntil: null })] })
  assert.match(barOf(paused), /^<a class="btn act getapp" href="intent:\/\/clozest\.in\/#Intent[^"]*">Download the app<\/a>$/)
})

test('the bar is never empty: no map, paused, no services, closed today', async () => {
  const salons = [{ mapLink: null }, { takingBookings: false, pausedUntil: null }, { services: [] }, { hours: { openNow: false, openUntil: null, opensAt: null, closedToday: true } }, { frontPhotoUrl: null, insidePhotoUrls: [] }]
  for (const more of salons) {
    for (const listed of ['true', '']) {
      for (const ua of [ANDROID, IPHONE]) {
        const r = await visit(PAGE, { backend: [200, salon(more)], ua, env: { SALON_WEB_PAGE_PLAY_LISTED: listed } })
        assert.match(barOf(r), /<a class="btn act[^"]*" href="[^"]+">[^<]+<\/a>/, JSON.stringify(more))
        assert.ok(!r.html.includes('class="go"></div>'))
      }
    }
  }
})

test('share: a plain link to WhatsApp with the name and this page; a shared link says two prices and the area', async () => {
  const r = await visit(`${PAGE}?day=${later(1)}`, { backend: withDay() })
  const wa = link(r, (h) => h.startsWith('https://wa.me/?text='))
  assert.equal(decodeURIComponent(wa.split('text=')[1]), `Sri Lakshmi Hair Studio. https://clozest.in${PAGE}?day=${later(1)}`)
  assert.ok(r.html.includes('og:description" content="Haircut ₹200 · Beard trim from ₹80 · Yapral"'))
})

test('nothing to stand beside the list: two columns from six services, and no group is split', async () => {
  const bare = { address: null, praise: null, card: null, link: null }
  const two = await visit(PAGE, { backend: contract({ ...bare, services: [haircut, ...NINE] }) })
  assert.ok(two.html.includes('class="salon solo"') && /<div class="cols( one)?">/.test(two.html))
  assert.equal(two.html.match(/<li id="s-/g).length, NINE.length + 1)
  const headings = [...two.html.matchAll(/<h3>[^<]*<\/h3>/g)].map((m) => m[0])
  assert.equal(new Set(headings).size, headings.length)
  const few = await visit(PAGE, { backend: contract({ ...bare, services: NINE.slice(0, 5) }) })
  assert.ok(!few.html.includes('class="cols'))
})

test('the top photo is not shown a second time under "From the salon" unless a video goes with it', async () => {
  const card = { design: 1, photoUrl: PHOTO('front'), services: [] }
  const about = { frontPhotoUrl: PHOTO('front'), card, link: null }
  assert.ok(!(await visit(PAGE, { backend: [200, salon(about)] })).html.includes('class="mycard"'))
  const video = { site: 'YOUTUBE', page: 'VIDEO', url: 'https://youtu.be/x' }
  assert.ok((await visit(PAGE, { backend: [200, salon({ ...about, link: video })] })).html.includes('class="mycard"'))
  assert.ok((await visit(PAGE, { backend: [200, salon({ ...about, card: { ...card, photoUrl: PHOTO('other') } })] })).html.includes('class="mycard"'))
})
