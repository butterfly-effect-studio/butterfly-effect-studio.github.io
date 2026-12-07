# Builds Pea Petal from the full-resolution petal letter cut-outs in source/letters/.
# Every letter is scaled to shared heights and set on one baseline, so the
# hand-made petals read as one even line.
#
# Needs: pip install pillow numpy scipy fonttools brotli potracer
# Usage: python build_font.py            (writes PeaPetal.otf and PeaPetal.woff2 next to this file)

import base64, io, os
import numpy as np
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

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source', 'letters')

UPEM = 1000
XH = 470          # x-height: a c e m n o r s u v w x z, and the bodies of i
ASC = 690         # b d f h k l
T_H = 620         # t is a little shorter than the other ascenders
DESC = -220       # bottom of g p q y (their tops sit at the x-height)
J_DESC = -170     # j's hook
OVER = 8          # letters dip this far below the baseline so tails don't float
SB = 32           # side bearing on each side
SPACE = 260
PPEM = 512        # color bitmap strike
VIS = 20          # alpha above this counts as visible petal

X_LETTERS = 'acemnorsuvwxz'
ASCENDERS = 'bdfhkl'
DESCENDERS = 'gpqy'

def load(ch):
    rgba = np.asarray(Image.open(os.path.join(SRC, ch + '.webp')).convert('RGBA')).copy()
    return rgba

def split_dot(rgba):
    """Return the row where the i/j dot ends and the body begins (largest empty gap)."""
    rows = (rgba[..., 3] > VIS).any(axis=1)
    best, start = (0, 0), None
    for y, filled in enumerate(rows):
        if not filled and start is None: start = y
        if filled and start is not None:
            if y - start > best[1] - best[0]: best = (start, y)
            start = None
    return best[1]

def place(ch, rgba):
    """Scale (units per px) and vertical offset so the body lands on the shared metrics."""
    h = rgba.shape[0]
    body_top = split_dot(rgba) if ch in 'ij' else 0
    body_h = h - body_top
    if ch in X_LETTERS or ch == 'i':
        k = (XH + OVER) / body_h; bottom = -OVER
    elif ch in ASCENDERS:
        k = (ASC + OVER) / body_h; bottom = -OVER
    elif ch == 't':
        k = (T_H + OVER) / body_h; bottom = -OVER
    elif ch in DESCENDERS:
        k = (XH - DESC) / body_h; bottom = DESC
    elif ch == 'j':
        k = (XH - J_DESC) / body_h; bottom = J_DESC
    elif ch == 'period':
        k = 110 / h; bottom = -OVER
    return k, bottom  # bottom of the image (= bottom of the body) in units

def trace(rgba):
    return potrace.Bitmap(~(rgba[..., 3] > VIS)).trace(turdsize=40, alphamax=1.0, opttolerance=0.4)

def draw(path, pen, k, h, dx, bottom):
    def P(pt): return (round(pt.x * k + dx, 1), round((h - pt.y) * k + bottom, 1))
    for curve in path:
        pen.moveTo(P(curve.start_point))
        for seg in curve.segments:
            if seg.is_corner:
                pen.lineTo(P(seg.c)); pen.lineTo(P(seg.end_point))
            else:
                pen.curveTo(P(seg.c1), P(seg.c2), P(seg.end_point))
        pen.closePath()

names = ['.notdef', 'space', 'period'] + list('abcdefghijklmnopqrstuvwxyz')
charstrings, metrics, art = {}, {}, {}

pen = T2CharStringPen(500, None)
pen.moveTo((50, 0)); pen.lineTo((450, 0)); pen.lineTo((450, 600)); pen.lineTo((50, 600)); pen.closePath()
charstrings['.notdef'] = pen.getCharString(); metrics['.notdef'] = (500, 50)
charstrings['space'] = T2CharStringPen(SPACE, None).getCharString(); metrics['space'] = (SPACE, 0)

for name in names[2:]:
    rgba = load(name)
    h, w = rgba.shape[:2]
    k, bottom = place(name, rgba)
    path = trace(rgba)
    bp = BoundsPen(None); draw(path, bp, k, h, 0, bottom)
    xmin, ymin, xmax, ymax = bp.bounds
    dx = SB - xmin
    adv = round(xmax - xmin + 2 * SB)
    pen = T2CharStringPen(adv, None); draw(path, pen, k, h, dx, bottom)
    charstrings[name] = pen.getCharString(); metrics[name] = (adv, SB)
    art[name] = dict(rgba=rgba, left=dx, bottom=bottom, w=w * k, h=h * k, box=(SB, ymin))
    print(f'{name:7s} scale {k:.3f}  bottom {bottom:5.0f}  top {bottom + h * k:5.0f}  advance {adv}')

top = max(a['bottom'] + a['h'] for a in art.values()); low = min(a['bottom'] for a in art.values())
asc, desc = round(top + 30), round(low - 30)

fb = FontBuilder(UPEM, isTTF=False)
fb.setupGlyphOrder(names)
cmap = {32: 'space', 46: 'period'}
for ch in 'abcdefghijklmnopqrstuvwxyz':
    cmap[ord(ch)] = ch; cmap[ord(ch.upper())] = ch   # capitals type the same petals
fb.setupCharacterMap(cmap)
fb.setupCFF(psName='PeaPetal-Regular', fontInfo={'FullName': 'Pea Petal'}, charStringsDict=charstrings, privateDict={})
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=asc, descent=desc)
fb.setupNameTable({'familyName': 'Pea Petal', 'styleName': 'Regular',
    'copyright': 'Letters made from butterfly pea petals by Ashley Paik, 2026',
    'designer': 'Ashley Paik', 'description': 'Butterfly Effect, RISD Food Design'})
fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=120, usWinAscent=asc, usWinDescent=-desc,
            sxHeight=XH, sCapHeight=XH, fsType=0, achVendID='BFLY')
fb.setupPost()

def png(a):
    px = PPEM / UPEM
    im = Image.fromarray(a['rgba']).resize((max(1, round(a['w'] * px)), max(1, round(a['h'] * px))), Image.LANCZOS)
    bio = io.BytesIO(); im.save(bio, 'PNG', optimize=True); return bio.getvalue()

# sbix (Apple, Chrome). Apple, Skia and FreeType place the bitmap relative to the
# outline's bounding-box corner (xMin, yMin), not the glyph origin.
sbix = newTable('sbix'); sbix.version = 1; sbix.flags = 1
strike = Strike(ppem=PPEM, resolution=72)
pngs = {}
for name, a in art.items():
    pngs[name] = data = png(a)
    px = PPEM / UPEM
    strike.glyphs[name] = SbixGlyph(glyphName=name, graphicType='png ',
        originOffsetX=round((a['left'] - a['box'][0]) * px), originOffsetY=round((a['bottom'] - a['box'][1]) * px),
        imageData=data)
sbix.strikes[PPEM] = strike
fb.font['sbix'] = sbix

# OpenType-SVG (Firefox, Adobe apps): positioned from the glyph origin, per spec
svg = newTable('SVG ')
order = fb.font.getGlyphOrder(); docs = []
for name, a in art.items():
    gid = order.index(name)
    b64 = base64.b64encode(pngs[name]).decode()
    docs.append(SVGDocument(
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><g id="glyph{gid}">'
        f'<image x="{a["left"]:.1f}" y="{-(a["bottom"] + a["h"]):.1f}" width="{a["w"]:.1f}" height="{a["h"]:.1f}" '
        f'xlink:href="data:image/png;base64,{b64}"/></g></svg>', gid, gid, False))
svg.docList = sorted(docs, key=lambda d: d.startGlyphID)
fb.font['SVG '] = svg

fb.save(os.path.join(HERE, 'PeaPetal.otf'))
fb.font.flavor = 'woff2'; fb.save(os.path.join(HERE, 'PeaPetal.woff2'))
print('ascent', asc, 'descent', desc)
