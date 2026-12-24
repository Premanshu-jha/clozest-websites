// page.js on the server's own page, in a DOM without a browser: services and days open in place. The network is held by
// the test, so slow, failed and out-of-order answers are each made on purpose. Movement isn't run here (no layout).
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, test } from 'node:test'
import { JSDOM, VirtualConsole } from 'jsdom'
import { ID, contract, serviceId, visit } from './fake.mjs'

const SCRIPT = await readFile(new URL('../customer/web/page.js', import.meta.url), 'utf8')
const PAGE = `/salons/${ID}?lang=en`
const windows = []
after(() => windows.forEach((w) => w.close()))
const tick = () => new Promise((r) => setTimeout(r, 15))

async function open(path = PAGE, backend = contract()) {
  const first = await visit(path, { backend })
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', (e) => errors.push(e.message))
  const { window } = new JSDOM(first.html, { url: `https://clozest.in${path}`, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole })
  windows.push(window)
  const calls = []
  window.matchMedia = () => ({ matches: false })
  window.scrollBy = () => {}
  window.Element.prototype.scrollIntoView = () => {}
  window.fetch = (url) => new Promise((resolve, reject) => {
    calls.push({
      url,
      async answer(from = backend) {
        const r = await visit(url, { backend: from })
        resolve({ ok: r.status === 200, status: r.status, text: async () => r.html })
        await tick()
      },
      async status(status) {
        resolve({ ok: false, status, text: async () => '' })
        await tick()
      },
      async fail() {
        reject(new TypeError('no network'))
        await tick()
      },
    })
  })
  window.eval(SCRIPT)
  const d = window.document
  const q = (s) => d.querySelector(s)
  const row = (n) => q(`#s-${serviceId(n)} > a.row`)
  return { window, d, q, row, calls, errors, opened: () => [...d.querySelectorAll('li.open')].map((l) => l.id.slice(2)), params: () => new URL(window.location.href).searchParams }
}

test('a tap opens the row at once, with quiet shapes until the times come, on the same page', async () => {
  const p = await open()
  const before = p.window.history.length
  p.row(1).click()
  assert.deepEqual(p.opened(), [serviceId(1)])
  assert.equal(p.row(1).getAttribute('aria-expanded'), 'true')
  assert.equal(p.q('li.open .ph'), null, 'no shapes for a quick answer')
  await new Promise((r) => setTimeout(r, 200))
  assert.equal(p.d.querySelectorAll('li.open .when .ph').length, 26)
  assert.equal(p.q('li.open .fold').getAttribute('aria-busy'), 'true')
  assert.equal(p.params().get('service'), serviceId(1))
  assert.equal(p.calls.length, 1)
  await p.calls[0].answer()
  assert.equal(p.q('li.open .ph'), null)
  assert.ok(p.d.querySelectorAll('li.open .days a').length > 5)
  assert.ok(p.d.querySelectorAll('li.open .times li').length > 0)
  assert.equal(p.q('li.open .fold').getAttribute('aria-busy'), null)
  assert.match(p.q('#said').textContent, /^Today.*\d/)
  assert.equal(p.q('li.open .when [role=status]'), null, 'said once')
  for (const a of p.d.querySelectorAll('[data-setlang]')) assert.ok(a.href.includes(serviceId(1)) && a.href.endsWith(`#s-${serviceId(1)}`))
  assert.equal(p.window.history.length, before, 'one Back still leaves the page')
  assert.deepEqual(p.errors, [])
})

test('tapping quickly through services: the last tap wins, whatever answers first', async () => {
  const p = await open()
  for (const n of [1, 2, 3]) p.row(n).click()
  await tick()
  assert.deepEqual(p.opened(), [serviceId(3)])
  assert.equal(p.calls.length, 3)
  await p.calls[2].answer()
  await p.calls[0].answer()
  await p.calls[1].fail()
  assert.deepEqual(p.opened(), [serviceId(3)])
  assert.equal(p.d.querySelectorAll('.when').length, 1)
  assert.ok(p.q('li.open .days a').href.includes(serviceId(3)))
  assert.equal(p.q('li.open .warn'), null)
  assert.equal(p.params().get('service'), serviceId(3))
})

test('another day changes only the times: the cells stay, the choice moves, a late answer is ignored', async () => {
  const p = await open()
  p.row(1).click()
  await p.calls[0].answer()
  const cells = [...p.d.querySelectorAll('li.open .days a')]
  cells[2].click()
  assert.ok(cells[2].classList.contains('cur') && !cells[0].classList.contains('cur'), 'marked before the answer')
  assert.equal(p.d.activeElement, cells[2])
  assert.ok(p.q('li.open .when > .stale[aria-hidden]'), 'the old times stay, faint and unread')
  await new Promise((r) => setTimeout(r, 550))
  assert.ok(p.q('li.open .shapes') && !p.q('li.open .stale'), 'shapes only when it is slow')
  cells[3].click()
  await p.calls[2].answer()
  await p.calls[1].answer()
  assert.ok(cells.every((c) => c.isConnected), 'the same cells')
  assert.ok(cells[3].classList.contains('cur'))
  assert.equal(cells[3].getAttribute('aria-current'), 'date')
  assert.equal(p.params().get('day'), new URL(cells[3].href).searchParams.get('day'))
  assert.equal(p.q('li.open .shapes'), null)
  // The day goes with the next service
  p.row(2).click()
  assert.equal(p.params().get('day'), new URL(cells[3].href).searchParams.get('day'))
})

test('closing and opening again within a minute asks for nothing', async () => {
  const p = await open()
  p.row(1).click()
  await p.calls[0].answer()
  p.row(1).click()
  await tick()
  assert.deepEqual(p.opened(), [])
  assert.equal(p.q('.when'), null)
  assert.equal(p.params().get('service'), null)
  assert.equal(p.row(1).getAttribute('aria-expanded'), 'false')
  p.row(1).click()
  await tick()
  assert.equal(p.calls.length, 1)
  assert.ok(p.d.querySelectorAll('li.open .times li').length > 0)
})

test('no network, or a refusal: said where the times would be, and Try again asks again', async () => {
  for (const how of ['fail', 'status']) {
    const p = await open()
    p.row(1).click()
    await p.calls[0][how](429)
    assert.match(p.q('li.open .warn').textContent, /The times didn.t load/)
    p.q('li.open a.next').click()
    await p.calls[1].answer()
    assert.ok(p.d.querySelectorAll('li.open .times li').length > 0, how)
    // A failed day keeps the two weeks, so another one can be tapped
    p.d.querySelectorAll('li.open .days a')[4].click()
    await p.calls[2].fail()
    assert.ok(p.d.querySelectorAll('li.open .days a').length > 5)
    assert.match(p.q('li.open .warn').textContent, /The times didn.t load/)
    p.q('li.open a.next').click()
    await p.calls[3].answer()
    assert.equal(p.q('li.open .warn'), null)
    assert.deepEqual(p.errors, [])
  }
})

test('a salon that is gone by the time of the tap: that page is loaded', async () => {
  const p = await open()
  p.row(1).click()
  await p.calls[0].answer([404, { code: 'SALON_NOT_FOUND' }])
  assert.match(p.errors.join(), /navigation/)
})

test('a shared link with a service arrives open and closes in place', async () => {
  const p = await open(`${PAGE}&service=${serviceId(2)}`)
  assert.deepEqual(p.opened(), [serviceId(2)])
  p.row(2).click()
  await tick()
  assert.equal(p.q('.when'), null)
  assert.equal(p.calls.length, 0)
})

test('the policy lets the page ask its own address, and without the script every row is still a link', async () => {
  const r = await visit(PAGE, { backend: contract() })
  assert.match(r.headers.get('Content-Security-Policy'), /connect-src 'self' https:\/\/photos\.clozest\.in;/)
  assert.match(r.headers.get('Content-Security-Policy'), /script-src 'self';/)
  assert.equal(r.html.match(/<a class="row" data-r href="\/salons\/[^"]*service=/g).length, 9)
})
