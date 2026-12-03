"""Upgrade the raw WhatsApp / event photos: upscale, light grade, sharpen.
Run from 2026-12-bijoux/:  python3 build/enhance.py  -> out/photos/*.jpg
Adapted from 2026-12-tissu-a-veste/build/enhance.py.
"""
import glob
import os
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

SRC, DST = 'src', 'out/photos'
os.makedirs(DST, exist_ok=True)

# name: (gamma <1 lifts shadows, contrast, saturation, warmth, denoise)
DEFAULT = (0.97, 1.06, 1.04, 1.01, False)
TUNE = {
    # satin-background studio shots: slight lift, keep the cream clean
    'bagues-duo': (0.96, 1.06, 1.03, 1.01, False),
    'boucles-disques-graves': (0.95, 1.06, 1.03, 1.01, False),
    'boucles-triangles': (0.93, 1.08, 1.02, 1.01, False),
    'boucles-anneaux': (0.94, 1.07, 1.03, 1.01, False),
    'boucles-ailes': (0.95, 1.07, 1.03, 1.01, False),
    # low-res event photos: denoise before upscaling
    'collier-disques': (0.95, 1.05, 1.03, 1.00, True),
    'colliers-bustes': (0.88, 1.05, 1.03, 1.00, True),
    'presentoir-boucles': (0.92, 1.05, 1.03, 1.00, True),
    'presentoir-colliers-bracelets': (0.95, 1.05, 1.03, 1.00, False),
    'bagues-plateau': (0.97, 1.05, 1.02, 1.00, False),
    # worn
    'porte-veste-collier': (1.00, 1.04, 1.03, 1.01, False),
    'porte-ear-cuff-cauris': (0.96, 1.05, 1.03, 1.01, False),
    'porte-bracelet-perles': (0.94, 1.06, 1.04, 1.02, False),
    'collier-nacre': (0.95, 1.07, 1.02, 1.01, False),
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


for path in sorted(glob.glob(f'{SRC}/*.jpg')):
    name = os.path.splitext(os.path.basename(path))[0]
    g, c, s, w, dn = TUNE.get(name, DEFAULT)
    im = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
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
    im.save(f'{DST}/{name}.jpg', quality=92, subsampling=0)
    print(name, im.size)
