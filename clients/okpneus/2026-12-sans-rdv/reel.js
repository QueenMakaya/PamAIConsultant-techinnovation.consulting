const { chromium } = require('playwright');
const path = require('path');
const OUT = process.argv[2];
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Montserrat:wght@600;800&display=block');
*{margin:0;padding:0;box-sizing:border-box}
body{background:#1f1b1c;color:#fff;font-family:Montserrat,sans-serif;overflow:hidden}
.m{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;padding:0 50px}
.c{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;text-align:center;
 background:
  radial-gradient(ellipse at 20% 10%, rgba(255,255,255,.07), transparent 55%),
  repeating-linear-gradient(115deg, rgba(255,255,255,.025) 0 18px, transparent 18px 46px),
  #231e1f;}
.brand{font-family:Montserrat;font-weight:800;letter-spacing:.06em;font-size:var(--b);color:#fff;opacity:.92}
.rule{display:flex;align-items:center;gap:14px;margin:calc(var(--u)*1.2) 0}
.rule i{display:block;width:calc(var(--u)*7);height:3px;background:#E9B44C}
.rule b{display:block;width:12px;height:12px;border-radius:50%;background:#E9B44C}
.h{font-family:Oswald;font-weight:700;text-transform:uppercase;line-height:.95;letter-spacing:.01em}
.band{background:#E9B44C;color:#1f1b1c;font-family:Oswald;font-weight:700;text-transform:uppercase;
 padding:calc(var(--u)*.6) calc(var(--u)*2.2);clip-path:polygon(3% 0,100% 0,97% 100%,0 100%);line-height:1;white-space:nowrap}
.sub{font-weight:600;color:#f2ece4}
.gold{color:#E9B44C}
.phone{font-family:Oswald;font-weight:700;letter-spacing:.02em}
.addr{font-weight:600;opacity:.85}
.pill{border:3px solid #E9B44C;border-radius:999px;padding:.35em 1.1em;font-weight:800;color:#E9B44C;display:inline-block}
.num{font-family:Oswald;font-weight:700;color:#1f1b1c;background:#E9B44C;border-radius:50%;display:flex;align-items:center;justify-content:center}
`;
function footer(u) {
  return `<div style="padding:${u*1.2}px 0 ${u*2}px;text-align:center;flex:none">
   <div class="phone" style="font-size:${u*2.8}px">(450) 477-6447</div>
   <div class="addr" style="font-size:${u*1.3}px;margin-top:${u*.4}px;white-space:nowrap">2985 Ch. Gascon, Terrebonne · Lun–Sam 8 h à 17 h</div></div>`;
}
const top = (u) => `<div style="padding-top:${u*2.4}px;text-align:center;flex:none"><div class="brand" style="--b:${u*1.8}px">OK Pneus Mécanique</div><div class="rule" style="--u:${u}px;justify-content:center"><i></i><b></b><i></i></div></div><div class="m">`;


const u = 32;
const P = [];
P.push(['reel_intro', `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*2.4}px">Pas de rendez-vous?</div>
  <div class="h" style="font-size:${u*6.2}px;margin-top:${u*.8}px">Pas de<br><span class="gold">problème.</span></div>
  </div>${footer(u)}</div>`, false]);
// middle frame: transparent window 1080x608 at y=656
P.push(['reel_mid', `<div style="width:1080px;height:1920px;position:relative">
  <div class="c" style="position:absolute;top:0;left:0;width:1080px;height:656px;justify-content:flex-end;padding-bottom:50px">
    <div class="brand" style="--b:${u*1.8}px;position:absolute;top:${u*2.4}px;left:0;right:0">OK Pneus Mécanique</div>
    <div class="h" style="font-size:${u*4.4}px">Tu arrives...</div></div>
  <div class="c" style="position:absolute;top:1264px;left:0;width:1080px;height:656px;justify-content:flex-start;padding-top:50px">
    <div class="h" style="font-size:${u*4.4}px"><span class="gold">...on t'accueille.</span></div>
    <div class="sub" style="font-size:${u*2}px;margin-top:${u*1}px">Pas besoin d'appeler avant.</div></div>
  <div style="position:absolute;top:650px;left:0;right:0;height:6px;background:#E9B44C"></div>
  <div style="position:absolute;top:1264px;left:0;right:0;height:6px;background:#E9B44C"></div>
 </div>`, true]);
P.push(['reel_outro', `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*2.1}px">Pneus · Vidange d'huile · Entretien</div>
  <div class="band" style="font-size:${u*3.3}px;margin-top:${u*1.4}px">Sans rendez-vous</div>
  <div class="sub" style="font-size:${u*2.1}px;margin-top:${u*1.6}px">Lundi au samedi · 8 h à 17 h</div>
  </div>${footer(u)}</div>`, false]);
(async () => {
  const b = await chromium.launch();
  for (const [name, body, transparent] of P) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    const bg = transparent ? 'body{background:transparent}' : '';
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS} .c{width:1080px;height:1920px} ${bg}</style></head><body>${body}</body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, name + '.png'), omitBackground: transparent });
    await p.close();
  }
  await b.close();
})();
