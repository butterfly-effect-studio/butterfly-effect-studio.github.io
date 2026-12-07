import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull
from PIL import ImageDraw, ImageFilter
BG = (236, 240, 243)  # one even scanner-white for every frame
I, OUT, PREV = sys.argv[1], sys.argv[2], sys.argv[3]
WHICH = sys.argv[4] if len(sys.argv) > 4 else "green"
FRAMES = list(range(4, 11))
CARD = {(10, 0): [(373, 338), (874, 344), (862, 1051), (356, 1036)]}
# target: envelope bottom edge from (X0,Y0) to (X0+EW,Y0) on a CW x CH canvas
CW, CH, EW = 1000, 1240, 700
X0, Y0 = (CW - EW) / 2, CH - 110

def corners(n):
    im = np.asarray(Image.open(f'{I}/{n}.jpg').convert('RGB')).astype(int)
    border = np.concatenate([im[:40].reshape(-1, 3), im[-40:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    m = np.sqrt(((im - bg) ** 2).sum(2)) > 38
    m = ndi.binary_fill_holes(ndi.binary_closing(ndi.binary_opening(m, iterations=3), iterations=6))
    lab, k = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, k + 1))
    big = list(np.argsort(sizes)[::-1][:2] + 1)
    big.sort(key=lambda b: np.nonzero(lab == b)[1].mean())
    # wider mask that also catches the card's white paper (brighter than the scanner bed)
    loose = (np.sqrt(((im - bg) ** 2).sum(2)) > 38) | (im.sum(2) > bg.sum() + 14)
    loose = ndi.binary_closing(ndi.binary_opening(loose, iterations=2), iterations=8)
    llab, _ = ndi.label(loose)
    out = []
    for bi, b in enumerate(big):
        ys, xs = np.nonzero(lab == b)
        bl = np.argmax(ys - xs); br = np.argmax(ys + xs)
        # this envelope plus its card: the loose component(s) touching the envelope, as a convex outline
        ids = np.unique(llab[ys[::50], xs[::50]]); ids = ids[ids > 0]
        oy, ox = np.nonzero(np.isin(llab, ids))
        # the real paper outline: the envelope/painting plus white card paper right next to it
        body = lab == b
        white = im.sum(2) > bg.sum() + 14
        near = ndi.binary_dilation(body, iterations=28)
        shape = ndi.binary_fill_holes(ndi.binary_closing(body | (white & near), iterations=5))
        shape = ndi.binary_opening(shape, structure=np.ones((9, 9)))
        l2, _ = ndi.label(shape); keep = np.bincount(l2[body]).argmax() if False else None
        l2v = np.bincount(l2.ravel()); l2v[0] = 0; shape = l2 == l2v.argmax()
        # envelope paper = pixels close to the colour of the envelope's bottom strip (always envelope)
        y0, y1 = ys.min(), ys.max()
        envcol = np.median(im[ys[ys > y1 - (y1 - y0) * 0.25], xs[ys > y1 - (y1 - y0) * 0.25]], axis=0)
        env = shape & (np.sqrt(((im - envcol) ** 2).sum(2)) < 34)
        env = ndi.binary_fill_holes(ndi.binary_closing(ndi.binary_opening(env, iterations=2), iterations=4))
        # the card is a rectangle: keep its biggest visible piece and fill it out to a convex outline
        bedtint = (im[..., 2] - im[..., 0] > 6) & (im.sum(2) > 640) & ~body
        card = ndi.binary_opening(shape & ~env & ~bedtint, iterations=10)
        cl, ck = ndi.label(card)
        if ck:
            cs = np.bincount(cl.ravel()); cs[0] = 0
            if cs.max() > 20000:
                cy, cx = np.nonzero(cl == cs.argmax())
                pts = np.c_[cx, cy][::5].astype(float); hull = pts[ConvexHull(pts).vertices]
                # smallest rectangle around it, so pale white corners of the card come back
                best = None
                for i in range(len(hull)):
                    e = hull[(i + 1) % len(hull)] - hull[i]; e /= np.hypot(*e); nrm = np.array([-e[1], e[0]])
                    u, v = hull @ e, hull @ nrm
                    area = (u.max() - u.min()) * (v.max() - v.min())
                    if best is None or area < best[0]: best = (area, e, nrm, u.min(), u.max(), v.min(), v.max())
                _, e, nrm, u0, u1, v0, v1 = best
                hull_area = ConvexHull(hull).volume
                # a real card is about 720 x 490 px in these scans; a bigger box means scanner bed got in
                du, dv = u1 - u0, v1 - v0
                if max(du, dv) >= 750 or min(du, dv) >= 505:
                    # oversized: scanner bed got in. Keep the box sides the card pixels actually touch,
                    # and set the opposite side from the card's real size (about 730 x 496).
                    L, Sh = 730, 496
                    cu, cv = pts @ e, pts @ nrm
                    tu, tv = (L, Sh) if du > dv else (Sh, L)
                    if du > tu:
                        if (np.abs(cu - u0) < 4).sum() >= (np.abs(cu - u1) < 4).sum(): u1 = u0 + tu
                        else: u0 = u1 - tu
                    if dv > tv:
                        if (np.abs(cv - v0) < 4).sum() >= (np.abs(cv - v1) < 4).sum(): v1 = v0 + tv
                        else: v0 = v1 - tv
                if True: hull = np.array([e * u + nrm * v for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])
                ci = Image.new('L', (im.shape[1], im.shape[0]), 0)
                ImageDraw.Draw(ci).polygon([tuple(map(float, q)) for q in hull], fill=255)
                card = np.asarray(ci) > 0
            else: card = np.zeros_like(shape)
        if (n, bi) in CARD:  # card edges too pale to find on the scanner bed: corners read off the scan
            ci = Image.new('L', (im.shape[1], im.shape[0]), 0)
            ImageDraw.Draw(ci).polygon(CARD[(n, bi)], fill=255); card = np.asarray(ci) > 0
        shape = ndi.binary_fill_holes(ndi.binary_fill_holes(body) | card)
        shape = ndi.binary_erosion(shape, iterations=1)
        cut = Image.fromarray((shape * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))
        clean = Image.fromarray(im.astype(np.uint8)).convert('RGBA'); clean.putalpha(cut)
        envc = ndi.binary_opening(shape & (np.sqrt(((im - envcol) ** 2).sum(2)) < 40), iterations=2)
        el, _ = ndi.label(envc); bottom = np.unique(el[ys[ys > y1 - 30], xs[ys > y1 - 30]]); bottom = bottom[bottom > 0]
        envbody = ndi.binary_closing(np.isin(el, bottom), iterations=3)
        vis = card & ~envbody
        vis = ndi.binary_opening(ndi.binary_fill_holes(vis), iterations=3)
        out.append(((xs[bl], ys[bl]), (xs[br], ys[br]), np.asarray(clean), (np.dstack([vis, card]) * 255).astype(np.uint8)))
    return im.astype(np.uint8), bg, out

def warp(im, bg, bl, br):
    # similarity transform sending bl->(X0,Y0), br->(X0+EW,Y0); PIL wants the inverse (out->in)
    src = np.array(br, float) - np.array(bl, float)
    s = np.hypot(*src) / EW; a = np.arctan2(src[1], src[0])
    c, si = np.cos(a) * s, np.sin(a) * s
    # in = bl + R*s*(out - (X0,Y0))
    A = (c, -si, bl[0] - c * X0 + si * Y0, si, c, bl[1] - si * X0 - c * Y0)
    return Image.fromarray(im).transform((CW, CH), Image.AFFINE, A, Image.BICUBIC, fillcolor=(0, 0, 0, 0))

import pickle
frames = []
for n in FRAMES:
    im, bg, envs = corners(n)
    bl, br, clean, vis = (envs[1] if n == 4 else envs[0]) if WHICH == "green" else (envs[0] if n == 4 else envs[1])
    rgba = warp(clean, bg, bl, br)
    v = Image.fromarray(vis[..., 0]).transform((CW, CH), Image.AFFINE, rgba_A[0], Image.BILINEAR) if False else None
    src = np.array(br, float) - np.array(bl, float); s_ = np.hypot(*src) / EW; a = np.arctan2(src[1], src[0])
    c, si = np.cos(a) * s_, np.sin(a) * s_
    A = (c, -si, bl[0] - c * X0 + si * Y0, si, c, bl[1] - si * X0 - c * Y0)
    v = Image.fromarray(vis[..., 0]).transform((CW, CH), Image.AFFINE, A, Image.BILINEAR)
    rgba.save(f'{OUT}/f{n}.png'); v.save(f'{OUT}/v{n}.png'); Image.fromarray(vis[..., 1]).transform((CW, CH), Image.AFFINE, A, Image.BILINEAR).save(f'{OUT}/c{n}.png'); print(n)
