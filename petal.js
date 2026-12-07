// Pea Petal type: words typed in butterfly pea petal letters, saved as a 6×4 postcard PNG.
(() => {
  const card = document.getElementById('ptCard');
  if (!card) return;
  const ctx = card.getContext('2d');
  const text = document.getElementById('ptText');
  const size = document.getElementById('ptSize');
  const W = card.width, H = card.height, MARGIN = 150;
  const FONT = '"Pea Petal", "Courier Prime", monospace';

  const paper = new Image();
  paper.src = 'img/tex/cream-paper.jpg';
  paper.onload = () => draw();

  // break words onto lines that fit the card (very long words break by letter)
  function wrap(str, px) {
    ctx.font = `${px}px ${FONT}`;
    const maxW = W - MARGIN * 2, lines = [];
    for (const para of str.split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const tryLine = line ? line + ' ' + word : word;
        if (ctx.measureText(tryLine).width <= maxW) { line = tryLine; continue; }
        if (line) lines.push(line);
        line = '';
        for (const ch of word) {
          if (ctx.measureText(line + ch).width > maxW && line) { lines.push(line); line = ''; }
          line += ch;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function draw() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#faf8f1';
    ctx.fillRect(0, 0, W, H);
    if (paper.complete && paper.naturalWidth) {
      ctx.globalCompositeOperation = 'overlay';
      const tile = 900, th = tile * paper.naturalHeight / paper.naturalWidth;
      for (let y = 0; y < H; y += th) for (let x = 0; x < W; x += tile) ctx.drawImage(paper, x, y, tile, th);
      ctx.globalCompositeOperation = 'source-over';
    }
    // shrink to fit when the words run past the card
    let px = +size.value, lines;
    for (;;) {
      lines = wrap(text.value.trim() || ' ', px);
      if (lines.length * px * 1.22 <= H - MARGIN * 2 || px <= 40) break;
      px -= 6;
    }
    ctx.font = `${px}px ${FONT}`;
    ctx.fillStyle = '#2b2550';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const lh = px * 1.22, block = lines.length * lh;
    let y = (H - block) / 2 + lh * 0.72;
    for (const l of lines) { ctx.fillText(l, W / 2, y); y += lh; }
    ctx.font = 'italic 24px "Courier Prime", monospace';
    ctx.fillStyle = 'rgba(28, 35, 51, .45)';
    ctx.textAlign = 'right';
    ctx.fillText('butterfly effect · pea petal', W - 70, H - 60);
  }

  const ready = () => Promise.all([
    document.fonts.load(`100px "Pea Petal"`, 'abc'),
    document.fonts.load(`italic 24px "Courier Prime"`),
  ]).then(draw, draw);

  // load the 4 MB font only when the page is opened
  let started = false;
  const start = () => { if (started) return; started = true; draw(); ready(); };
  new MutationObserver(() => { if (document.body.dataset.scene === 'type') start(); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-scene'] });
  if (document.body.dataset.scene === 'type') start();

  text.addEventListener('input', draw);
  size.addEventListener('input', draw);
  card.addEventListener('click', () => text.focus());

  document.getElementById('ptDownload').addEventListener('click', () => {
    draw();
    card.toBlob(blob => {
      const a = document.createElement('a');
      const slug = text.value.trim().toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'postcard';
      a.href = URL.createObjectURL(blob);
      a.download = `pea-petal-${slug}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  });
})();
