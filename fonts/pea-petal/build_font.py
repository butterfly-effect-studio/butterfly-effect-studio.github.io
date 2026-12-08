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

R = 1.0           # compose glyph art at this many px per font unit (sbix strike is 0.512)

def load(ch):
    return Image.open(os.path.join(SRC, ch + '.webp')).convert('RGBA')

def split_dot(rgba):
    """Return the row where the i/j dot ends and the body begins (largest empty gap)."""
    rows = (np.asarray(rgba)[..., 3] > VIS).any(axis=1)
    best, start = (0, 0), None
    for y, filled in enumerate(rows):
        if not filled and start is None: start = y
        if filled and start is not None:
            if y - start > best[1] - best[0]: best = (start, y)
            start = None
    return best[1], best[0]

def tight(im):
    a = np.asarray(im)[..., 3] > VIS
    ys, xs = np.nonzero(a)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

SOURCES = {ch: load(ch) for ch in 'abcdefghijklmnopqrstuvwxyz'}
_jb, _jd = split_dot(SOURCES['j']); _ib, _id = split_dot(SOURCES['i'])
SOURCES['jbody'] = tight(SOURCES['j'].crop((0, _jb, SOURCES['j'].width, SOURCES['j'].height)))
SOURCES['idot'] = tight(SOURCES['i'].crop((0, 0, SOURCES['i'].width, _id)))

def letter_piece(ch):
    """Scale and baseline a letter so its body lands on the shared metrics."""
    src = SOURCES[ch]; h = src.height
    body_h = h - (split_dot(src)[0] if ch in 'ij' else 0)
    if ch in X_LETTERS or ch == 'i': k = (XH + OVER) / body_h; bottom = -OVER
    elif ch in ASCENDERS: k = (ASC + OVER) / body_h; bottom = -OVER
    elif ch == 't': k = (T_H + OVER) / body_h; bottom = -OVER
    elif ch in DESCENDERS: k = (XH - DESC) / body_h; bottom = DESC
    elif ch == 'j': k = (XH - J_DESC) / body_h; bottom = J_DESC
    return dict(src=ch, h=h * k, bottom=bottom)

# Punctuation, invented from the petal letters themselves.
# Each piece: src, then size by h (height) or w (width), placed by bottom (or cy = vertical
# centre), cx = horizontal centre in units (pieces stack on one axis); rot = degrees clockwise; mirror; sx = horizontal squeeze.
O = dict(src='o', h=118, bottom=-OVER)                        # a tiny flower is the dot
COMMA = [dict(O, h=125, bottom=-4),                           # a tiny flower dot ...
         dict(src='l', h=175, bottom=-125, rot=28, cx=-22)]   # ... with a slanted petal tail
TICK = dict(src='idot', h=150, bottom=520)
SPEC = {
    'x': [dict(src='x', h=XH + OVER, bottom=-OVER, rot=30)],
    'period': [O],
    'comma': COMMA,
    'colon': [O, dict(O, bottom=330)],
    'semicolon': [dict(O, bottom=330)] + COMMA,
    'exclam': [dict(src='l', h=520, bottom=170), O],
    'question': [dict(src='c', h=430, bottom=200, mirror=True), dict(O, cx=-20)],
    'quotesingle': [TICK], 'quoteright': [TICK], 'quoteleft': [dict(TICK, rot=180)],
    'quotedbl': [TICK, dict(TICK, cx=110)], 'quotedblright': [TICK, dict(TICK, cx=110)],
    'quotedblleft': [dict(TICK, rot=180), dict(TICK, rot=180, cx=110)],
    'hyphen': [dict(src='l', w=260, cy=230, rot=90)],
    'endash': [dict(src='l', w=420, cy=230, rot=90)],
    'emdash': [dict(src='l', w=700, cy=230, rot=90, sx=1.0)],
    'parenleft': [dict(src='l', h=820, bottom=-170, bend=0.16)],              # the l, gently bowed
    'parenright': [dict(src='l', h=820, bottom=-170, bend=0.16, mirror=True)],
    'slash': [dict(src='l', h=820, bottom=-140, rot=22)],
    'plus': [dict(src='x', h=430, bottom=20)],                 # the x as it was laid down
    'asterisk': [dict(src='x', h=250, bottom=430, rot=30)],
    'ellipsis': [O, dict(O, cx=150), dict(O, cx=300)],
}
for ch in 'abcdefghijklmnopqrstuvwxyz':
    SPEC.setdefault(ch, [letter_piece(ch)])
UNI = {'period': 0x2E, 'comma': 0x2C, 'colon': 0x3A, 'semicolon': 0x3B, 'exclam': 0x21, 'question': 0x3F,
       'quotesingle': 0x27, 'quoteright': 0x2019, 'quoteleft': 0x2018, 'quotedbl': 0x22,
       'quotedblright': 0x201D, 'quotedblleft': 0x201C, 'hyphen': 0x2D, 'endash': 0x2013, 'emdash': 0x2014,
       'parenleft': 0x28, 'parenright': 0x29, 'slash': 0x2F, 'plus': 0x2B, 'asterisk': 0x2A, 'ellipsis': 0x2026}

def bend(im, amount):
    """Bow a petal into an arc: rows shift right toward the ends, so the middle bulges left."""
    a = np.asarray(im); h, w = a.shape[:2]; extra = int(round(amount * h))
    out = np.zeros((h, w + extra, 4), a.dtype)
    for y in range(h):
        d = int(round(extra * ((y - h / 2) / (h / 2)) ** 2))
        out[y, d:d + w] = a[y]
    return Image.fromarray(out)

def render_piece(p):
    im = SOURCES[p['src']]
    if p.get('bend'): im = bend(im, p['bend'])
    if p.get('mirror'): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if p.get('rot'): im = tight(im.rotate(-p['rot'], Image.BICUBIC, expand=True))
    if 'w' in p: s = p['w'] * R / im.width
    else: s = p['h'] * R / im.height
    w = max(1, round(im.width * s * p.get('sx', 1))); h = max(1, round(im.height * s))
    im = im.resize((w, h), Image.LANCZOS)
    bottom = p['cy'] - h / R / 2 if 'cy' in p else p['bottom']
    return im, p.get('cx', 0) - im.width / R / 2, bottom

def compose(pieces):
    """Lay the pieces out in units; return (rgba array, bottom in units)."""
    rs = [render_piece(p) for p in pieces]
    top = max(b + im.height / R for im, x, b in rs); low = min(b for im, x, b in rs)
    left = min(x for im, x, b in rs)
    rs = [(im, x - left, b) for im, x, b in rs]
    right = max(x + im.width / R for im, x, b in rs)
    canvas = Image.new('RGBA', (round(right * R) + 2, round((top - low) * R) + 2), (0, 0, 0, 0))
    for im, x, b in rs:
        canvas.alpha_composite(im, (round(x * R), round((top - b) * R - im.height)))
    a = np.asarray(canvas)[..., 3] > VIS
    ys = np.nonzero(a.any(axis=1))[0]
    bottom = top - (ys.max() + 1) / R
    return np.asarray(tight(canvas)).copy(), bottom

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

names = ['.notdef', 'space'] + list('abcdefghijklmnopqrstuvwxyz') + list(UNI)
charstrings, metrics, art = {}, {}, {}

pen = T2CharStringPen(500, None)
pen.moveTo((50, 0)); pen.lineTo((450, 0)); pen.lineTo((450, 600)); pen.lineTo((50, 600)); pen.closePath()
charstrings['.notdef'] = pen.getCharString(); metrics['.notdef'] = (500, 50)
charstrings['space'] = T2CharStringPen(SPACE, None).getCharString(); metrics['space'] = (SPACE, 0)

for name in names[2:]:
    rgba, bottom = compose(SPEC[name])
    h, w = rgba.shape[:2]; k = 1 / R
    path = trace(rgba)
    bp = BoundsPen(None); draw(path, bp, k, h, 0, bottom)
    xmin, ymin, xmax, ymax = bp.bounds
    dx = SB - xmin
    adv = round(xmax - xmin + 2 * SB)
    pen = T2CharStringPen(adv, None); draw(path, pen, k, h, dx, bottom)
    charstrings[name] = pen.getCharString(); metrics[name] = (adv, SB)
    art[name] = dict(rgba=rgba, left=dx, bottom=bottom, w=w * k, h=h * k, box=(SB, ymin))
    print(f'{name:14s} bottom {bottom:5.0f}  top {bottom + h * k:5.0f}  advance {adv}')

top = max(a['bottom'] + a['h'] for a in art.values()); low = min(a['bottom'] for a in art.values())
asc, desc = round(top + 30), round(low - 30)

fb = FontBuilder(UPEM, isTTF=False)
fb.setupGlyphOrder(names)
cmap = {32: 'space', 0xA0: 'space'}
for n, u in UNI.items(): cmap[u] = n
for ch in 'abcdefghijklmnopqrstuvwxyz':
    cmap[ord(ch)] = ch; cmap[ord(ch.upper())] = ch   # capitals type the same petals
fb.setupCharacterMap(cmap)
fb.setupCFF(psName='PeaPetal-Regular', fontInfo={'FullName': 'Pea Petal Regular', 'FamilyName': 'Pea Petal', 'Weight': 'Regular', 'version': '1.100'}, charStringsDict=charstrings, privateDict={})
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=asc, descent=desc)
fb.setupNameTable({'familyName': 'Pea Petal', 'styleName': 'Regular',
    'uniqueFontIdentifier': 'BFLY: Pea Petal Regular: 1.100', 'fullName': 'Pea Petal Regular',
    'psName': 'PeaPetal-Regular', 'version': 'Version 1.100',
    'copyright': 'Letters made from butterfly pea petals by Ashley Paik, 2026',
    'designer': 'Ashley Paik', 'description': 'Butterfly Effect, RISD Food Design'})
fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=120, usWinAscent=asc, usWinDescent=-desc,
            sxHeight=XH, sCapHeight=XH, fsType=0, achVendID='BFLY', fsSelection=0x40)
fb.font['head'].fontRevision = 1.1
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
