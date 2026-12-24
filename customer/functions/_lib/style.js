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
*{box-sizing:border-box;min-width:0}html{scroll-padding-bottom:120px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 ${family};display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;overflow-wrap:anywhere}
h1,h2,p,ul{margin:0;padding:0}ul{list-style:none}a{color:var(--lk)}img{display:block;max-width:100%}
:focus-visible{outline:2px solid var(--lk);outline-offset:2px}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.muted{color:var(--mu)}.good{color:var(--gd)}.warn{color:var(--wn);font-size:14px}.star{color:var(--ac)}
.top,main,.bar>*,.gone{width:100%;max-width:520px;margin-left:auto;margin-right:auto}
.top{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 16px}
.brand{display:flex;align-items:center;min-height:44px}.brand img{height:18px;width:auto;opacity:.6}
.lang{position:relative}
.lang summary{display:flex;align-items:center;gap:6px;min-height:48px;padding:0 8px;cursor:pointer;list-style:none;color:var(--lk);font-weight:600;font-size:14px}
.lang summary::-webkit-details-marker{display:none}
.lang ul{position:absolute;right:0;top:100%;z-index:5;min-width:180px;background:var(--sf);border:1px solid var(--ln);border-radius:12px;padding:4px}
.lang li a{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:8px;color:var(--ink);text-decoration:none}
.lang li a[aria-current]{background:var(--rs);font-weight:600}
main{flex:1;padding-bottom:20px}
.salon{display:flex;flex-direction:column;gap:24px}
.who,.what,.salon footer{display:flex;flex-direction:column;gap:16px}
.side:empty{display:none}
h2{font-size:20px;line-height:1.3}h2::after{content:'';display:block;width:32px;height:3px;margin-top:6px;border-radius:2px;background:var(--act)}
section{scroll-margin-top:12px}
.hero{position:relative;margin:0 12px;border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#3466ad 0%,#15305f 75%);box-shadow:0 14px 30px rgba(0,0,0,.35)}
.awning{position:absolute;left:0;right:0;top:0;z-index:2;height:18px;background:radial-gradient(circle at 14px 4px,#f58a07 13.5px,transparent 14px) 0 0/56px 18px,radial-gradient(circle at 14px 4px,#ffe2c2 13.5px,transparent 14px) 28px 0/56px 18px;pointer-events:none}
.gal{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0;background:var(--rs)}
.gal::-webkit-scrollbar{display:none}
.gal li{flex:0 0 100%;scroll-snap-align:start;height:clamp(200px,31vh,272px)}
.gal li+li{margin-left:4px}
.gal a,.gal img{display:block;width:100%;height:100%}.gal img{object-fit:cover;object-position:50% 40%}
.count{position:absolute;right:10px;top:26px;z-index:2;padding:3px 10px;border-radius:999px;background:rgba(5,15,35,.75);font-size:13px;font-weight:600;pointer-events:none}
.nameplate{position:absolute;left:0;right:0;bottom:0;padding:44px 16px 14px;background:linear-gradient(transparent,rgba(5,14,33,.82) 44px,rgba(5,14,33,.94));pointer-events:none;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.nameplate h1{font-size:28px;line-height:1.18;font-weight:700}
.nameplate.long h1{font-size:23px}
.nameplate p{display:flex;align-items:center;gap:6px;margin-top:2px;color:#ffd9ae;font-size:15px}.nameplate svg{flex:none;width:16px;height:16px}
.hero.plain{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:240px;padding-top:30px;text-align:center}
.plain .nameplate{position:static;width:100%;padding:8px 16px 18px;background:none}.plain .nameplate p{justify-content:center}
.letter{display:flex;flex:none;align-items:center;justify-content:center;width:104px;height:104px;border-radius:50%;background:#ffe2c2;color:#0a1f44;font-size:52px;font-weight:700;border:4px solid var(--act)}
.intro{display:flex;flex-direction:column;gap:10px;padding:0 16px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{padding:4px 12px;border-radius:999px;background:var(--rs);border:1px solid var(--ln);font-size:14px;font-weight:600}
.chip.star{color:var(--ac)}.chip.new{background:#ffe2c2;border-color:#ffe2c2;color:#0a1f44}
.brandline{font-size:14px;color:var(--mu)}
.lead{font-size:17px;line-height:1.55}.lead a{white-space:nowrap;font-size:15px;display:inline-block;padding:2px 0}.later{color:var(--wn)}
.mycard{display:flex;flex-direction:column;align-items:center;gap:12px;padding:0 16px}
.cardbox{width:260px;max-width:100%;border-radius:18px;overflow:hidden;background:var(--rs);box-shadow:0 12px 28px rgba(0,0,0,.35)}
#card{aspect-ratio:4/5;display:flex;align-items:center;justify-content:center}
.own #card{aspect-ratio:auto;min-height:150px}
#card img,#card svg{width:100%;height:100%;object-fit:cover}
.own #card img{height:auto}
.ai{display:block;background:var(--bg);text-align:center;font-weight:700;font-size:16px;padding:4px 8px}
.said{padding:0 8px;text-align:center;font-weight:600;white-space:pre-line}
.watch{display:inline-flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;min-height:48px;padding:8px 18px;border:1px solid var(--ln);border-radius:999px;text-decoration:none;font-size:14px}.watch span{color:var(--mu)}
.services,.inside,.find,.hours,.praise{padding:0 16px;display:flex;flex-direction:column;gap:12px}
.services h3{margin:6px 0 -4px;font-size:15px;color:var(--ac)}
.hint{font-size:14px;color:var(--mu)}
.dayline{font-weight:600;font-size:16px}.dayline.warn{font-size:15px}
html{overflow-anchor:none}.row,.day,.next{-webkit-tap-highlight-color:transparent}
.row:active{background:var(--rs)}.day:active,.next:active{filter:brightness(1.3)}
.fold{overflow:hidden}
.ph{background:var(--sf);border-radius:10px}li.day.ph{min-height:52px}
@media (prefers-reduced-motion:no-preference){
@view-transition{navigation:auto}
.chev{transition:transform .22s ease-out}.day,.row{transition:background-color .22s ease-out}
.ph{animation:ph 1s ease-in-out infinite alternate}.in{animation:in .2s ease-out}
.view{transition:opacity .2s ease-out,display .2s allow-discrete}
.view:target,body:has(.view:target)::before{animation:in .2s ease-out}
}
@keyframes ph{to{opacity:.45}}@keyframes in{from{opacity:0}}
.turn{display:none;position:absolute;top:45%;z-index:3;align-items:center;justify-content:center;width:44px;height:56px;border:0;border-radius:12px;background:rgba(5,15,35,.75);color:#fff;font-size:30px;cursor:pointer}
.turn.back{left:10px}.turn.on{right:10px}
.list{background:var(--sf);border:1px solid var(--ln);border-radius:18px;overflow:hidden}
.list>li{scroll-margin-top:16px}.list>li+li{border-top:1px solid var(--ln)}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:64px;padding:10px 12px;color:var(--ink);text-decoration:none}
.open>.row{background:var(--rs)}
.ic{display:flex;flex:none;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#ffe2c2;color:#0a1f44}
span.ic:empty{background:var(--rs)}
.name{flex:1;font-weight:600;line-height:1.35}.name small{display:block;font-weight:400;font-size:13px;color:var(--mu)}
.price{font-weight:700;white-space:nowrap}
.chev{flex:none;color:var(--lk)}.open .chev{transform:rotate(180deg)}
.dated{flex-basis:100%;padding-left:52px;font-size:14px;color:var(--mu)}
.offer s,.dated s{color:var(--mu)}.offer small,.dated small{display:block;color:var(--mu);font-size:13px}
.when{display:flex;flex-direction:column;gap:10px;padding:12px 8px 16px;background:var(--rs)}
.when .ph{background:var(--sf)}
.when p{font-size:14px;padding:0 4px}.when p.warn{font-weight:600}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.day{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:10px;background:var(--sf);color:var(--ink);text-decoration:none;text-align:center;line-height:1.2;position:relative}
.day small{display:block;font-size:11px;color:var(--mu);white-space:nowrap}.day b{display:block;font-size:17px}
.day.cur{background:#1c6fd6}.day.cur small{color:#fff}
.shutday,.past{background:none;color:var(--mu)}.shutday b{text-decoration:line-through;font-weight:400}.past b{font-weight:400}
.fullday{color:var(--mu)}.fullday b{font-weight:400}.fullday::after{content:'';position:absolute;bottom:3px;width:5px;height:5px;border-radius:50%;background:var(--wn)}
.when p.key{font-size:12px;color:var(--mu)}
.when p.date{font-weight:700;font-size:16px}
.when h4{margin:6px 4px 0;padding-top:10px;border-top:1px solid var(--ln);font-size:13px;font-weight:600;color:var(--ac)}
.when p.some{font-size:13px;color:var(--mu)}
.times{display:grid;grid-template-columns:repeat(auto-fill,minmax(4.9em,1fr));gap:14px 2px;margin-bottom:4px;text-align:center;font-weight:400;font-size:15px}.times i{font-style:normal;font-size:11px;color:var(--mu)}
.times small{display:block;color:var(--mu);font-weight:400;font-size:12px}
.next{display:flex;align-items:center;justify-content:center;min-height:48px;border:1px solid var(--ln);border-radius:12px;background:var(--sf);font-weight:600;text-decoration:none;padding:6px 12px;text-align:center}
.inside ul{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.inside li{aspect-ratio:1;border-radius:14px;overflow:hidden;background:var(--rs)}
.inside li:nth-child(odd):last-child,.inside li:first-child:nth-last-child(odd){grid-column:1/-1;aspect-ratio:16/10}
.inside a,.inside img{display:block;width:100%;height:100%}.inside img{object-fit:cover}
address{font-style:normal;font-size:16px}
.hours dl{margin:0;background:var(--sf);border:1px solid var(--ln);border-radius:18px;padding:6px 14px}
.hours dl div{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:15px}.hours dd{margin:0;text-align:right}.hours .now{font-weight:700;color:var(--ac)}
.score b{font-size:28px;margin-right:6px}.score{color:var(--mu)}.score b.star{color:var(--ac)}
.praise ul{display:flex;flex-wrap:wrap;gap:8px}.praise li{padding:6px 14px;border-radius:999px;background:var(--sf);border:1px solid var(--ln);font-weight:600;font-size:14px}.praise li span{color:var(--mu);font-weight:400}
.by a{color:var(--mu)}
.salon footer{gap:4px;border-top:1px solid var(--ln);margin:0 16px;padding-top:12px}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;width:100%;padding:8px 20px;border-radius:14px;font-weight:600;text-decoration:none;text-align:center}
.btn.act{background:var(--act);color:var(--acti);font-size:18px}
.btn.second{background:var(--rs);border:1px solid var(--ln);color:var(--ink)}
.reg{font-size:13px;color:var(--mu)}.reg a{display:inline-block;padding:4px 0}
.bar{position:sticky;bottom:0;z-index:4;display:flex;flex-direction:column;gap:6px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--ln);text-align:center}
.small,.getapp{font-size:13px;line-height:1.4;color:var(--mu)}
.getapp a{display:inline-block;padding:7px 2px 3px;font-weight:600;font-size:14px}.getapp span{display:block;padding:0 2px}
.view{display:none;opacity:0;position:fixed;inset:0;z-index:10;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:64px 8px 24px;background:rgba(3,9,22,.97)}
.view:target{display:flex;opacity:1}.view:not(:target){pointer-events:none}
body:has(.view:target)::before{content:'';position:fixed;inset:0;z-index:9;background:rgba(3,9,22,.97)}
.view>div{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}.view img{width:100%;height:100%;object-fit:contain}
.shutview{position:absolute;top:8px;right:8px;display:flex;align-items:center;gap:6px;min-height:48px;padding:0 16px;border-radius:999px;background:var(--rs);color:var(--ink);font-weight:600;text-decoration:none}
.prev,.nxt{position:absolute;top:50%;display:flex;align-items:center;justify-content:center;width:48px;height:64px;border-radius:12px;background:rgba(21,48,95,.85);color:#fff;font-size:34px;text-decoration:none}
.prev{left:8px}.nxt{right:8px}
.gone{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px 24px 48px}
.gone h1{font-size:24px;line-height:1.25}.gone>p{color:var(--mu);font-size:18px}.gone>p.small{font-size:14px}.shut{width:224px;max-width:100%}
.failed{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;text-align:center;font-size:14px;width:100%;height:100%}
.failed .dot{color:var(--lk)}.failed .btn{font-size:15px;min-height:44px}
.cardbox .failed{font-size:13px}
@media (max-width:899px){.side{display:contents}.widedir{display:none}.who{order:0}.what{order:1}.mycard{order:2}.inside{order:3}.find,.hours,.praise{order:4}.salon footer{order:5}}
@media (min-width:900px){
.top,.salon,.bar>*{max-width:1112px}
.salon{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);grid-template-areas:'who who' 'what side' 'inside inside' 'foot foot';gap:32px;align-items:start;padding-top:8px}
.who{grid-area:who;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:0;align-items:stretch;margin:0 16px;background:var(--sf);border:1px solid var(--ln);border-radius:24px;overflow:hidden}
.who .hero{margin:0;border-radius:0;box-shadow:none}
.who .intro{justify-content:center;gap:16px;padding:32px}
.who .lead{font-size:21px}
.widedir{display:flex;flex-direction:column;gap:8px}
.what{grid-area:what}.side{grid-area:side;display:flex;flex-direction:column;gap:24px}.inside{grid-area:inside}.salon footer{grid-area:foot}
.gal li{height:420px}.nameplate h1{font-size:36px}.nameplate.long h1{font-size:30px}.hero.plain{min-height:360px}
.inside ul{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.inside li:nth-child(odd):last-child,.inside li:first-child:nth-last-child(odd){grid-column:auto;aspect-ratio:1}
.narrowdir,.find.narrow,.bar.nobook{display:none}
.turn{display:flex}.list>li{scroll-margin-top:min(60vh,460px)}
.bar{align-items:center}.bar .btn{max-width:420px;margin:0 auto}
}`
}
