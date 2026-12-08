# Builds img/tex/pea-paper.jpg: a grey hard-light tile of our handmade butterfly pea paper.
# Source: scan 2026-12-06-0009.jpg (300 dpi), the cleaner right-hand sheet.
# Usage: python pea-paper-build.py <scan.jpg> <output.jpg> [preview.jpg]
# Grey 128 = no change under hard-light; lighter lifts the cream, darker shades it.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
N, M = 1700, 240                         # tile size and seam crossfade, scan px
x0, y0 = 3080, 330
rgb = np.asarray(Image.open(SRC).convert('RGB').crop((x0, y0, x0 + N + M, y0 + N + M))).astype(np.float32)
# luminance, leaning on red and green: blue pea dye barely shows there, so stains fade out
L = rgb[..., 0] * 0.45 + rgb[..., 1] * 0.45 + rgb[..., 2] * 0.10

# 1. fewer spots: pixels clearly darker than their neighbourhood (petal bits, dark fibers)
#    are filled from a masked blur of the paper around them (no hard edges, no blocks)
local = ndi.gaussian_filter(L, 10)
spot = (local - L) > 7
spot = ndi.binary_dilation(spot, iterations=4)
keep = (~spot).astype(np.float32)
fill = ndi.gaussian_filter(L * keep, 8) / np.maximum(ndi.gaussian_filter(keep, 8), 1e-3)
soft = np.clip(ndi.gaussian_filter(spot.astype(np.float32), 2), 0, 1)
L = L * (1 - soft) + fill * soft
# the fill is smooth, so put grain back into it from a clean patch of the same scan
gsrc = L - ndi.gaussian_filter(L, 1.6)
L = L + soft * np.roll(gsrc, (377, 911), (0, 1)) * 0.9

# 2. keep the pulp: remove large stains/blotches, keep wrinkles and grain
base = ndi.gaussian_filter(L, 18)       # anything broader is dye stain, not paper
relief = L - base                         # wrinkles, cockles, pulp clumps
grain = L - ndi.gaussian_filter(L, 1.6)   # fine fiber grain
relief = relief - grain

# 3. light and shadow: raking light across the paper's own relief
h = ndi.gaussian_filter(L - ndi.gaussian_filter(L, 40), 3)
shade = ndi.sobel(h, axis=1) * -0.55 + ndi.sobel(h, axis=0) * -0.4   # light from the upper left

t = relief * 0.9 + shade * 0.9 + grain * 3.0
t = np.clip(t, -34, 34)

# 4. seamless crossfade, x then y
w = np.linspace(0, 1, M)[None, :]
a = t[:, :N].copy(); a[:, :M] = t[:, N:N + M] * (1 - w) + t[:, :M] * w
w = np.linspace(0, 1, M)[:, None]
b = a[:N].copy(); b[:M] = a[N:N + M] * (1 - w) + a[:M] * w

tile = np.clip(128 + b, 0, 255).astype(np.uint8)
img = Image.fromarray(tile).resize((1400, 1400), Image.LANCZOS)
img.save(OUT, quality=90, optimize=True, progressive=True)
print('std', float(b.std()), 'range', tile.min(), tile.max())

if len(sys.argv) > 3:                      # preview: hard-light over the cream
    s = np.asarray(img).astype(np.float32) / 255
    s = np.tile(s, (2, 2))[350:1450, 350:1450]
    c = np.array([250, 248, 241], np.float32) / 255
    s = s[..., None]
    out = np.where(s <= .5, c * 2 * s, 1 - (1 - c) * (1 - (2 * s - 1)))
    Image.fromarray((out * 255).astype(np.uint8)).resize((780, 780), Image.LANCZOS).crop((0, 0, 700, 700)).save(sys.argv[3])   # 1400 px tile shown at 1000 css px
