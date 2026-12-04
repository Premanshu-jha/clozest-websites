# Scenarios

| # | Who / where | What happens | What they see | Proof | Verdict |
|---|---|---|---|---|---|
| W1 | Customer with the app, taps `https://clozest.in/salons/<id>` in WhatsApp | Android checks `clozest.in/.well-known/assetlinks.json` (at install): `com.clozest.customer` + the APK's key | The Clozest app opens on that salon | `check_sites.py` (file, package, fingerprint); live check after deploy; on a phone with the new test APK | OK-untested on a phone |
| W2 | Customer without the app, taps or scans a salon link | `/salons/*` → the 404 page's content, status 200 | "Open this in the Clozest app…", Go to the home page, WhatsApp us (the app's words and message, in the page's language), "coming soon on Google Play" | `_redirects`; live check of status and body after deploy | OK-untested |
| W3 | Owner with Clozest Partner, taps a `partner.clozest.in` link | assetlinks.json for `com.clozest.partner` | The partner app opens | as W1 | OK-untested on a phone |
| W4 | Salon pays in the partner app (later, Play billing) | Razorpay checkout loads its logo from `partner.clozest.in/icon-512.png` | The Clozest Partner icon, not a broken image | file exists, same bytes as the app's; live check | OK-untested |
| W5 | Someone opens an old `/about` link (both sites) | 301 to `/` | The home page (About content) | `_redirects`; live check | OK-untested |
| W6 | Reader opens Privacy on either site, any of the 6 languages | — | "Last updated: 4 December 2026" (localised), the Cloudflare network-protection line, "data processed outside India" line: word for word the apps' `privacy.json` | `check_policy_text.py` in CI against both apps' main (fails on the 3 Dec page, passes on this one) | OK-tested |
| W7 | A test APK signed with another key (cache key, fork/Dependabot PR build) | assetlinks.json doesn't list it | Links open the website, not the app | — | N/A-v1 (documented in the app READMEs) |
| W8 | Apps go on Google Play | Play re-signs with its own key | Links open the website until Play's fingerprint is added | README "assetlinks.json" | GAP (owner: at Play setup) |
| W9 | A PR edits `sites.yml` or the pages | Only a preview deploys (Cloudflare's preview branch); live changes only after merge, and main takes only PRs whose checks passed | — | Pages Git integration; branch protection on main | OK-untested |
| W10 | Someone gets hold of a deploy token | There is none: Cloudflare's GitHub app deploys; the Pages API is never called from CI | — | `sites.yml` has no secrets | OK |
| W11 | A page links to a missing file (either site), a `_redirects` target is missing, a rule hides assetlinks.json, or assetlinks.json is wrong | CI fails | — | `check_sites.py`; each case proved locally | OK-tested |
| W12 | Many people open a salon link at once | Static files from Cloudflare's edge; no backend call | — | Pages (static) | OK |
| W13 | Customer without the app, the salon link page, wants to act | — | "WhatsApp us" opens WhatsApp with the app's "Hi Clozest, I need help." in their language | `customer/404.html` (from the customer app's `help.json`) | OK-untested |
| W14 | Owner's share text and poster promise "book your time" | Customers without the app can't book until the app is on Play | — | partner app `share.json` | INCONVENIENCE (owner's decision: change the wording until Play) |
| W15 | First-time visitor reading Hindi/Telugu | The page opens in English unless a language was chosen before on this site | Language menu at the top | `404.html` (no browser-language detection) | INCONVENIENCE (later) |
