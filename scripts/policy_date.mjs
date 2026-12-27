// The policy date of both websites is in one place: scripts/policy-date.txt.
//
//   node scripts/policy_date.mjs              writes that date on every policy page
//   node scripts/policy_date.mjs 2027-01-15   saves the new date, then writes it everywhere
//
// Every date on a page is <time datetime="YYYY-MM-DD">as the apps write it</time>, so nothing else is touched.
// A date that must never move (the salon Terms' "approved before", the salon app's numberRuleSince) is written as
// <time data-fixed datetime="..."> by build_policy.mjs, and is left alone here.
import { readFileSync, writeFileSync, readdirSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const saved = new URL('scripts/policy-date.txt', root)

export const policyDate = () => readFileSync(saved, 'utf8').trim()

/** The <time> element for a date, written as the apps' policyDate() writes it in that language. */
export function timeTag(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number)
  const text = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(`${lang}-IN-u-nu-latn`, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  return `<time datetime="${iso}">${text}</time>`
}

/** A date inside a text that is not the policy's own date: it stays when the policies get a new one. */
export const fixedTimeTag = (iso, lang) => timeTag(iso, lang).replace('<time ', '<time data-fixed ')

function stamp(iso) {
  for (const site of ['customer', 'partner']) {
    for (const name of readdirSync(new URL(`${site}/`, root)).filter((n) => n.endsWith('.html'))) {
      const file = new URL(`${site}/${name}`, root)
      const page = readFileSync(file, 'utf8')
      let lang = 'en'
      let count = 0
      const next = page.replace(/data-l="(\w\w)"|<div lang="(en)">|<time datetime="\d{4}-\d\d-\d\d">[^<]*<\/time>/g, (found, block, english) => {
        // A text that stays in English in another language's block has English dates
        if (block || english) {
          lang = block ?? english
          return found
        }
        count++
        return timeTag(iso, lang)
      })
      if (next !== page) writeFileSync(file, next)
      if (count) console.log(`${site}/${name}: ${count} dates`)
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const iso = process.argv[2] ?? policyDate()
  if (!/^\d{4}-\d\d-\d\d$/.test(iso) || new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) !== iso) {
    console.error('Give the date as YYYY-MM-DD')
    process.exit(1)
  }
  writeFileSync(saved, iso + '\n')
  stamp(iso)
}
