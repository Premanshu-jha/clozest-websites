// Writes the apps' own policy texts into both websites, in all six languages, so nothing is retyped:
// privacy and terms on both sites, refunds and delivery on the partner site. The app's React pages are run with a
// small stand-in that makes plain HTML; only the text between <article> and </article> is replaced.
// The "This website" part of each privacy page, and the delete-account pages, are the websites' own words.
//
//   node scripts/build_policy.mjs <apni-dukan-customer checkout> <apni-dukan-partner checkout> [--check] [--fixes=<file>]
//
// --fixes takes a translator's list of {repo, file, key, old, new} for wording the apps don't have yet: a text that
// still reads "old" is written as "new", one that already reads "new" is left, and anything else stops the script.
// Needs `npm ci --prefix tests` once (esbuild). --check changes nothing and fails if a page differs from the apps.
// The date comes from scripts/policy-date.txt (see policy_date.mjs), not from the apps. The one exception is the day in
// the salon Terms' "approved before" sentence: the salon app's BUSINESS.numberRuleSince, marked so that it never moves.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fixedTimeTag, policyDate, timeTag } from './policy_date.mjs'

const esbuild = createRequire(new URL('../tests/package.json', import.meta.url))('esbuild')
const root = new URL('../', import.meta.url)
const LANGS = ['en', 'hi', 'te', 'ta', 'kn', 'mr']
const PAGES = {
  customer: { privacy: 'Privacy', terms: 'Terms' },
  partner: { privacy: 'Privacy', terms: 'Terms', refunds: 'Refunds', delivery: 'Delivery' },
}

const args = process.argv.slice(2)
const check = args.includes('--check')
const [customerApp, partnerApp] = args.filter((a) => !a.startsWith('--'))
const fixes = new Map()
for (const arg of args.filter((a) => a.startsWith('--fixes='))) {
  for (const f of JSON.parse(readFileSync(arg.slice('--fixes='.length), 'utf8'))) fixes.set(`${f.repo}/${f.file}:${f.key}`, f)
}
const applied = new Set()
const moved = new Set()
if (!partnerApp) {
  console.error('Usage: node scripts/build_policy.mjs <customer checkout> <partner checkout> [--check]')
  process.exit(2)
}

// HTML made by the stand-in is marked, so that text is escaped once and HTML never
class Html { constructor(s) { this.s = s } }
const text = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const out = (node) => {
  if (node == null || node === false || node === true) return ''
  if (Array.isArray(node)) return node.map(out).join('')
  return node instanceof Html ? node.s : text(node)
}
const Fragment = ({ children }) => new Html(out(children))
function h(type, props, ...children) {
  const p = { ...props, children }
  if (typeof type === 'function') return type(p)
  const attrs = ['id', 'lang', 'href'].filter((k) => p[k]).map((k) => ` ${k}="${p[k]}"`).join('')
  return new Html(`<${type}${attrs}>${out(children)}</${type}>`)
}

function run(app, file, modules) {
  const { code } = esbuild.transformSync(readFileSync(join(app, file), 'utf8'), {
    loader: file.endsWith('x') ? 'tsx' : 'ts', format: 'cjs', jsxFactory: 'h', jsxFragment: 'Fragment',
  })
  const module = { exports: {} }
  const require = (name) => {
    if (!(name in modules)) throw new Error(`${file} imports ${name}: teach build_policy.mjs about it`)
    return modules[name]
  }
  new Function('require', 'module', 'exports', 'h', 'Fragment', code)(require, module, module.exports, h, Fragment)
  return module.exports
}

// Where each app keeps the two texts its LegalPage adds
const FRAME = {
  customer: { date: 'legal.lastUpdated', english: 'legal.englishApplies' },
  partner: { date: 'misc.legalUpdated', english: 'about.englishApplies' },
}

function article(site, app, name, lang) {
  const words = {}
  const t = (key, vars = {}) => {
    const [area, k] = key.split('.')
    words[area] ??= JSON.parse(readFileSync(join(app, `src/i18n/${lang}/${area}.json`), 'utf8'))
    let value = words[area][k]
    const id = `apni-dukan-${site}/src/i18n/${lang}/${area}.json:${k}`
    const fix = fixes.get(id)
    if (fix) {
      if (value === fix.old) applied.add(id)
      else if (value !== fix.new) moved.add(id)
      if (value === fix.old) value = fix.new
    }
    if (typeof value !== 'string') throw new Error(`${app}: no ${lang} text for ${key}`)
    return value.replace(/\{(\w+)\}/g, (_, v) => {
      if (vars[v] == null) throw new Error(`${key}: no value for {${v}}`)
      return vars[v]
    })
  }
  const email = readFileSync(join(app, 'src/lib/config.ts'), 'utf8').match(/SUPPORT_EMAIL\b[^'\n]*'([^'\n]+@[^'\n]+)'/)[1]
  const business = run(app, 'src/lib/business.ts', { './config': { SUPPORT_EMAIL: email } })
  // numberRuleSince is often the same day as the policies', so it can't be told apart by its value: it is wrapped
  const since = business.BUSINESS.numberRuleSince
  const forPage = since ? { ...business, BUSINESS: { ...business.BUSINESS, numberRuleSince: { since } } } : business
  // A date inside a text is a <time> too: numberRuleSince as the app has it, any other the policy's own date
  const textDate = (iso, l) => {
    if (typeof iso === 'object') return new Html(fixedTimeTag(iso.since, l))
    if (site === 'partner' && name === 'Terms') {
      throw new Error(`${app}: a date inside the salon Terms isn't BUSINESS.numberRuleSince, so it would move`)
    }
    return new Html(timeTag(policyDate(), l))
  }

  // The app's LegalPage and Section, as the websites lay them out
  const LegalPage = ({ updated, englishOnly, children }) => {
    const english = englishOnly && lang !== 'en'
    const date = updated
      ? new Html(`<p>${text(t(FRAME[site].date, { date: '\u0000' })).replace('\u0000', timeTag(policyDate(), lang))}</p>`)
      : null
    return new Html(
      (english ? `<p>${text(t(FRAME[site].english))}</p>` : '') + out(date) +
      (english ? `<div lang="en">${out(children)}</div>` : out(children)) +
      `<p${lang === 'en' ? '' : ' lang="en"'}>${text(business.OPERATED_BY)}</p>`,
    )
  }
  const Section = ({ id, title, children }) =>
    new Html(`<section${id ? ` class="${id}" id="${id}"` : ''}><h2>${text(title)}</h2><div>${out(children)}</div></section>`)

  const page = run(app, `src/features/legal/${name}.tsx`, {
    react: { useEffect: () => {} },
    'react-router': {
      Link: ({ to, children }) => h('a', { href: to }, ...children),
      useLocation: () => ({ hash: '' }),
    },
    './LegalPage': { LegalPage, Section, policyDate: textDate },
    '../../i18n': { useT: () => t },
    '../../lib/business': forPage,
  })
  return out(page[name]())
}

const different = []
const pending = []
for (const [site, pages] of Object.entries(PAGES)) {
  const app = site === 'customer' ? customerApp : partnerApp
  for (const [file, component] of Object.entries(pages)) {
    const path = new URL(`${site}/${file}.html`, root)
    const before = readFileSync(path, 'utf8')
    let page = before
    for (const lang of LANGS) {
      const block = page.indexOf(`<div class="pol" data-l="${lang}"`)
      const start = page.indexOf('<article>', block) + '<article>'.length
      const end = page.indexOf('</article>', start)
      if (block < 0 || end < 0) throw new Error(`${site}/${file}.html: no ${lang} article`)
      page = page.slice(0, start) + article(site, app, component, lang) + page.slice(end)
    }
    if (page === before) continue
    different.push(`${site}/${file}.html`)
    if (!check) pending.push([path, page])
  }
}

if (moved.size) {
  console.error(`The app's text is neither the list's old nor its new, so look at it:\n${[...moved].join('\n')}`)
  process.exit(1)
}
for (const [path, page] of pending) writeFileSync(path, page)
if (fixes.size) console.log(`From the list, ahead of the apps: ${applied.size} texts`)
if (check && different.length) {
  console.error(`Differs from the apps: ${different.join(', ')}`)
  process.exit(1)
}
console.log(different.length ? `Written: ${different.join(', ')}` : 'All policy pages match the apps.')
