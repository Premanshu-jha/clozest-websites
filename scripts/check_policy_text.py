"""Checks that each site's privacy page carries the app's privacy policy word for word, in all six languages.

Usage: python scripts/check_policy_text.py <apni-dukan-customer checkout> <apni-dukan-partner checkout> [--fixes=<file>]

--fixes takes the same translator's list as build_policy.mjs: where an app still has a text's "old" wording, the page
must carry its "new" one.

For every key of the app's src/i18n/<lang>/privacy.json, each piece of its text between {placeholders} must appear
on the site's privacy.html (HTML tags removed, entities decoded; the whole page, all languages together, so a short
piece two languages share, like hi/mr "संपर्क", can't tell them apart). The date must be the app's
policiesUpdated (business.ts), written as the app writes it. Run it after changing a policy in an app: it fails
until the site says the same.

The contact pages are checked the same way against the apps' contact<Name> keys (customer legal.json, partner
about.json: what Contact.tsx shows, but for the APP_ONLY ones), with the page's heading translations (its "h1" entries) counted as page text,
and the phone must be BUSINESS.phone. The bare "contact" key is a menu label used elsewhere in the app, not on the page.
"""
import html, json, re, sys
from pathlib import Path

# Texts of the apps' Contact screens that the websites don't have: their contact pages have their own headings, and no
# chat to write to when signed in. contactTitle is the short title in the app's bar.
APP_ONLY = {"contactTitle", "contactUs", "contactCompany", "contactWebsite", "contactCare", "contactNoSignIn", "contactSignedIn"}
LANGS = ["en", "hi", "te", "ta", "kn", "mr"]
# How the apps print policiesUpdated (toLocaleDateString(`${lang}-IN-u-nu-latn`, day numeric, month long, year)).
MONTHS = {
    "en": "January February March April May June July August September October November December".split(),
    "hi": "जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split(),
    "te": "జనవరి ఫిబ్రవరి మార్చి ఏప్రిల్ మే జూన్ జులై ఆగస్టు సెప్టెంబర్ అక్టోబర్ నవంబర్ డిసెంబర్".split(),
    "ta": "ஜனவரி பிப்ரவரி மார்ச் ஏப்ரல் மே ஜூன் ஜூலை ஆகஸ்ட் செப்டம்பர் அக்டோபர் நவம்பர் டிசம்பர்".split(),
    "kn": "ಜನವರಿ ಫೆಬ್ರವರಿ ಮಾರ್ಚ್ ಏಪ್ರಿಲ್ ಮೇ ಜೂನ್ ಜುಲೈ ಆಗಸ್ಟ್ ಸೆಪ್ಟೆಂಬರ್ ಅಕ್ಟೋಬರ್ ನವೆಂಬರ್ ಡಿಸೆಂಬರ್".split(),
    "mr": "जानेवारी फेब्रुवारी मार्च एप्रिल मे जून जुलै ऑगस्ट सप्टेंबर ऑक्टोबर नोव्हेंबर डिसेंबर".split(),
}


def date_text(lang, iso):
    y, m, d = iso.split("-")
    month, d = MONTHS[lang][int(m) - 1], str(int(d))
    return {"en": f"{d} {month} {y}", "hi": f"{d} {month} {y}", "kn": f"{month} {d}, {y}"}.get(lang, f"{d} {month}, {y}")


def page_text(path):
    raw = Path(path).read_text(encoding="utf-8")
    raw = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw)))


def main(customer, partner, *options):
    errors = []
    fixes = {}
    for option in options:
        if not option.startswith("--fixes="):
            raise SystemExit(f"Unknown option {option}")
        for f in json.loads(Path(option[len("--fixes="):]).read_text(encoding="utf-8")):
            fixes[f"{f['repo']}/{f['file']}:{f['key']}"] = f
    for site, app in (("customer", customer), ("partner", partner)):
        text = page_text(f"{site}/privacy.html")
        business = Path(app, "src/lib/business.ts").read_text(encoding="utf-8")
        iso = re.search(r"policiesUpdated:\s*'(\d{4}-\d{2}-\d{2})'", business).group(1)
        for lang in LANGS:
            strings = json.loads(Path(app, f"src/i18n/{lang}/privacy.json").read_text(encoding="utf-8"))
            for key, value in strings.items():
                if not isinstance(value, str):
                    continue
                fix = fixes.get(f"apni-dukan-{site}/src/i18n/{lang}/privacy.json:{key}")
                if fix and value == fix["old"]:
                    value = fix["new"]
                for piece in re.split(r"\{[^}]+\}", value):
                    piece = re.sub(r"\s+", " ", piece).strip(" ,.:;")
                    if len(piece) >= 4 and piece not in text:
                        errors.append(f"{site}/privacy.html [{lang}] {key}: missing {piece[:70]!r}")
            if date_text(lang, iso) not in text:
                errors.append(f"{site}/privacy.html [{lang}]: no '{date_text(lang, iso)}' (the app's {iso})")
    for site, app, ns in (("customer", customer, "legal"), ("partner", partner, "about")):
        raw = Path(f"{site}/contact.html").read_text(encoding="utf-8")
        text = page_text(f"{site}/contact.html") + " " + " ".join(json.loads('"' + h + '"') for h in re.findall(r'"h1":\s*"((?:[^"\\]|\\.)*)"', raw))
        phone = re.search(r"phone:\s*'([^']+)'", Path(app, "src/lib/business.ts").read_text(encoding="utf-8")).group(1)
        if phone not in text:
            errors.append(f"{site}/contact.html: no '{phone}' (the app's BUSINESS.phone)")
        for lang in LANGS:
            strings = json.loads(Path(app, f"src/i18n/{lang}/{ns}.json").read_text(encoding="utf-8"))
            for key, value in strings.items():
                if not (isinstance(value, str) and re.match(r"contact[A-Z]", key)) or key in APP_ONLY:
                    continue
                for piece in re.split(r"\{[^}]+\}", value):
                    piece = re.sub(r"\s+", " ", piece).strip(" ,.:;")
                    if len(piece) >= 4 and piece not in text:
                        errors.append(f"{site}/contact.html [{lang}] {key}: missing {piece[:70]!r}")
    if errors:
        print("\n".join(errors))
        return 1
    print("Both privacy pages carry the apps' privacy policy, and both contact pages the apps' contact texts, word for word, in all six languages.")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
