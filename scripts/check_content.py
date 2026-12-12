"""Every word and picture stays: fails if a home page loses any text, translation, picture or alt text that it had
when the baseline was taken (scripts/content-baseline.json, from the pages before the Dec 2026 booking redesign).

  python scripts/check_content.py            check both home pages against the baseline
  python scripts/check_content.py --update   write a new baseline (only when a text or picture is meant to change)

Text is compared as it is written: the orange booking word (<em class="bw">) is unwrapped first, and whitespace is
collapsed. Order and layout may change; the words, translations, pictures and alt texts may not disappear.
"""
import json, re, sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / 'scripts' / 'content-baseline.json'
PAGES = ['customer/index.html', 'partner/index.html']


class Grab(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0; self.texts = []; self.attrs = []; self.imgs = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('script', 'style'):
            self.skip += 1
        for k in ('alt', 'aria-label', 'title'):
            if a.get(k, '').strip():
                self.attrs.append(f'{k}={" ".join(a[k].split())}')
        for k in ('src', 'data-src'):
            if tag in ('img', 'source') and a.get(k):
                self.imgs.add(a[k].lstrip('/'))
        for k in ('srcset', 'data-srcset', 'imagesrcset'):
            for part in (a.get(k) or '').split(','):
                if part.strip():
                    self.imgs.add(part.split()[0].lstrip('/'))

    def handle_endtag(self, tag):
        if tag in ('script', 'style') and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        t = ' '.join(data.split())
        if t and not self.skip:
            self.texts.append(t)


def inventory(html):
    html = re.sub(r'<em class="bw">([^<]*)</em>', r'\1', html)
    g = Grab(); g.feed(html)
    i = html.index('const T=') + len('const T=')
    T, _ = json.JSONDecoder().raw_decode(html[i:])
    tr = sorted(f'{l}|{k}|{v}' for l, d in T.items() for k, v in d.items())
    return {'texts': sorted(g.texts), 'attrs': sorted(g.attrs), 'imgs': sorted(g.imgs), 'translations': tr}


def main():
    now = {p: inventory((ROOT / p).read_text(encoding='utf-8')) for p in PAGES}
    if '--update' in sys.argv:
        BASE.write_text(json.dumps(now, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
        print('baseline written:', BASE.relative_to(ROOT)); return
    base = json.loads(BASE.read_text(encoding='utf-8'))
    bad = []
    for p in PAGES:
        for kind in ('texts', 'attrs', 'imgs', 'translations'):
            lost = Counter(base[p][kind]) - Counter(now[p][kind])
            for item, n in lost.items():
                bad.append(f'{p}: {kind} lost{" x%d" % n if n > 1 else ""}: {item[:160]}')
    if bad:
        print('\n'.join(bad[:80]))
        sys.exit(f'{len(bad)} text(s), translation(s), picture(s) or alt text(s) are missing. Put them back, or, if the '
                 'change is meant, run: python scripts/check_content.py --update')
    n = {k: sum(len(now[p][k]) for p in PAGES) for k in ('texts', 'translations', 'imgs', 'attrs')}
    print(f"Both home pages keep every text ({n['texts']}), translation ({n['translations']}), picture ({n['imgs']}) "
          f"and alt text ({n['attrs']}) of the baseline.")


main()
