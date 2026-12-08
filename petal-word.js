// Closing band: a little stop motion. Our real petal letters break into torn pieces that lie
// scattered on the band, then gather (in choppy, hand-moved frames) into a short note, hold, and drift apart again.
(() => {
  const box = document.getElementById('petalWord');
  if (!box) return;
  const LINES = ['dear you,', 'say it in petals...'];
  const WORD = LINES.join('').replace(/[^a-z]/g, '') + 'o';   // o and l also make the comma
  const FPS = 12;                                           // stop motion: few frames, each held
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  box.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let pieces = [], imgs = {}, layoutW = 0, frame = 0, letterCount = 0, timer = 0, visible = false;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / .75;   // soft bell, about -2..2
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const load = c => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = `img/petal-letters/${c}.webp`; });

  // cut one letter into 4–6 torn pieces: nearest seed, with a wobbly border so the tears are ragged
  function tear(img, h, n) {
    const w = Math.round(img.width * h / img.height);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    const src = x.getImageData(0, 0, w, h), a = src.data;
    const seeds = [];
    for (let tries = 0; seeds.length < (n || (w > h * .5 ? 3 : 2)) && tries < 400; tries++) {
      const sx = Math.random() * w | 0, sy = Math.random() * h | 0;
      if (a[(sy * w + sx) * 4 + 3] > 120) seeds.push([sx, sy]);
    }
    const out = seeds.map(() => ({ d: new ImageData(w, h), x0: w, y0: h, x1: 0, y1: 0 }));
    const amp = h * .06;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const i = (y * w + X) * 4; if (a[i + 3] < 8) continue;
      const wob = (Math.sin(X * .21 + y * .07) + Math.sin(y * .33 - X * .11) + Math.sin((X + y) * .9)) * amp / 3;
      let best = 0, bd = 1e9;
      seeds.forEach(([sx, sy], k) => { const d = Math.hypot(X - sx, y - sy) + wob * (k % 2 ? 1 : -1); if (d < bd) { bd = d; best = k; } });
      const p = out[best]; p.d.data.set(a.subarray(i, i + 4), i);
      if (X < p.x0) p.x0 = X; if (X > p.x1) p.x1 = X; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y;
    }
    return { w, parts: out.filter(p => p.x1 >= p.x0).map(p => {
      const pc = document.createElement('canvas'); pc.width = p.x1 - p.x0 + 1; pc.height = p.y1 - p.y0 + 1;
      pc.getContext('2d').putImageData(p.d, -p.x0, -p.y0);
      return { c: pc, hx: p.x0, hy: p.y0 };
    }) };
  }

  // font units, as in Pea Petal: [top, bottom] of each letter's body relative to the baseline
  const UNIT = 690;
  const span = ch => 'bdfhkl'.includes(ch) ? [690, 0] : ch === 't' ? [620, 0] : ch === 'i' ? [740, 0]
    : 'gpqy'.includes(ch) ? [470, -220] : [470, 0];

  // the comma, made like the font's: a tiny o flower with a slanted l petal for a tail
  function comma(px) {
    const o = imgs.o, l = imgs.l, oh = 125 * px, lh = 175 * px;
    const ow = o.width * oh / o.height, lw = l.width * lh / l.height;
    const c = document.createElement('canvas'); c.width = Math.ceil(ow + lh * .5); c.height = Math.ceil(oh + lh * .75);
    const x = c.getContext('2d');
    x.drawImage(o, 0, 0, ow, oh);
    x.translate(ow * .45, oh * .55); x.rotate(28 * Math.PI / 180); x.drawImage(l, -lw / 2, 0, lw, lh);
    return c;
  }

  function layout(fit) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    layoutW = W;
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const asc = fit || Math.min(H * .22, 62);                  // ascender height in css px
    const px = asc / UNIT * dpr;                               // device px per font unit
    const gap = asc * .05, space = asc * .42, lead = asc * 1.75;
    let li = 0;
    const lines = LINES.map((line, n) => { if (n) li += 3;   // a breath before the next line
      return [...line].map(ch => {
      if (ch === ' ') return { space: true };
      if (ch === '.') { const h = Math.round(118 * px); return { ...tear(imgs.o, h, 1), top: h, idx: li++ }; }   // a tiny o flower, as in the font
      if (ch === ',') { const c = comma(px); return { ...tear(c, c.height), top: 125 * px, idx: li++ }; }
      const [t, b] = span(ch), h = Math.round((t - b) * px);
      return { ...tear(imgs[ch], h), top: t * px, idx: li++ };
    }); });
    const width = l => l.reduce((s, g) => s + (g.space ? space : g.w / dpr + gap), 0) - gap;
    const widest = Math.max(...lines.map(width));
    if (!fit && widest > W * .94) return layout(asc * W * .94 / widest);   // shrink to fit the column
    let base = H / 2 - (lines.length - 1) * lead / 2 + asc * .3;
    pieces = []; letterCount = li;
    HOLD = Math.ceil(li * STEP + 8 + 46); LEN = HOLD + 26;      // last letter lands, hold ~4.5 s, drift apart, rest
    lines.forEach((line, n) => {
      // each line's petals lie in their own loose heap: the first up and to the left, the next low and to the right
      const cx = W * (n % 2 ? .7 : .27) + rnd(-.03, .03) * W, cy = H * (n % 2 ? .86 : .2);   // kept apart so the comma reads
      let x = (W - width(line)) / 2;
      line.forEach(g => {
        if (g.space) { x += space; return; }
        const top = base - g.top / dpr;
        g.parts.forEach(p => {
          const hx = x + p.hx / dpr, hy = top + p.hy / dpr, pw = p.c.width / dpr, ph = p.c.height / dpr;
          pieces.push({ c: p.c, pw, ph, hx, hy,
            sx: clamp(cx + gauss() * W * .15 - pw / 2, 0, W - pw), sy: clamp(cy + gauss() * H * .12 - ph / 2, 0, H - ph), sr: rnd(-1.4, 1.4),
            delay: g.idx * STEP + rnd(0, 2) | 0, dur: 4 + rnd(0, 2) | 0 });
        });
        x += g.w / dpr + gap;
      });
      base += lead;
    });
  }

  // one loop, in frames at 12 fps: letters gather one after another, line by line, hold and breathe, drift back to the very
  // same scattered spots, rest, and the next gather starts from there: no jump.
  const STEP = 1.7;                                         // frames between letters: written in order, like typing
  let HOLD = 72, LEN = 104;
  function draw() {
    const W = canvas.width, H = canvas.height;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.restore();
    const f = still ? HOLD - 1 : frame % LEN;
    for (const p of pieces) {
      let t;
      if (f < HOLD) t = Math.min(Math.max((f - p.delay) / p.dur, 0), 1);
      else t = 1 - Math.min(Math.max((f - HOLD - (letterCount * STEP - p.delay) * .12) / (p.dur * .9), 0), 1);
      const e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const moving = t > 0 && t < 1;
      const j = still ? 0 : moving ? 1.2 : .3;                  // hand-placed: never quite the same twice
      const x = p.sx + (p.hx - p.sx) * e + rnd(-j, j), y = p.sy + (p.hy - p.sy) * e + rnd(-j, j);
      const r = p.sr * (1 - e) + (still ? 0 : rnd(-.01, .01) * (moving ? 2 : 1));
      ctx.save();
      ctx.translate(x + p.pw / 2, y + p.ph / 2); ctx.rotate(r);
      ctx.drawImage(p.c, -p.pw / 2, -p.ph / 2, p.pw, p.ph);
      ctx.restore();
    }
  }
  function tick() { draw(); frame++; }
  function run() { clearInterval(timer); if (visible && !still) timer = setInterval(tick, 1000 / FPS); }

  // when the band follows another blue band, carry its paper and fabric on so there is no seam between them
  const band = box.closest('.tone-blue'), prev = band && band.previousElementSibling;
  if (prev && prev.classList.contains('tone-blue')) {
    const seam = () => { const y = -prev.offsetHeight; band.style.backgroundPosition = `0 ${y}px, 0 ${y}px, 0 0`; };
    seam(); new ResizeObserver(seam).observe(prev);
  }

  Promise.all([...new Set(WORD)].map(async c => imgs[c] = await load(c))).then(() => {
    if (Object.values(imgs).some(i => !i)) return;
    layout(); draw();
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) frame = 0; run(); }, { threshold: .35 }).observe(box);
    let rt; new ResizeObserver(() => { if (box.clientWidth === layoutW) return; clearTimeout(rt); rt = setTimeout(() => { layout(); draw(); }, 150); }).observe(box);
  });
})();
