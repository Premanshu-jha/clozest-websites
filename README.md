# clozest-websites

The two static websites, served by Cloudflare Pages:

| Folder | Site | Pages project |
|---|---|---|
| `customer/` | https://clozest.in (and www) | `clozest` |
| `partner/` | https://partner.clozest.in (and partner-app.clozest.in) | `clozest-partner` |

Plain HTML, CSS and fonts: no build step. Each page carries all six languages (en, hi, te, ta, kn, mr) and a
language picker. The words come from the apps (`src/i18n/*/*.json` in apni-dukan-customer and apni-dukan-partner):
change a policy in the app first, then here, word for word.

## History

- **3 Dec 2026:** both sites uploaded to Pages by hand (no repo).
- **4 Dec 2026:** imported into this repo exactly as served (`docs/import_live.py`; `docs/import-report.json` has
  every file's SHA-256 and the headers Pages sent). Fonts are Fontsource 5.3.0, byte for byte.

## Checks and deploys (`.github/workflows/sites.yml`)

- **Every PR and push:** `scripts/check_sites.py` fails on a link (href, src, srcset, CSS url()) that either site
  wouldn't answer with a file, a `_redirects` line Pages wouldn't accept or whose target has no file, and an
  `assetlinks.json` that is invalid, lacks the test APK key's fingerprint, or that a `_redirects` rule would hide.
  `scripts/check_content.py` fails if any page of either site loses or gains a text, translation, alt/aria or meta
  text, link target, picture (alt, sources, srcset and sizes as one unit), image URL or CSS rule that hides things, or if
  the opening story's slides or captions change order, compared with `scripts/content-baseline.json` (`--update` only
  when a change is meant, and say in the PR what changed).
  `scripts/check_policy_text.py` fails unless each privacy page carries the app's `privacy.json` (main) word for word
  in all six languages, with the app's date.
- **Deploys: Cloudflare pulls this repo** (Pages' Git integration, Cloudflare's GitHub app): a merge to `main` deploys
  `customer/` to the `clozest` project and `partner/` to `clozest-partner`; any other branch gets a preview at
  `<branch>.clozest.pages.dev` (slashes and other characters become hyphens). No API token exists anywhere, so none
  can leak. `main` takes only a PR whose `check` passed on the latest `main`; nobody can bypass it, admins included,
  and force-pushes and deleting `main` are blocked (branch protection).
- **Undo a deploy:** Cloudflare dashboard › Workers & Pages › the project › Deployments › an earlier one › Rollback.
- **What two checks leave out, and why (don't widen either by habit; a new difference is first a question to Pooja):**
  - `APP_ONLY` in `scripts/check_policy_text.py`: seven texts of the customer app's new Contact screen (its short bar
    title, company, website, customer care, two lines about signing in) that the websites' own contact pages don't have.
  - `misc.opensAt` is gone from `web-src/build-words.mjs`: the app deleted the text, and the salon page never used it (it
    says `opensToday`, its own words).
- **After changing a policy in an app:** update the site's page to the same words (the check names what differs).
- **Release day** (both apps merged into `main`, their `policiesUpdated` = the day; `C`, `P` = those checkouts):\
  `npm ci --prefix tests`, then `node scripts/policy_date.mjs YYYY-MM-DD` (never moves "approved before": that is the salon app's `numberRuleSince`)\
  `node scripts/build_policy.mjs C P` (no `--fixes`: it stops on the old list), then read `git diff`\
  `python3 scripts/check_content.py --update && python3 scripts/check_sites.py`\
  `node scripts/build_policy.mjs C P --check && python3 scripts/check_policy_text.py C P`

## The salon page (a shared salon link)

`clozest.in/salons/<id>` and `clozest.in/s/<code>` are made by a Pages Function (`customer/functions`): the salon's
name, all approved photos and card, services with every free time of a day for the one tapped, address, hours and
what customers praise. It works without JavaScript. For anything that goes wrong it serves the general page
(`404.html`).

- **A limit per visitor, set on the `clozest.in` zone at go-live** (Security rules, rate limiting; the free plan has one
  rule and none is set yet): when the URI path starts with `/s/` or `/salons/`, more than 50 requests in 10 seconds from
  one IP address are blocked for 10 seconds. The page answers only on `clozest.in`; other addresses redirect there.
- **Settings on the `clozest` Pages project, Production only (never Preview):** `SALON_WEB_PAGE_SECRET` (encrypted, the same value as the backend's;
  without it the page is off), `EDGE_SECRET` (encrypted), and `SALON_WEB_PAGE_PLAY_LISTED` = `true` once the app is on
  Google Play (until then no Play link is shown). The backend can switch the page off too.
- **Not drawn yet: the number customers can call, the work photos and what the salon says of itself** (the server's
  `profile`). So "This website" on both privacy pages doesn't name them. The deployment that draws them also brings back,
  in all six languages, the second sentence of "This website" from commit `3b433d8` (the language check of hi, te, ta, kn
  and mr comes first). Until then, tell no owner that these are on clozest.in.
- **Built files are committed** (Pages has no build step). After a change under `web-src`, or to `customer/web/page.js`:
  `npm ci --prefix tests`, `node web-src/build-words.mjs <customer app checkout>`, `node web-src/build.mjs`.
  `web-src/SOURCE.md` says what is copied from the customer app.
- **Tests:** `npm test --prefix tests` (a fake backend; nothing leaves the computer).

## Design (booking redesign, Dec 2026)

Both home pages are laid out like booking products (Fresha, Booksy, Urban Company, BookMyShow; header after
vidyavriti.com): a booking panel after the story, a checkout-style stepper, venue-style cards, a price card (partner) and
a ticket at the end. The styles are one block per page between `/* ==== booking redesign (Dec 2026)` and
`/* ==== end booking redesign (all) ==== */`. Orange is only the Download button and the booking word in a headline
(`<em class="bw">`, set per language by the small `bk-redesign` script); the header's Download turns orange only while no
other Download is on screen. The drawn app screens keep the apps' own colours.

## What each site has beyond its pages

- **`/.well-known/assetlinks.json`** (both): lets Android open `clozest.in` links in the Clozest app and
  `partner.clozest.in` links in Clozest Partner (both apps claim their whole site in AndroidManifest). It lists the
  test APK's key (the `ANDROID_DEBUG_KEYSTORE_BASE64` secret in both app repos, fingerprint
  `E1:A2:BD:B4:…:68:1B:EE:E5`). Add the upload key's and Google Play's signing key's fingerprints when the apps go on
  Play (Play Console › App integrity): one more line each, no app update needed.
- **`/salons/*` (customer):** the link a salon shares and its poster's QR (`salonLink()` in the partner app). Pages
  answers with the 404 page's words ("Open this in the Clozest app…") but status 200 (`customer/_redirects`), so a
  printed poster never lands on an error. With the app installed, Android opens the app instead.
- **`/about` (both):** the apps' old first page; sends to the home page, which carries the About content.
- **`/icon-512.png` (partner):** the app icon, made from the brand's `icon.svg` with
  `rsvg-convert -w 512 -h 512`; Razorpay's checkout shows it as the logo (`SUBSCRIPTIONS_LOGO_URL` in the backend).
- **`/icon.svg` and `/brand/logo-on-dark.svg` (both):** the favicon (the brand's `icon.svg`, through svgo) and the
  header and footer logo (the apps' optimised, viewBox-cropped `public/brand/logo-on-dark.svg`).
