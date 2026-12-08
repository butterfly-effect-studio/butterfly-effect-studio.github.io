// Closing band: a little stop motion. Our real petal letters break into torn pieces that lie
// scattered on the band, then gather (in choppy, hand-moved frames) into a word, hold, and drift apart again.
(() => {
  const box = document.getElementById('petalWord');
  if (!box) return;
  const WORD = 'hello';
  const ASC = 'bdfhkl', XH = 470 / 690;                    // same proportions as the Pea Petal font
  const FPS = 8;                                            // stop motion: few frames, each held
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  box.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let pieces = [], imgs = {}, layoutW = 0, frame = 0, timer = 0, visible = false;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const load = c => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = `img/petal-letters/${c}.webp`; });

  // cut one letter into 4–6 torn pieces: nearest seed, with a wobbly border so the tears are ragged
  function tear(img, h) {
    const w = Math.round(img.width * h / img.height);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    const src = x.getImageData(0, 0, w, h), a = src.data;
    const seeds = [];
    for (let tries = 0; seeds.length < (w > h * .5 ? 6 : 4) && tries < 400; tries++) {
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

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    layoutW = W;
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const asc = Math.min(H * .48, W / (WORD.length * .62));      // ascender height in css px
    const gap = asc * .04;
    const letters = [...WORD].map(ch => {
      const h = Math.round((ASC.includes(ch) ? asc : asc * XH) * dpr);
      return { ch, ...tear(imgs[ch], h), h };
    });
    const total = letters.reduce((s, l) => s + l.w / dpr + gap, -gap);
    let x = (W - total) / 2; const base = H / 2 + asc / 2;
    pieces = [];
    letters.forEach((l, li) => {
      const top = base - l.h / dpr;
      l.parts.forEach(p => {
        const hx = x + p.hx / dpr, hy = top + p.hy / dpr, pw = p.c.width / dpr, ph = p.c.height / dpr;
        pieces.push({ c: p.c, pw, ph, hx, hy,
          sx: rnd(0, W - pw), sy: rnd(0, H - ph), sr: rnd(-1.4, 1.4),
          delay: li * 2 + rnd(0, 6) | 0, dur: 9 + rnd(0, 6) | 0 });
      });
      x += l.w / dpr + gap;
    });
  }

  // one timeline, in frames: gather (0..24), hold and breathe (..64), drift apart (..80), rest scattered (..92)
  const LEN = 92;
  function draw() {
    const W = canvas.width, H = canvas.height;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.restore();
    const f = still ? 40 : frame % LEN;
    for (const p of pieces) {
      let t;
      if (f < 64) t = Math.min(Math.max((f - p.delay) / p.dur, 0), 1);
      else t = 1 - Math.min(Math.max((f - 64 - p.delay * .3) / (p.dur * .8), 0), 1);
      const e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const moving = t > 0 && t < 1;
      const j = still ? 0 : moving ? 1.6 : (t === 1 ? .35 : .5);     // hand-placed: never quite the same twice
      const x = p.sx + (p.hx - p.sx) * e + rnd(-j, j), y = p.sy + (p.hy - p.sy) * e + rnd(-j, j);
      const r = p.sr * (1 - e) + (still ? 0 : rnd(-.012, .012) * (moving ? 2 : 1));
      ctx.save();
      ctx.translate(x + p.pw / 2, y + p.ph / 2); ctx.rotate(r);
      ctx.drawImage(p.c, -p.pw / 2, -p.ph / 2, p.pw, p.ph);
      ctx.restore();
    }
  }
  function tick() {
    draw();
    frame++;
    if (frame % LEN === 0) pieces.forEach(p => { p.sx = rnd(0, layoutW - p.pw); p.sy = rnd(0, canvas.clientHeight - p.ph); p.sr = rnd(-1.4, 1.4); });
  }
  function run() { clearInterval(timer); if (visible && !still) timer = setInterval(tick, 1000 / FPS); }

  Promise.all([...new Set(WORD)].map(async c => imgs[c] = await load(c))).then(() => {
    if (Object.values(imgs).some(i => !i)) return;
    layout(); draw();
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) frame = 0; run(); }, { threshold: .35 }).observe(box);
    let rt; new ResizeObserver(() => { if (box.clientWidth === layoutW) return; clearTimeout(rt); rt = setTimeout(() => { layout(); draw(); }, 150); }).observe(box);
  });
})();
