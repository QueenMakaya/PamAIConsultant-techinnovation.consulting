"""Assemble the two 9:16 Reels. Run from build/ after scenes.py + shot.js.
Output: ../out/reels/folashade-reel-{rouge,noir}.mp4 (1080x1920, 30 fps, silent track:
add a trending sound in Instagram/Facebook when publishing).
"""
import os, subprocess
from PIL import Image

FPS, W, H, XF = 30, 1080, 1920, 0.35
TMP = 'tmp'; os.makedirs(TMP, exist_ok=True); os.makedirs('../out/reels', exist_ok=True)
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS)]


def run(cmd):
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + cmd, check=True)


def kb_source(photo, fx=0.5, fy=0.4):
    """Crop a photo to 9:16 around a focus point at 2x size for smooth zooming."""
    im = Image.open(f'../out/photos/{photo}.jpg')
    r = 9 / 16
    if im.width / im.height > r:
        cw, ch = round(im.height * r), im.height
    else:
        cw, ch = im.width, round(im.width / r)
    x = min(max(0, round(fx * im.width - cw / 2)), im.width - cw)
    y = min(max(0, round(fy * im.height - ch / 2)), im.height - ch)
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


def clip(name, src, ov1, ov2):
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                         '-of', 'csv=p=0', src]).decode())
    half = dur / 2
    vf = (f"[0:v]fps={FPS},scale={W}:-2:flags=lanczos,crop={W}:{H},hqdn3d=3:3:4:4,"
          f"unsharp=5:5:0.9:5:5:0.0,eq=contrast=1.06:saturation=1.10:brightness=0.01,setsar=1[b];"
          f"[b][1:v]overlay=0:0:enable='lt(t,{half:.2f})'[c];"
          f"[c][2:v]overlay=0:0:enable='gte(t,{half:.2f})',format=yuv420p[v]")
    n = int(dur * FPS) - 2
    run(['-i', src, '-loop', '1', '-i', ov1, '-loop', '1', '-i', ov2, '-filter_complex', vf,
         '-map', '[v]', '-frames:v', str(n)] + ENC + [f'{TMP}/{name}.mp4'])
    return f'{TMP}/{name}.mp4', n / FPS


FOCUS = {'rouge-modele-4': (0.35, 0.45), 'noir-modele-1': (0.42, 0.4), 'noir-modele-2': (0.55, 0.5)}
JOBS = {
    'rouge': dict(video='../src/VID-WA0011.mp4',
                  photos=['rouge-modele-2', 'rouge-modele-1', 'rouge-modele-3', 'rouge-modele-4'], pd=2.2),
    'noir': dict(video='../src/VID-WA0017.mp4', photos=['noir-modele-1', 'noir-modele-2'], pd=2.8),
}

for k, j in JOBS.items():
    segs = [still(f'{k}-hook', kb_source(f'{k}-tissu', .5, .5), 3.0, f'frames/ov-{k}-hook.png'),
            clip(f'{k}-clip', j['video'], f'frames/ov-{k}-step1.png', f'frames/ov-{k}-step2.png'),
            still(f'{k}-reveal', f'frames/{k}-reveal.png', 1.6)]
    for i, p in enumerate(j['photos']):
        fx, fy = FOCUS.get(p, (0.5, 0.4))
        segs.append(still(f'{k}-p{i}', kb_source(p, fx, fy), j['pd'], f'frames/ov-{k}-photo.png', zin=i % 2 == 0))
    segs.append(still(f'{k}-end', f'frames/{k}-end.png', 3.2, zin=False))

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
    out = f'../out/reels/folashade-reel-{k}.mp4'
    run(inputs + ['-filter_complex', ';'.join(fc), '-map', f'[{prev}]', '-map', f'{len(segs)}:a',
                  '-c:a', 'aac', '-shortest', '-movflags', '+faststart'] + ENC + [out])
    print(out, f'{total:.1f}s')
