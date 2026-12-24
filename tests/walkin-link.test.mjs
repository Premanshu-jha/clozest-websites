// The home page's first script: clozest.in/?from=<a salon's link code> goes to that salon's page, /s/<code>. Old
// messages carry the shop's number (digits) and stay on the home page, which gives it to Google Play.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import vm from 'node:vm'

const home = await readFile(new URL('../customer/index.html', import.meta.url), 'utf8')
const script = /<script data-cfasync="false" id="walkin-link">([\s\S]*?)<\/script>/.exec(home)?.[1]

/** Where the visitor is sent, or null: the home page stays. */
function goes(search, saved, storage) {
  let to = null
  const context = {
    URLSearchParams, String,
    location: { search, replace: (u) => (to = u) },
    localStorage: storage ?? { getItem: () => saved ?? null },
    document: { documentElement: { style: {} } },
  }
  vm.runInNewContext(script, context)
  return to
}

test('it runs before anything is drawn or fetched', () => {
  assert.ok(script)
  assert.ok(home.indexOf('id="walkin-link"') < home.search(/<link |<style|<body/))
})

test('a link code opens the salon page', () => {
  assert.equal(goes('?from=87v5vig'), '/s/87v5vig')
  assert.equal(goes('?from=87V5VIG'), '/s/87v5vig')
})

test('the language stays: the link’s own, else the one chosen before, else the salon page reads the phone’s', () => {
  assert.equal(goes('?from=87v5vig&lang=te', 'hi'), '/s/87v5vig?lang=te')
  assert.equal(goes('?from=87v5vig', 'ta'), '/s/87v5vig?lang=ta')
  assert.equal(goes('?from=87v5vig', 'xx'), '/s/87v5vig')
  assert.equal(goes('?from=87v5vig', null, { getItem: () => { throw new Error('blocked') } }), '/s/87v5vig')
})

test('other parameters go along', () => {
  assert.equal(goes('?utm_source=wa&from=87v5vig&day=2026-12-28'), '/s/87v5vig?utm_source=wa&day=2026-12-28')
})

test('digits, junk, an address, too long, too short and look-alike letters stay on the home page', () => {
  for (const from of ['1001', '1002', '2345678', '123456789012', 'abc', '87v5vigg', '87v5vi', 'x'.repeat(5000),
    'https://evil.example', '//evil.example', '%2F%2Fevil.example', '../salons', '87v5vig/..', '87v5v0g', '87v5v1g', '87v5vlg', '87v5vog', '87v5vig%20', '']) {
    assert.equal(goes(`?from=${from}`), null, from.slice(0, 40))
  }
  assert.equal(goes(''), null)
  assert.equal(goes('?lang=te'), null)
})

test('whatever is sent, it only ever goes to our own /s/ path', () => {
  const to = goes('?from=87v5vig&next=https://evil.example&from=//evil.example')
  assert.match(to, /^\/s\/87v5vig(\?|$)/)
  assert.equal(new URL(to, 'https://clozest.in').origin, 'https://clozest.in')
})
