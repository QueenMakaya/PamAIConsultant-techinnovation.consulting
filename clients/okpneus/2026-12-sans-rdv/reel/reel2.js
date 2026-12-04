const { chromium } = require('playwright');
const path = require('path');
const OUT = process.argv[2];
const CSS = `@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@700&family=Montserrat:wght@700;800&display=block');
*{margin:0;padding:0;box-sizing:border-box} body{background:transparent;width:1080px;height:1920px;position:relative;overflow:hidden}
.cap{position:absolute;left:0;right:0;top:1300px;display:flex;flex-direction:column;align-items:center;gap:18px}
.t{font-family:Oswald;font-weight:700;text-transform:uppercase;font-size:110px;line-height:1;color:#fff;background:rgba(31,27,28,.82);padding:18px 40px 22px}
.g{color:#E9B44C}
.s{font-family:Montserrat;font-weight:700;font-size:44px;color:#1f1b1c;background:#E9B44C;padding:10px 28px}
.tag{position:absolute;top:110px;left:0;right:0;text-align:center;font-family:Montserrat;font-weight:800;font-size:40px;letter-spacing:.06em;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.7)}`;
const C = {
  sign: ['<span class="g">2985</span> Ch. Gascon', 'Terrebonne'],
  arrive: ['Tu arrives...', ''],
  entre: ['Tu entres...', 'Pas besoin d\'appeler avant'],
  accueil: ['...<span class="g">on t\'accueille.</span>', ''],
  auto: ['On s\'occupe', ''],
  auto2: ['<span class="g">de ton auto.</span>', ''],
  pneus: ['Pneus d\'hiver', 'Changement · Vidange · Entretien'],
  bays: ['<span class="g">Sans</span> rendez-vous', 'Lundi au samedi · 8 h à 17 h'],
};
(async () => {
  const b = await chromium.launch();
  for (const [k, [t, s]] of Object.entries(C)) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
      <div class="tag">OK PNEUS MÉCANIQUE</div>
      <div class="cap"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div></body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, k + '.png'), omitBackground: true });
    await p.close();
  }
  await b.close();
})();
