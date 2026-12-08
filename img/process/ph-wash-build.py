# Paint-by-pH swatches: three translucent watercolor splats (pink / blue / green), each a different random shape.
# Pigment pools at the drying edge, blooms and back-runs inside, granulation from our own paper grain, a few droplets.
# Output: img/process/ph-acid.png, ph-plain.png, ph-soda.png (RGBA, meant to sit on the paper with mix-blend-mode: multiply).
# Run with the scratchpad venv (numpy, scipy, PIL): python img/process/ph-wash-build.py
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from pathlib import Path

HERE = Path(__file__).parent
N = 560
grain_src = np.asarray(Image.open(HERE.parent / 'tex' / 'pea-paper.jpg').convert('L').resize((N, N)), np.float32) / 255

def noise(rng, scale, n=N):
    """smooth value noise in about -1..1 at a given feature size (px)"""
    small = rng.standard_normal((max(2, n // scale + 2),) * 2).astype(np.float32)
    big = ndi.zoom(small, scale, order=3)[:n, :n]
    return big / (big.std() + 1e-6)

def fbm(rng, scales, weights):
    return sum(w * noise(rng, s) for s, w in zip(scales, weights))

def splat(seed, color, drift):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    cx, cy = N / 2 + rng.uniform(-14, 14), N / 2 + rng.uniform(-14, 14)
    # domain warp, so the outline wanders like a puddle drying unevenly
    wx, wy = fbm(rng, [150, 60, 22], [26, 11, 4]), fbm(rng, [150, 60, 22], [26, 11, 4])
    X, Y = x + wx - cx, y + wy - cy
    th, r = np.arctan2(Y, X), np.hypot(X, Y)
    R = 150 * (1 + sum(rng.uniform(.03, .11) / k * np.cos(k * th + rng.uniform(0, 6.3)) for k in range(2, 7)))
    sx, sy = rng.uniform(.85, 1.15), rng.uniform(.85, 1.1)
    r = np.hypot(X / sx, Y / sy)
    sdf = r - R                                              # < 0 inside
    # a couple of lobes pushed out, and loose droplets thrown off the side
    for _ in range(rng.integers(2, 4)):
        a = rng.uniform(0, 6.3); d = rng.uniform(.75, 1.0) * 150; rr = rng.uniform(28, 55)
        sdf = np.minimum(sdf, np.hypot(X - d * np.cos(a), Y - d * np.sin(a)) - rr)
    for _ in range(rng.integers(3, 7)):
        a = rng.uniform(0, 6.3); d = rng.uniform(1.2, 1.55) * 150; rr = rng.uniform(3, 11)
        sdf = np.minimum(sdf, np.hypot(X - d * np.cos(a), Y - d * np.sin(a)) - rr)
    sdf += noise(rng, 6) * 1.6 + noise(rng, 2) * .7           # fibrous, feathered edge
    inside = np.clip(-sdf / 2.2 + .5, 0, 1)                   # soft coverage, ~2px feather
    depth = np.clip(-sdf, 0, None)
    # pigment: thin wash + a dark rim where it pooled as it dried + blooms / back-runs
    wash = .3 + .16 * fbm(rng, [120, 45], [1, .5]) / 1.5
    rim = .5 * np.exp(-depth / 6) + .14 * np.exp(-depth / 24)
    bloom = np.zeros_like(wash)
    for _ in range(rng.integers(1, 3)):                       # cauliflower: pale centre, dark crinkled ring
        a = rng.uniform(0, 6.3); d = rng.uniform(0, 70); br = rng.uniform(35, 70)
        rb = np.hypot(X - d * np.cos(a), Y - d * np.sin(a)) + noise(rng, 9) * 6
        bloom += -.22 * np.exp(-(rb / br) ** 4) + .2 * np.exp(-((rb - br) / 4) ** 2)
    density = np.clip(wash + rim + bloom, .12, 1)
    grain = ndi.gaussian_filter(grain_src, 1.2)
    gran = (grain - grain.mean()) * .6 + noise(rng, 4) * .09 + noise(rng, 2) * .05   # pigment settles in the paper's tooth
    density = np.clip(density * (1 + gran), 0, 1) * inside
    alpha = np.clip(density * .85, 0, 1)
    # denser pigment reads a touch deeper in hue
    c = np.array(color, np.float32) / 255
    c2 = np.array(drift, np.float32) / 255                    # the wash drifts toward a neighbouring hue in places
    m = np.clip(.5 + .45 * noise(rng, 110), 0, 1)[..., None] * .55
    base = c * (1 - m) + c2 * m
    deep = base ** 1.3
    t = np.clip((density - .45) / .55, 0, 1)[..., None]
    rgb = base * (1 - t) + deep * t
    img = np.dstack([rgb * 255, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(img)
    return im.crop(im.getbbox())

for name, seed, color, drift in [('ph-acid', 11, (232, 118, 176), (214, 96, 168)), ('ph-plain', 27, (70, 104, 196), (96, 98, 190)),
                                ('ph-soda', 43, (84, 160, 130), (78, 150, 148))]:
    im = splat(seed, color, drift)
    im.thumbnail((360, 360), Image.LANCZOS)
    im.save(HERE / f'{name}.png', optimize=True)
    print(name, im.size)
