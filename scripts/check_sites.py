"""Checks both sites before anything is deployed. Fails the build on:

- a link or file reference in a page (href, src, srcset, CSS url()) that Pages wouldn't answer with a file, on this
  site or on the other one (after Pages' rules: "/x" is x.html, "/" is index.html, and the _redirects rules);
- a _redirects line Pages wouldn't accept, or one whose target (same site) has no file;
- an assetlinks.json that isn't valid, names the wrong app, lacks the test APK key's fingerprint, or that a
  _redirects rule would hide (Pages applies _redirects before files, and Android refuses a redirected file);
- a page whose HTML the parser can't read through;
- a page with the old support number (93812 51613) or any phone number other than the support line +91 63016 47629
  (tel: and wa.me links, +91 numbers and bare 10-digit mobile numbers; the partner app's sample customer number
  "90000 12345" in its drawn screens is allowed).
"""
import html.parser, json, re, sys, urllib.parse
from pathlib import Path

SITES = {"customer": "com.clozest.customer", "partner": "com.clozest.partner"}
HOSTS = {"customer": ("clozest.in", "www.clozest.in"), "partner": ("partner.clozest.in", "partner-app.clozest.in")}
# The test APK's debug key (ANDROID_DEBUG_KEYSTORE_BASE64 in both app repos); their CI prints the same fingerprint.
DEBUG_FINGERPRINT = "E1:A2:BD:B4:23:36:87:43:FD:93:F8:2F:B0:BC:C9:38:E2:5C:71:11:14:DB:85:68:DF:71:3F:B5:68:1B:EE:E5"
ASSETLINKS = "/.well-known/assetlinks.json"
REF = re.compile(r'(?:href|src)=["\']([^"\']+)["\']|url\(\s*["\']?([^)"\']+)["\']?\s*\)|srcset=["\']([^"\']+)["\']')
SKIP = ("#", "%23", "mailto:", "tel:", "data:", "javascript:")  # "%23x" is url(#x) inside an inline (data:) SVG
# The support line (calls and WhatsApp); every phone number a page shows or links to must be this one.
SUPPORT = "916301647629"
OLD_SUPPORT = re.compile(r"93812|9381251613")
SAMPLE_NUMBERS = {"9000012345"}  # the partner app's own example customer number, shown inside its drawn screens
PHONE = re.compile(r"(?<![\w+])(?:\+?91[\s\u00a0-]?)?[6-9]\d{4}[\s\u00a0-]?\d{5}(?!\d)")
TEL_WA = re.compile(r"tel:([^\"'<>\s]*)|wa\.me/(\d[^?\"'<>\s]*)")
errors = []


def read_redirects(site):
    rules = []
    f = Path(site) / "_redirects"
    if not f.exists():
        return rules
    for n, line in enumerate(f.read_text().splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) != 3 or not parts[0].startswith("/") or parts[2] not in ("200", "301", "302", "307", "308"):
            errors.append(f"{site}/_redirects:{n}: expected '/from /to status', got {line!r}")
            continue
        rules.append((n, *parts))
    return rules


def has_file(site, path):
    """Whether Pages has a file for this path, ignoring _redirects."""
    root, rel = Path(site), urllib.parse.unquote(path).lstrip("/")
    if path.endswith("/"):
        return (root / rel / "index.html").is_file()
    return any(p.is_file() for p in (root / rel, root / (rel + ".html"), root / rel / "index.html"))


def matching_rule(path, rules):
    for rule in rules:
        if re.match("^" + re.escape(rule[1]).replace(r"\*", ".*") + "$", path):
            return rule
    return None


def served(site, path, rules):
    """Whether Pages answers this path with a file (rules first, as Pages does)."""
    rule = matching_rule(urllib.parse.unquote(path), rules)
    if rule:
        n, src, dst, status = rule
        return dst.startswith("http") or has_file(site, dst)
    return has_file(site, path)


def check_ref(site, page, base, ref, rules_by_site):
    if not ref or ref.startswith(SKIP):
        return
    u = urllib.parse.urlsplit(urllib.parse.urljoin("https://" + HOSTS[site][0] + base, ref))
    target = next((s for s, hosts in HOSTS.items() if u.netloc in hosts), None)
    if u.scheme not in ("http", "https") or target is None:
        return  # not one of our two sites
    if not served(target, u.path or "/", rules_by_site[target]):
        errors.append(f"{page}: '{ref}' has no file on {HOSTS[target][0]}")


def check_rules(site, rules):
    for n, src, dst, status in rules:
        if dst.startswith(("http://", "https://")):
            continue
        if not has_file(site, dst):
            errors.append(f"{site}/_redirects:{n}: target '{dst}' has no file")


def check_assetlinks(site, package, rules):
    links = Path(site) / ASSETLINKS.lstrip("/")
    rule = matching_rule(ASSETLINKS, rules)
    if rule:
        errors.append(f"{site}/_redirects:{rule[0]}: matches {ASSETLINKS}; Android needs the file itself, unredirected")
    try:
        data = json.loads(links.read_text())
        targets = [d["target"] for d in data if "delegate_permission/common.handle_all_urls" in d["relation"]]
        if not any(t["package_name"] == package and DEBUG_FINGERPRINT in t["sha256_cert_fingerprints"] for t in targets):
            errors.append(f"{links}: no handle_all_urls entry for {package} with the test APK's fingerprint")
        for t in targets:
            for fp in t["sha256_cert_fingerprints"]:
                if not re.fullmatch(r"(?:[0-9A-F]{2}:){31}[0-9A-F]{2}", fp):
                    errors.append(f"{links}: '{fp}' isn't a SHA-256 fingerprint in upper case with colons")
    except (OSError, ValueError, KeyError, TypeError) as e:
        errors.append(f"{links}: {e}")


def check_phones(page, text):
    if OLD_SUPPORT.search(text):
        errors.append(f"{page}: still has the old support number (93812 51613)")
    for m in TEL_WA.finditer(text):
        digits = re.sub(r"\D", "", m.group(1) or m.group(2))
        if digits != SUPPORT:
            errors.append(f"{page}: '{m.group(0)}' isn't the support line +91 63016 47629")
    for m in PHONE.finditer(text):
        digits = re.sub(r"\D", "", m.group(0))
        if digits[-10:] in SAMPLE_NUMBERS and len(digits) == 10:
            continue
        if digits.removeprefix("91") != SUPPORT[2:] or len(digits) not in (10, 12):
            errors.append(f"{page}: phone number '{m.group(0)}' isn't the support line +91 63016 47629")


def main():
    rules_by_site = {site: read_redirects(site) for site in SITES}
    for site, package in SITES.items():
        rules = rules_by_site[site]
        check_rules(site, rules)
        for page in sorted(Path(site).rglob("*.html")):
            text = page.read_text(encoding="utf-8")
            try:
                html.parser.HTMLParser().feed(text)
            except Exception as e:  # noqa: BLE001 - any parse failure is a finding
                errors.append(f"{page}: HTML can't be read: {e}")
            check_phones(page, text)
            base = "/" + str(page.relative_to(site)).replace("index.html", "")
            for m in REF.finditer(text):
                refs = [r.strip().split(" ")[0] for r in m.group(3).split(",")] if m.group(3) else [m.group(1) or m.group(2)]
                for ref in refs:
                    check_ref(site, page, base, (ref or "").strip(), rules_by_site)
        check_assetlinks(site, package, rules)
    if errors:
        print("\n".join(errors))
        return 1
    print("Both sites: every link has its file, _redirects targets exist, assetlinks.json is valid and unredirected,\n"
          "and the only phone number is the support line +91 63016 47629.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
