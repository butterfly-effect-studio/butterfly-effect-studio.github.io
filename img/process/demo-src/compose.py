import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
rng = np.random.default_rng(1)
POCKET = [(140, 608), (370, 836), (645, 836), (860, 626), (870, 1150), (130, 1150)]
def blank(n):
    f = Image.open(f'f{n}.png'); a = np.asarray(f).astype(float)
    if n == 4: return f
    card = ndi.binary_dilation(np.asarray(Image.open(f"c{n}.png")) > 127, iterations=4)
    if n != 10:
        pk = Image.new('L', f.size, 0); ImageDraw.Draw(pk).polygon(POCKET, fill=255)
        card &= ~(np.asarray(pk) > 0)
        # inside the card box, envelope-coloured paper (the envelope's inner back) is not card
        rgb = a[..., :3]; envcol = np.median(rgb[1000:1100, 200:800].reshape(-1, 3), axis=0)
        envlike = ndi.binary_opening(np.sqrt(((rgb - envcol) ** 2).sum(2)) < 30, iterations=3)
        if n in (6, 7, 8): card &= ~envlike
        card = ndi.binary_opening(ndi.binary_fill_holes(card), iterations=4)
        # leftover pink paint right at the card edge belongs to the card too
        pinkish = (rgb[..., 0] - rgb[..., 1] > 22) & (np.asarray(f)[..., 3] > 0)
        if n >= 8: card |= ndi.binary_dilation(card, iterations=10) & ndi.binary_dilation(pinkish, iterations=2)
    m = np.asarray(Image.fromarray((card * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(float)[..., None] / 255
    paper = np.full(a.shape[:2] + (3,), [248, 246, 240], float) + rng.normal(0, 1.6, a.shape[:2] + (1,))
    a[..., :3] = a[..., :3] * (1 - m) + paper * m
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
if __name__ == '__main__':
    sheet = Image.new('RGB', (7 * 300, 372), (40, 40, 40))
    for k, n in enumerate(range(4, 11)):
        b = blank(n); b.save(f'b{n}.png'); t = b.resize((300, 372)); sheet.paste(t, (k * 300, 0), t)
    sheet.save('blank-sheet.png')
