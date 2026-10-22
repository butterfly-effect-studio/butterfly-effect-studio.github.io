/* Pea Booth: one photo, one hidden message, one butterfly pea postcard. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const state = {
    tone: 'cyano',
    source: null,      // <video> or <img> we read pixels from
    stream: null,
    mirror: true,
    print: null,       // canvas: the brushed cyanotype print (transparent margins)
    no: String(Math.floor(Math.random() * 9000) + 1000),
    files: {},         // rendered postcard canvases
  };

  /* ───────────── tones ───────────── */
  const TONES = {
    cyano: { name: 'cyanotype', stops: [[0, '#0a1f52'], [0.3, '#173f8f'], [0.55, '#3d6dbd'], [0.8, '#a9c0e3'], [1, '#f3efe4']] },
    pea:   { name: 'pea blue',  stops: [[0, '#1f0f4d'], [0.3, '#3a2585'], [0.55, '#6a52b5'], [0.8, '#c4b6e2'], [1, '#f3eef0']] },
    bloom: { name: 'acid bloom', stops: [[0, '#3d0a33'], [0.3, '#7a1f62'], [0.55, '#b6488f'], [0.8, '#e6b3d0'], [1, '#f6eeee']] },
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const LUTS = {};
  for (const [k, t] of Object.entries(TONES)) {
    const lut = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      let j = 0;
      while (j < t.stops.length - 2 && v > t.stops[j + 1][0]) j++;
      const [a, ca] = t.stops[j], [b, cb] = t.stops[j + 1];
      const f = Math.min(1, Math.max(0, (v - a) / (b - a)));
      const A = hex(ca), B = hex(cb);
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = A[c] + (B[c] - A[c]) * f;
    }
    LUTS[k] = lut;
  }
  const toneColor = (tone, v) => { const l = LUTS[tone], i = Math.round(v * 255) * 3; return `rgb(${l[i]},${l[i + 1]},${l[i + 2]})`; };

  /* ───────────── canvas helpers ───────────── */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rand = (a, b) => a + Math.random() * (b - a);

  // soft low-frequency blotches, like uneven brushed chemistry
  function blotField(w, h) {
    const sw = 9, sh = 11, small = mk(sw, sh), sc = small.getContext('2d');
    const id = sc.createImageData(sw, sh);
    for (let i = 0; i < sw * sh; i++) { const v = Math.random() * 255; id.data.set([v, v, v, 255], i * 4); }
    sc.putImageData(id, 0, 0);
    const big = mk(w, h), bc = big.getContext('2d', { willReadFrequently: true });
    bc.imageSmoothingQuality = 'high';
    bc.drawImage(small, 0, 0, w, h);
    const d = bc.getImageData(0, 0, w, h).data, out = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255 - 0.5;
    return out;
  }

  function drawCover(ctx, src, w, h, mirror) {
    const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
    if (!sw || !sh) return false;
    const s = Math.max(w / sw, h / sh), dw = sw * s, dh = sh * s;
    ctx.save();
    if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
    return true;
  }

  function tonePixels(ctx, w, h, tone, blot, grain = 0.06) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data, lut = LUTS[tone];
    for (let p = 0, i = 0; i < d.length; i += 4, p++) {
      let g = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      g = (g - 0.5) * 1.35 + 0.56 + blot[p] * 0.2 + (Math.random() - 0.5) * grain;
      const k = (g <= 0 ? 0 : g >= 1 ? 255 : (g * 255) | 0) * 3;
      d[i] = lut[k]; d[i + 1] = lut[k + 1]; d[i + 2] = lut[k + 2];
    }
    ctx.putImageData(img, 0, 0);
  }

  // an uneven, hand-brushed rectangle with streaks off its edges
  function brushMask(w, h, inset, amp, streaks) {
    const sc = 1 / 3, mw = Math.round(w * sc), mh = Math.round(h * sc);
    const m = mk(mw, mh), c = m.getContext('2d');
    c.scale(sc, sc);
    c.fillStyle = c.strokeStyle = '#000';
    const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
    const ph = [rand(0, 9), rand(0, 9), rand(0, 9)];
    const n = t => amp * (Math.sin(t * 0.021 + ph[0]) * 0.55 + Math.sin(t * 0.063 + ph[1]) * 0.3 + Math.sin(t * 0.17 + ph[2]) * 0.15 + rand(-0.25, 0.25));
    const pts = [];
    const step = 10;
    for (let x = x0; x <= x1; x += step) pts.push([x, y0 + n(x)]);
    for (let y = y0; y <= y1; y += step) pts.push([x1 + n(y + 900), y]);
    for (let x = x1; x >= x0; x -= step) pts.push([x, y1 + n(x + 1900)]);
    for (let y = y1; y >= y0; y -= step) pts.push([x0 + n(y + 2900), y]);
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    if (streaks) {
      c.lineCap = 'round';
      const brush = (ax, ay, bx, by) => { c.globalAlpha = rand(0.25, 0.9); c.lineWidth = rand(2, 9); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); };
      for (let i = 0; i < 46; i++) { const y = rand(y0, y1); brush(x0 - rand(0, inset * 0.9), y + rand(-3, 3), x0 + 30, y); }
      for (let i = 0; i < 46; i++) { const y = rand(y0, y1); brush(x1 + rand(0, inset * 0.9), y + rand(-3, 3), x1 - 30, y); }
      for (let i = 0; i < 18; i++) { const x = rand(x0, x1); brush(x, y0 - rand(0, inset * 0.6), x, y0 + 20); }
      for (let i = 0; i < 18; i++) { const x = rand(x0, x1); brush(x, y1 + rand(0, inset * 0.6), x, y1 - 20); }
      c.globalAlpha = 1;
    }
    const out = mk(w, h), oc = out.getContext('2d');
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(m, 0, 0, w, h);
    return out;
  }

  // turn a toned photo into a brushed print with a deep-blue chemistry border
  function makePrint(photo, tone, rough = 1, margin = 0.085) {
    const pw = photo.width, ph = photo.height, mg = Math.round(pw * margin);
    const W = pw + mg * 2, H = ph + mg * 2;
    const out = mk(W, H), o = out.getContext('2d');

    o.drawImage(brushMask(W, H, mg * 0.35, mg * 0.12 * rough, true), 0, 0);
    o.globalCompositeOperation = 'source-in';
    o.fillStyle = toneColor(tone, 0.1);
    o.fillRect(0, 0, W, H);
    // a little mottling in the border
    o.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 40; i++) {
      o.globalAlpha = rand(0.04, 0.12);
      o.fillStyle = toneColor(tone, rand(0.25, 0.6));
      o.beginPath(); o.ellipse(rand(0, W), rand(0, H), rand(20, 120), rand(10, 60), rand(0, 3), 0, 7); o.fill();
    }
    o.globalAlpha = 1;

    const p = mk(W, H), pc = p.getContext('2d');
    pc.drawImage(photo, mg, mg);
    pc.globalCompositeOperation = 'destination-in';
    pc.drawImage(brushMask(W, H, mg * 1.05, mg * 0.16 * rough, false), 0, 0);
    o.globalCompositeOperation = 'source-over';
    o.drawImage(p, 0, 0);
    return out;
  }

  /* ───────────── scenes ───────────── */
  const wipe = $('#wipe');
  function show(id) {
    $$('.scene').forEach(s => s.classList.toggle('active', s.id === id));
    window.scrollTo(0, 0);
    if (id === 'inside') startCamera(); else stopCamera();
  }
  function curtainTo(id) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(id);
    wipe.classList.add('closed');
    setTimeout(() => { show(id); requestAnimationFrame(() => setTimeout(() => wipe.classList.remove('closed'), 120)); }, 820);
  }
  $$('[data-go]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); curtainTo(el.dataset.go); }));
  $('#enterBtn').addEventListener('click', () => curtainTo('inside'));

  /* ───────────── camera ───────────── */
  const live = $('#live'), lctx = live.getContext('2d', { willReadFrequently: true });
  const liveBlot = blotField(live.width, live.height);
  const screenMsg = $('#screenMsg'), snapBtn = $('#snapBtn'), led = $('#led');
  let raf = 0;

  function setMsg(html) { screenMsg.innerHTML = html; screenMsg.classList.toggle('hide', !html); }

  async function startCamera() {
    if (state.source && state.source.tagName === 'IMG') { loop(); return; }
    if (state.stream) { loop(); return; }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMsg('<p class="hand big">this browser can\'t reach a camera</p><p class="small">open the booth on localhost or https, or use a photo instead ↓</p>');
      return;
    }
    setMsg('<p class="hand big">waking the camera…</p><p class="small">allow camera access when your browser asks</p>');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
      if (!$('#inside').classList.contains('active')) { stream.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.srcObject = stream;
      await v.play();
      state.stream = stream; state.source = v; state.mirror = true;
      setMsg('');
      snapBtn.disabled = false; led.classList.add('on');
      loop();
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      setMsg(`<p class="hand big">${denied ? 'the camera is shy' : 'no camera found'}</p>
        <p class="small">${denied ? 'camera access was blocked. allow it in your browser settings, or' : 'we couldn\'t find a camera, so'} use a photo instead ↓</p>
        <button class="btn ghost" type="button" id="retryCam">try again</button>`);
      $('#retryCam')?.addEventListener('click', startCamera);
    }
  }
  function stopCamera() {
    cancelAnimationFrame(raf); raf = 0;
    if (state.stream) { state.stream.getTracks().forEach(t => t.stop()); state.stream = null; if (state.source?.tagName === 'VIDEO') state.source = null; }
    led.classList.remove('on');
    if (!state.source) snapBtn.disabled = true;
  }
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (state.source && drawCover(lctx, state.source, live.width, live.height, state.mirror)) {
        tonePixels(lctx, live.width, live.height, state.tone, liveBlot, 0.08);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
  }

  $('#uploadInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      if (state.stream) { state.stream.getTracks().forEach(t => t.stop()); state.stream = null; }
      state.source = img; state.mirror = false;
      setMsg(''); snapBtn.disabled = false; led.classList.add('on'); loop();
    };
    img.src = URL.createObjectURL(f);
  });

  $$('input[name="tone"]').forEach(r => r.addEventListener('change', () => { state.tone = r.value; }));

  /* ───────────── snap ───────────── */
  const count = $('#count'), flash = $('#flash'), tray = $('#tray'), printImg = $('#printImg'), printActions = $('#printActions');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let busy = false;

  snapBtn.addEventListener('click', async () => {
    if (busy || !state.source) return;
    busy = true; snapBtn.disabled = true;
    resetTray();
    for (const n of [3, 2, 1]) { count.innerHTML = `<span>${n}</span>`; await wait(1000); }
    count.innerHTML = '';
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');

    const W = 960, H = 1200, cap = mk(W, H), cc = cap.getContext('2d', { willReadFrequently: true });
    drawCover(cc, state.source, W, H, state.mirror);
    tonePixels(cc, W, H, state.tone, blotField(W, H), 0.07);
    state.print = makePrint(cap, state.tone);
    state.printTone = state.tone;

    await wait(500);
    printImg.src = state.print.toDataURL('image/png');
    await printImg.decode().catch(() => {});
    tray.classList.add('out');
    await wait(2800);
    printActions.classList.add('show');
    busy = false; snapBtn.disabled = false;
  });

  function resetTray() { tray.classList.remove('out'); printActions.classList.remove('show'); }
  $('#retakeBtn').addEventListener('click', () => { resetTray(); state.print = null; });
  $('#toWriteBtn').addEventListener('click', () => { curtainTo('write'); setTimeout(() => $('#toInput').focus({ preventScroll: true }), 1100); });

  /* ───────────── write ───────────── */
  const toI = $('#toInput'), msgI = $('#msgInput'), fromI = $('#fromInput'), back = $('#backPreview');
  const fontOf = () => $('input[name="font"]:checked').value;

  function fitText(card) {
    const box = $('.cb-msg', card);
    card.style.removeProperty('--msg-size');
    let size = parseFloat(getComputedStyle(card).getPropertyValue('--msg-size')) || 4.2;
    let guard = 0;
    while (box.scrollHeight > box.clientHeight + 1 && guard++ < 40) {
      size *= 0.94;
      card.style.setProperty('--msg-size', size + 'cqw');
    }
  }
  function fillBack(card, { msg, to, from, font }) {
    card.classList.remove('f-hand', 'f-type', 'f-serif'); card.classList.add('f-' + font);
    ($('#cbText', card) || $('.t', card)).textContent = msg;
    ($('#cbFrom', card) || $('.f', card)).textContent = from;
    ($('#cbTo', card) || $('.to', card)).textContent = to;
    fitText(card);
  }
  function syncWrite() {
    $('#counter').textContent = `${msgI.value.length} / ${msgI.maxLength}`;
    fillBack(back, { msg: msgI.value || 'your message will sit here, invisible until it is soaked.', to: toI.value, from: fromI.value, font: fontOf() });
  }
  [toI, msgI, fromI].forEach(i => i.addEventListener('input', syncWrite));
  $$('input[name="font"]').forEach(i => i.addEventListener('change', syncWrite));
  new ResizeObserver(() => { fitText(back); fitText($('#backFinal')); }).observe(back);

  function soak(card) {
    card.classList.remove('soaked', 'ink-hidden');
    card.classList.add('ink-hidden');
    clearTimeout(card._soak);
    card._soak = setTimeout(() => card.classList.add('soaked'), 700);
  }
  $$('.ink-toggle .pill').forEach(b => b.addEventListener('click', () => {
    $$('.ink-toggle .pill').forEach(x => x.classList.toggle('on', x === b));
    clearTimeout(back._soak); back.classList.remove('soaked', 'ink-hidden');
    if (b.dataset.ink === 'hidden') back.classList.add('ink-hidden');
    if (b.dataset.ink === 'soak') soak(back);
  }));

  $('#msgForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (!msgI.value.trim()) { msgI.focus(); msgI.placeholder = 'write something first ✶'; return; }
    if (!state.print) { curtainTo('inside'); return; }
    await buildKeepsake();
    curtainTo('keep');
  });

  /* ───────────── postcard rendering (6 × 4 in @ 300 dpi) ───────────── */
  const PW = 1800, PH = 1200;
  const FONTS = { hand: ['', 'Caveat', 1], type: ['', '"Courier Prime"', 0.74], serif: ['italic ', '"Cormorant Garamond"', 0.92] };
  let grainPattern = null;

  function paper(c, plain) {
    c.fillStyle = plain ? '#ffffff' : '#f3efe4';
    c.fillRect(0, 0, PW, PH);
    if (plain) return;
    if (!grainPattern) {
      const g = mk(256, 256), gc = g.getContext('2d'), id = gc.createImageData(256, 256);
      for (let i = 0; i < 256 * 256; i++) { const v = 90 + Math.random() * 60; id.data.set([v, v * 0.95, v * 0.8, Math.random() < 0.5 ? 14 : 0], i * 4); }
      gc.putImageData(id, 0, 0);
      grainPattern = c.createPattern(g, 'repeat');
    }
    c.fillStyle = grainPattern; c.fillRect(0, 0, PW, PH);
  }
  function regMarks(c) {
    c.save(); c.strokeStyle = '#000'; c.globalAlpha = 0.5; c.lineWidth = 2;
    for (const [x, y] of [[30, 30], [PW - 30, 30], [30, PH - 30], [PW - 30, PH - 30]]) {
      c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke();
      c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke();
    }
    c.restore();
  }
  function wobblyLine(c, x0, y0, x1, y1) {
    c.beginPath(); c.moveTo(x0, y0);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 30);
    for (let i = 1; i <= n; i++) { const t = i / n; c.lineTo(x0 + (x1 - x0) * t + rand(-1.2, 1.2), y0 + (y1 - y0) * t + rand(-1.2, 1.2)); }
    c.stroke();
  }
  const FLOWER = {
    petal: new Path2D('M50 92 C20 88 6 62 10 40 C14 18 32 6 50 14 C68 6 86 18 90 40 C94 62 80 88 50 92Z'),
    eye: new Path2D('M50 84 C41 74 38 56 44 43 C47 37 53 37 56 43 C62 56 59 74 50 84Z'),
    stem: new Path2D('M50 92 C51 102 48 112 42 122'),
  };
  function flower(c, x, y, s, petal, eye) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = petal; c.fill(FLOWER.petal);
    c.fillStyle = eye; c.fill(FLOWER.eye);
    c.strokeStyle = petal; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke(FLOWER.stem);
    c.restore();
  }
  function wrapLines(c, text, maxW) {
    const lines = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        const test = line ? line + ' ' + word : word;
        if (c.measureText(test).width > maxW && line) { lines.push(line); line = word; }
        else line = test;
      }
      lines.push(line);
    }
    return lines;
  }
  function messageBlock(c, { msg, from, font }, color) {
    const [style, fam, scale] = FONTS[font];
    const x = 118, y = 160, maxW = 860, maxH = 860;
    let size = 92 * scale, lines;
    for (; size > 22; size -= 2) {
      c.font = `${style}${size}px ${fam}`;
      lines = wrapLines(c, msg, maxW);
      if (from) lines.push('', '— ' + from);
      if (lines.length * size * 1.22 <= maxH) break;
    }
    c.fillStyle = color; c.textBaseline = 'top';
    lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.22));
  }

  function renderFront(d) {
    const cv = mk(PW, PH), c = cv.getContext('2d'); paper(c);
    const pr = state.print, ph = 1080, pw = ph * pr.width / pr.height;
    c.drawImage(pr, 70, (PH - ph) / 2, pw, ph);
    const tone = state.printTone, ink = toneColor(tone, 0.22), soft = toneColor(tone, 0.45);
    const rx = 70 + pw + 70;
    flower(c, PW - 250, 120, 1.8, toneColor(tone, 0.3), '#f3efe4');
    c.fillStyle = ink; c.textBaseline = 'alphabetic';
    c.font = 'italic 92px "Cormorant Garamond"'; c.fillText('pea booth', rx, 520);
    c.font = '34px "Courier Prime"'; c.fillStyle = soft;
    [`print no. ${state.no}`, `exposed ${d.date}`, `tone — ${TONES[tone].name}`, 'clitoria ternatea'].forEach((t, i) => c.fillText(t, rx, 610 + i * 50));
    if (d.to) { c.font = '76px Caveat'; c.fillStyle = ink; c.fillText(`for ${d.to}`, rx, PH - 150); }
    return cv;
  }
  function renderBack(d) {
    const cv = mk(PW, PH), c = cv.getContext('2d'); paper(c);
    const ink = '#1a4396';
    c.strokeStyle = ink; c.lineWidth = 3; c.globalAlpha = 0.75;
    wobblyLine(c, 1010, 120, 1010, PH - 120);
    [610, 740, 870, 1000].forEach(y => wobblyLine(c, 1100, y, PW - 110, y));
    c.globalAlpha = 1;
    // stamp
    const sx = PW - 340, sy = 96, sw = 230, sh = 288;
    c.fillStyle = '#2a59ad'; c.fillRect(sx, sy, sw, sh);
    c.fillStyle = ink;
    for (let x = sx - 14; x <= sx + sw + 14; x += 18) { c.beginPath(); c.arc(x, sy - 14, 3.2, 0, 7); c.arc(x, sy + sh + 14, 3.2, 0, 7); c.fill(); }
    for (let y = sy; y <= sy + sh; y += 18) { c.beginPath(); c.arc(sx - 14, y, 3.2, 0, 7); c.arc(sx + sw + 14, y, 3.2, 0, 7); c.fill(); }
    flower(c, sx + 20, sy + 22, 1.9, '#f3efe4', '#2a59ad');
    c.textBaseline = 'alphabetic';
    c.font = '30px "Courier Prime"'; c.fillStyle = '#56658a'; c.fillText('to', 1100, 590);
    if (d.to) { c.font = '84px Caveat'; c.fillStyle = '#0c2457'; c.fillText(d.to, 1160, 592); }
    c.font = '28px "Courier Prime"'; c.fillStyle = '#56658a';
    c.fillText('soak me in butterfly pea tea ↓', 118, PH - 70);
    c.font = 'italic 38px "Cormorant Garamond"'; c.fillStyle = '#56658a';
    c.fillText('there is a message here. you just can\'t see it yet.', 118, 110);
    regMarks(c);
    return cv;
  }
  function renderAcid(d) {
    const cv = mk(PW, PH), c = cv.getContext('2d'); paper(c, true);
    messageBlock(c, d, '#000');
    regMarks(c);
    return cv;
  }

  async function buildKeepsake() {
    await Promise.all(['92px Caveat', '34px "Courier Prime"', 'italic 92px "Cormorant Garamond"'].map(f => document.fonts.load(f)));
    const d = {
      msg: msgI.value.trim(), to: toI.value.trim(), from: fromI.value.trim(), font: fontOf(),
      date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toLowerCase(),
    };
    state.files = { front: renderFront(d), back: renderBack(d), acid: renderAcid(d) };
    $('#frontImg').src = state.files.front.toDataURL('image/png');
    const fin = $('#backFinal');
    clearTimeout(fin._soak); fin.classList.remove('soaked'); fin.classList.add('ink-hidden');
    $('#card3d').classList.remove('flipped');
    requestAnimationFrame(() => fillBack(fin, d));
    $('#printSheet').innerHTML = ['front', 'back', 'acid'].map(k => `<img src="${state.files[k].toDataURL('image/png')}" alt="">`).join('');
  }

  /* ───────────── keepsake ───────────── */
  const card3d = $('#card3d');
  const flip = () => card3d.classList.toggle('flipped');
  card3d.addEventListener('click', flip);
  card3d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  $('#flipBtn').addEventListener('click', flip);
  $('#soakBtn').addEventListener('click', () => {
    const fin = $('#backFinal');
    const go = () => soak(fin);
    if (!card3d.classList.contains('flipped')) { card3d.classList.add('flipped'); setTimeout(go, 900); } else go();
  });
  $$('[data-dl]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.dl, cv = state.files[k]; if (!cv) return;
    const names = { front: 'front', back: 'back', acid: 'message-acid-layer' };
    cv.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `pea-booth-${state.no}-${names[k]}.png`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  }));
  $('#printBtn').addEventListener('click', () => window.print());
  $('#againBtn').addEventListener('click', () => {
    state.print = null; state.no = String(Math.floor(Math.random() * 9000) + 1000);
    resetTray(); msgI.value = ''; syncWrite();
    curtainTo('inside');
  });

  /* ───────────── how it works ───────────── */
  $('#howBtn').addEventListener('click', () => $('#howDialog').showModal());

  /* ───────────── featured keepsakes on the line ───────────── */
  function sprig(seed, color) {
    let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    let out = `<path d="M50 118 C${46 + r() * 8} 80 ${44 + r() * 12} 40 ${48 + r() * 6} 10" stroke="${color}" stroke-width="1.6" fill="none"/>`;
    for (let i = 0; i < 9; i++) {
      const y = 104 - i * 10.5, x = 50 + (r() - 0.5) * 3, len = 15 - i * 1.1;
      out += `<ellipse cx="${x - len / 2 - 1}" cy="${y - 2}" rx="${len / 2}" ry="${2.6 + r()}" transform="rotate(${-28 - r() * 10} ${x} ${y})" fill="${color}"/>`;
      out += `<ellipse cx="${x + len / 2 + 1}" cy="${y - 2}" rx="${len / 2}" ry="${2.6 + r()}" transform="rotate(${28 + r() * 10} ${x} ${y})" fill="${color}"/>`;
    }
    return out;
  }
  const samples = [
    { bg: '#1d4a9e', cap: 'print no. 0012', art: c => sprig(7, c) },
    { bg: '#3a2585', cap: 'pea blue · for mom', art: c => `<g transform="translate(14 10) scale(.72)" style="--petal:${c};--eye:#3a2585;--stem:${c}"><use href="#peaFlower"/></g>` },
    { bg: '#173f8f', cap: 'print no. 0027', art: c => `<path d="M34 118 C30 96 28 80 32 66 C26 58 22 44 30 38 C34 46 38 52 40 58 L40 30 C40 24 46 24 46 30 L46 52 L48 22 C48 16 54 16 54 22 L54 52 L58 28 C58 22 64 22 64 28 L62 58 L68 40 C70 34 76 36 74 42 C70 60 66 78 66 96 C66 108 66 112 68 118Z" fill="${c}" opacity=".9"/>` },
    { bg: '#7a1f62', cap: 'acid bloom · hi june', art: c => `<path d="M50 104 C20 82 8 62 18 44 C28 28 46 34 50 48 C54 34 72 28 82 44 C92 62 80 82 50 104Z" fill="${c}" opacity=".85"/><text x="50" y="66" text-anchor="middle" font-family="Cormorant Garamond" font-style="italic" font-size="13" fill="#7a1f62">let it</text><text x="50" y="80" text-anchor="middle" font-family="Cormorant Garamond" font-style="italic" font-size="13" fill="#7a1f62">steep</text>` },
  ];
  $('#samples').innerHTML = samples.map((s, i) => `
    <li><span class="pin"></span><figure style="margin:0">
      <div class="sample-card" style="transform:rotate(${[-2, 1.5, -1, 2.5][i]}deg)">
        <svg viewBox="0 0 100 125" preserveAspectRatio="none">
          <rect x="2" y="2" width="96" height="121" fill="${s.bg}" filter="url(#wash)"/>
          <g>${s.art('#eef0f4')}</g>
        </svg>
      </div>
      <figcaption>${s.cap}</figcaption></figure></li>`).join('');

  /* ───────────── the booth photograph, printed as a cyanotype ───────────── */
  // regions in the source photo (img/booth.webp, 1610 × 2000)
  const BOOTH = {
    door: { x: 795, y: 521, w: 345, h: 1157 },
    rodY: 545,
    tag: { x: 950, y: 830 },
    sign: { x: 530, y: 359, w: 585, h: 116 },
    card: { x: 650, y: 1041, w: 112, h: 154 },
    price: { x: 1190, y: 767, w: 53, h: 152 },
  };
  async function renderBooth() {
    const wrap = $('#photoBooth'), out = $('#boothCanvas');
    const img = new Image(); img.src = 'img/booth.webp';
    await Promise.all([img.decode(), document.fonts.load('800 80px Archivo'), document.fonts.load('700 20px Archivo')]);
    const w = img.naturalWidth, h = img.naturalHeight, src = mk(w, h), c = src.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    c.drawImage(img, 0, 10, w, 1, 0, 0, w, 10); // the photo's top rows have a dark scan edge; cover it

    // replace the AI's garbled lettering with real type, before toning so it prints like everything else
    const { sign, card, price } = BOOTH;
    c.save();
    c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(28, 34, 48, .88)';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 86px Archivo'; c.fontStretch = 'condensed';
    c.fillText('PEA BOOTH', sign.x + sign.w / 2, sign.y + sign.h / 2 + 4);
    c.restore();

    c.fillStyle = '#e4e0d4'; c.fillRect(card.x, card.y, card.w, card.h);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${rand(90, 140) | 0},${rand(70, 100) | 0},50,${rand(.02, .12)})`; c.fillRect(card.x + rand(0, card.w), card.y + rand(0, card.h), rand(1, 4), rand(1, 4)); }
    c.fillStyle = '#232833'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 17px Archivo';
    ['THIS IS AN', 'ORIGINAL', 'BUTTERFLY', 'PEA', 'PHOTOBOOTH'].forEach((t, i) => c.fillText(t, card.x + card.w / 2, card.y + 34 + i * 22));

    c.fillStyle = '#1c212c'; c.fillRect(price.x, price.y, price.w, price.h);
    c.fillStyle = '#e9e7df'; c.font = '700 13px Archivo'; c.fillText('PHOTO', price.x + price.w / 2, price.y + 20);
    c.font = '800 84px Archivo'; c.fillText('1', price.x + price.w / 2, price.y + price.h / 2 + 12);

    out.getContext('2d').drawImage(src, 0, 0);

    // continue the photo's own wall and floor out to the edges of the screen
    const edge = (x0) => {
      const stops = [];
      for (let i = 0; i <= 20; i++) {
        const y = Math.min(h - 6, Math.round(i / 20 * h));
        const d = c.getImageData(x0, Math.max(0, y - 6), 8, 12).data;
        let r = 0, g = 0, b = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
        const n = d.length / 4; stops.push(`rgb(${r / n | 0},${g / n | 0},${b / n | 0}) ${i * 5}%`);
      }
      return `linear-gradient(180deg, ${stops.join(',')})`;
    };
    // the right edge is plain wall and floor; the left edge is a bright window, so both sides use the right
    const side = edge(w - 10);
    $('#bleedL').style.background = side;
    $('#bleedR').style.background = side;
    const top = c.getImageData(600, 60, 400, 140).data; // wall above the sign, where the photo meets the page // open wall above the sign
    let r = 0, g = 0, b = 0; for (let k = 0; k < top.length; k += 4) { r += top[k]; g += top[k + 1]; b += top[k + 2]; }
    const n = top.length / 4;
    document.documentElement.style.setProperty('--wall', `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`);

    // place the doorway hotspot and the enter tag over the photo
    const d = BOOTH.door, pct = (v, total) => (v / total * 100) + '%';
    wrap.style.setProperty('--x', pct(d.x, w));
    wrap.style.setProperty('--y', pct(d.y, h));
    wrap.style.setProperty('--w', pct(d.w, w));
    wrap.style.setProperty('--h', pct(d.h, h));
    wrap.style.setProperty('--tx', pct(BOOTH.tag.x, w));
    wrap.style.setProperty('--ty', pct(BOOTH.tag.y, h));
    const fitString = () => {
      const tag = $('#enterBtn'), k = out.clientHeight / h;
      wrap.style.setProperty('--string', Math.max(10, (BOOTH.tag.y - BOOTH.rodY) * k - tag.offsetHeight / 2) + 'px');
    };
    fitString(); new ResizeObserver(fitString).observe(out);
    wrap.classList.remove('loading');
  }
  renderBooth().catch(err => console.error('booth photo failed to load', err));
  $('#curtainBtn').addEventListener('click', () => curtainTo('inside'));

  syncWrite();
})();
