// The salon page's words: the apps' own where the app says the same thing (read from its src/i18n, never retyped),
// the rest from web-words.json.   node web-src/build-words.mjs <apni-dukan-customer checkout>
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const LANGS = ['en', 'hi', 'te', 'ta', 'kn', 'mr']
export const APP_KEYS = [
  'misc.midnight', 'misc.clockAm', 'misc.clockPm', 'misc.dayTimes', 'misc.shortDate', 'misc.durationMin', 'misc.durationHours', 'misc.durationHoursMin',
  'misc.priceFrom', 'misc.opensAt', 'misc.closedNow', 'misc.closedToday', 'misc.ratingNew', 'look.openTill', 'look.photoOf',
  ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => `misc.month${m}`),
  'salon.priceOn', 'salon.wasNow', 'salon.lowest30', 'salon.lowestBefore', 'salon.services', 'salon.linkClosed', 'salon.pausedUntil',
  'salon.regGst', 'salon.regUdyam', 'salon.regCompany', 'salon.regTrade', 'salon.regShop', 'salon.regNone', 'salon.regNotTold',
  'bookings.getDirections', 'saved.goneTitle', 'places.findSalonsNearYou', 'common.retry',
  'kind.mens', 'kind.beauty', 'kind.unisex', 'kind.spa',
  'salon.noServices', 'salon.openingHours', 'salon.closed', 'salon.morning', 'salon.afternoon', 'salon.evening', 'misc.dayToday', 'look.branchOf',
  ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `misc.weekday${d}`),
  'ratings.tagOnTime', 'ratings.tagClean', 'ratings.tagFriendly', 'ratings.tagSkilled', 'ratings.tagGoodValue',
  'level.local', 'level.premium', 'level.city', 'level.big',
  ...['haircut', 'beardTrim', 'haircutAndBeard', 'cleanShave', 'kidsHaircut', 'womensHaircut', 'hairWash', 'headMassage', 'hairColour', 'beardColour', 'hairSpa', 'hairStraightening', 'facial', 'faceCleanup', 'threading', 'waxing', 'manicure', 'pedicure', 'makeUp', 'bridalMakeUp', 'mehendi', 'sareeDraping'].map((k) => `service.${k}`),
]
// The card's own two lines, as the app has them
const { CARD_WORDS } = await import('./cards/words.ts')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export function appWords(app, lang, key) {
  const [file, name] = key.split('.')
  return JSON.parse(readFileSync(join(app, 'src/i18n', lang, `${file}.json`), 'utf8'))[name]
}
export function words(app) {
  const own = JSON.parse(readFileSync(join(root, 'web-src/web-words.json'), 'utf8'))
  return Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries([
    ...APP_KEYS.map((k) => {
      const v = appWords(app, l, k)
      if (typeof v !== 'string') throw new Error(`${l} ${k}: not in the app`)
      return [k, v]
    }),
    ['card.before', CARD_WORDS[l].before],
    ['card.ai', CARD_WORDS[l].ai],
    ...Object.entries(own[l]),
  ])]))
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(root, 'customer/functions/_lib/words.js'), `// Built by web-src/build-words.mjs: don't edit here\nexport const WORDS = ${JSON.stringify(words(process.argv[2]), null, 1)}\n`)
}
