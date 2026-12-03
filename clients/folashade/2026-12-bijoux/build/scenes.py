"""Writes HTML for every branded frame (Reel overlays + cards + Story stills).
Run from build/:  python3 scenes.py && node shot.js
Pages named ov-* render with a transparent background (overlays for the Reel).
Design system copied from 2026-12-tissu-a-veste/build/scenes.py.
"""
import urllib.parse

T = '#C95629'; TD = '#9E3F1C'; SAND = '#F1DCCD'; CREAM = '#FBF7F2'; INK = '#1A1512'


def pat(c1, c2, c3, op=1, size=200):
    def ring(cx, cy, r):
        return (f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='none' stroke='{c1}' stroke-width='{r*0.22}'/>"
                f"<circle cx='{cx}' cy='{cy}' r='{r*0.62}' fill='none' stroke='{c2}' stroke-width='{r*0.2}'/>"
                f"<circle cx='{cx}' cy='{cy}' r='{r*0.26}' fill='{c3}'/>")
    svg = (f"<svg xmlns='http://www.w3.org/2000/svg' width='{size}' height='{size}' opacity='{op}'>"
           f"{ring(size*.25,size*.25,size*.2)}{ring(size*.75,size*.75,size*.11)}</svg>")
    return "url(data:image/svg+xml," + urllib.parse.quote(svg, safe="") + ")"


FS = 'node_modules/@fontsource'
CSS = f"""
@font-face{{font-family:FSerif;src:url({FS}/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2)}}
@font-face{{font-family:FSerif;font-style:italic;src:url({FS}/dm-serif-display/files/dm-serif-display-latin-400-italic.woff2)}}
@font-face{{font-family:FSans;font-weight:400;src:url({FS}/inter/files/inter-latin-400-normal.woff2)}}
@font-face{{font-family:FSans;font-weight:600;src:url({FS}/inter/files/inter-latin-600-normal.woff2)}}
@font-face{{font-family:FSans;font-weight:700;src:url({FS}/inter/files/inter-latin-700-normal.woff2)}}
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{background:transparent}}
body{{font-family:FSans;-webkit-font-smoothing:antialiased;color:{CREAM}}}
.s{{position:relative;overflow:hidden;width:1080px;height:1920px}}
.bg{{position:absolute;inset:0}} .z{{position:relative}}
.full{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}}
h1{{font-family:FSerif;font-weight:400;font-size:104px;line-height:1.04;letter-spacing:-.01em}}
h1 i{{color:{SAND}}}
.tag{{display:inline-block;background:{T};color:{CREAM};font-weight:700;font-size:30px;letter-spacing:.16em;text-transform:uppercase;padding:16px 30px;border-radius:999px}}
.badge{{display:inline-block;background:{CREAM};color:{T};font-weight:700;font-size:40px;padding:20px 38px;border-radius:999px}}
.logo{{position:absolute;top:110px;left:50%;transform:translateX(-50%);height:120px}}
.cap{{font-size:46px;font-weight:600;line-height:1.3;margin-top:26px;max-width:820px}}
.sub{{font-family:FSerif;font-style:italic;font-size:54px;color:{SAND};margin-top:18px;line-height:1.15}}
.low{{position:absolute;left:84px;right:130px;bottom:380px}}
.cta{{position:absolute;left:0;right:0;bottom:270px;text-align:center;font-size:38px;font-weight:700;letter-spacing:.01em}}
.cell{{position:absolute;overflow:hidden;border-radius:28px}}
.cell img{{width:100%;height:100%;object-fit:cover;display:block}}
.frame{{position:absolute;overflow:hidden;border-radius:36px;border:10px solid {CREAM};box-shadow:0 30px 80px rgba(26,21,18,.45)}}
.frame img{{width:100%;height:100%;object-fit:cover;display:block}}
"""
TOP = "linear-gradient(180deg,rgba(26,21,18,.6) 0,rgba(26,21,18,0) 18%)"
# Stronger than the tissu version: the jewellery photos sit on bright satin, so the
# bottom text block needs a near-opaque floor to stay readable.
BOT = ("linear-gradient(180deg,rgba(26,21,18,0) 42%,rgba(26,21,18,.78) 62%,"
       "rgba(26,21,18,.93) 78%,rgba(26,21,18,.97) 100%)")
GRAD = f"{TOP},{BOT}"
TERRA_BG = (f"<div class='bg' style=\"background:{T} {pat('#B24A22','#D96A3C','#B24A22',1,240)};"
            f"background-size:240px 240px;opacity:.55\"></div><div class='bg' style='background:"
            f"radial-gradient(circle at 50% 48%,{T} 0,{T} 36%,rgba(201,86,41,.35) 82%)'></div>")
INK_BG = (f"<div class='bg' style='background:{INK}'></div><div class='bg' style=\"background:"
          f"{pat(T,TD,T,.34,360)};background-size:360px 360px\"></div><div class='bg' style='background:"
          f"radial-gradient(circle at 50% 50%,rgba(26,21,18,.95) 0,rgba(26,21,18,.95) 40%,rgba(26,21,18,.55) 90%)'></div>")
LOGO = "<img class='logo' src='logo-cream.png'>"
CTA = "<div class='cta'>Magasine en ligne · lien en bio</div>"
P = '../out/photos/'


def page(name, body):
    open(name + '.html', 'w').write(
        f"<!doctype html><meta charset=utf-8><style>{CSS}</style><body><div class='s'>{body}</div>")


def img(name, pos='50% 50%', cls='full', extra=''):
    return f"<img class='{cls}' src='{P}{name}.jpg' style='object-position:{pos};{extra}'>"


def cell(name, x, y, w, h, pos='50% 50%'):
    return (f"<div class='cell' style='left:{x}px;top:{y}px;width:{w}px;height:{h}px'>"
            f"<img src='{P}{name}.jpg' style='object-position:{pos}'></div>")


# ---------------------------------------------------------------- Stories
# 1. Cover / hook
page('story-01-cover', f"""{img('porte-veste-collier', '50% 30%')}
<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Collection bijoux</div>
<h1 style='margin-top:34px;font-size:118px'>Les bijoux<br><i>Folashade</i></h1>
<div class='cap'>Dorés, gravés, pleins de caractère.</div></div>{CTA}""")

# 2. Colliers: duo stacked
page('story-02-colliers', f"""<div class='bg' style='background:{INK}'></div>
{cell('collier-pierre-verte-detail', 0, 0, 1080, 760, '50% 60%').replace("border-radius:28px", "border-radius:0")}
{cell('collier-coquillage-detail', 0, 776, 1080, 760, '50% 58%').replace("border-radius:28px", "border-radius:0")}
<div style='position:absolute;left:0;right:0;top:752px;height:24px;background:{T}'></div>
<div class='bg' style='background:linear-gradient(180deg,rgba(26,21,18,.55) 0,rgba(26,21,18,0) 16%,rgba(26,21,18,0) 58%,rgba(26,21,18,.9) 74%,rgba(26,21,18,1) 82%)'></div>
{LOGO}
<div class='low'><div class='tag'>Les colliers</div>
<h1 style='margin-top:30px;font-size:100px'>Un collier,<br><i>tout un style.</i></h1></div>{CTA}""")

# 3. Boucles d'oreilles: 2x2 grid on ink
G = 24; X0 = 60; W2 = (1080 - 2 * X0 - G) // 2; H2 = 430; Y0 = 300
page('story-03-boucles', f"""{INK_BG}{LOGO}
{cell('boucles-triangles', X0, Y0, W2, H2, '50% 62%')}
{cell('boucles-anneaux', X0 + W2 + G, Y0, W2, H2, '50% 58%')}
{cell('boucles-ailes', X0, Y0 + H2 + G, W2, H2, '50% 50%')}
{cell('boucles-disques-graves', X0 + W2 + G, Y0 + H2 + G, W2, H2, '50% 55%')}
<div style='position:absolute;left:84px;right:130px;bottom:380px'><div class='tag'>Boucles d'oreilles</div>
<h1 style='margin-top:28px;font-size:92px'>Des boucles<br><i>qui attirent l'œil.</i></h1></div>{CTA}""")

# 4. Bracelets: hero full bleed (orange stone echoes the terracotta)
page('story-04-bracelets', f"""{img('bracelet-pierre-orange', '50% 40%')}
<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Les bracelets</div>
<h1 style='margin-top:30px'>La manchette<br><i>qui se remarque.</i></h1></div>{CTA}""")

# 5. Bracelets: trio
W3 = 1080 - 2 * X0; H3 = 280
page('story-05-bracelets-trio', f"""{TERRA_BG}{LOGO}
{cell('bracelet-pierre-bleue', X0, 300, W3, H3, '50% 52%')}
{cell('bracelet-pierre-bordeaux', X0, 300 + H3 + G, W3, H3, '50% 55%')}
{cell('bracelet-noir-dore', X0, 300 + 2 * (H3 + G), W3, H3, '50% 52%')}
<div style='position:absolute;left:84px;right:130px;bottom:380px'>
<h1 style='font-size:92px'>Bleu, bordeaux<br><i>ou noir et doré?</i></h1></div>
<div class='cta' style='color:{CREAM}'>Magasine en ligne · lien en bio</div>""")

# 6. Bagues
page('story-06-bagues', f"""{img('bagues-duo', '42% 60%')}
<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Les bagues</div>
<h1 style='margin-top:30px'>Choisis la tienne<br><i>(ou deux).</i></h1></div>{CTA}""")

# 7. Porté: the cowrie ear cuff
page('story-07-porte', f"""{img('porte-ear-cuff-cauris', '62% 40%')}
<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Porté</div>
<h1 style='margin-top:30px'>Les cauris,<br><i>autrement.</i></h1>
<div class='cap'>Un bijou d'oreille qui fait jaser.</div></div>{CTA}""")

# 8. Mosaic: 3x3 of pieces
GM = 16; XM = 60; WM = (1080 - 2 * XM - 2 * GM) // 3; HM = 285; YM = 300
MOS = [('collier-coquillage', '50% 70%'), ('boucles-triangles', '50% 62%'), ('bracelet-pierre-bleue', '50% 52%'),
       ('collier-spirale', '50% 55%'), ('collier-disques', '50% 40%'), ('boucles-anneaux', '50% 58%'),
       ('bracelet-grave', '50% 48%'), ('collier-pierre-verte', '50% 75%'), ('boucles-disques-croix', '50% 45%')]
cells = ''.join(cell(n, XM + (i % 3) * (WM + GM), YM + (i // 3) * (HM + GM), WM, HM, p) for i, (n, p) in enumerate(MOS))
page('story-08-mosaique', f"""{INK_BG}{LOGO}{cells}
<div style='position:absolute;left:84px;right:130px;bottom:380px'><div class='tag'>Toute la collection</div>
<h1 style='margin-top:26px;font-size:92px'>C'est lequel,<br><i>ton préféré?</i></h1></div>{CTA}""")

# 9. Gift angle (December)
page('story-09-cadeau', f"""{TERRA_BG}{LOGO}
<div class='frame' style='left:90px;top:330px;width:900px;height:720px;transform:rotate(-2deg)'>
<img src='{P}presentoir-colliers-bracelets.jpg' style='object-position:50% 45%'></div>
<div style='position:absolute;left:84px;right:130px;bottom:380px'><div class='tag' style='background:{CREAM};color:{T}'>Pour Noël</div>
<h1 style='margin-top:30px;font-size:100px'>L'idée cadeau<br><i>qui fait plaisir.</i></h1>
<div class='cap' style='font-size:44px'>Un bijou qui a du caractère, pour elle… ou pour toi.</div></div>
<div class='cta' style='color:{CREAM}'>Magasine en ligne · lien en bio</div>""")

# 10. Closing CTA
page('story-10-cta', f"""{INK_BG}
<div class='z' style='text-align:center;padding-top:330px'><img src='logo-cream.png' style='height:200px'>
<h1 style='font-size:112px;margin-top:100px'>Trouve ton bijou<br><i>pour les Fêtes.</i></h1>
<div class='frame' style='position:relative;margin:80px auto 0;width:820px;height:440px;border-color:{T}'>
<img src='{P}presentoir-boucles.jpg' style='object-position:35% 50%'></div>
<div class='badge' style='margin-top:70px;background:{T};color:{CREAM}'>Magasine en ligne · lien en bio</div>
<div style='font-size:36px;font-weight:600;margin-top:36px;letter-spacing:.06em'>folashadewax.com</div></div>""")

# ---------------------------------------------------------------- Reel
page('ov-hook', f"""<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Collection bijoux</div>
<h1 style='margin-top:34px;font-size:112px'>Les bijoux<br><i>Folashade</i></h1>
<div class='cap'>Dorés, gravés, pleins de caractère.</div></div>""")

REEL = [  # overlay name, tag, caption
    ('colliers', 'Les colliers', "Un collier,<br><i>tout un style.</i>"),
    ('coquillage', 'Les colliers', "Le coquillage,<br><i>serti de doré.</i>"),
    ('boucles', "Boucles d'oreilles", "Des boucles<br><i>qui attirent l'œil.</i>"),
    ('anneaux', "Boucles d'oreilles", "Gravées,<br><i>jusqu'au détail.</i>"),
    ('bracelets', 'Les bracelets', "La manchette<br><i>qui se remarque.</i>"),
    ('bleu', 'Les bracelets', "Une touche<br><i>de bleu.</i>"),
    ('bagues', 'Les bagues', "Choisis la tienne<br><i>(ou deux).</i>"),
]
for k, tag, cap in REEL:
    page(f'ov-{k}', f"""<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>{tag}</div><h1 style='margin-top:30px;font-size:100px'>{cap}</h1></div>""")

page('reel-cadeau', f"""{TERRA_BG}{LOGO}
<div class='z' style='padding-top:690px;text-align:center'><div class='tag' style='background:{CREAM};color:{T}'>Pour Noël</div>
<h1 style='font-size:140px;margin-top:50px'>L'idée cadeau<br><i>qui fait plaisir.</i></h1></div>""")

page('reel-end', f"""{INK_BG}
<div class='z' style='text-align:center;padding-top:440px'><img src='logo-cream.png' style='height:200px'>
<h1 style='font-size:120px;margin-top:100px'>Les bijoux</h1>
<div style='font-family:FSerif;font-style:italic;font-size:62px;color:{SAND};margin-top:20px'>chez Folashade</div>
<div class='badge' style='margin-top:90px;background:{T};color:{CREAM}'>Disponible · lien en bio</div>
<div style='font-size:36px;font-weight:600;margin-top:46px;letter-spacing:.06em'>folashadewax.com</div></div>""")
print('ok')
