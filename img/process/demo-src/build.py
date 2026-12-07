# stop-motion demo: blank card out of the envelope -> (pen strokes) -> painting fades in
import sys, glob, numpy as np
from PIL import Image
OUT = sys.argv[1]
SCALE = 3 / 5
frames, dur = [], []
opening = [Image.open('f4.png')] + [Image.open(f'L{n}.png') for n in range(5, 11)]   # layered frames from layers.py
import os
T = dict(open=[900] + [380] * 5 + [700], pen=260, fade=220, hold=2200) if os.environ.get('ENV') != 'purple' else \
    dict(open=[1300] + [430, 350, 470, 400, 360] + [900], pen=310, fade=260, hold=2700)   # purple runs on its own clock
frames += opening; dur += T['open']
pen = sorted(glob.glob('pen_*.png'))           # step 2, when the pen frames exist
for p in pen: frames.append(Image.open(p)); dur.append(T['pen'])
color = Image.open('L10c.png')
for k in range(1, 7):                             # step 3: the painting blooms in
    frames.append(Image.blend(opening[-1], color, k / 6)); dur.append(T['fade'])
dur[-1] = T['hold']
small = [f.resize((round(f.width * SCALE), round(f.height * SCALE)), Image.LANCZOS) for f in frames]
strip = Image.new('RGB', (small[0].width, small[0].height * len(small)))
for i, f in enumerate(small):
    a = np.asarray(f)[..., 3]; strip.paste(f.convert('RGB'), (0, i * f.height), Image.fromarray(((a > 0) * 255).astype(np.uint8)))
shared = strip.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
pal = []
for f in small:
    q = f.convert('RGB').quantize(palette=shared, dither=Image.Dither.FLOYDSTEINBERG)
    idx = np.asarray(q).copy(); idx[np.asarray(f)[..., 3] < 128] = 255
    g = Image.fromarray(idx).convert('L').point(lambda x: x); g = Image.frombytes('P', g.size, g.tobytes())
    g.putpalette(shared.getpalette()[:765] + [0, 0, 0]); pal.append(g)
pal[0].save(OUT, save_all=True, append_images=pal[1:], duration=dur, loop=0, transparency=255, disposal=2, optimize=False)
sheet = Image.new('RGB', (len(small) * small[0].width // 3, small[0].height // 3), (40, 40, 40))
for i, f in enumerate(small):
    t = f.resize((f.width // 3, f.height // 3)); sheet.paste(t, (i * t.width, 0), t)
sheet.save('demo-sheet.png'); print(len(frames), 'frames', sum(dur) / 1000, 's')
