"""Checks that each site's privacy page carries the app's privacy policy word for word, in all six languages.

Usage: python scripts/check_policy_text.py <apni-dukan-customer checkout> <apni-dukan-partner checkout>

For every key of the app's src/i18n/<lang>/privacy.json, each piece of its text between {placeholders} must appear
on the site's privacy.html (HTML tags removed, entities decoded; the whole page, all languages together, so a short
piece two languages share, like hi/mr "संपर्क", can't tell them apart). The date must be the app's
policiesUpdated (business.ts), written as the app writes it. Run it after changing a policy in an app: it fails
until the site says the same.

The contact pages are checked the same way against the apps' contact<Name> keys (customer legal.json, partner
about.json: what Contact.tsx shows), with the page's heading translations (its "h1" entries) counted as page text,
and the phone must be BUSINESS.phone. The bare "contact" key is a menu label used elsewhere in the app, not on the page.
"""
import html, json, re, sys
from pathlib import Path

LANGS = ["en", "hi", "te", "ta", "kn", "mr"]
# How the apps print policiesUpdated (toLocaleDateString(`${lang}-IN-u-nu-latn`, day numeric, month long, year)).
MONTHS = {"en": "December", "hi": "दिसंबर", "te": "డిసెంబర్", "ta": "டிசம்பர்", "kn": "ಡಿಸೆಂಬರ್", "mr": "डिसेंबर"}


def date_text(lang, iso):
    y, m, d = iso.split("-")
    if m != "12":
        raise SystemExit(f"policiesUpdated {iso}: add the month's names to MONTHS first")
    d = str(int(d))
    return {"en": f"{d} {MONTHS[lang]} {y}", "hi": f"{d} {MONTHS[lang]} {y}", "kn": f"{MONTHS[lang]} {d}, {y}"}.get(
        lang, f"{d} {MONTHS[lang]}, {y}")


def page_text(path):
    raw = Path(path).read_text(encoding="utf-8")
    raw = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw)))


def main(customer, partner):
    errors = []
    for site, app in (("customer", customer), ("partner", partner)):
        text = page_text(f"{site}/privacy.html")
        business = Path(app, "src/lib/business.ts").read_text(encoding="utf-8")
        iso = re.search(r"policiesUpdated:\s*'(\d{4}-\d{2}-\d{2})'", business).group(1)
        for lang in LANGS:
            strings = json.loads(Path(app, f"src/i18n/{lang}/privacy.json").read_text(encoding="utf-8"))
            for key, value in strings.items():
                if not isinstance(value, str):
                    continue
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
                if not (isinstance(value, str) and re.match(r"contact[A-Z]", key)):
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
    sys.exit(main(*sys.argv[1:3]))
