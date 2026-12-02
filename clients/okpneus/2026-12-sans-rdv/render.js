// Renders the OK Pneus "sans rendez-vous" week visuals (brand: banner Sam sent).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = process.argv[2];
const PHOTO = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(OUT, 'banniere-sam.jpg')).toString('base64');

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

const V = [];
const add = (name, w, h, body) => V.push({ name, w, h, body });

// 1. Launch card 4:5
{ const u = 30; add('J1_nouveau-sans-rdv_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="pill" style="font-size:${u*1.3}px;margin-bottom:${u*1}px">NOUVEAU</div>
  <div class="h" style="font-size:${u*4.58}px">Changement<br>de pneus</div>
  <div class="sub" style="font-size:${u*2.1}px;margin:${u*.9}px 0 ${u*1.6}px">et vidange d'huile</div>
  <div class="band" style="font-size:${u*3.5}px">Sans rendez-vous</div>
  <div class="sub" style="font-size:${u*1.6}px;margin-top:${u*1.2}px">Pas d'appel. Pas d'attente au téléphone.<br>Tu arrives, on s'en occupe.</div>
  </div>${footer(u)}</div>`); }

// 2. Story 9:16 launch
{ const u = 32; add('J1_story-sans-rdv_9x16', 1080, 1920, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*2.2}px;margin-bottom:${u*1.2}px">Tes pneus d'hiver<br>sont pas encore posés?</div>
  <div class="h" style="font-size:${u*5.63}px">Viens<br><span class="gold">direct.</span></div>
  <div class="band" style="font-size:${u*3.17}px;margin-top:${u*2}px">Sans rendez-vous</div>
  <div class="sub" style="font-size:${u*1.8}px;margin-top:${u*2}px">Pneus + vidange d'huile<br>Lundi au samedi · 8 h à 17 h</div>
  </div>${footer(u)}</div>`); }

// 3-6. Carousel "comment ça marche"
{ const u = 30;
  add('J5_carrousel-1_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="h" style="font-size:${u*3.87}px">Sans rendez-vous,<br><span class="gold">ça marche</span><br>comment?</div>
   <div class="sub" style="font-size:${u*1.9}px;margin-top:${u*2}px">3 étapes. Zéro appel.</div>
   <div class="sub" style="font-size:${u*1.5}px;margin-top:${u*3}px;opacity:.7">Glisse →</div></div>${footer(u)}</div>`);
  const steps = [
    ['1', 'Tu arrives', 'Au 2985 Ch. Gascon, du lundi au samedi, entre 8 h et 17 h. Pas besoin d\'appeler avant.'],
    ['2', 'On s\'en occupe', 'Changement de pneus ou vidange d\'huile : l\'équipe prend ton auto en main.'],
    ['3', 'Tu repars', 'Prêt pour l\'hiver. Et si on voit autre chose, on t\'en parle franchement.'],
  ];
  steps.forEach(([n, t, d], i) => add(`J5_carrousel-${i + 2}_4x5`, 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="num" style="width:${u*6}px;height:${u*6}px;font-size:${u*3.52}px;margin-bottom:${u*1.6}px">${n}</div>
   <div class="h" style="font-size:${u*4.4}px">${t}</div>
   <div class="sub" style="font-size:${u*1.9}px;line-height:1.35;max-width:${u*30}px;margin-top:${u*1.4}px">${d}</div></div>${footer(u)}</div>`));
}

// 7. Samedi
{ const u = 30; add('J3_samedi-ouvert_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*2.2}px">Ta semaine est pleine?</div>
  <div class="h" style="font-size:${u*5}px;margin:${u*.6}px 0">On est ouverts<br><span class="gold">le samedi.</span></div>
  <div class="band" style="font-size:${u*2.2}px;margin-top:${u*.8}px">8 h à 17 h · Sans rendez-vous</div>
  <div class="sub" style="font-size:${u*1.8}px;margin-top:${u*1.8}px">Pneus d'hiver · Vidange d'huile</div></div>${footer(u)}</div>`); }

// 8. Vidange
{ const u = 30; add('J6_vidange-huile_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="h" style="font-size:${u*4.2}px">Vidange<br>d'huile</div>
  <div class="band" style="font-size:${u*3.34}px;margin:${u*1.4}px 0">Sans rendez-vous</div>
  <div class="sub" style="font-size:${u*1.7}px;line-height:1.35;max-width:${u*32}px">Le froid épaissit l'huile et force ton moteur au démarrage.<br><span class="gold">Une huile fraîche, c'est un hiver plus doux pour ton moteur.</span></div></div>${footer(u)}</div>`); }

// 9. Dimanche engagement
{ const u = 30; add('J4_lundi-8h_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*2.2}px">Encore tes pneus d'été?</div>
  <div class="h" style="font-size:${u*6.51}px;margin:${u*.6}px 0">Lundi<br><span class="gold">8 h.</span></div>
  <div class="sub" style="font-size:${u*2.1}px">On t'attend. Pas besoin d'appeler.</div>
  <div class="band" style="font-size:${u*3.2}px;margin-top:${u*1.8}px">Sans rendez-vous</div></div>${footer(u)}</div>`); }

// 10. Mercredi : pas d'excuse
{ const u = 30; add('J7_pas-dexcuse_4x5', 1080, 1350, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="sub" style="font-size:${u*1.55}px;line-height:1.55;opacity:.8"><s>« J'ai pas eu le temps d'appeler »</s><br><s>« Y'avait pas de place avant janvier »</s><br><s>« Je les poserai la semaine prochaine »</s></div>
  <div class="h" style="font-size:${u*4.4}px;margin-top:${u*1.2}px">Plus<br><span class="gold">d'excuse.</span></div>
  <div class="band" style="font-size:${u*3.2}px;margin-top:${u*1.6}px">Sans rendez-vous</div></div>${footer(u)}</div>`); }

// 11. Story samedi 9:16
{ const u = 32; add('J3_story-samedi_9x16', 1080, 1920, `<div class="c" style="--u:${u}px">${top(u)}
  <div class="h" style="font-size:${u*5.28}px">Samedi<br><span class="gold">8 h – 17 h</span></div>
  <div class="sub" style="font-size:${u*2.2}px;margin-top:${u*1.6}px">Pneus + vidange d'huile</div>
  <div class="band" style="font-size:${u*3.17}px;margin-top:${u*2}px">Sans rendez-vous</div></div>${footer(u)}</div>`); }

// 12-13. Google Business 4:3
{ const u = 26;
  add('GBP_sans-rdv_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="h" style="font-size:${u*4.05}px;margin-top:${u*2}px">Pneus & vidange d'huile</div>
   <div class="band" style="font-size:${u*3.87}px;margin-top:${u*1.4}px">Sans rendez-vous</div></div>${footer(u)}</div>`);
  add('GBP_vidange_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="h" style="font-size:${u*4.05}px;margin-top:${u*2}px">Vidange d'huile</div>
   <div class="sub" style="font-size:${u*2}px;margin-top:${u*.6}px">Passe quand ça te convient</div>
   <div class="band" style="font-size:${u*3.52}px;margin-top:${u*1.2}px">Sans rendez-vous</div></div>${footer(u)}</div>`);
}

// 14. Hero: Sam's real banner photo on a 4:5 frame
{ const u = 30; add('J2_photo-banniere_4x5', 1080, 1350, `<div class="c" style="--u:${u}px;justify-content:flex-start">
  <div style="padding-top:${u*3}px;--b:40px" class="brand">OK Pneus Mécanique · Terrebonne</div>
  <div class="h" style="font-size:${u*3.7}px;margin-top:${u*1.6}px">Vous l'avez vue<br><span class="gold">sur Ch. Gascon?</span></div>
  <img src="${PHOTO}" style="width:100%;margin-top:${u*2}px;border-top:6px solid #E9B44C;border-bottom:6px solid #E9B44C">
  <div class="sub" style="font-size:${u*2}px;margin-top:${u*1.8}px">C'est officiel : on vous prend <span class="gold">sans rendez-vous.</span></div></div>`); }


// GBP 4:3 extras
{ const u = 26;
  add('GBP_samedi_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="h" style="font-size:${u*4.4}px">Ouverts <span class="gold">le samedi</span></div>
   <div class="band" style="font-size:${u*3}px;margin-top:${u*1.2}px">8 h à 17 h · Sans rendez-vous</div></div>${footer(u)}</div>`);
  add('GBP_lundi_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="sub" style="font-size:${u*1.9}px">Pneus d'hiver pas encore posés?</div>
   <div class="h" style="font-size:${u*5}px;margin-top:${u*.4}px">Lundi <span class="gold">dès 8 h</span></div>
   <div class="band" style="font-size:${u*3}px;margin-top:${u*1.2}px">Sans rendez-vous</div></div>${footer(u)}</div>`);
  add('GBP_comment_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="h" style="font-size:${u*3.6}px">Sans rendez-vous,<br><span class="gold">en 3 étapes</span></div>
   <div class="sub" style="font-size:${u*1.9}px;margin-top:${u*1.2}px;white-space:nowrap">1. Vous arrivez &nbsp;·&nbsp; 2. On s'en occupe &nbsp;·&nbsp; 3. Vous repartez</div></div>${footer(u)}</div>`);
  add('GBP_excuse_4x3', 1200, 900, `<div class="c" style="--u:${u}px">${top(u)}
   <div class="sub" style="font-size:${u*1.6}px;opacity:.8"><s>« Pas eu le temps d'appeler »</s></div>
   <div class="h" style="font-size:${u*4.6}px;margin-top:${u*.6}px">Plus <span class="gold">d'excuse.</span></div>
   <div class="band" style="font-size:${u*3}px;margin-top:${u*1.2}px">Sans rendez-vous</div></div>${footer(u)}</div>`);
}

(async () => {
  const b = await chromium.launch();
  for (const v of V) {
    const p = await b.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1 });
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS} .c{width:${v.w}px;height:${v.h}px}</style></head><body>${v.body}</body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, v.name + '.png') });
    await p.close();
  }
  await b.close();
  console.log(V.length + ' visuels');
})();
