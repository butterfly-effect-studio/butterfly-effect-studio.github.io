# Builds img/tex/pea-paper.jpg from scan 2026-12-06-0009.jpg (handmade butterfly pea paper, right sheet).
# Usage: python pea-paper-build.py <folder containing scans/> <output.jpg>
import numpy as np, sys
from PIL import Image, ImageFilter
S=sys.argv[1]; OUT=sys.argv[2]
im=Image.open(S+'/scans/2026-12-06-0009.jpg').convert('RGB')
N, M = 1700, 220                       # tile size and crossfade width, scan pixels (300 dpi)
x0, y0 = 3080, 330
crop=np.asarray(im.crop((x0, y0, x0+N+M, y0+N+M))).astype(np.float32)
# 1. drop the stains and blotches: subtract a heavy blur, keep fibers, grain and soft wrinkles
blur=np.asarray(Image.fromarray(crop.astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))).astype(np.float32)
d=crop-blur
# 2. calm the petal bits: soften strong dark specks, keep the fine fibers
L=d.mean(2, keepdims=True)
k=np.where(L < -14, (-14 + (L + 14) * 0.25) / np.minimum(L, -1e-3), 1.0)
d=d*k
d=np.clip(d, -40, 22)
# 3. seamless: crossfade the extra M px back over the start, in x then y
w=np.linspace(0,1,M)[None,:,None]
t=d[:, :N].copy(); t[:, :M]=d[:, N:N+M]*(1-w)+d[:, :M]*w
w=np.linspace(0,1,M)[:,None,None]
u=t[:N].copy(); u[:M]=t[N:N+M]*(1-w)+t[:M]*w
# 4. luminance plus a whisper of the paper's own blue-green, for multiply over the cream
lum=u.mean(2, keepdims=True)
dev=lum*1.0 + (u-lum)*0.45
tile=np.clip(254 + dev*0.55, 0, 255).astype(np.uint8)
Image.fromarray(tile).resize((1400,1400), Image.LANCZOS).save(OUT, quality=88, optimize=True, progressive=True)
print('mean', tile.reshape(-1,3).mean(0), 'min', tile.min())
