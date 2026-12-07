"""CHAFRIC visual toolkit: the same look every month.

Brand tokens come from the CHAFRIC poster (see clients/chafric/README.md):
navy #041C4F, gold #B57A16 / #E1A135, red #B4372C, cream #F5F6F9.
Fonts: Bebas Neue (titles) and Montserrat (text), downloaded once to a cache.

Formats
  carousel card : 1080 x 1350 (4:5)  -> Instagram + Facebook carousels
  story         : 1080 x 1920 (9:16) -> Stories
  linkedin      : photos only, long edge <= 1600

Rules baked in (see README): no photos of minors, no names on faces we have
not confirmed, nothing between square brackets on a card.
"""
from __future__ import annotations

import os
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

NAVY = (4, 28, 79)
GOLD = (181, 122, 22)
GOLDF = (225, 161, 53)
RED = (180, 55, 44)
CREAM = (245, 246, 249)
WHITE = (255, 255, 255)
INK = (11, 24, 56)
MUTED = (90, 102, 132)

W, H = 1080, 1350
SW, SH = 1080, 1920

_FONT_DIR = Path(os.environ.get("CHAFRIC_FONTS", Path.home() / ".cache" / "chafric-fonts"))
_FONT_URLS = {
    "BebasNeue-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/bebasneue/BebasNeue-Regular.ttf",
    "Montserrat.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf",
}


def _font_path(name: str) -> str:
    _FONT_DIR.mkdir(parents=True, exist_ok=True)
    p = _FONT_DIR / name
    if not p.exists():
        urllib.request.urlretrieve(_FONT_URLS[name], p)
    return str(p)


def bebas(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(_font_path("BebasNeue-Regular.ttf"), size)


def mont(size: int, weight: int = 500) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(_font_path("Montserrat.ttf"), size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


# ---------------------------------------------------------------- helpers
def load(path: str) -> Image.Image:
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    return im.convert("RGB")


def cover(im: Image.Image, w: int, h: int, fx: float = 0.5, fy: float = 0.5) -> Image.Image:
    """Scale to fill w x h, then crop around the focus point (fx, fy in 0..1)."""
    s = max(w / im.width, h / im.height)
    nw, nh = round(im.width * s), round(im.height * s)
    im = im.resize((nw, nh), Image.LANCZOS)
    x = min(max(round(fx * nw - w / 2), 0), nw - w)
    y = min(max(round(fy * nh - h / 2), 0), nh - h)
    return im.crop((x, y, x + w, y + h))


def vgrad(w: int, h: int, color, a0: int, a1: int) -> Image.Image:
    """Vertical alpha gradient layer (RGBA), alpha a0 at top -> a1 at bottom."""
    import numpy as np
    alpha = np.linspace(a0, a1, h).astype("uint8")[:, None].repeat(w, axis=1)
    arr = np.zeros((h, w, 4), dtype="uint8")
    arr[..., 0], arr[..., 1], arr[..., 2] = color
    arr[..., 3] = alpha
    return Image.fromarray(arr, "RGBA")


def wrap(draw: ImageDraw.ImageDraw, text: str, font, max_w: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        cur = ""
        for word in para.split():
            t = f"{cur} {word}".strip()
            if draw.textlength(t, font=font) <= max_w:
                cur = t
            else:
                if cur:
                    lines.append(cur)
                cur = word
        lines.append(cur)
    return lines


def block(draw, xy, text, font, fill, max_w, line_h=None, anchor_bottom=False, spacing=1.12):
    """Draw wrapped text. Returns the y after the block (or the top when anchor_bottom)."""
    x, y = xy
    lines = wrap(draw, text, font, max_w)
    lh = line_h or round(font.size * spacing)
    if anchor_bottom:
        y = y - lh * len(lines)
    top = y
    for ln in lines:
        draw.text((x, y), ln, font=font, fill=fill)
        y += lh
    return top if anchor_bottom else y


def wordmark(im: Image.Image, light: bool = True, x: int = 64, y: int = 56) -> None:
    d = ImageDraw.Draw(im)
    col = WHITE if light else NAVY
    d.text((x, y), "CHAFRIC", font=bebas(64), fill=col)
    wlen = d.textlength("CHAFRIC", font=bebas(64))
    d.rectangle((x, y + 66, x + wlen, y + 70), fill=GOLDF)
    d.text((x, y + 80), "Chantier d'Afrique du Canada", font=mont(15, 600), fill=col)


def pager(im: Image.Image, i: int, n: int, light: bool = True) -> None:
    d = ImageDraw.Draw(im)
    t = f"{i} / {n}"
    f = mont(20, 700)
    d.text((im.width - 64 - d.textlength(t, font=f), 70), t, font=f, fill=WHITE if light else NAVY)


def gold_bar(d, x, y, w=96, h=8):
    d.rectangle((x, y, x + w, y + h), fill=GOLDF)


# ------------------------------------------------------------------ cards
def photo_cover(photo: str, kicker: str, title: str, sub: str = "", fx=0.5, fy=0.4,
                i: int = 1, n: int = 1, size=(W, H)) -> Image.Image:
    w, h = size
    im = cover(load(photo), w, h, fx, fy).convert("RGBA")
    im.alpha_composite(vgrad(w, 360, NAVY, 150, 0), (0, 0))
    im.alpha_composite(vgrad(w, 820, NAVY, 0, 245), (0, h - 820))
    im = im.convert("RGB")
    d = ImageDraw.Draw(im)
    wordmark(im)
    if n > 1:
        pager(im, i, n)
    # text anchored at bottom
    y = h - 96
    if sub:
        y = block(d, (64, y), sub, mont(30, 600), WHITE, w - 128, anchor_bottom=True) - 26
    y = block(d, (64, y), title, bebas(124), WHITE, w - 128, line_h=116, anchor_bottom=True) - 22
    gold_bar(d, 64, y - 10)
    d.text((64, y - 58), kicker.upper(), font=mont(24, 800), fill=GOLDF)
    return im


def photo_card(photo: str, label: str, caption: str, fx=0.5, fy=0.5, i: int = 1, n: int = 1,
               size=(W, H)) -> Image.Image:
    w, h = size
    im = cover(load(photo), w, h, fx, fy).convert("RGBA")
    im.alpha_composite(vgrad(w, 220, NAVY, 130, 0), (0, 0))
    im.alpha_composite(vgrad(w, 620, NAVY, 0, 238), (0, h - 620))
    im = im.convert("RGB")
    d = ImageDraw.Draw(im)
    wordmark(im)
    if n > 1:
        pager(im, i, n)
    y = h - 92
    y = block(d, (64, y), caption, bebas(84), WHITE, w - 128, line_h=84, anchor_bottom=True) - 20
    gold_bar(d, 64, y - 10)
    block(d, (64, y - 22), label.upper(), mont(22, 800), GOLDF, w - 128, line_h=30, anchor_bottom=True)
    return im


def stat_card(number: str, label: str, body: str = "", tag: str = "", i=1, n=1, dark=True,
              size=(W, H)) -> Image.Image:
    w, h = size
    bg, fg, acc = (NAVY, WHITE, GOLDF) if dark else (CREAM, NAVY, GOLD)
    im = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    wordmark(im, light=dark)
    if n > 1:
        pager(im, i, n, light=dark)
    if tag:
        d.text((64, 330), tag.upper(), font=mont(24, 800), fill=acc)
        gold_bar(d, 64, 372)
    big = bebas(330 if len(number) < 6 else 250)
    d.text((56, 400), number, font=big, fill=acc)
    y = 400 + big.size + 10
    y = block(d, (64, y), label, bebas(86), fg, w - 128, line_h=88)
    if body:
        block(d, (64, y + 26), body, mont(32, 500), fg, w - 140, line_h=48)
    return im


def text_card(kicker: str, title: str, body: str = "", date: str = "", i=1, n=1, dark=False,
              footer: str = "", size=(W, H)) -> Image.Image:
    w, h = size
    bg, fg, acc = (NAVY, WHITE, GOLDF) if dark else (CREAM, NAVY, GOLD)
    im = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    wordmark(im, light=dark)
    if n > 1:
        pager(im, i, n, light=dark)
    y = 330
    d.text((64, y), kicker.upper(), font=mont(24, 800), fill=acc)
    gold_bar(d, 64, y + 42)
    y += 90
    if date:
        d.text((64, y), date, font=bebas(70), fill=RED if not dark else GOLDF)
        y += 80
    y = block(d, (64, y), title, bebas(118), fg, w - 128, line_h=112)
    if body:
        block(d, (64, y + 30), body, mont(34, 500), fg if dark else INK, w - 140, line_h=52)
    if footer:
        d.text((64, h - 110), footer, font=mont(26, 700), fill=acc)
    return im


def quote_card(quote: str, who: str, i=1, n=1, size=(W, H)) -> Image.Image:
    w, h = size
    im = Image.new("RGB", (w, h), NAVY)
    d = ImageDraw.Draw(im)
    wordmark(im)
    if n > 1:
        pager(im, i, n)
    d.text((56, 300), "“", font=bebas(380), fill=GOLDF)
    y = block(d, (64, 560), quote, mont(48, 600), WHITE, w - 140, line_h=70)
    d.text((64, y + 30), who, font=mont(26, 700), fill=GOLDF)
    return im


def cta_card(title: str, body: str, contact: str, i=1, n=1, size=(W, H)) -> Image.Image:
    w, h = size
    im = Image.new("RGB", (w, h), NAVY)
    d = ImageDraw.Draw(im)
    wordmark(im)
    if n > 1:
        pager(im, i, n)
    y = block(d, (64, 340), title, bebas(132), WHITE, w - 128, line_h=124)
    gold_bar(d, 64, y + 12)
    y = block(d, (64, y + 56), body, mont(34, 500), WHITE, w - 140, line_h=52)
    bw = int(d.textlength(contact, font=mont(32, 800))) + 64
    d.rounded_rectangle((64, y + 50, 64 + bw, y + 50 + 84), radius=42, fill=GOLDF)
    d.text((96, y + 50 + 22), contact, font=mont(32, 800), fill=NAVY)
    return im


def story(title: str, sub: str = "", kicker: str = "", dark=True, photo: str | None = None,
          fx=0.5, fy=0.4, stats: list[tuple[str, str]] | None = None) -> Image.Image:
    """1080x1920 story. Optional photo background or a list of (number, label) stats."""
    if photo:
        im = cover(load(photo), SW, SH, fx, fy).convert("RGBA")
        im.alpha_composite(vgrad(SW, SH, NAVY, 110, 235))
        im = im.convert("RGB")
    else:
        im = Image.new("RGB", (SW, SH), NAVY if dark else CREAM)
    d = ImageDraw.Draw(im)
    fg, acc = (WHITE, GOLDF) if dark or photo else (NAVY, GOLD)
    wordmark(im, light=bool(dark or photo), y=150)
    y = 600
    if kicker:
        d.text((72, y), kicker.upper(), font=mont(28, 800), fill=acc)
        gold_bar(d, 72, y + 48)
        y += 110
    y = block(d, (72, y), title, bebas(190), fg, SW - 144, line_h=178)
    if sub:
        y = block(d, (72, y + 30), sub, mont(40, 500), fg, SW - 160, line_h=60)
    if stats:
        y += 60
        for num, lab in stats:
            d.text((72, y), num, font=bebas(150), fill=acc)
            nw = d.textlength(num, font=bebas(150))
            block(d, (72 + nw + 28, y + 36), lab, mont(34, 600), fg, SW - 144 - nw - 28, line_h=46)
            y += 170
    return im


def save_jpg(im: Image.Image, path: str, q: int = 90) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "JPEG", quality=q, optimize=True)


def linkedin_photo(src: str, dst: str, long_edge: int = 1600) -> None:
    im = load(src)
    s = min(1.0, long_edge / max(im.size))
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    save_jpg(im, dst, 88)
