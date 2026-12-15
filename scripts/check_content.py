"""Every word and picture stays: fails if any page of either site loses OR gains a text, translation, picture,
alt text, meta text, link target or CSS rule that hides things, or if the opening story's slides or captions change
order, compared with scripts/content-baseline.json.

  python scripts/check_content.py            check all pages against the baseline
  python scripts/check_content.py --update   write a new baseline (only when a change is meant; say what changed)

What is compared, per page:
  texts         every text node (whitespace collapsed; the orange booking word <em class="bw"> unwrapped first)
  translations  the page's dictionary (const T=...) and any Object.assign(T.xx,{...}) additions, as lang|key|value
  attrs         alt, aria-label, title and placeholder texts
  meta          <title>, meta description and every og: property
  links         every href, counted
  pictures      each <picture> (or lone <img>) as one unit: alt, src, and every source's media, type, srcset and sizes;
                image preloads too
  images        every image URL from src, srcset, data-srcset and imagesrcset, counted
  hiding        every CSS rule that hides something (display:none, visibility:hidden, opacity:0), as selector{rule}
  story         the opening story: each slide's picture and alt, and each caption, in order
Layout and order elsewhere may change.
"""
import json, re, sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / 'scripts' / 'content-baseline.json'
SITES = ['customer', 'partner']
KINDS = ['texts', 'translations', 'attrs', 'meta', 'links', 'pictures', 'images', 'hiding']
HIDE = re.compile(r'display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])')
VOID = {'img', 'source', 'meta', 'link', 'br', 'hr', 'input', 'wbr', 'area', 'base', 'col', 'embed', 'track'}


def norm(s):
    return ' '.join(s.split())


def urls(srcset):
    return [p.split()[0].lstrip('/') for p in (srcset or '').split(',') if p.strip()]


class Grab(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0; self.in_style = False; self.css = []
        self.r = {k: [] for k in KINDS}; self.r['story'] = []
        self.pic = None; self.sec = []; self.in_ss = False; self.beat = None; self.title = None

    def unit(self, img, sources):
        return json.dumps([norm(img.get('alt', '')), img.get('src', '') or '', img.get('data-src', '') or '',
                           [[s.get('media', ''), s.get('type', ''), s.get('srcset') or s.get('data-srcset') or '', s.get('sizes', '')] for s in sources],
                           img.get('srcset') or img.get('data-srcset') or '', img.get('sizes', '')], ensure_ascii=False)

    def handle_starttag(self, tag, attrs):
        a = {k: (v or '') for k, v in attrs}
        cls = a.get('class', '').split()
        if tag in ('script', 'style'):
            self.skip += 1; self.in_style = tag == 'style'
        if tag == 'section':
            self.sec.append('ah' in cls)
        if tag == 'div' and 'ss' in cls and any(self.sec):
            self.in_ss = True
        if tag == 'p' and 'beat' in cls:
            self.beat = []
        if tag == 'title':
            self.title = []
        for k in ('alt', 'aria-label', 'title', 'placeholder'):
            if norm(a.get(k, '')):
                self.r['attrs'].append(f'{k}={norm(a[k])}')
        if tag == 'meta' and (a.get('name') == 'description' or a.get('property', '').startswith('og:')):
            self.r['meta'].append(f"{a.get('name') or a.get('property')}={norm(a.get('content', ''))}")
        if tag == 'a' and 'href' in a:
            self.r['links'].append(a['href'])
        if tag in ('img', 'source'):
            for k in ('src', 'data-src'):
                if a.get(k):
                    self.r['images'].append(a[k].lstrip('/'))
            for k in ('srcset', 'data-srcset'):
                self.r['images'] += urls(a.get(k))
        if tag == 'link' and a.get('imagesrcset'):
            self.r['images'] += urls(a['imagesrcset'])
            self.r['pictures'].append(json.dumps(['preload', a.get('media', ''), a.get('type', ''), a['imagesrcset'], a.get('imagesizes', '')]))
        if tag == 'picture':
            self.pic = []
        elif tag == 'source' and self.pic is not None:
            self.pic.append(a)
        elif tag == 'img':
            u = self.unit(a, self.pic or [])
            self.r['pictures'].append(u)
            if self.in_ss:
                self.r['story'].append('slide ' + u); self.in_ss = False
        if 'style' in a and HIDE.search(a['style']):
            self.r['hiding'].append(f'[inline {tag}.{".".join(cls)}]{{{norm(a["style"])}}}')

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.skip:
            self.skip -= 1; self.in_style = False
        if tag == 'picture':
            self.pic = None
        if tag == 'section' and self.sec:
            self.sec.pop()
        if tag == 'p' and self.beat is not None:
            self.r['story'].append('caption ' + norm(' '.join(self.beat))); self.beat = None
        if tag == 'title' and self.title is not None:
            self.r['meta'].append('title=' + norm(' '.join(self.title))); self.title = None

    def handle_data(self, data):
        if self.in_style:
            self.css.append(data)
        if self.skip:
            return
        t = norm(data)
        if not t:
            return
        self.r['texts'].append(t)
        if self.beat is not None:
            self.beat.append(t)
        if self.title is not None:
            self.title.append(t)


def hiding_rules(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    for sel, body in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        for d in body.split(';'):
            if HIDE.search(d):
                out.append(f'{norm(sel)}{{{norm(d.replace("!important", ""))}}}')
    return out


def translations(html):
    out = []
    if 'const T=' in html:
        i = html.index('const T=') + len('const T=')
        T, _ = json.JSONDecoder().raw_decode(html[i:])
        out += [f'{l}|{k}|{v}' for l, d in T.items() for k, v in d.items()]
    for lang, body in re.findall(r'Object\.assign\(T\.(\w+),\{(.*?)\}\)', html):
        out += [f'{lang}|{k}|{json.loads(chr(34) + v + chr(34))}' for k, v in re.findall(r'(\w+):"((?:[^"\\]|\\.)*)"', body)]
    return out


def inventory(html):
    html = re.sub(r'<em class="bw">([^<]*)</em>', r'\1', html)
    g = Grab(); g.feed(html)
    r = g.r
    r['translations'] = translations(html)
    r['hiding'] += hiding_rules(''.join(g.css))
    return {k: (sorted(v) if k != 'story' else v) for k, v in r.items()}


def pages():
    return [f'{s}/{p.name}' for s in SITES for p in sorted((ROOT / s).glob('*.html'))]


def main():
    now = {p: inventory((ROOT / p).read_text(encoding='utf-8')) for p in pages()}
    if '--update' in sys.argv:
        BASE.write_text(json.dumps(now, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
        print('baseline written:', BASE.relative_to(ROOT)); return
    base = json.loads(BASE.read_text(encoding='utf-8'))
    bad = []
    for p in sorted(set(base) | set(now)):
        if p not in now:
            bad.append(f'{p}: page missing'); continue
        if p not in base:
            bad.append(f'{p}: new page not in the baseline'); continue
        for kind in KINDS:
            b, n = Counter(base[p][kind]), Counter(now[p][kind])
            for item, c in (b - n).items():
                bad.append(f'{p}: {kind} lost{" x%d" % c if c > 1 else ""}: {item[:170]}')
            for item, c in (n - b).items():
                bad.append(f'{p}: {kind} added{" x%d" % c if c > 1 else ""}: {item[:170]}')
        if base[p]['story'] != now[p]['story']:
            diff = next((i for i, (x, y) in enumerate(zip(base[p]['story'], now[p]['story'])) if x != y), min(len(base[p]['story']), len(now[p]['story'])))
            bad.append(f'{p}: story slides or captions changed or reordered (first difference at item {diff + 1})')
    if bad:
        print('\n'.join(bad[:100]))
        sys.exit(f'{len(bad)} difference(s) from the baseline. Put them back, or, if the change is meant, run: '
                 'python scripts/check_content.py --update (and say in the PR what changed).')
    n = {k: sum(len(v[k]) for v in now.values()) for k in KINDS}
    print(f"All {len(now)} pages match the baseline: {n['texts']} texts, {n['translations']} translations, {n['attrs']} alt/aria "
          f"texts, {n['meta']} meta texts, {n['links']} links, {n['pictures']} pictures, {n['images']} image URLs, "
          f"{n['hiding']} hiding rules, and the story in order.")


main()
