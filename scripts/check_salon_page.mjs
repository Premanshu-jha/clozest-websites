// The salon page's built files and copied code. Fails when a built file is stale, or when the code or words copied from
// the customer app differ from the app's main.   node scripts/check_salon_page.mjs <apni-dukan-customer checkout>
// (needs npm ci --prefix tests)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { words } from '../web-src/build-words.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const app = process.argv[2]
const errors = []
const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]))
const same = (a, b) => existsSync(a) && existsSync(b) && readFileSync(a).equals(readFileSync(b))

const out = mkdtempSync(join(tmpdir(), 'salon-page-'))
execFileSync(process.execPath, [join(root, 'web-src/build.mjs'), out], { stdio: 'inherit' })
for (const f of files(out)) {
  const path = relative(out, f)
  if (!same(f, join(root, path))) errors.push(`${path}: stale, run node web-src/build.mjs`)
}
rmSync(out, { recursive: true })

if (app && existsSync(join(app, 'src/cards'))) {
  const copies = files(join(root, 'web-src/cards')).map((f) => [f, join(app, 'src/cards', relative(join(root, 'web-src/cards'), f))])
  copies.push([join(root, 'web-src/serviceIcons.ts'), join(app, 'src/lib/serviceIcons.ts')])
  for (const [here, there] of copies) if (!same(here, there)) errors.push(`${relative(root, here)}: differs from the app's`)
  const built = readFileSync(join(root, 'customer/functions/_lib/words.js'), 'utf8')
  const expected = `// Built by web-src/build-words.mjs: don't edit here\nexport const WORDS = ${JSON.stringify(words(app), null, 1)}\n`
  if (built !== expected) errors.push('customer/functions/_lib/words.js: differs from the app\'s words, run node web-src/build-words.mjs')
} else {
  console.log("The app's main has no ready-made cards yet: copies not compared")
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('salon page: built files and copies are current')
