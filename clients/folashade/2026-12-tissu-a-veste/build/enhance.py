"""Upgrade the raw WhatsApp photos: upscale, light grade, sharpen.
Run from 2026-12-tissu-a-veste/:  python3 build/enhance.py  -> out/photos/*.jpg
"""
import os
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

SRC, DST = 'src', 'out/photos'
os.makedirs(DST, exist_ok=True)

# name: (gamma <1 lifts shadows, contrast, saturation, warmth, denoise)
TUNE = {
    'rouge-tissu':   (0.95, 1.10, 1.05, 1.00, True),
    'noir-tissu':    (1.00, 1.12, 0.90, 1.00, True),
    'rouge-modele-1': (0.97, 1.05, 1.04, 1.02, False),
    'rouge-modele-2': (0.97, 1.05, 1.04, 1.02, False),
    'rouge-modele-3': (0.97, 1.05, 1.03, 1.02, False),
    'rouge-modele-4': (0.95, 1.05, 1.03, 1.03, False),
    'noir-modele-1': (1.00, 1.04, 1.03, 1.02, False),
    'noir-modele-2': (0.82, 1.06, 1.05, 1.03, False),
}
TARGET_H = 2400  # enough for a 1080x1920 frame with Ken Burns head-room


def gamma(im, g):
    lut = [min(255, round(255 * (i / 255) ** g)) for i in range(256)]
    return im.point(lut * 3)


def warm(im, w):
    if w == 1:
        return im
    r, g, b = im.split()
    r = r.point(lambda v: min(255, int(v * w)))
    b = b.point(lambda v: int(v / w))
    return Image.merge('RGB', (r, g, b))


for name, (g, c, s, w, dn) in TUNE.items():
    im = ImageOps.exif_transpose(Image.open(f'{SRC}/{name}.jpg')).convert('RGB')
    if dn:
        im = im.filter(ImageFilter.MedianFilter(3))
    scale = max(1, TARGET_H / im.height)
    if scale > 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im = ImageOps.autocontrast(im, cutoff=0.4, preserve_tone=True)
    im = gamma(im, g)
    im = ImageEnhance.Contrast(im).enhance(c)
    im = ImageEnhance.Color(im).enhance(s)
    im = warm(im, w)
    im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70 if dn else 55, threshold=3))
    im.save(f'{DST}/{name}.jpg', quality=93, subsampling=0)
    print(name, im.size)
