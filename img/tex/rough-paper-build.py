# Builds img/tex/rough-paper.jpg: a grey, seamless tile of a rough cream paper photo (fibres and tooth),
# for a soft-light layer over the cream. Usage: python rough-paper-build.py img/tex/rough-paper-source.webp img/tex/rough-paper.jpg
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
N, M = 760, 160
y0, x0 = 20, 300
a = src[y0:y0 + N + M, x0:x0 + N + M]
L = a.mean(2)
hp = L - ndi.gaussian_filter(L, 14)                  # tooth and fibres only, no lighting falloff
hp = np.clip(hp * 2.4, -40, 40)
w = np.linspace(0, 1, M)[None, :]
t = hp[:, :N].copy(); t[:, :M] = hp[:, N:N + M] * (1 - w) + hp[:, :M] * w
w = np.linspace(0, 1, M)[:, None]
u = t[:N].copy(); u[:M] = t[N:N + M] * (1 - w) + t[:M] * w
tile = np.clip(128 + u, 0, 255).astype(np.uint8)
Image.fromarray(tile).save(sys.argv[2], quality=90, optimize=True)
print('std', float(u.std()))
