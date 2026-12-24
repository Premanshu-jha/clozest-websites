// Builds what the salon page needs from the copied app code. Pages has no build step, so the results are committed:
//   node web-src/build.mjs            (needs esbuild 0.25.11: npm ci --prefix tests)
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { build } = createRequire(join(root, 'tests/package.json'))('esbuild')
const out = process.argv[2] ?? root
const web = join(out, 'customer/web')
const lib = join(out, 'customer/functions/_lib')
rmSync(join(web, 'fonts'), { recursive: true, force: true })
mkdirSync(web, { recursive: true })
mkdirSync(lib, { recursive: true })

const fontUrl = {
  name: 'font-url',
  setup(b) {
    b.onResolve({ filter: /\?url$/ }, (a) => ({ path: join(a.resolveDir, a.path.replace(/\?url$/, '')) }))
    b.onResolve({ filter: /^react(\/jsx-runtime)?$/ }, () => ({ path: join(root, 'web-src/svg-jsx.js') }))
    b.onResolve({ filter: /^\.\.\/lib\/serviceIcons$/ }, () => ({ path: join(root, 'web-src/serviceIcons.ts') }))
  },
}
await build({
  absWorkingDir: root, entryPoints: ['web-src/card-entry.ts'], bundle: true, minify: true, format: 'esm', target: 'es2019',
  outfile: join(web, 'card.js'), jsx: 'automatic', plugins: [fontUrl], loader: { '.woff2': 'file', '.woff': 'file' },
  assetNames: 'fonts/[name]-[hash]', publicPath: '/web', legalComments: 'none', charset: 'utf8',
})
writeFileSync(join(web, 'fonts/LICENSE.txt'), readFileSync(join(root, 'web-src/cards/fonts/LICENSE.txt')))
await build({
  absWorkingDir: root, entryPoints: ['web-src/serviceIcons.ts'], bundle: true, minify: true, format: 'esm', target: 'es2022',
  outfile: join(lib, 'icons.js'), charset: 'utf8',
})
// The ready lines' words, as the app puts them together: for the words under a salon's own picture
await build({
  absWorkingDir: root, stdin: { contents: "export { lineText } from './cards/rules'", resolveDir: join(root, 'web-src'), loader: 'ts' }, bundle: true,
  minify: true, format: 'esm', target: 'es2022', outfile: join(lib, 'lines.js'), charset: 'utf8',
})
const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 8)
writeFileSync(join(lib, 'versions.js'), `// Built by web-src/build.mjs\nexport const V = { card: '${hash(join(web, 'card.js'))}', page: '${hash(join(root, 'customer/web/page.js'))}' }\n`)
