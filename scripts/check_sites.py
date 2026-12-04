"""Checks both sites before anything is deployed. Fails the build on:

- a link or file reference inside a page that points at a file this site doesn't have (after Pages' rules: "/x"
  is x.html, "/" is index.html, and the _redirects rules);
- an assetlinks.json that isn't valid, names the wrong app, or lacks the test APK key's fingerprint;
- a _redirects line Pages wouldn't accept;
- a page whose HTML the parser can't read through.
"""
import html.parser, json, re, sys, urllib.parse
from pathlib import Path

SITES = {"customer": "com.clozest.customer", "partner": "com.clozest.partner"}
HOSTS = {"customer": ("clozest.in", "www.clozest.in"), "partner": ("partner.clozest.in", "partner-app.clozest.in")}
# The test APK's debug key (ANDROID_DEBUG_KEYSTORE_BASE64 in both app repos); its CI prints the same fingerprint.
DEBUG_FINGERPRINT = "E1:A2:BD:B4:23:36:87:43:FD:93:F8:2F:B0:BC:C9:38:E2:5C:71:11:14:DB:85:68:DF:71:3F:B5:68:1B:EE:E5"
REF = re.compile(r'(?:href|src)=["\']([^"\']+)["\']|url\(\s*["\']?([^)"\']+)["\']?\s*\)')
errors = []


def redirects(site):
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
        rules.append(parts)
    return rules


def served(site, path, rules):
    """Whether Pages answers this path with a file of the site (not the 404 page)."""
    root = Path(site)
    path = urllib.parse.unquote(path)
    for src, dst, status in rules:
        pattern = "^" + re.escape(src).replace(r"\*", ".*") + "$"
        if re.match(pattern, path):
            return status != "200" or served(site, dst, [])
    if path.endswith("/"):
        return (root / path.lstrip("/") / "index.html").is_file()
    candidates = [root / path.lstrip("/"), root / (path.lstrip("/") + ".html"), root / path.lstrip("/") / "index.html"]
    return any(c.is_file() for c in candidates)


class Parser(html.parser.HTMLParser):
    pass


for site, package in SITES.items():
    rules = redirects(site)
    for page in sorted(Path(site).rglob("*.html")):
        text = page.read_text(encoding="utf-8")
        try:
            Parser().feed(text)
        except Exception as e:  # noqa: BLE001 - any parse failure is a finding
            errors.append(f"{page}: HTML can't be read: {e}")
        base = "/" + str(page.relative_to(site)).replace("index.html", "")
        for m in REF.finditer(text):
            ref = (m.group(1) or m.group(2) or "").strip()
            if not ref or ref.startswith(("#", "%23", "mailto:", "tel:", "data:", "javascript:")):
                continue  # "%23x" is url(#x) inside an inline (data:) SVG
            u = urllib.parse.urlsplit(urllib.parse.urljoin("https://" + HOSTS[site][0] + base, ref))
            if u.scheme in ("http", "https") and u.netloc not in HOSTS[site]:
                continue  # another site: checked in its own folder (or not ours)
            if not served(site, u.path or "/", rules):
                errors.append(f"{page}: '{ref}' has no file on this site")
    links = Path(site) / ".well-known" / "assetlinks.json"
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

if errors:
    print("\n".join(errors))
    sys.exit(1)
print("Both sites: every link has its file, assetlinks.json and _redirects are valid.")
