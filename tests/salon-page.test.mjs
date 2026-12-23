import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { ID, IPHONE, PHOTO, SERVICE, freeDay, haircut, later, memoryCache, offer, salon, visit } from './fake.mjs'

const PAGE = `/salons/${ID}`
const general = await readFile(new URL('../customer/404.html', import.meta.url), 'utf8')
const href = (r) => /<a class="btn act" href="([^"]*)"/.exec(r.html)?.[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))
const withDay = (state = 'FREE', more) => [200, salon({ day: freeDay(state, more) })]

test('the salon page: name, area, rating, open line, services, registration, one button', async () => {
  const r = await visit(PAGE)
  assert.equal(r.status, 200)
  for (const s of ['Sri Lakshmi Hair Studio', 'Yapral, Secunderabad', '★ 4.6 (12)', "Men's", 'Open till 8 PM', 'Haircut', '₹200', 'from ₹80', 'Business registration: Udyam', 'Something wrong on this page? Write to support@clozest.in', 'Get directions', 'Book in the Clozest app'])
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

test('free times, with the day in words and the button carrying it', async () => {
  const r = await visit(`${PAGE}?day=${later(1)}`, { backend: withDay() })
  for (const s of ['Haircut, 30 min · ₹200', '10:00 AM', '2:30 PM', '6:00 PM', 'Free right now. The app shows them all.']) assert.ok(r.text.includes(s), s)
  assert.match(r.text, /Free (on|today)/)
  assert.ok(href(r).includes(`?day=${later(1)}#Intent`))
  assert.ok(r.asked[0].url.endsWith(`/api/v1/web/salons/${ID}?day=${later(1)}`))
})

test('an offer that morning: both prices, the lowest line, no percent', async () => {
  const day = freeDay('FREE')
  day.free.service = { ...haircut, offer: offer() }
  const r = await visit(`${PAGE}?day=${later(1)}`, { backend: [200, salon({ services: [{ ...haircut, offer: offer() }], day })] })
  assert.ok(r.html.includes('<s>₹200</s>') && r.html.includes('₹160'))
  assert.ok(r.text.includes('Was ₹200, now ₹160'))
  assert.match(r.text, /10 AM/)
  assert.match(r.text, /30 days/)
  assert.ok(!r.text.includes('%'))
  const off = await visit(PAGE)
  assert.ok(!off.html.includes('<s>'))
})

for (const [state, words] of [['FULL', 'is full now.'], ['OVER', 'is over.'], ['CLOSED', 'The salon is closed on']]) {
  test(`the asked day is ${state}: said, and the first free day shown`, async () => {
    const r = await visit(`${PAGE}?day=${later(1)}`, { backend: withDay(state) })
    assert.ok(r.text.includes(words), r.text)
    assert.ok(href(r).includes(`day=${later(2)}`))
  })
}
test('no free day, or not bookable yet: no times, the app shows every day', async () => {
  for (const state of ['FULL', 'NOT_YET']) {
    const r = await visit(`${PAGE}?day=${later(1)}`, { backend: withDay(state, { free: null }) })
    assert.ok(r.text.includes('The app shows every day.'))
    assert.ok(!r.html.includes('class="times"'))
  }
})

test('iPhone: says Android only, no Play link, directions as the main button; never a phone number', async () => {
  const r = await visit(PAGE, { ua: IPHONE, backend: [200, salon({ phone: '9000000000' })] })
  assert.ok(!r.html.includes('play.google.com') && !r.html.includes('intent://'))
  assert.match(r.text, /Android/)
  assert.ok(href(r).startsWith('https://www.google.com/maps/'))
  assert.ok(!r.html.includes('tel:') && !r.html.includes('9000000000'))
})

test('app not on Google Play yet: no Play link', async () => {
  const r = await visit(PAGE, { env: { SALON_WEB_PAGE_PLAY_LISTED: '' } })
  assert.ok(!r.html.includes('play.google.com') && !r.html.includes('intent://'))
})

test('a Start salon (bare: no card, photos, video), a new salon, no front photo', async () => {
  const r = await visit(PAGE, { backend: [200, salon({ rating: { average: 0, count: 0 }, frontPhotoUrl: null, insidePhotoUrls: [], previewPhotoUrl: null, category: 'OTHER', mapLink: null })] })
  assert.ok(r.html.includes('class="letter"'))
  assert.ok(r.text.includes('No ratings yet'))
  assert.ok(r.html.includes('og:image" content="https://clozest.in/web/share.png"'))
  const fresh = await visit(PAGE, { backend: [200, salon({ rating: { average: 5, count: 2, fewerThan5: true } })] })
  assert.ok(fresh.text.includes('New') && !fresh.text.includes('★'))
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

test('paused: the reason line, today or with its date', async () => {
  const until = `${later(3)}T12:30:00Z`
  const r = await visit(PAGE, { backend: [200, salon({ takingBookings: false, pausedUntil: until })] })
  assert.ok(r.text.includes("This salon isn't taking bookings until") && r.text.includes('6:00 PM'))
  assert.ok(!r.text.includes('Open till'))
  const no = await visit(PAGE, { backend: [200, salon({ takingBookings: false })] })
  assert.ok(no.text.includes("This salon isn't taking bookings now."))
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
    assert.ok(r.text.includes('Sri Lakshmi Hair Studio') && r.text.includes('are in the app'))
    assert.ok(!r.text.includes('Open till') && !r.html.includes('class="times"'))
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
  const r = await visit(`${PAGE}?day=${later(1)}`, { backend: (url) => (url.includes('?') ? [400, { code: 'BAD_DAY' }] : [200, salon()]) })
  assert.equal(r.asked.length, 2)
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

test('a service counts only with a day, and only one the salon has', async () => {
  const other = '77777777-2222-4333-8444-555555555555'
  const cache = memoryCache()
  assert.ok((await visit(`${PAGE}?service=${SERVICE}`, { cache })).asked.every((a) => !a.url.includes('service=')))
  const first = await visit(`${PAGE}?day=${later(1)}&service=${other}`, { cache, backend: withDay() })
  assert.equal(first.asked.length, 1)
  assert.ok(!first.asked[0].url.includes('service=') && !first.html.includes(other))
  const again = await visit(`${PAGE}?day=${later(1)}&service=88888888-2222-4333-8444-555555555555`, { cache, backend: withDay() })
  assert.equal(again.asked.length, 0)
  assert.ok([...cache.store.keys()].every((k) => !k.includes('77777777') && !k.includes('88888888')))
  // The salon's second service: asked for after the salon's own list has it
  const second = await visit(`${PAGE}?day=${later(1)}&service=${ID}`, { backend: withDay() })
  assert.deepEqual(second.asked.map((a) => new URL(a.url).searchParams.get('service')), [null, ID])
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
  const r = await visit(`${PAGE}?day=${later(1)}`, { ua: IPHONE, backend: withDay() })
  assert.ok(r.text.includes("Free right now. We can't keep a time for you here."))
})

test('everything is escaped; only our photo store and https links', async () => {
  const bad = '"><img src=x onerror=alert(1)></script><script>alert(2)</script>'
  const day = freeDay()
  day.free.service = { ...haircut, name: bad }
  const r = await visit(`${PAGE}?day=${later(1)}&from=%3Cx%3E`, {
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
    const r = await visit(`${PAGE}?lang=${lang}&day=${later(1)}`, { backend: withDay() })
    assert.ok(r.html.includes(`<html lang="${lang}">`) && !/\{\w+\}|undefined|NaN/.test(r.text), `${lang}: ${r.text}`)
    assert.ok(r.html.includes(`?day=${later(1)}&#38;lang=hi`))
    const gone = await visit(`${PAGE}?lang=${lang}`, { backend: [404, { code: 'SALON_NOT_FOUND' }] })
    assert.ok(!/\{\w+\}|undefined/.test(gone.text))
  }
  assert.ok((await visit(PAGE, { headers: { 'Accept-Language': 'fr-FR, te-IN;q=0.9' } })).html.includes('<html lang="te">'))
})
