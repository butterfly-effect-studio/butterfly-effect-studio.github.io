# step 2: the brush pen moves back and forth over the blank card, one pose per frame (stop motion)
import numpy as np
from PIL import Image, ImageFilter
base = Image.open('L10.png')
pen = Image.open('pen.png')
SC = 0.33
pen = pen.resize((round(pen.width * SC), round(pen.height * SC)), Image.LANCZOS)
TIP = np.array([2, pen.height - 4], float)       # brush tip, bottom-left of the cut-out
# tip positions on the card (canvas px) and a small hand wobble in degrees
import os
PATH_GREEN = [(350, 470, 2), (540, 540, -3), (370, 640, 1), (555, 720, -2), (390, 810, 3), (560, 880, -1), (420, 950, 2), (500, 650, -2)]
# the purple card gets its own hand: steeper pen, different spots, one pose fewer
PATH_PURPLE = [(450, 520, 9), (380, 610, 4), (560, 660, 11), (400, 760, 6), (540, 850, 10), (420, 940, 5), (500, 560, 8)]
PATH = PATH_PURPLE if os.environ.get('ENV') == 'purple' else PATH_GREEN
for f_ in __import__('glob').glob('pen_*.png'): os.remove(f_)
for i, (x, y, rot) in enumerate(PATH, 1):
    p = pen.rotate(rot, resample=Image.BICUBIC, expand=True, center=tuple(TIP))
    # rotating about the tip with expand shifts the image; find the tip again from the offset
    dx, dy = (p.width - pen.width) / 2, (p.height - pen.height) / 2
    c = np.array([pen.width / 2, pen.height / 2]); t = TIP - c; r = np.radians(-rot)
    tip = np.array([t[0] * np.cos(r) - t[1] * np.sin(r), t[0] * np.sin(r) + t[1] * np.cos(r)]) + c + [dx, dy]
    ox, oy = round(x - tip[0]), round(y - tip[1])
    f = base.copy()
    sh = Image.new('RGBA', p.size, (20, 30, 50, 0)); sh.putalpha(p.getchannel('A').point(lambda v: v * 0.28).filter(ImageFilter.GaussianBlur(9)))
    f.alpha_composite(sh, (ox + 14, oy + 18)) if 0 <= ox + 14 else None
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0)); layer.paste(p, (ox, oy), p)
    shl = Image.new('RGBA', f.size, (0, 0, 0, 0)); shl.paste(sh, (ox + 14, oy + 18), sh)
    f = base.copy(); f = Image.alpha_composite(f, shl); f = Image.alpha_composite(f, layer)
    f.save(f'pen_{i:02d}.png')
print(pen.size)
