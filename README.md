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

- **Every PR and push:** `scripts/check_sites.py` fails the build on a link to a file the site doesn't have (after
  Pages' rules and `_redirects`), an invalid `assetlinks.json` or one without the test APK key's fingerprint, or a
  `_redirects` line Pages wouldn't accept.
- **A PR:** both sites are deployed as a preview named after the branch (`<branch>.clozest.pages.dev`,
  `<branch>.clozest-partner.pages.dev`). Nothing live changes.
- **A merge to main:** both live sites are deployed.
- Deploying needs the `CLOUDFLARE_API_TOKEN` secret: a Cloudflare API token with only **Account › Cloudflare
  Pages › Edit** on this account. Without it, the checks still run and the deploy is skipped with a notice.
- **Undo a deploy:** Cloudflare dashboard › Workers & Pages › the project › Deployments › an earlier one › Rollback.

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
- **`/icon-512.png` (partner):** the partner app's own icon (`public/icon-512.png`, same bytes); Razorpay's checkout
  shows it as the logo (`SUBSCRIPTIONS_LOGO_URL` in the backend).
