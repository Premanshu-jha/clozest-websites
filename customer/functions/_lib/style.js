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
  // and, on a phone, a little less picture: their lines are taller, and the first service should still be in sight
  const indic = script ? 'h1,h2,h3,h4{font-weight:600!important;line-height:1.4!important}@media (max-width:899px){.hero>[data-pic]{height:clamp(216px,31vh,300px)}.who1{font-size:15px}.who2 p{font-size:16px}}@media (min-width:900px){.hero{min-height:430px}.hero.plain{min-height:0}.what .services{gap:4px}}' : ''
  return `${fonts}:root{--bg:#0a1f44;--sf:#17386e;--rs:#1d447f;--in:#0f2752;--ln:#31578f;--ink:#eef3ff;--mu:#a9b9da;--lk:#6fb2ff;--act:#f58a07;--acti:#0a1f44;--ac:#ffbe7b;--gd:#3ddc97;--wn:#fbbf24;color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-bottom:120px}html,body,body *{overflow-anchor:none}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 ${family};display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;overflow-wrap:anywhere}
h1,h2,p,ul{margin:0;padding:0}ul{list-style:none}a{color:var(--lk)}img{display:block;max-width:100%}
:focus-visible{outline:2px solid var(--lk);outline-offset:2px}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.muted{color:var(--mu)}.good{color:var(--gd)}.warn{color:var(--wn);font-size:14px}.later{color:var(--wn)}.star{color:var(--ac)}
.top,main,.bar>*,.gone{width:100%;max-width:520px;margin-left:auto;margin-right:auto}
.top{display:flex;align-items:center;justify-content:space-between;min-height:56px;padding:0 16px}
.brand{display:flex;align-items:center;min-height:44px}.brand img{height:30px;width:auto}
.lang{position:relative}
.lang summary{display:flex;align-items:center;gap:6px;min-height:48px;padding:0 8px;cursor:pointer;list-style:none;color:var(--lk);font-weight:600;font-size:14px}
.lang summary::-webkit-details-marker{display:none}
.lang ul{position:absolute;right:0;top:100%;z-index:5;min-width:180px;background:var(--sf);border:1px solid var(--ln);border-radius:12px;padding:4px}
.lang li a{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:8px;color:var(--ink);text-decoration:none}
.lang li a[aria-current]{background:var(--rs);font-weight:600}
main{flex:1;padding-bottom:20px}
.salon{display:flex;flex-direction:column;gap:36px}
.who,.panel{display:contents}
.what,.salon footer{display:flex;flex-direction:column;gap:16px}
.side:empty{display:none}
h2{font-size:24px;line-height:1.3}
section{scroll-margin-top:12px}
.hero{position:relative;min-height:240px;border-radius:0 0 22px 22px;overflow:hidden;background:var(--sf)}
.awning{position:absolute;left:0;right:0;top:0;z-index:2;height:18px;background:radial-gradient(circle at 25% 4px,#fff1e0 13.5px,transparent 14px),radial-gradient(circle at 75% 4px,#ffbe7b 13.5px,transparent 14px);background-size:56px 18px;background-repeat:round no-repeat;pointer-events:none}
.hero>[data-pic]{height:clamp(250px,38vh,330px)}
.topphoto,.topphoto img{display:block;width:100%;height:100%}.topphoto img{object-fit:cover;object-position:50% 40%}
.toinside{position:absolute;right:10px;top:22px;z-index:3;isolation:isolate;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;color:#fff;font-size:14px;font-weight:600;text-decoration:none}
.toinside::before{content:'';position:absolute;inset:7px 0;z-index:-1;border-radius:999px;background:rgba(5,15,35,.78)}
.nameplate{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:56px 16px 16px;background:linear-gradient(rgba(5,14,33,0),rgba(5,14,33,.6) 56px,rgba(5,14,33,.92));pointer-events:none;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.nameplate h1{font-size:30px;line-height:1.18;font-weight:700}
.nameplate.long h1{font-size:24px}
.nameplate p{display:flex;align-items:center;gap:6px;margin-top:2px;color:#ffd9ae;font-size:15px}.nameplate svg{flex:none;width:16px;height:16px}
.hero.plain{display:flex;flex-direction:column;justify-content:flex-end;min-height:200px;background:linear-gradient(160deg,#1f4a8c,#15305f 60%,#0f2752)}.plain .nameplate{position:static;padding-top:44px;background:none}.plain .nameplate h1{font-size:34px}.plain .nameplate.long h1{font-size:28px}
.intro{display:flex;flex-direction:column;gap:2px;margin-top:-24px;padding:0 16px}
.who1{font-size:16px}.who1 a{color:inherit;text-decoration:none;display:inline-block}
.brandline{font-size:14px;color:var(--mu)}
.who2{display:flex;flex-wrap:wrap;align-items:center;column-gap:8px}.who2 p{font-size:17px}
.all{display:inline-block;padding:4px 0;font-size:14px;font-weight:600;white-space:nowrap}
.share{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-left:auto;padding:0 2px;font-size:14px;font-weight:600;text-decoration:none}
.mycard{display:flex;flex-direction:column;align-items:center;gap:12px}.mycard h2{align-self:stretch}
.cardbox{width:100%;max-width:360px;border-radius:18px;overflow:hidden;background:var(--sf)}
#card{aspect-ratio:4/5;display:flex;align-items:center;justify-content:center}
.own #card{aspect-ratio:auto;min-height:150px}
#card img,#card>svg{width:100%;height:100%;object-fit:cover}
.own #card img{height:auto}
.ai{display:block;background:var(--bg);text-align:center;font-weight:700;font-size:16px;padding:4px 8px}
.said{padding:0 8px;text-align:center;font-weight:600;white-space:pre-line}
.watch{display:inline-flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;min-height:48px;padding:8px 18px;border:1px solid var(--ln);border-radius:999px;text-decoration:none;font-size:14px}.watch span{color:var(--mu)}
.services,.inside,.mycard,.find,.hours,.praise{padding:0 16px}
.services,.inside,.find,.hours,.praise{display:flex;flex-direction:column;gap:12px}
.services h3{margin:8px 0 -4px;font-size:15px;color:var(--ac)}
.hint{font-size:14px;color:var(--mu)}.services>.hint{margin-top:-8px}
.dayline{margin-bottom:6px;font-weight:600;font-size:16px}.dayline.warn{font-size:15px}
.row,.day,.next{-webkit-tap-highlight-color:transparent}
.row:active{background:var(--rs)}.day:active,.next:active{filter:brightness(1.3)}
.row:active,.day:active{transform:scale(.99)}
.fold{overflow:hidden}
.ph{background:var(--sf);border-radius:10px}li.day.ph{min-height:56px}
.shapes{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 4px;justify-items:center;padding:8px 0}.shapes span{width:56px;height:20px;border-radius:6px}
.stale{opacity:.35}
@media (prefers-reduced-motion:no-preference){
@view-transition{navigation:auto}
.chev{transition:transform .2s cubic-bezier(.2,.8,.2,1)}.open .chev{transition-duration:.28s}
.row,.day{transition:background-color .09s ease-out,transform .09s ease-out,opacity .16s}
.times li{transition:color .3s}
.ph{animation:ph 1s ease-in-out infinite alternate}.in{animation:in .16s ease-out}.new{animation:in .3s ease-out}
.view{transition:opacity .2s ease-out,display .2s allow-discrete}
.view:target,body:has(.view:target)::before{animation:in .2s ease-out}
.inside img{transition:transform .2s ease-out}
}
@keyframes ph{to{opacity:.45}}@keyframes in{from{opacity:0}}
.cols{display:flex;flex-direction:column;gap:12px}.cols>div{display:flex;flex-direction:column;gap:12px}
.cols.one{gap:0}.cols.one>div:first-child .list{border-radius:18px 18px 0 0;border-bottom:0}.cols.one>div+div .list{border-radius:0 0 18px 18px}
.list{background:var(--sf);border:1px solid var(--ln);border-radius:18px;overflow:hidden}
.list>li{scroll-margin-top:12px}.list>li+li{border-top:1px solid var(--ln)}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:64px;padding:10px 12px;color:var(--ink);text-decoration:none}
.ic{display:flex;flex:none;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#ffe2c2;color:#0a1f44}
span.ic:empty{background:var(--rs)}
.name{flex:1;font-weight:600;line-height:1.35}.name small{display:block;font-weight:400;font-size:13px;color:var(--mu)}
.price{font-size:17px;font-weight:700;white-space:nowrap;text-align:right}.price i{font-style:normal;font-size:13px;font-weight:400;color:var(--mu)}.price.tall i{display:block;line-height:1.2}
.chev{flex:none;color:var(--lk)}.open .chev{transform:rotate(180deg)}
.dated{flex-basis:100%;padding-left:52px;font-size:14px;color:var(--mu)}
.offer s,.dated s{color:var(--mu)}.offer small,.dated small{display:block;color:var(--mu);font-size:13px}
.when{display:flex;flex-direction:column;gap:10px;margin:0 4px 4px;padding:8px 6px 14px;border-radius:14px;background:var(--in)}
.when p{font-size:14px;padding:0 4px}.when p.warn{font-weight:600}
.days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.day{display:flex;align-items:center;justify-content:center;min-height:56px;padding:2px 0;border-radius:10px;background:var(--sf);color:var(--ink);text-decoration:none;text-align:center;line-height:1.2}
.day small{display:block;font-size:12px;color:var(--mu);white-space:nowrap}.day b{display:block;font-size:17px}.day em{display:block;font-style:normal;font-size:11px;white-space:nowrap}
.day.cur{background:#1c6fd6}.day.cur small,.day.cur em{color:#fff}
.shutday,.past{background:none;color:var(--mu)}.shutday b{text-decoration:line-through;font-weight:400}.past b{font-weight:400}
.fullday{color:var(--mu)}.fullday b{font-weight:400}.fullday em{color:var(--wn)}.fullday.cur,.fullday.cur em{color:#fff}
.when p.date{font-weight:700;font-size:16px}
.when h4{margin:6px 4px 0;padding-top:10px;border-top:1px solid var(--ln);font-size:13px;font-weight:600;color:var(--ac)}
.when p.some{font-size:13px;color:var(--mu)}
.times{display:grid;grid-template-columns:repeat(auto-fill,minmax(4.9em,1fr));gap:0 2px;text-align:center;font-size:16px;font-weight:600}
.times li{line-height:36px}.times i{font-style:normal;font-size:12px;font-weight:400;color:var(--mu)}
.times small{display:block;margin-top:-6px;padding-bottom:4px;line-height:1.3;color:var(--mu);font-weight:400;font-size:13px}
.times.old{opacity:.55}.fresh{display:flex;align-items:center;min-height:44px;color:var(--mu)}.fresh button{min-height:44px;width:100%;padding:0;border:0;background:none;color:var(--wn);font:inherit;font-size:13px;line-height:1.3;font-weight:600;text-align:left;cursor:pointer;margin:-4px 0}
.times li.taken{color:var(--mu);font-weight:400;text-decoration:line-through}
.next{display:flex;align-items:center;justify-content:center;min-height:48px;border:1px solid var(--ln);border-radius:12px;background:var(--sf);font-weight:600;text-decoration:none;padding:6px 12px;text-align:center}
.inside ul{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.inside li{aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:var(--sf)}
.inside li:only-child,.inside li:last-child:nth-child(odd){grid-column:1/-1;aspect-ratio:16/10}
.inside a,.inside img{display:block;width:100%;height:100%}.inside img{object-fit:cover}
address{font-style:normal;font-size:16px}
.box,.hours dl{background:var(--sf);border:1px solid var(--ln);border-radius:18px}
.box{display:flex;flex-direction:column;gap:10px;padding:14px}
.hours dl{margin:0;padding:6px 14px}
.hours dl div{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:15px}.hours dd{margin:0;text-align:right}.hours .now{font-weight:700;color:var(--ac)}
.score b{font-size:32px;margin-right:6px}.score{color:var(--mu)}.score b.star{color:var(--ac)}
.praise ul{display:flex;flex-wrap:wrap;gap:8px}.praise li{padding:6px 14px;border-radius:999px;background:var(--rs);border:1px solid var(--ln);font-weight:600;font-size:14px}.praise li span{color:var(--mu);font-weight:400}
.appcard{display:flex;align-items:center;gap:12px;margin:0 16px;padding:14px 16px;border:1px solid var(--ln);border-radius:18px;background:var(--sf);color:var(--ink);text-decoration:none;font-size:15px}
.appcard img{flex:none;border-radius:50%}.appcard span{flex:1}.appcard b{display:block;font-weight:600;line-height:1.35}.appcard small{display:block;font-size:13px;color:var(--mu)}
.by a{color:var(--mu)}
.salon footer{gap:4px;border-top:1px solid var(--ln);margin:0 16px;padding-top:12px}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;width:100%;padding:8px 20px;border-radius:14px;font-weight:600;text-decoration:none;text-align:center}
.btn.act{background:var(--act);color:var(--acti);font-size:18px}
.btn.second{background:var(--rs);border:1px solid var(--ln);color:var(--ink)}
.reg{font-size:13px;color:var(--mu)}.reg a{display:inline-block;padding:4px 0}
.bar{position:sticky;bottom:0;z-index:4;display:flex;flex-direction:column;gap:6px;padding:8px 16px calc(8px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--ln);text-align:center}
.bar .btn{min-height:48px}
.small{font-size:14px;line-height:1.4}
.view{display:none;opacity:0;position:fixed;inset:0;z-index:10;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:64px 8px 24px;background:rgba(3,9,22,.97)}
.view:target{display:flex;opacity:1}.view:not(:target){pointer-events:none}
body:has(.view:target)::before{content:'';position:fixed;inset:0;z-index:9;background:rgba(3,9,22,.97)}
.view>div{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;touch-action:pan-y pinch-zoom}.view img{width:100%;height:100%;object-fit:contain}
.view p{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;padding:0 12px;text-align:center}.view p b{white-space:nowrap}
.shutview{position:absolute;top:8px;right:8px;display:flex;align-items:center;gap:6px;min-height:48px;padding:0 16px;border-radius:999px;background:var(--rs);color:var(--ink);font-weight:600;text-decoration:none}
.prev,.nxt{position:absolute;top:50%;display:flex;align-items:center;justify-content:center;width:48px;height:64px;border-radius:12px;background:rgba(21,48,95,.85);color:#fff;font-size:34px;text-decoration:none}
.prev{left:8px}.nxt{right:8px}
.gone{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px 24px 48px}
.gone h1{font-size:24px;line-height:1.25}.gone>p{color:var(--mu);font-size:18px}.gone>p.small{font-size:14px}.shut{width:224px;max-width:100%}
.failed{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;text-align:center;font-size:14px;width:100%;height:100%}
.failed .dot{color:var(--lk)}.failed .btn{font-size:15px;min-height:44px}
.cardbox .failed{font-size:13px}
@media (max-width:899px){.what{margin-top:-20px}.side{display:contents}.widedir{display:none}.hero,.intro{order:0}.what{order:1}.inside{order:2}.praise{order:3}.hours{order:4}.find{order:5}.mycard{order:6}.appcard{order:7}.salon footer{order:8}}
@media (min-width:900px){
.top,.salon,.bar>*{max-width:1144px}
.top{min-height:64px}.brand img{height:40px}
.salon{display:grid;grid-template-columns:calc((100% - 2px)*2/3 - 31px) minmax(0,1fr);grid-template-areas:'who who' 'what side' 'inside inside' 'foot foot';gap:48px 32px;align-items:start;padding-left:16px;padding-right:16px}.salon>section,.what>section,.side>section,.salon .appcard,.salon footer{margin-left:0;margin-right:0;padding-left:0;padding-right:0}.side>.appcard{padding:14px 16px}.side .mycard{align-items:flex-start}
.salon.solo{grid-template-areas:'who who' 'what what' 'side side' 'inside inside' 'foot foot'}
.who{grid-area:who;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);background:var(--sf);border:1px solid var(--ln);border-radius:24px;overflow:hidden}
.hero{border-radius:0;min-height:460px}.hero.plain{min-height:0}
.hero>[data-pic]{position:absolute;inset:0;height:auto}
.panel{display:flex;flex-direction:column;gap:8px;padding:16px 24px 10px}
.intro{gap:4px;margin:0;padding:0}
.who1{font-size:17px}.who2{display:contents}.who2 p{font-size:19px}.all{display:none}
.widedir{order:2;display:flex;flex-direction:column;gap:4px;margin-top:6px;text-align:center}
.share{order:3;align-self:center;min-height:36px;margin:0}
.panel .hours{margin-top:auto;padding:0;gap:4px}.panel .hours h2{font-size:17px}.panel .hours dl{padding:0;border:0;background:none}.panel .hours dl div{padding:2px 0}
h2{font-size:28px}
.what{grid-area:what;margin-top:-16px}.what .services{gap:8px}.side{grid-area:side;display:flex;flex-direction:column;gap:48px;margin-top:-16px}.side.stick{position:sticky;top:24px}.inside{grid-area:inside}
.salon footer{grid-area:foot;flex-direction:row;flex-wrap:wrap;justify-content:space-between;align-items:center}
.solo .side{gap:0;margin-top:0}
.services h3{font-size:16px}.name{font-size:17px}.price{font-size:18px}.list>li{scroll-margin-top:24px}
.cols,.cols.one{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;align-items:start}
.cols.one>div:first-child .list{border-radius:18px;border-bottom:1px solid var(--ln)}.cols.one>div+div .list{border-radius:18px}
.nameplate h1{font-size:44px}.nameplate.long h1{font-size:30px}.plain .nameplate h1{font-size:56px}.plain .nameplate.long h1{font-size:36px}.nameplate{padding:56px 28px 28px}
.inside ul{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.inside li,.inside li:last-child:nth-child(odd){grid-column:auto;aspect-ratio:3/2}.inside li:only-child{grid-column:1/3}
.inside ul:has(li:first-child:nth-last-child(2)),.inside ul:has(li:first-child:nth-last-child(4)){grid-template-columns:1fr 1fr}
.find.narrow,.bar.nobook,.narrowdir{display:none}
.bar{align-items:center}.bar .btn{max-width:420px;margin:0 auto}
}
@media (min-width:900px) and (hover:hover){.row:hover{background:var(--rs)}.inside a:hover img{transform:scale(1.02)}}
${indic}`
}
