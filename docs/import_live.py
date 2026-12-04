"""One-time import: copies the two live Cloudflare Pages sites into this repo, exactly as served.

The sites were uploaded to Pages by hand, so the live deployment is the only copy. This crawls each site from its
pages.dev address (same files as clozest.in / partner.clozest.in), follows every same-site link, and saves each file
with the name Pages serves it from ("/privacy" -> privacy.html, "/" -> index.html). It also records each file's
SHA-256 and the response headers Pages sent, so the headers file (_headers) can be rebuilt and checked.
"""
import hashlib, json, re, sys, urllib.parse, urllib.request
from pathlib import Path

SITES = {"customer": "https://clozest.pages.dev", "partner": "https://clozest-partner.pages.dev"}
SEEDS = ["/", "/robots.txt", "/404.html", "/privacy", "/terms", "/contact", "/about", "/refunds", "/delivery",
         "/pricing", "/delete-account", "/icon.svg", "/icon-512.png", "/favicon.ico", "/manifest.webmanifest"]
LINK = re.compile(r'(?:href|src)=["\']([^"\'#?]+)|url\(\s*["\']?([^)"\']+)["\']?\s*\)|srcset=["\']([^"\']+)')
TEXT = ("text/", "application/javascript", "application/json", "application/xml", "image/svg+xml")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "clozest-websites-import"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def file_name(path, content_type):
    if path.endswith("/"):
        return path.lstrip("/") + "index.html"
    name = path.lstrip("/")
    if "text/html" in content_type and not name.endswith(".html"):
        return name + ".html"
    return name


def crawl(site, base, out):
    seen, queue, report = set(), list(SEEDS), {}
    while queue:
        path = urllib.parse.unquote(queue.pop(0))
        if path in seen:
            continue
        seen.add(path)
        status, headers, body = fetch(base + urllib.parse.quote(path))
        ct = headers.get("Content-Type", "")
        if status != 200 or (path not in ("/", "/404.html") and path.endswith(".html") is False
                             and "text/html" in ct and b"<title>404" in body[:4000]):
            if status != 200:
                continue
        name = file_name(path, ct)
        target = out / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(body)
        report[name] = {"path": path, "sha256": hashlib.sha256(body).hexdigest(), "bytes": len(body),
                        "headers": {k: v for k, v in headers.items() if k.lower() not in ("date", "cf-ray", "age")}}
        if any(t in ct for t in TEXT):
            text = body.decode("utf-8", "replace")
            for m in LINK.finditer(text):
                for u in (m.group(3).split(",") if m.group(3) else [m.group(1) or m.group(2)]):
                    u = (u or "").strip().split(" ")[0]
                    if not u:
                        continue
                    absu = urllib.parse.urlsplit(urllib.parse.urljoin(base + path, u))
                    if f"{absu.scheme}://{absu.netloc}" == base and absu.path not in seen:
                        queue.append(absu.path)
    return report


def main():
    reports = {}
    for site, base in SITES.items():
        out = Path(site)
        reports[site] = crawl(site, base, out)
        print(site, len(reports[site]), "files")
    Path("import-report.json").write_text(json.dumps(reports, indent=2, sort_keys=True))


if __name__ == "__main__":
    sys.exit(main())
