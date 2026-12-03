"""Writes HTML for every branded frame (Reel overlays + Story stills).
Run from build/:  python3 scenes.py && node shot.js
Pages named ov-* render with a transparent background (overlays for the Reels).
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
.logo{{position:absolute;top:120px;left:50%;transform:translateX(-50%);height:130px}}
.cap{{font-size:50px;font-weight:600;line-height:1.3;margin-top:28px;max-width:860px}}
.low{{position:absolute;left:84px;right:110px;bottom:330px}}
.cta{{position:absolute;left:0;right:0;bottom:130px;text-align:center;font-size:38px;font-weight:700}}
"""
TOP = "linear-gradient(180deg,rgba(26,21,18,.55) 0,rgba(26,21,18,0) 20%)"
BOT = "linear-gradient(180deg,rgba(26,21,18,0) 50%,rgba(26,21,18,.82) 76%,rgba(26,21,18,.92) 100%)"
GRAD = ("linear-gradient(180deg,rgba(26,21,18,.55) 0,rgba(26,21,18,0) 20%,rgba(26,21,18,0) 50%,"
        "rgba(26,21,18,.88) 76%,rgba(26,21,18,.96) 100%)")
TERRA_BG = (f"<div class='bg' style=\"background:{T} {pat('#B24A22','#D96A3C','#B24A22',1,240)};"
            f"background-size:240px 240px;opacity:.55\"></div><div class='bg' style='background:"
            f"radial-gradient(circle at 50% 48%,{T} 0,{T} 36%,rgba(201,86,41,.35) 82%)'></div>")
INK_BG = (f"<div class='bg' style='background:{INK}'></div><div class='bg' style=\"background:"
          f"{pat(T,TD,T,.34,360)};background-size:360px 360px\"></div><div class='bg' style='background:"
          f"radial-gradient(circle at 50% 50%,rgba(26,21,18,.95) 0,rgba(26,21,18,.95) 40%,rgba(26,21,18,.55) 90%)'></div>")
LOGO = "<img class='logo' src='logo-cream.png'>"


def page(name, body):
    open(name + '.html', 'w').write(
        f"<!doctype html><meta charset=utf-8><style>{CSS}</style><body><div class='s'>{body}</div>")


JACKETS = {
    'rouge': dict(
        name='La veste rouge',
        hook=("Ce wax rouge…", "deviendra ta veste préférée."),
        steps=[("L'atelier · la coupe", "Chaque pièce est tracée, puis coupée à la main."),
               ("Le détail qui compte", "Les motifs placés avec soin, pièce par pièce.")],
        photos=['rouge-modele-2', 'rouge-modele-1', 'rouge-modele-3', 'rouge-modele-4'],
    ),
    'noir': dict(
        name='La veste noire',
        hook=("Du noir, du blanc…", "et une veste qui a du caractère."),
        steps=[("L'atelier · l'entoilage", "L'entoilage est pressé au fer, bien à plat…"),
               ("Le détail qui compte", "…pour une veste qui garde sa forme, jour après jour.")],
        photos=['noir-modele-1', 'noir-modele-2'],
    ),
}

for k, j in JACKETS.items():
    # --- Reel overlays (transparent) ---
    h1, h2 = j['hook']
    page(f'ov-{k}-hook', f"""<div class='bg' style='background:{GRAD}'></div>{LOGO}
<div class='low'><div class='tag'>Du tissu à la veste</div>
<h1 style='margin-top:34px;font-size:96px'>{h1}<br><i>{h2}</i></h1></div>""")
    for i, (tag, cap) in enumerate(j['steps'], 1):
        page(f'ov-{k}-step{i}', f"""<div class='bg' style='background:{TOP}'></div><div class='bg' style='background:{BOT}'></div>{LOGO}
<div class='low'><div class='tag'>{tag}</div><div class='cap'>{cap}</div></div>""")
    page(f'ov-{k}-photo', f"""<div class='bg' style='background:{TOP}'></div><div class='bg' style='background:{BOT}'></div>{LOGO}
<div class='low'><div class='tag'>Le résultat</div><h1 style='margin-top:30px;font-size:96px'>{j['name']}</h1></div>""")
    # --- Reel full cards (opaque) ---
    page(f'{k}-reveal', f"""{TERRA_BG}{LOGO}
<div class='z' style='padding-top:700px;text-align:center'><div class='tag' style='background:{CREAM};color:{T}'>Quelques jours plus tard</div>
<h1 style='font-size:170px;margin-top:50px'>Et voilà<br><i>le résultat.</i></h1></div>""")
    page(f'{k}-end', f"""{INK_BG}
<div class='z' style='text-align:center;padding-top:420px'><img src='logo-cream.png' style='height:240px'>
<h1 style='font-size:120px;margin-top:110px'>{j['name']}</h1>
<div style='font-family:FSerif;font-style:italic;font-size:62px;color:{SAND};margin-top:24px'>confectionnée par Folashade</div>
<div class='badge' style='margin-top:90px;background:{T};color:{CREAM}'>Découvre la collection · lien en bio</div>
<div style='font-size:36px;font-weight:600;margin-top:46px;letter-spacing:.06em'>folashadewax.com</div></div>""")

    # --- Story stills ---
    hero = j['photos'][0]
    page(f'story-{k}-avant-apres', f"""<div class='bg' style='background:{INK}'></div>
<img src='../out/photos/{k}-tissu.jpg' style='position:absolute;left:0;top:0;width:1080px;height:960px;object-fit:cover'>
<img src='../out/photos/{hero}.jpg' style='position:absolute;left:0;top:960px;width:1080px;height:960px;object-fit:cover;object-position:50% 22%'>
<div class='bg' style='background:linear-gradient(180deg,rgba(26,21,18,.6) 0,rgba(26,21,18,0) 18%,rgba(26,21,18,0) 66%,rgba(26,21,18,.88) 82%,rgba(26,21,18,.96) 100%)'></div>
<div style='position:absolute;left:0;right:0;top:952px;height:16px;background:{T}'></div>
<div style='position:absolute;left:50%;top:960px;transform:translate(-50%,-50%);width:200px;height:200px;border-radius:50%;background:{T};border:10px solid {CREAM};display:flex;align-items:center;justify-content:center;font-size:100px;color:{CREAM};font-weight:700'>↓</div>
<img class='logo' src='logo-cream.png' style='height:120px;top:100px'>
<div class='tag' style='position:absolute;left:70px;top:820px'>Le tissu</div>
<div class='tag' style='position:absolute;right:70px;top:1080px'>La veste</div>
<div style='position:absolute;left:84px;right:84px;bottom:230px'><h1 style='font-size:92px'>{j['name']}<br><i>du tissu au résultat.</i></h1></div>
<div class='cta' style='bottom:120px'>Découvre la collection · lien en bio</div>""")
    for n, ph in enumerate(j['photos'], 1):
        page(f'story-{k}-veste-{n}', f"""<img class='full' src='../out/photos/{ph}.jpg' style='object-position:{"35%" if ph=="rouge-modele-4" else "50%"} 25%'>
<div class='bg' style='background:{GRAD}'></div><img class='logo' src='logo-cream.png' style='height:120px;top:110px'>
<div style='position:absolute;left:90px;right:90px;bottom:250px'><div class='tag'>Du tissu à la veste</div>
<h1 style='font-size:100px;margin-top:34px'>{j['name']}</h1>
<div style='font-family:FSerif;font-style:italic;font-size:54px;color:{SAND};margin-top:14px'>confectionnée par Folashade</div></div>
<div class='cta'>Découvre la collection · lien en bio</div>""")
print('ok')
