# Builds Pea Petal from the petal-alphabet scan (transparent PNG, a-z in 4 rows).
# Needs: pip install pillow numpy scipy fonttools brotli potracer
# Usage: python build_font.py OUT_DIR "path/to/bpf font.png"   (OUT_DIR needs a letters/ subfolder)
import numpy as np, io, base64, sys
from PIL import Image
from scipy import ndimage as ndi
import potrace
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.ttLib.tables.S_V_G_ import SVGDocument

OUT = sys.argv[1]
src = Image.open(sys.argv[2]).convert('RGBA')
A = np.asarray(src)
alpha = A[..., 3]
ink = alpha > 40
lab, n = ndi.label(ndi.binary_dilation(ink, iterations=6))
comps = []
for i, s in enumerate(ndi.find_objects(lab)):
    m = (lab[s] == i + 1)
    if (ink[s] & m).sum() < 1500: continue
    comps.append(dict(y0=s[0].start, y1=s[0].stop, x0=s[1].start, x1=s[1].stop, lab=i + 1))
# separate dots (small) from bodies
for c in comps: c['h'] = c['y1'] - c['y0']
dots = [c for c in comps if c['h'] < 250]
bodies = [c for c in comps if c['h'] >= 250]
# rows by center y
bodies.sort(key=lambda c: (c['y0'] + c['y1']) / 2)
rows, cur = [], [bodies[0]]
for c in bodies[1:]:
    if (c['y0'] + c['y1']) / 2 - (cur[-1]['y0'] + cur[-1]['y1']) / 2 > 400:
        rows.append(cur); cur = [c]
    else: cur.append(c)
rows.append(cur)
order = []
for r in rows: order += sorted(r, key=lambda c: c['x0'])
assert len(order) == 26, len(order)
letters = {}
for ch, c in zip('abcdefghijklmnopqrstuvwxyz', order):
    letters[ch] = dict(parts=[c])
for d in dots:  # attach to body overlapping in x (i, j)
    cx = (d['x0'] + d['x1']) / 2
    ch = min('ij', key=lambda k: abs((letters[k]['parts'][0]['x0'] + letters[k]['parts'][0]['x1']) / 2 - cx))
    letters[ch]['parts'].append(d); letters[ch]['dot'] = d

def body_box(L):
    b = L['parts'][0]; return b
XL = 'acemnorsuvwxz'; DESC = 'gjpqy'
xh_px = np.median([letters[k]['parts'][0]['h'] for k in XL])
UPEM = 1000; XH = 480
s = XH / xh_px  # units per scan px
print('x-height px', xh_px, 'scale', s)
SB = 45
PPEM = 512
pxu = PPEM / UPEM  # strike px per unit

VIS = 20  # alpha above this counts as visible petal

def crop(L):
    y0 = min(p['y0'] for p in L['parts']); y1 = max(p['y1'] for p in L['parts'])
    x0 = min(p['x0'] for p in L['parts']); x1 = max(p['x1'] for p in L['parts'])
    pad = 4
    y0, x0 = max(0, y0 - pad), max(0, x0 - pad); y1, x1 = y1 + pad, x1 + pad
    keep = np.isin(lab[y0:y1, x0:x1], [p['lab'] for p in L['parts']])
    keep = ndi.binary_dilation(keep, iterations=3)  # labels were dilated already; safety
    rgba = A[y0:y1, x0:x1].copy()
    rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
    # drop loose specks, then crop tight to the visible ink so the image never
    # extends past the traced outline (Chrome clips color bitmaps to the outline box)
    vis = rgba[..., 3] > VIS
    vl, vn = ndi.label(vis)
    sizes = ndi.sum(vis, vl, range(1, vn + 1))
    vis = np.isin(vl, 1 + np.flatnonzero(sizes >= 60))
    rgba[..., 3] = np.where(vis | ndi.binary_dilation(vis, iterations=1), rgba[..., 3], 0)
    ys, xs = np.nonzero(vis)
    ty0, ty1, tx0, tx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return rgba[ty0:ty1, tx0:tx1].copy(), (y0 + ty0, y0 + ty1, x0 + tx0, x0 + tx1)

glyphs = {}
for ch, L in letters.items():
    rgba, (y0, y1, x0, x1) = crop(L)
    b = L['parts'][0]
    # vertical placement: scan y -> units; baseline rule
    if ch in DESC:
        ref_y, ref_u = b['y0'], XH   # body top sits at x-height
    else:
        ref_y, ref_u = b['y1'], 0    # body bottom sits on baseline
    def to_u(px, py, y0=y0, ref_y=ref_y, ref_u=ref_u):  # crop coords -> font units
        return (px * s, ref_u - (py + y0 - ref_y) * s)
    # trace
    m = rgba[..., 3] > VIS
    bm = potrace.Bitmap(~m)
    path = bm.trace(turdsize=40, alphamax=1.0, opttolerance=0.4)
    glyphs[ch] = dict(rgba=rgba, path=path, to_u=to_u, crop=(y0, y1, x0, x1))
    Image.fromarray(rgba).save(f'{OUT}/letters/{ch}.png', optimize=True)

def draw(path, to_u, pen, dx):
    def P(pt):
        x, y = to_u(pt.x + 0, pt.y + 0); return (round(x + dx, 1), round(y, 1))
    for curve in path:
        pen.moveTo(P(curve.start_point))
        for seg in curve.segments:
            if seg.is_corner:
                pen.lineTo(P(seg.c)); pen.lineTo(P(seg.end_point))
            else:
                pen.curveTo(P(seg.c1), P(seg.c2), P(seg.end_point))
        pen.closePath()

names = ['.notdef', 'space', 'period'] + list('abcdefghijklmnopqrstuvwxyz')
charstrings, metrics, bboxes = {}, {}, {}
# notdef
pen = T2CharStringPen(500, None); pen.moveTo((50, 0)); pen.lineTo((450, 0)); pen.lineTo((450, 600)); pen.lineTo((50, 600)); pen.closePath()
charstrings['.notdef'] = pen.getCharString(); metrics['.notdef'] = (500, 50)
pen = T2CharStringPen(300, None); charstrings['space'] = pen.getCharString(); metrics['space'] = (300, 0)

obox = {}
def build_glyph(name, path, to_u):
    bp = BoundsPen(None); draw(path, to_u, bp, 0)
    xmin, ymin, xmax, ymax = bp.bounds
    dx = SB - xmin
    adv = round(xmax - xmin + 2 * SB)
    pen = T2CharStringPen(adv, None); draw(path, to_u, pen, dx)
    charstrings[name] = pen.getCharString()
    metrics[name] = (adv, SB)
    obox[name] = (SB, ymin)  # outline box corner after shifting
    return dx

images = {}
for ch in 'abcdefghijklmnopqrstuvwxyz':
    g = glyphs[ch]
    dx = build_glyph(ch, g['path'], g['to_u'])
    y0, y1, x0, x1 = g['crop']
    # image placement in units: left = dx, top = to_u(.., y0)
    _, top = g['to_u'](0, 0)
    wu, hu = (x1 - x0) * s, (y1 - y0) * s
    images[ch] = dict(rgba=g['rgba'], left=dx, bottom=top - hu, w=wu, h=hu)

# period = the i's dot
d = letters['i']['dot']
dl = dict(parts=[d]); rgba, (y0, y1, x0, x1) = crop(dl)
to_u = lambda px, py, H=y1-y0: (px * s * 0.8, (H - py) * s * 0.8)
bm = potrace.Bitmap(~(rgba[..., 3] > VIS)); dpath = bm.trace(turdsize=40, alphamax=1.0, opttolerance=0.4)
dx = build_glyph('period', dpath, to_u)
images['period'] = dict(rgba=rgba, left=dx, bottom=0, w=(x1 - x0) * s * 0.8, h=(y1 - y0) * s * 0.8)
Image.fromarray(rgba).save(f'{OUT}/letters/period.png', optimize=True)

def png_at(img, wpx, hpx):
    im = Image.fromarray(img['rgba']).resize((max(1, wpx), max(1, hpx)), Image.LANCZOS)
    bio = io.BytesIO(); im.save(bio, 'PNG', optimize=True); return bio.getvalue()

ymaxs = [im['bottom'] + im['h'] for im in images.values()]; ymins = [im['bottom'] for im in images.values()]
asc, desc = round(max(ymaxs) + 20), round(min(ymins) - 20)
print('ascent', asc, 'descent', desc)

fb = FontBuilder(UPEM, isTTF=False)
fb.setupGlyphOrder(names)
cmap = {32: 'space', 46: 'period'}
for ch in 'abcdefghijklmnopqrstuvwxyz':
    cmap[ord(ch)] = ch; cmap[ord(ch.upper())] = ch
fb.setupCharacterMap(cmap)
fam = 'Pea Petal'
fb.setupCFF(psName='PeaPetal-Regular', fontInfo={'FullName': 'Pea Petal'}, charStringsDict=charstrings, privateDict={})
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=asc, descent=desc)
fb.setupNameTable({'familyName': fam, 'styleName': 'Regular',
    'copyright': 'Letters made from butterfly pea petals by Ashley Paik, 2026',
    'designer': 'Ashley Paik', 'description': 'Butterfly Effect, RISD Food Design'})
fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=120, usWinAscent=asc, usWinDescent=-desc,
            sxHeight=XH, sCapHeight=XH, fsType=0, achVendID='BFLY')
fb.setupPost()

# sbix (Apple, Chrome). Apple, Skia and FreeType place the bitmap relative to the
# outline's bounding-box corner (xMin, yMin), not the glyph origin, so offsets are
# measured from that corner.
sbix = newTable('sbix'); sbix.version = 1; sbix.flags = 1
strike = Strike(ppem=PPEM, resolution=72)
pngs = {}
for name, im in images.items():
    wpx, hpx = round(im['w'] * pxu), round(im['h'] * pxu)
    pngs[name] = data = png_at(im, wpx, hpx)
    strike.glyphs[name] = SbixGlyph(glyphName=name, graphicType='png ', originOffsetX=round((im['left'] - obox[name][0]) * pxu),
                                    originOffsetY=round((im['bottom'] - obox[name][1]) * pxu), imageData=data)
sbix.strikes[PPEM] = strike
fb.font['sbix'] = sbix

# OpenType-SVG (Firefox, Adobe apps)
svg = newTable('SVG ')
docs = []
order = fb.font.getGlyphOrder()
for name, im in images.items():
    gid = order.index(name)
    b64 = base64.b64encode(pngs[name]).decode()
    doc = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'
           f'<g id="glyph{gid}"><image x="{im["left"]:.1f}" y="{-(im["bottom"] + im["h"]):.1f}" width="{im["w"]:.1f}" height="{im["h"]:.1f}" '
           f'xlink:href="data:image/png;base64,{b64}"/></g></svg>')
    docs.append(SVGDocument(doc, gid, gid, False))
docs.sort(key=lambda d: d.startGlyphID)
svg.docList = docs
fb.font['SVG '] = svg

fb.save(f'{OUT}/PeaPetal.otf')
fb.font.flavor = 'woff2'; fb.save(f'{OUT}/PeaPetal.woff2')
print('done')
