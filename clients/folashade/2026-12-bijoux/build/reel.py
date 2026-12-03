"""Assemble the 9:16 bijoux Reel. Run from build/ after scenes.py + shot.js.
Output: ../out/reels/folashade-reel-bijoux.mp4 (1080x1920, 30 fps, ~20 s, silent AAC track:
add a trending sound in Instagram/Facebook when publishing) + a cover JPG.
Patterns copied from 2026-12-tissu-a-veste/build/reel.py (zoompan Ken Burns, xfade, overlays).
"""
import os, subprocess
from PIL import Image

FPS, W, H, XF = 30, 1080, 1920, 0.35
TMP = 'tmp'; os.makedirs(TMP, exist_ok=True); os.makedirs('../out/reels', exist_ok=True)
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS)]


def run(cmd):
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + cmd, check=True)


def kb_source(photo, fx=0.5, fy=0.4, zoom=1.0):
    """Crop a photo to 9:16 at 2x size for smooth zooming. (fx, fy) is the subject centre,
    placed at 40% of the frame height so it stays above the caption block; zoom < 1 crops tighter."""
    im = Image.open(f'../out/photos/{photo}.jpg')
    r = 9 / 16
    if im.width / im.height > r:
        cw, ch = round(im.height * r), im.height
    else:
        cw, ch = im.width, round(im.width / r)
    cw, ch = round(cw * zoom), round(ch * zoom)
    x = min(max(0, round(fx * im.width - cw / 2)), im.width - cw)
    y = min(max(0, round(fy * im.height - 0.4 * ch)), im.height - ch)
    out = f'{TMP}/kb-{photo}.png'
    im.crop((x, y, x + cw, y + ch)).resize((W * 2, H * 2), Image.LANCZOS).save(out)
    return out


def still(name, src, dur, overlay=None, zin=True):
    n = round(dur * FPS)
    z = f"1+0.10*on/{n}" if zin else f"1.10-0.10*on/{n}"
    vf = (f"[0:v]zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS},"
          f"setsar=1,format=yuva420p[b]")
    cmd = ['-loop', '1', '-i', src]
    if overlay:
        cmd += ['-loop', '1', '-i', overlay]
        vf += ";[b][1:v]overlay=0:0:shortest=1,format=yuv420p[v]"
    else:
        vf += ";[b]format=yuv420p[v]"
    run(cmd + ['-filter_complex', vf, '-map', '[v]', '-frames:v', str(n)] + ENC + [f'{TMP}/{name}.mp4'])
    return f'{TMP}/{name}.mp4', n / FPS


# (photo, subject centre x, y, zoom, overlay)
SHOTS = [
    ('collier-pierre-verte-detail', 0.5, 0.66, 0.85, 'colliers'),
    ('collier-coquillage-detail', 0.5, 0.62, 0.85, 'coquillage'),
    ('boucles-triangles', 0.5, 0.6, 0.9, 'boucles'),
    ('boucles-anneaux', 0.5, 0.6, 0.85, 'anneaux'),
    ('bracelet-pierre-orange', 0.5, 0.5, 0.8, 'bracelets'),
    ('bracelet-pierre-bleue', 0.5, 0.52, 0.8, 'bleu'),
    ('bagues-duo', 0.45, 0.6, 0.8, 'bagues'),
]
PD = 2.2

segs = [still('hook', kb_source('porte-veste-collier', .5, .45), 2.8, 'frames/ov-hook.png')]
for i, (p, fx, fy, zm, ov) in enumerate(SHOTS):
    segs.append(still(f'p{i}', kb_source(p, fx, fy, zm), PD, f'frames/ov-{ov}.png', zin=i % 2 == 1))
segs.append(still('cadeau', 'frames/reel-cadeau.png', 1.8))
segs.append(still('end', 'frames/reel-end.png', 3.0, zin=False))

inputs, fc, prev, t = [], [], '0:v', 0.0
for i, (f, d) in enumerate(segs):
    inputs += ['-i', f]
    if i == 0:
        t = d; continue
    off = t - XF
    out = f'x{i}'
    fc.append(f"[{prev}][{i}:v]xfade=transition=fade:duration={XF}:offset={off:.3f}[{out}]")
    prev, t = out, off + d
total = t
inputs += ['-f', 'lavfi', '-t', f'{total:.3f}', '-i', 'anullsrc=r=48000:cl=stereo']
out = '../out/reels/folashade-reel-bijoux.mp4'
run(inputs + ['-filter_complex', ';'.join(fc), '-map', f'[{prev}]', '-map', f'{len(segs)}:a',
              '-c:a', 'aac', '-shortest', '-movflags', '+faststart'] + ENC + [out])
# Cover: first frame of the hook with its overlay
run(['-ss', '0.8', '-i', out, '-frames:v', '1', '-q:v', '2', '../out/reels/folashade-reel-bijoux-cover.jpg'])
print(out, f'{total:.1f}s')
