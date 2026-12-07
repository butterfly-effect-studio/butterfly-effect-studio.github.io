# Rebuild the demo frames from clean layers: envelope back + flap, a straight-edged card, the front pocket.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull
W, H = 1000, 1240
import os
WHICH = os.environ.get('ENV', 'green')
CFG = {   # measured on the aligned frames of each envelope
    'green':  dict(FRONT=[(150, 612), (372, 838), (645, 838), (856, 628), (856, 1140), (150, 1140)],
                   BACK=[(150, 606), (510, 283), (856, 606), (856, 1140), (150, 1140)], top=606, envrows=(1000, 1100), mask_quad=False, on_top=(10,), trim_edge=True, quads={}),
    'purple': dict(FRONT=[(150, 600), (395, 830), (640, 830), (866, 604), (866, 1140), (150, 1140)],
                   BACK=[(150, 596), (510, 262), (866, 600), (866, 1140), (150, 1140)], top=598, envrows=(1080, 1125), mask_quad=True, on_top=(9, 10), trim_edge=False,
                   quads={5: [(158, 668), (848, 668), (848, 1140), (158, 1140)],
                           10: [(326, 379), (779, 376), (789, 1057), (336, 1066)]}),   # card 10: read off the scan, the real card edge
}[WHICH]
FRONT, BACK = CFG['FRONT'], CFG['BACK']   # pocket with a straight V; back panel + flap
rng = np.random.default_rng(3)

def poly_mask(pts, ss=4):
    m = Image.new('L', (W * ss, H * ss), 0)
    ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(m.resize((W, H), Image.LANCZOS)).astype(float) / 255

def load(n): return np.asarray(Image.open(f'f{n}.png')).astype(float)

ENVCOL = np.median(load(10)[CFG['envrows'][0]:CFG['envrows'][1], 200:800, :3].reshape(-1, 3), axis=0)
FRONT_M, BACK_M = poly_mask(FRONT), poly_mask(BACK)

def back_layer():
    f5 = load(5); out = np.zeros((H, W, 4))
    out[..., :3] = f5[..., :3]
    # inside of the envelope: the flap's paper colour, a soft shadow deeper in, and only its fine grain (no motifs)
    patch = f5[420:600, 380:640, :3]
    grain = np.clip(patch - ndi.gaussian_filter(patch, (6, 6, 0)), -5, 5)
    tile = np.concatenate([grain, grain[::-1]], 0); tile = np.concatenate([tile, tile[:, ::-1]], 1)
    reps = (H // tile.shape[0] + 1, W // tile.shape[1] + 1, 1)
    base = np.median(patch.reshape(-1, 3), axis=0)
    depth = np.clip((np.arange(H) - CFG['top']) / 500, 0, 1)[:, None, None]
    big = (base * (0.93 - 0.08 * depth) + np.tile(tile, reps)[:H, :W] * 0.8)
    inside = np.zeros((H, W)); inside[CFG['top']:1140, 150:866] = 1
    out[..., :3] = out[..., :3] * (1 - inside[..., None]) + big * inside[..., None]
    out[..., 3] = np.minimum(BACK_M * 255, f5[..., 3])   # follow the real paper edge outside
    return out

def card_quad(n, size):
    if n in CFG['quads']: return CFG['quads'][n]
    f = load(n); rgb = f[..., :3]
    if n == 10 or CFG['mask_quad']:
        vis = np.asarray(Image.open(f'c{n}.png')) > 127
        if n not in CFG['on_top']: vis &= FRONT_M < 0.5
    else: vis = (f[..., 3] > 200) & ((FRONT_M < 0.5) | (n == 10)) & ((np.sqrt(((rgb - ENVCOL) ** 2).sum(2)) > 45) | (rgb.sum(2) > ENVCOL.sum() + 70))
    vis = ndi.binary_opening(vis, iterations=4)
    lab, k = ndi.label(vis); cs = np.bincount(lab.ravel()); cs[0] = 0; vis = lab == cs.argmax()
    ys, xs = np.nonzero(vis); pts = np.c_[xs, ys].astype(float)
    hull = pts[ConvexHull(pts).vertices]; best = None
    for i in range(len(hull)):
        e = hull[(i + 1) % len(hull)] - hull[i]; e /= np.hypot(*e); nn = np.array([-e[1], e[0]])
        u, v = hull @ e, hull @ nn; a = (u.max() - u.min()) * (v.max() - v.min())
        if best is None or a < best[0]: best = (a, e, nn, u.min(), u.max(), v.min(), v.max())
    _, e, nn, u0, u1, v0, v1 = best
    if n in (5, 6, 7):   # card still mostly in the pocket: keep its visible top and sides, run it down to its real height
        if nn[1] < 0: nn, v0, v1 = -nn, -v1, -v0
        v1 = v0 + 470
    return e, nn, u0, u1, v0, v1

def quad_pts(q):
    if isinstance(q, list): return q
    e, nn, u0, u1, v0, v1 = q
    return [tuple(e * u + nn * v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]

def over(dst, src_rgb, a):
    a = a[..., None]
    dst[..., :3] = src_rgb * a + dst[..., :3] * (1 - a)
    dst[..., 3] = np.maximum(dst[..., 3], a[..., 0] * 255)

def front_alpha(n):
    fr = load(n); rgb = fr[..., :3]
    # card paper caught just inside the V edge is not envelope: let the card show there
    band = (FRONT_M > 0.5) & ndi.binary_dilation(FRONT_M < 0.5, iterations=30)
    cardlike = ((rgb[..., 0] - rgb[..., 1] > 15) | (rgb.sum(2) > ENVCOL.sum() + 70)) & band
    cardlike = ndi.binary_dilation(ndi.binary_opening(cardlike, iterations=1), iterations=2)
    if not CFG['trim_edge']: cardlike[:] = False
    return fr, FRONT_M * (fr[..., 3] / 255) * (1 - ndi.gaussian_filter(cardlike.astype(float), 0.8))

def frame(n, size, back, color_src=None):
    out = back.copy()
    q = card_quad(n, size); cm = poly_mask(quad_pts(q))
    if n not in CFG['on_top']: cm[1122:] = 0
    sh = ndi.gaussian_filter(np.roll(cm, (6, 3), (0, 1)), 7) * 0.22 * (out[..., 3] / 255)
    out[..., :3] *= (1 - sh[..., None])
    fr, fa = front_alpha(n)
    if n in CFG['on_top']: over(out, fr[..., :3], FRONT_M * fr[..., 3] / 255)
    paper = np.full((H, W, 3), [248, 246, 240], float) + rng.normal(0, 1.4, (H, W, 1))
    if color_src is not None:   # the scanned painting; any gap past its edge is plain card paper
        ca = (color_src[..., 3:4] / 255); paper = color_src[..., :3] * ca + paper * (1 - ca)
    over(out, paper, cm)
    if n not in CFG['on_top']: over(out, fr[..., :3], fa)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8)), q

if __name__ == '__main__':
    back = back_layer()
    sheet = Image.new('RGB', (6 * 400, 496), (106, 135, 178))
    for k, n in enumerate(range(5, 11)):
        im, q = frame(n, None, back); im.save(f'L{n}.png')
        t = im.resize((400, 496)); sheet.paste(t, (k * 400, 0), t)
    col, _ = frame(10, None, back, load(10)); col.save('L10c.png')
    sheet.save('layers-sheet.png')
