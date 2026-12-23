// The salon page's styles, inline in the page (its hash is in the Content-Security-Policy). Only the reader's own
// script's letters are declared.
const NOTO = { hi: 'devanagari', mr: 'devanagari', te: 'telugu', ta: 'tamil', kn: 'kannada' }
const NAMES = { devanagari: 'Noto Sans Devanagari', telugu: 'Noto Sans Telugu', tamil: 'Noto Sans Tamil', kannada: 'Noto Sans Kannada' }
const RANGES = { devanagari: 'U+0900-097F,U+200C-200D,U+25CC', telugu: 'U+0C00-0C7F,U+200C-200D,U+25CC', tamil: 'U+0B82-0BFA,U+200C-200D,U+25CC', kannada: 'U+0C80-0CF3,U+200C-200D,U+25CC' }
const face = (family, file, weight, range) => `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(/fonts/${file}.woff2) format('woff2')${range ? `;unicode-range:${range}` : ''}}`

export function CSS(lang) {
  const script = NOTO[lang]
  const fonts = [
    ...[400, 600, 700].flatMap((w) => [
      face('Poppins', `poppins-latin-${w}-normal`, w, 'U+0000-00FF,U+2000-206F'),
      face('Poppins', `poppins-latin-ext-${w}-normal`, w, 'U+0100-02BA,U+20A0-20C0'),
    ]),
    ...(script ? [400, 600].map((w) => face(NAMES[script], `noto-sans-${script}-${script}-${w}-normal`, w, RANGES[script])) : []),
  ].join('')
  const family = script ? `Poppins,'${NAMES[script]}',system-ui,sans-serif` : 'Poppins,system-ui,sans-serif'
  return `${fonts}:root{--bg:#0a1f44;--sf:#0f2752;--rs:#15305f;--ln:#24467e;--ink:#eef3ff;--mu:#a9b9da;--lk:#6fb2ff;--act:#f58a07;--acti:#0a1f44;--ac:#ffbe7b;--gd:#3ddc97;--wn:#fbbf24;color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 ${family};display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;overflow-wrap:anywhere}
h1,h2,p,ul{margin:0;padding:0}ul{list-style:none}a{color:var(--lk)}img{display:block;max-width:100%}
:focus-visible{outline:2px solid var(--lk);outline-offset:2px}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.muted{color:var(--mu)}.good{color:var(--gd)}.warn{color:var(--wn);font-size:14px}.star{color:var(--ac)}
.top,main,.bar>*,.gone{width:100%;max-width:480px;margin-left:auto;margin-right:auto}
.top{display:flex;align-items:center;justify-content:space-between;min-height:56px;padding:0 16px}
.brand{display:flex;align-items:center;min-height:44px}.brand img{height:28px;width:auto}
.lang{position:relative}
.lang summary{display:flex;align-items:center;gap:6px;min-height:48px;padding:0 8px;cursor:pointer;list-style:none;color:var(--lk);font-weight:600;font-size:14px}
.lang summary::-webkit-details-marker{display:none}
.lang ul{position:absolute;right:0;top:100%;z-index:5;min-width:180px;background:var(--sf);border:1px solid var(--ln);border-radius:12px;padding:4px}
.lang li a{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:8px;color:var(--ink);text-decoration:none}
.lang li a[aria-current]{background:var(--rs);font-weight:600}
main{flex:1;display:flex;flex-direction:column;gap:16px;padding-bottom:20px}
.hero{display:flex;flex-direction:column;align-items:center;gap:12px;padding:4px 0}
.glow{background:radial-gradient(ellipse at 50% 45%,#2a5596 0%,#0a1f44 70%)}
.cardbox{width:224px;max-width:calc(100% - 32px);border-radius:16px;overflow:hidden;background:var(--rs);box-shadow:0 12px 28px rgba(0,0,0,.35)}
#card{aspect-ratio:4/5;display:flex;align-items:center;justify-content:center}
.own #card{aspect-ratio:auto;min-height:150px}
#card img,#card svg{width:100%;height:100%;object-fit:cover}
.own #card img{height:auto}
.ai{display:block;background:var(--bg);text-align:center;font-weight:700;font-size:16px;padding:4px 8px}
.said{padding:0 24px;text-align:center;font-weight:600;white-space:pre-line}
.front{align-self:stretch;height:240px;background:var(--rs)}.front img{width:100%;height:100%;object-fit:cover;object-position:50% 40%}
.letter{display:flex;flex:none;align-items:center;justify-content:center;width:144px;height:144px;margin:24px 0;border-radius:50%;background:var(--rs);color:var(--lk);font-size:64px;font-weight:700}
.head .letter{width:64px;height:64px;margin:0;border-radius:12px;font-size:28px}
.watch{display:inline-flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;min-height:48px;margin:0 16px;padding:8px 18px;border:1px solid var(--ln);border-radius:999px;text-decoration:none;font-size:14px}.watch span{color:var(--mu)}
.photos{display:flex;justify-content:center;gap:8px;padding:0 16px}
.photos li{width:80px;height:64px;border-radius:12px;overflow:hidden;background:var(--rs)}.photos img{width:80px;height:64px;object-fit:cover}
.title{text-align:center;padding:0 16px;display:flex;flex-direction:column;gap:4px}
.title h1{font-size:24px;line-height:1.25}
.head{display:flex;align-items:center;gap:12px;padding:0 16px}
.head>span[data-pic]{flex:none;width:64px;height:64px;border-radius:12px;overflow:hidden;background:var(--rs)}.head img{width:64px;height:64px;object-fit:cover}
.head h1{font-size:18px;line-height:1.3}.head p{font-size:14px}
.free{margin:0 16px;display:flex;flex-direction:column;gap:10px;padding:16px;background:var(--sf);border:1px solid var(--ln);border-radius:16px}
.free h2{font-size:18px;line-height:1.35}
.free p{font-size:14px}.free .for{margin-top:-6px}
.offer s,.dated s{color:var(--mu)}
.offer small,.dated small{display:block;color:var(--mu);font-size:13px}
.times{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;font-weight:600}
.times li{background:var(--rs);border-radius:8px;padding:8px 4px;font-size:14px}.times small{display:block;color:var(--mu);font-weight:400;font-size:12px}
.actions,.bar{display:flex;flex-direction:column;gap:4px}
.actions{padding:0 16px}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;width:100%;padding:8px 20px;border-radius:12px;font-weight:600;text-decoration:none;text-align:center}
.btn.act{background:var(--act);color:var(--acti);font-size:18px}
.btn.second{background:var(--rs);border:1px solid var(--ln);color:var(--ink)}
.services{padding:0 16px}.services h2{font-size:16px;margin-bottom:8px}
.services ul{background:var(--sf);border:1px solid var(--ln);border-radius:16px;overflow:hidden}
.services li{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:52px;padding:8px 16px}
.services li+li{border-top:1px solid var(--ln)}
.ic{flex:none;width:22px;height:22px;color:var(--lk)}
.name{flex:1;font-weight:600}.price{font-weight:600;white-space:nowrap}
.dated{flex-basis:100%;text-align:right;font-size:14px;color:var(--mu)}
.reg{padding:0 16px;font-size:13px;color:var(--mu)}.reg a{display:inline-block;padding:4px 0}
.bar{position:sticky;bottom:0;z-index:4;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--ln);text-align:center}
.small{font-size:14px;color:var(--mu)}.note{font-size:14px;margin-bottom:6px}
.gone{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px 24px 48px}
.gone h1{font-size:24px;line-height:1.25}.gone>p{color:var(--mu);font-size:18px}.gone>p.small{font-size:14px}.shut{width:224px;max-width:100%}
.failed{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;text-align:center;font-size:14px;width:100%;height:100%}
.failed .dot{color:var(--lk)}.failed .btn{font-size:15px;min-height:44px}
.cardbox .failed{font-size:13px}`
}
