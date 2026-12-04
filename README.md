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
