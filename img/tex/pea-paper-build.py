# Builds img/tex/pea-paper.jpg: a hard-light tile of our handmade butterfly pea paper.
# Source: scan 2026-12-06-0009.jpg (300 dpi), the cleaner right-hand sheet.
# Usage: python pea-paper-build.py <scan.jpg> <output.jpg>
# Grey 128 = no change under hard-light. Keeps the real fibers and petal specks,
# drops the broad blue dye stains, and lifts the wrinkles and cockles with a raking light.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
N, M = 1700, 220                          # tile size and seam crossfade, scan px
x0, y0 = 3080, 330
rgb = np.asarray(Image.open(SRC).convert('RGB').crop((x0, y0, x0 + N + M, y0 + N + M))).astype(np.float32)

# 1. specks and fibers, as in the scan: remove only the broad stains (heavy blur subtracted)
d = rgb - ndi.gaussian_filter(rgb, (28, 28, 0))
L = d.mean(2, keepdims=True)
k = np.where(L < -7, (-7 + (L + 7) * 0.12) / np.minimum(L, -1e-3), 1.0)   # flatten the dark petal bits
d = np.clip(d * k, -40, 22)
lum = d.mean(2, keepdims=True)
d = lum + (d - lum) * 0.45                 # a whisper of the paper's own blue-green

# 2. wrinkles and flaws: raking light from the upper left across the paper's relief
g = rgb[..., 0] * 0.45 + rgb[..., 1] * 0.45 + rgb[..., 2] * 0.10   # blue dye barely shows in red/green
h = ndi.gaussian_filter(g - ndi.gaussian_filter(g, 45), 2.5)
shade = -(ndi.sobel(h, axis=1) * 0.6 + ndi.sobel(h, axis=0) * 0.45)
relief = ndi.gaussian_filter(g, 1.2) - ndi.gaussian_filter(g, 12)      # pulp clumps, thin spots
t = d * 0.18 + (shade * 0.26 + relief * 0.08)[..., None]
t = np.clip(t, -24, 18)

# 2b. the larger specks distract at page size: find dark blobs bigger than a fine fleck and quiet them
dark = ndi.gaussian_filter(L[..., 0], 1.5) < -9
lab, n = ndi.label(dark)
area = ndi.sum(dark, lab, np.arange(1, n + 1))
big = np.isin(lab, np.nonzero((area > 220) & (area < 20000))[0] + 1)
big = ndi.gaussian_filter(ndi.binary_dilation(big, iterations=3).astype(np.float32), 3)
t = t * (1 - 0.7 * np.clip(big * 1.4, 0, 1))[..., None]

# 3. seamless crossfade, x then y
w = np.linspace(0, 1, M)[None, :, None]
a = t[:, :N].copy(); a[:, :M] = t[:, N:N + M] * (1 - w) + t[:, :M] * w
w = np.linspace(0, 1, M)[:, None, None]
b = a[:N].copy(); b[:M] = a[N:N + M] * (1 - w) + a[:M] * w

tile = np.clip(128 + b, 0, 255).astype(np.uint8)
Image.fromarray(tile).resize((1400, 1400), Image.LANCZOS).save(OUT, quality=90, optimize=True, progressive=True)
print('std', float(b.std()), 'range', tile.min(), tile.max())
