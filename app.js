/* Butterfly Effect: a hidden-message card for butterfly pea tea, with an optional booth for two. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rand = (a, b) => a + Math.random() * (b - a);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /* ───────────── what can be ordered ───────────── */
  // preset notes are placeholders the team can rewrite
  const OCCASIONS = {
    birthday: { name: 'Birthday', msg: 'Happy birthday. Another year of you, and I\'m still so glad.' },
    thanks:   { name: 'Thank you', msg: 'Thank you. I noticed, and I won\'t forget it.' },
    holiday:  { name: 'Holiday & family', msg: 'Wherever we are this year, you feel like home. Happy holidays.' },
    love:     { name: 'Love', msg: 'Thinking of you, always, and a little more today.' },
    farewell: { name: 'Moving & farewell', msg: 'Wherever you go next, a piece of here goes with you.' },
    congrats: { name: 'Congratulations', msg: 'Congratulations. You worked for this, and it shows.' },
    getwell:  { name: 'Get well soon', msg: 'Rest, drink something warm, and get well soon. I\'m thinking of you.' },
  };
  // our own pea-ink paintings: the card fronts, and the clothesline on the landing
  const GALLERY = [
    ['01', 589, 824, 'congrats'], ['02', 589, 822, 'ornament'], ['03', 514, 726, 'get well soon'], ['04', 591, 818, 'butterfly'],
    ['05', 476, 698, 'vase'], ['06', 589, 823, 'nebula'], ['07', 582, 818, 'ripple'], ['08', 583, 814, 'bloom'],
    ['09', 698, 462, 'tide'], ['10', 839, 594, 'window'], ['11', 588, 829, 'gable'], ['12', 707, 468, 'room'], ['13', 705, 470, 'moss'],
  ];

  // the shop. Cards open the card maker; everything else goes in the bag. Prices are placeholders.
  const PRODUCTS = [
    // preset cards: our scanned pea-ink paintings (names are placeholders). occ = the occasion filter; 'everyday' fits any
    { id: 'congrats', cat: 'cards', occ: 'congrats', name: 'Bouquet',    kind: 'Congratulations card', price: 8, img: 'gallery/01.webp', front: 'gallery/01.webp' },
    { id: 'ornament', cat: 'cards', occ: 'holiday',  name: 'Ornament',   kind: 'Holiday card',         price: 8, img: 'gallery/02.webp', front: 'gallery/02.webp' },
    { id: 'getwell',  cat: 'cards', occ: 'getwell',  name: 'Bellflower', kind: 'Get well soon card',   price: 8, img: 'gallery/03.webp', front: 'gallery/03.webp' },
    { id: 'flutter',  cat: 'cards', occ: 'everyday', name: 'Flutter',    kind: 'Everyday card',        price: 8, img: 'gallery/04.webp', front: 'gallery/04.webp' },
    { id: 'vase',     cat: 'cards', occ: 'everyday', name: 'Vase',       kind: 'Everyday card',        price: 8, img: 'gallery/05.webp', front: 'gallery/05.webp' },
    { id: 'nebula',   cat: 'cards', occ: 'everyday', name: 'Nebula',     kind: 'Everyday card',        price: 8, img: 'gallery/06.webp', front: 'gallery/06.webp' },
    { id: 'ripple',   cat: 'cards', occ: 'everyday', name: 'Ripple',     kind: 'Everyday card',        price: 8, img: 'gallery/07.webp', front: 'gallery/07.webp' },
    { id: 'bloom',    cat: 'cards', occ: 'everyday', name: 'Bloom',      kind: 'Everyday card',        price: 8, img: 'gallery/08.webp', front: 'gallery/08.webp' },
    { id: 'tide',     cat: 'cards', occ: 'everyday', name: 'Tide',       kind: 'Everyday card',        price: 8, img: 'gallery/09.webp', front: 'gallery/09.webp' },
    { id: 'window',   cat: 'cards', occ: 'everyday', name: 'Window',     kind: 'Everyday card',        price: 8, img: 'gallery/10.webp', front: 'gallery/10.webp' },
    { id: 'gable',    cat: 'cards', occ: 'everyday', name: 'Gable',      kind: 'Everyday card',        price: 8, img: 'gallery/11.webp', front: 'gallery/11.webp' },
    { id: 'room',     cat: 'cards', occ: 'everyday', name: 'Room',       kind: 'Everyday card',        price: 8, img: 'gallery/12.webp', front: 'gallery/12.webp' },
    { id: 'moss',     cat: 'cards', occ: 'everyday', name: 'Moss',       kind: 'Everyday card',        price: 8, img: 'gallery/13.webp', front: 'gallery/13.webp' },
    { id: 'coaster-open',   cat: 'home', name: 'Open weave',   kind: 'Butterfly pea-dyed coaster', price: 12, img: 'coaster-open' },
    { id: 'coaster-sky',    cat: 'home', name: 'Sky',          kind: 'Butterfly pea-dyed coaster', price: 12, img: 'coaster-sky' },
    { id: 'coaster-square', cat: 'home', name: 'Square',       kind: 'Butterfly pea-dyed coaster', price: 12, img: 'coaster-square' },
    { id: 'yarn',           cat: 'home', name: 'Steeped yarn', kind: 'Butterfly pea-dyed yarn ball', price: 14, img: 'yarn-bundle' },
  ];
  // product images: cards are the gallery scans, everything else a cut-out in img/shop
  const imgSrc = k => k.includes('/') ? `img/${k}` : `img/shop/${k}.png`;
  const FRONTS = GALLERY.map(([n, , , cap]) => [`gallery/${n}.webp`, cap]);

  const state = {
    tier: 'occasion', occasion: 'birthday', front: FRONTS[0][0], booth: false, bag: new Map(), cards: [],
    no: String(Math.floor(Math.random() * 9000) + 1000),
    files: {},
    role: 'sender',      // 'sender' takes the left halves; 'receiver' fills the right halves
    boothId: null,
    left: [],            // the sender's four halves (Image)
    right: [],           // the receiver's four halves (Image)
    stream: null, source: null, mirror: true,
  };

  /* ───────────── demo storage (swap for Supabase later: same two calls) ───────────── */
  const store = {
    async save(id, rec) { localStorage.setItem('pb-booth-' + id, JSON.stringify(rec)); },
    async load(id) { try { return JSON.parse(localStorage.getItem('pb-booth-' + id)); } catch { return null; } },
  };
  const boothUrl = id => `${location.origin}${location.pathname}#booth=${id}`;

  function qrCanvas(text, size) {
    if (!window.qrcode) return null;
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), quiet = 2, cell = size / (n + quiet * 2);
    const c = mk(size, size), x = c.getContext('2d');
    x.fillStyle = '#f3efe4'; x.fillRect(0, 0, size, size);
    x.fillStyle = '#0c2457';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(Math.floor((k + quiet) * cell), Math.floor((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
    return c;
  }

  /* ───────────── scenes ───────────── */
  const wipe = $('#wipe');
  // tile the velvet as photo + mirror so the repeat has no visible seam
  (() => {
    const tex = new Image();
    tex.onload = () => {
      const c = mk(tex.width * 2, tex.height), x = c.getContext('2d');
      x.drawImage(tex, 0, 0);
      x.translate(tex.width * 2, 0); x.scale(-1, 1); x.drawImage(tex, 0, 0);
      document.documentElement.style.setProperty('--curtain-tex', `url(${c.toDataURL('image/jpeg', 0.9)})`);
    };
    tex.src = 'img/curtain.jpg';
    // the booth's painted metal, mirrored 2 × 2 so it tiles without seams
    const metal = new Image();
    metal.onload = () => {
      const w = metal.width, h = metal.height, c = mk(w * 2, h * 2), x = c.getContext('2d');
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        x.save(); x.translate(sx < 0 ? w * 2 : 0, sy < 0 ? h * 2 : 0); x.scale(sx, sy); x.drawImage(metal, 0, 0); x.restore();
      }
      document.documentElement.style.setProperty('--metal', `url(${c.toDataURL('image/jpeg', 0.9)})`);
    };
    metal.src = 'img/panel-metal.jpg';
    // the postcard's paper surface: a photo of woven paper, turned to neutral grey so it can be
    // blended over the card. Mid grey changes nothing; darker and lighter carry the grain.
    const weave = new Image();
    weave.onload = () => {
      const sx = 22, sy = 40, sw = 692, sh = 461;   // the top panel, clear of the frame and the seam
      const c = mk(sw, sh), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(weave, sx, sy, sw, sh, 0, 0, sw, sh);
      const img = x.getImageData(0, 0, sw, sh), d = img.data;
      let mean = 0;
      for (let i = 0; i < d.length; i += 4) mean += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      mean /= sw * sh;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 128 + (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] - mean) * 1.4;
      x.putImageData(img, 0, 0);
      document.documentElement.style.setProperty('--paper-weave', `url(${c.toDataURL('image/jpeg', 0.92)})`);
    };
    weave.src = 'img/tex/paper-weave.webp';
  })();
  function show(id) {
    $$('.scene').forEach(s => s.classList.toggle('active', s.id === id));
    document.body.dataset.scene = id;
    requestAnimationFrame(syncBar);
    window.scrollTo(0, 0);
    if (id === 'inside') enterBooth(); else stopCamera();
  }
  // top bar: white over the painted header, solid cream with dark grey text everywhere else
  const bar = $('.topbar');
  function syncBar() {
    document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
    const scene = document.body.dataset.scene, hero = $('.home-hero');
    const overArt = scene === 'shop' && hero && hero.getBoundingClientRect().bottom > bar.offsetHeight + 4;
    bar.classList.toggle('on-art', !!overArt);
    bar.classList.toggle('solid', !overArt && scene !== 'inside');
  }
  addEventListener('scroll', syncBar, { passive: true });
  addEventListener('resize', syncBar);
  function curtainTo(id) {
    // the velvet curtain only when stepping into (or out of) the photobooth
    const booth = id === 'inside' || document.body.dataset.scene === 'inside';
    if (!booth || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(id);
    wipe.classList.add('closed');
    setTimeout(() => { show(id); requestAnimationFrame(() => setTimeout(() => wipe.classList.remove('closed'), 350)); }, 950);
  }
  $$('[data-go]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); curtainTo(el.dataset.go); }));

  /* ───────────── make a card ───────────── */
  const makeForm = $('#makeForm');
  $('#fronts').innerHTML = FRONTS.map(([src, cap], i) => `
    <label class="front-opt"><input type="radio" name="front" value="${src}"${i ? '' : ' checked'}>
      <span><img src="img/${src}" alt="Card front: ${cap}" loading="lazy"></span></label>`).join('');
  function syncMake() {
    const f = new FormData(makeForm);
    state.tier = f.get('tier'); state.occasion = f.get('occasion'); state.front = f.get('front');
    state.extras = f.getAll('extra'); state.booth = $('#boothOpt').checked;
    $('#occasions').hidden = state.tier !== 'occasion';
    let total = +$(`input[name="tier"][value="${state.tier}"]`).closest('.tier').querySelector('.price').dataset.price;
    $$('input[name="extra"]:checked').forEach(x => total += +x.dataset.price);
    $('#mkTotal').textContent = '$' + total;
    const card = PRODUCTS.find(p => p.front === state.front && p.cat === 'cards') || PRODUCTS[0];
    $('#chosenImg').src = imgSrc(card.img);
    $('#chosenName').textContent = card.name;
    $('#chosenKind').textContent = `${state.tier === 'own' ? 'Card in your own words' : card.kind} · $${state.tier === 'own' ? 10 : card.price}`;
  }
  makeForm.addEventListener('change', () => { syncMake(); renderShop(); });

  /* ───────────── shop ───────────── */
  const inBag = p => state.bag.has(p.id);
  const tile = (p, i) => `
    <article class="product${p.cat === 'cards' ? ' is-card' : ''}${inBag(p) ? ' in-bag' : ''}">
      <button class="p-img" type="button" data-product="${p.id}" aria-label="${p.cat === 'cards' ? 'Make this card' : 'See'}: ${p.name}">
        <span class="p-no">${String(i + 1).padStart(2, '0')}.</span>
        <img src="${imgSrc(p.img)}" alt="" loading="lazy">${p.back ? `<img class="p-back" src="img/shop/${p.back}.png" alt="" loading="lazy">` : ''}
      </button>
      <div class="p-line"><p class="p-name">${p.name}${inBag(p) ? ' <span class="p-bagged">· in bag</span>' : ''}</p><p class="p-price">$${p.price}</p></div>
      <p class="p-kind">${p.kind}</p>
    </article>`;
  const feature = () => {
    const p = PRODUCTS.find(x => x.id === 'yarn');
    return `
    <article class="ed-feature">
      <div class="ed-f-copy">
        <p class="ed-f-title">limited batch, steeped yarn</p>
        <p class="ed-f-by">dyed in butterfly pea</p>
        <div class="ed-f-meta"><span>${p.kind}</span><span>$${p.price}</span></div>
        <p class="mk-note">The same tea that colors the cards, soaked into cotton and wound by hand. Each bundle drifts from violet to pink to teal.</p>
        <div class="ed-f-btns"><button class="btn ghost" type="button" data-go="process">The process</button><button class="btn" type="button" data-add="yarn">${inBag(p) ? 'In your bag ✓' : 'Add to bag'}</button></div>
      </div>
      <figure class="ed-f-img"><img src="img/process/dyed-yarn.jpg" alt="Hand-dyed yarn in violet, pink and teal laid on canvas" loading="lazy"></figure>
    </article>`;
  };
  const shopFilter = { cat: '', occ: '' };
  function renderShop() {
    const list = PRODUCTS.filter(p => (!shopFilter.cat || p.cat === shopFilter.cat) && (!shopFilter.occ || p.occ === shopFilter.occ));
    const tiles = list.map(tile);
    $('#products').innerHTML = tiles.length ? tiles.join('') : '<p class="mk-note">Nothing here yet.</p>';
    if ($('#productIndex')) $('#productIndex').textContent = list.map((p, i) => `${String(i + 1).padStart(2, '0')}. ${p.name}`).join(' / ');
    const ft = $('#featured'); if (ft) ft.innerHTML = PRODUCTS.filter(p => ['getwell', 'nebula', 'coaster-sky', 'yarn'].includes(p.id)).map(tile).join('');
    $('#occTabs').hidden = shopFilter.cat !== 'cards';
  }
  $('#tabs').addEventListener('click', e => {
    const t = e.target.closest('[data-cat]'); if (!t) return;
    shopFilter.cat = t.dataset.cat; shopFilter.occ = '';
    $$('#tabs .tab').forEach(x => x.classList.toggle('on', x === t));
    $$('#occTabs .tab').forEach(x => x.classList.toggle('on', !x.dataset.occ));
    renderShop();
  });
  $('#occTabs').addEventListener('click', e => {
    const t = e.target.closest('[data-occ]'); if (!t) return;
    shopFilter.occ = t.dataset.occ;
    $$('#occTabs .tab').forEach(x => x.classList.toggle('on', x === t));
    renderShop();
  });
  /* ───────────── bag / checkout ───────────── */
  const EXTRAS = { ink: ['Butterfly pea flower ink vial', 2], acid: ['Acidic ink vial pen', 2], base: ['Basic ink vial pen', 2],
    tea: ['Butterfly pea tea bag', 1], flowers: ['Dried butterfly pea flowers', 1], coaster: ['Knitted coaster', 12] };
  const money = n => '$' + n;
  function bagLines() {
    const cards = state.cards.map(c => ({ key: 'c:' + c.no, img: c.img, name: c.name, kind: c.kind, price: c.price + c.extras.reduce((t, e) => t + EXTRAS[e][1], 0), qty: 1, card: c }));
    const items = [...state.bag].map(([id, qty]) => { const p = PRODUCTS.find(x => x.id === id); return { key: 'p:' + id, img: p.img, name: p.name, kind: p.kind, price: p.price, qty }; });
    return [...cards, ...items];
  }
  function syncBag() {
    const lines = bagLines(), count = lines.reduce((t, l) => t + l.qty, 0);
    $('#bagCount').textContent = count;
    const sub = lines.reduce((t, l) => t + l.price * l.qty, 0), ship = !sub || sub >= 25 ? 0 : 4;
    $('#bagList').innerHTML = lines.map(l => `
      <li class="bag-line">
        <img src="${imgSrc(l.img)}" alt="">
        <div class="bl-info">
          <p class="p-name">${l.name}</p>
          <p class="p-kind">${l.kind}</p>
          ${l.card ? `<p class="mk-note">${l.card.to ? 'For ' + l.card.to + ' · ' : ''}hidden note${l.card.booth ? ' · booth for two' : ''}${l.card.extras.length ? '<br>+ ' + l.card.extras.map(e => EXTRAS[e][0]).join(', ') : ''}</p>` : ''}
          <div class="bl-ctrl">
            ${l.card ? '' : `<span class="qty"><button type="button" data-qty="${l.key}" data-d="-1" aria-label="One less">−</button><b>${l.qty}</b><button type="button" data-qty="${l.key}" data-d="1" aria-label="One more">+</button></span>`}
            <button class="link" type="button" data-remove="${l.key}">Remove</button>
          </div>
        </div>
        <p class="p-price">${money(l.price * l.qty)}</p>
      </li>`).join('');
    $('#bagEmpty').hidden = !!lines.length;
    $('#summary').hidden = !lines.length;
    $('#bagSub').textContent = count ? `${count} item${count > 1 ? 's' : ''}` : '';
    $('#sumSub').textContent = money(sub);
    $('#sumShip').textContent = ship ? money(ship) : 'Free';
    $('#sumTotal').textContent = money(sub + ship);
    $('#checkoutNote').hidden = true;
    renderShop();
  }
  $('#bagList').addEventListener('click', e => {
    const q = e.target.closest('[data-qty]'), r = e.target.closest('[data-remove]');
    if (q) {
      const id = q.dataset.qty.slice(2), n = (state.bag.get(id) || 0) + +q.dataset.d;
      if (n > 0) state.bag.set(id, n); else state.bag.delete(id);
    }
    if (r) {
      const [type, id] = [r.dataset.remove.slice(0, 1), r.dataset.remove.slice(2)];
      if (type === 'c') state.cards = state.cards.filter(c => c.no !== id); else state.bag.delete(id);
    }
    syncBag();
  });
  $('#checkoutBtn').addEventListener('click', () => { $('#checkoutNote').hidden = false; });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-product]'); if (!b) return;
    const p = PRODUCTS.find(x => x.id === b.dataset.product);
    if (p.cat === 'cards') {
      $('input[name="tier"][value="occasion"]').checked = true;
      const oc = $(`input[name="occasion"][value="${p.occ}"]`); if (oc) oc.checked = true;
      const fr = $(`input[name="front"][value="${p.front}"]`); if (fr) fr.checked = true;
      syncMake(); $('#cardAdded').hidden = true; curtainTo('make'); return;
    }
    openItem(p);
  });
  // the yarn feature adds straight to the bag
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    state.bag.set(b.dataset.add, (state.bag.get(b.dataset.add) || 0) + 1); syncBag();
  });

  /* ───────────── a single product ───────────── */
  const NOTES = {
    coaster: 'Cotton, worked by hand and steeped in butterfly pea tea. Each one takes the dye a little differently.',
    yarn: 'The same tea that colors the cards, soaked into cotton and wound by hand. Each bundle drifts from violet to pink to teal.',
  };
  let item = null, itemQty = 1;
  function openItem(p) {
    item = p; itemQty = 1;
    $('#itemName').textContent = p.name;
    $('#itemKind').textContent = p.kind;
    $('#itemImg').src = imgSrc(p.img); $('#itemImg').alt = `${p.kind}: ${p.name}`;
    $('#itemPrice').textContent = '$' + p.price;
    $('#itemNote').textContent = NOTES[p.id.split('-')[0]] || '';
    $('#itemQty').textContent = itemQty;
    $('#itemAdded').hidden = true;
    curtainTo('item');
  }
  $('#itemLess').addEventListener('click', () => { itemQty = Math.max(1, itemQty - 1); $('#itemQty').textContent = itemQty; });
  $('#itemMore').addEventListener('click', () => { itemQty++; $('#itemQty').textContent = itemQty; });
  $('#itemAdd').addEventListener('click', () => {
    state.bag.set(item.id, (state.bag.get(item.id) || 0) + itemQty); syncBag();
    $('#itemAdded').hidden = false;
  });

  // a card can go straight into the bag with its occasion note; writing your own stays one step away
  $('#cardAdd').addEventListener('click', () => {
    syncMake();
    const prod = PRODUCTS.find(p => p.front === state.front && p.cat === 'cards') || PRODUCTS[0];
    state.cards.push({ no: String(Math.floor(Math.random() * 9000) + 1000), img: prod.img, name: prod.name,
      kind: state.tier === 'own' ? 'Card in your own words' : prod.kind, price: state.tier === 'own' ? 10 : prod.price,
      extras: [...(state.extras || [])], to: '', booth: false });
    syncBag();
    $('#cardAdded').hidden = false;
  });
  makeForm.addEventListener('change', () => { $('#cardAdded').hidden = true; });
  makeForm.addEventListener('submit', e => { e.preventDefault(); syncMake(); prepWrite(); curtainTo('write'); });

  /* ───────────── write ───────────── */
  const toI = $('#toInput'), msgI = $('#msgInput'), fromI = $('#fromInput'), back = $('#backPreview');
  const fontOf = () => $('input[name="font"]:checked').value;
  function prepWrite() {
    const preset = state.tier === 'occasion';
    if (preset) msgI.value = OCCASIONS[state.occasion].msg;
    else if (Object.values(OCCASIONS).some(o => o.msg === msgI.value)) msgI.value = '';
    msgI.readOnly = preset;
    $('#presetNote').hidden = !preset;
    $('#writeTitle').textContent = preset ? `${OCCASIONS[state.occasion].name}, in invisible ink` : 'Write in invisible ink';
    $('#writeNext').textContent = state.booth ? 'To the booth →' : 'See my card →';
    syncWrite();
  }
  $('#ownInstead').addEventListener('click', () => {
    $('input[name="tier"][value="own"]').checked = true; syncMake(); prepWrite(); msgI.focus();
  });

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
    if (state.booth) { state.role = 'sender'; state.left = []; state.right = []; curtainTo('inside'); return; }
    await buildKeepsake();
    curtainTo('keep');
  });

  /* ───────────── the booth for two ───────────── */
  // each frame is two halves side by side: the sender on the left, the receiver on the right
  const HALF_W = 380, HALF_H = 540;
  const POSES = ['half a heart', 'wave hello', 'lean in close', 'your surprised face'];
  const live = $('#live'), lctx = live.getContext('2d');
  const screenMsg = $('#screenMsg'), snapBtn = $('#snapBtn'), led = $('#led');
  const count = $('#count'), flash = $('#flash'), tray = $('#tray'), printImg = $('#printImg'), printActions = $('#printActions');
  let raf = 0, shot = 0, busy = false;

  function setMsg(html) { screenMsg.innerHTML = html; screenMsg.classList.toggle('hide', !html); }

  function coverInto(ctx, src, x, y, w, h, mirror) {
    const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
    if (!sw || !sh) return;
    const s = Math.max(w / sw, h / sh), cw = w / s, ch = h / s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (mirror) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h); }
    else ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h);
    ctx.restore();
  }
  function emptyHalf(ctx, x, y, w, h, label, dark) {
    ctx.fillStyle = dark ? '#1a2336' : '#ece6d8'; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.strokeStyle = dark ? 'rgba(236,230,216,.35)' : 'rgba(44,84,179,.45)'; ctx.setLineDash([10, 9]); ctx.lineWidth = 2;
    ctx.strokeRect(x + w * .08, y + h * .06, w * .84, h * .88); ctx.restore();
    ctx.fillStyle = dark ? 'rgba(236,230,216,.7)' : '#2c54b3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `italic ${Math.round(w * .085)}px "Cormorant Garamond"`; ctx.fillText(label, x + w / 2, y + h / 2);
  }
  function drawFrame() {
    const i = Math.min(shot, 3), src = state.source;
    lctx.fillStyle = '#101828'; lctx.fillRect(0, 0, live.width, live.height);
    if (state.role === 'sender') {
      if (src) coverInto(lctx, src, 0, 0, HALF_W, HALF_H, state.mirror);
      emptyHalf(lctx, HALF_W, 0, HALF_W, HALF_H, 'their half', true);
    } else {
      if (state.left[i]) coverInto(lctx, state.left[i], 0, 0, HALF_W, HALF_H, false);
      else emptyHalf(lctx, 0, 0, HALF_W, HALF_H, 'their pose', true);
      if (src) coverInto(lctx, src, HALF_W, 0, HALF_W, HALF_H, state.mirror);
    }
    lctx.fillStyle = 'rgba(236,230,216,.55)'; lctx.fillRect(HALF_W - 1, 0, 2, HALF_H);
  }
  function loop() { cancelAnimationFrame(raf); const tick = () => { drawFrame(); raf = requestAnimationFrame(tick); }; tick(); }

  function setLamps() {
    $$('.lamp-row i').forEach((l, k) => l.classList.toggle('on', k < shot));
    $('#lampLabel').textContent = shot < 4 ? `frame ${shot + 1} of 4` : 'all four frames';
    $('#poseLine').textContent = shot < 4 ? (state.role === 'receiver' ? 'match their pose' : POSES[shot]) : '';
  }
  async function enterBooth() {
    shot = 0; busy = false; resetTray(); setLamps();
    const recv = state.role === 'receiver';
    $('#ciHead').textContent = recv ? 'Their half is waiting' : 'A booth for two';
    $('#ciSteps').innerHTML = recv
      ? '<li>Stand on the right of each frame.</li><li>Press. Match each of their four poses.</li><li>Save your finished strip.</li>'
      : '<li>Stand on the left of each frame.</li><li>Press. Four poses, three seconds each.</li><li>They fill the right side later.</li>';
    loop();
    await startCamera();
  }
  async function startCamera() {
    if (state.source && state.source.tagName === 'IMG') { snapBtn.disabled = false; return; }
    if (state.stream) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setMsg('<p class="big">this browser can\'t reach a camera</p><p class="small">open the booth on https, or use a photo instead ↓</p>');
      return;
    }
    setMsg('<p class="big">waking the camera…</p><p class="small">allow camera access when your browser asks</p>');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
      if (!$('#inside').classList.contains('active')) { stream.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.srcObject = stream;
      await v.play();
      state.stream = stream; state.source = v; state.mirror = true;
      setMsg(''); snapBtn.disabled = false; led.classList.add('on');
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      setMsg(`<p class="big">${denied ? 'the camera is shy' : 'no camera found'}</p>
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
  $('#uploadInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (!f) return;
    loadImg(URL.createObjectURL(f)).then(img => {
      if (state.stream) { state.stream.getTracks().forEach(t => t.stop()); state.stream = null; }
      state.source = img; state.mirror = false;
      setMsg(''); snapBtn.disabled = false; led.classList.add('on');
    });
  });

  function captureHalf() {
    const c = mk(HALF_W, HALF_H);
    coverInto(c.getContext('2d'), state.source, 0, 0, HALF_W, HALF_H, state.mirror);
    return c.toDataURL('image/jpeg', 0.85);
  }

  // a 2 × 6 in strip at 300 dpi: four frames, sender left, receiver right
  async function renderStrip(meta) {
    await Promise.all(['italic 64px "Cormorant Garamond"', '24px "Bodoni Moda"', '52px Caveat'].map(f => document.fonts.load(f)));
    const W = 600, H = 1800, m = 36, gap = 18, fw = W - m * 2, hw = fw / 2, hh = hw / (HALF_W / HALF_H);
    const c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#f5f2eb'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 2200; k++) { x.fillStyle = `rgba(90,80,60,${rand(.02, .07)})`; x.fillRect(rand(0, W), rand(0, H), 1.2, 1.2); }
    for (let i = 0; i < 4; i++) {
      const y = m + i * (hh + gap);
      if (state.left[i]) coverInto(x, state.left[i], m, y, hw, hh, false); else emptyHalf(x, m, y, hw, hh, 'their pose');
      if (state.right[i]) coverInto(x, state.right[i], m + hw, y, hw, hh, false); else emptyHalf(x, m + hw, y, hw, hh, 'their half');
    }
    const fy = m + 4 * hh + 3 * gap;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1c2333'; x.font = 'italic 64px "Cormorant Garamond"'; x.fillText('butterfly effect', W / 2, fy + 70);
    x.fillStyle = '#8a8578'; x.font = '22px "Bodoni Moda"';
    x.fillText(`FOR TWO · ${meta.date.toUpperCase()}`, W / 2, fy + 124);
    if (meta.to || meta.from) { x.fillStyle = '#2c54b3'; x.font = '44px Caveat'; x.fillText([meta.from, meta.to].filter(Boolean).join(' & '), W / 2, fy + 172); }
    return c;
  }
  const today = () => new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toLowerCase();

  snapBtn.addEventListener('click', async () => {
    if (busy || !state.source || shot >= 4) return;
    busy = true; snapBtn.disabled = true; resetTray();
    const mine = state.role === 'sender' ? state.left : state.right;
    while (shot < 4) {
      setLamps();
      for (const n of [3, 2, 1]) { count.innerHTML = `<span>${n}</span>`; await wait(1000); }
      count.innerHTML = '';
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      mine[shot] = await loadImg(captureHalf());
      shot++; setLamps();
      await wait(700);
    }
    let meta;
    if (state.role === 'sender') {
      state.boothId = state.boothId || Math.random().toString(36).slice(2, 10);
      meta = { to: toI.value.trim(), from: fromI.value.trim(), date: today() };
      await store.save(state.boothId, { left: state.left.map(i => i.src), ...meta });
      $('#boothDoneBtn').textContent = 'See my card';
    } else {
      meta = state.meta;
      $('#boothDoneBtn').textContent = 'Save our strip';
    }
    state.strip = await renderStrip(meta);
    printImg.src = state.strip.toDataURL('image/png');
    await printImg.decode().catch(() => {});
    tray.classList.add('out');
    await wait(2800);
    printActions.classList.add('show');
    busy = false;
  });
  function resetTray() { tray.classList.remove('out'); printActions.classList.remove('show'); }
  $('#retakeBtn').addEventListener('click', () => {
    shot = 0; resetTray(); setLamps(); snapBtn.disabled = !state.source;
    if (state.role === 'sender') state.left = []; else state.right = [];
  });
  $('#boothDoneBtn').addEventListener('click', async () => {
    if (state.role === 'receiver') { download(state.strip, `butterfly-effect-strip-${state.boothId}.png`); return; }
    await buildKeepsake();
    curtainTo('keep');
  });

  async function openReceiver(id) {
    state.role = 'receiver'; state.boothId = id; state.left = []; state.right = [];
    const rec = await store.load(id);
    if (rec) {
      state.left = await Promise.all(rec.left.map(loadImg));
      state.meta = { to: rec.to, from: rec.from, date: rec.date };
    } else state.meta = { date: today() };
    show('inside');
    if (!rec) setMsg('<p class="big">their photos aren\'t here</p><p class="small">in this demo, the sender\'s four poses stay in the browser they were taken in.</p>');
  }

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
  // the card after a soak: butterfly pea tea stains the paper blue
  function teaWash(c) {
    c.fillStyle = '#3352a6'; c.fillRect(0, 0, PW, PH);
    for (const [x, y, rr, col] of [[0.25, 0.3, 0.45, 'rgba(255,255,255,.14)'], [0.8, 0.75, 0.55, 'rgba(10,20,60,.3)'], [0.15, 0.85, 0.4, 'rgba(75,58,166,.3)']]) {
      const g = c.createRadialGradient(x * PW, y * PH, 0, x * PW, y * PH, rr * PW);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    }
    for (let i = 0; i < 40; i++) {
      c.globalAlpha = rand(0.03, 0.08); c.fillStyle = Math.random() < 0.5 ? '#1b3f96' : '#5866b6';
      c.beginPath(); c.ellipse(rand(0, PW), rand(0, PH), rand(40, 220), rand(20, 120), rand(0, 3), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  // the front: one of our paintings. Printed as a faint guide; once painted with pea tea it shows in full.
  const frontArt = {};
  async function frontImage() { return frontArt[state.front] || (frontArt[state.front] = await loadImg(`img/${state.front}`)); }
  async function renderFront(look = 'ink') {
    const cv = mk(PW, PH), c = cv.getContext('2d'), art = await frontImage();
    if (look === 'wash') teaWash(c); else paper(c);
    const s = Math.min((PW - 240) / art.naturalWidth, (PH - 200) / art.naturalHeight), w = art.naturalWidth * s, h = art.naturalHeight * s;
    const x = (PW - w) / 2, y = (PH - h) / 2;
    if (look === 'soaked') { c.globalAlpha = 0.95; c.globalCompositeOperation = 'multiply'; c.drawImage(art, x, y, w, h); }
    else {
      c.filter = 'grayscale(1) contrast(1.4) brightness(1.05)';
      c.globalAlpha = look === 'wash' ? 0.25 : 0.16; c.globalCompositeOperation = 'multiply';
      c.drawImage(art, x, y, w, h);
    }
    c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (look === 'ink') regMarks(c);
    return cv;
  }
  function renderBack(d) {
    const cv = mk(PW, PH), c = cv.getContext('2d'); paper(c);
    const ink = '#1a4396';
    c.strokeStyle = ink; c.lineWidth = 3; c.globalAlpha = 0.75;
    wobblyLine(c, 1010, 120, 1010, PH - 120);
    (d.boothUrl ? [610, 740] : [610, 740, 870, 1000]).forEach(y => wobblyLine(c, 1100, y, PW - 110, y));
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
    if (d.boothUrl) {
      const q = qrCanvas(d.boothUrl, 230);
      if (q) {
        c.drawImage(q, 1100, 840);
        c.font = 'italic 38px "Cormorant Garamond"'; c.fillStyle = '#0c2457';
        c.fillText('our booth for two', 1356, 900);
        c.font = '26px "Courier Prime"'; c.fillStyle = '#56658a';
        c.fillText('scan to take', 1356, 960); c.fillText('your half', 1356, 996);
      }
    }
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
      boothUrl: state.booth && state.boothId ? boothUrl(state.boothId) : null,
    };
    state.files = { front: await renderFront('ink'), back: renderBack(d), acid: renderAcid(d) };
    const prod = PRODUCTS.find(p => p.front === state.front && p.cat === 'cards') || PRODUCTS[0];
    const entry = { no: state.no, img: prod.img, name: prod.name, kind: state.tier === 'own' ? 'Card in your own words' : prod.kind,
      price: state.tier === 'own' ? 10 : prod.price, extras: [...(state.extras || [])], to: d.to, booth: !!d.boothUrl };
    state.cards = state.cards.filter(c => c.no !== state.no).concat(entry);
    syncBag();
    $('#frontImg').src = (await renderFront('ghost')).toDataURL('image/png');
    $('#frontWash').src = (await renderFront('wash')).toDataURL('image/png');
    $('#frontBloom').src = (await renderFront('soaked')).toDataURL('image/png');
    frontFace.classList.remove('soaked');
    const fin = $('#backFinal');
    clearTimeout(fin._soak); fin.classList.remove('soaked'); fin.classList.add('ink-hidden');
    $('#card3d').classList.remove('flipped');
    requestAnimationFrame(() => fillBack(fin, d));
    $('#printSheet').innerHTML = ['front', 'back', 'acid'].map(k => `<img src="${state.files[k].toDataURL('image/png')}" alt="">`).join('');
    const share = $('#boothShare');
    share.hidden = !d.boothUrl;
    if (d.boothUrl) {
      const q = qrCanvas(d.boothUrl, 220), out = $('#qrCanvas');
      out.getContext('2d').clearRect(0, 0, 220, 220);
      if (q) out.getContext('2d').drawImage(q, 0, 0);
    }
  }

  /* ───────────── keepsake ───────────── */
  const card3d = $('#card3d'), frontFace = $('.face.front', card3d);
  const flip = () => card3d.classList.toggle('flipped');
  card3d.addEventListener('click', flip);
  card3d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  $('#flipBtn').addEventListener('click', flip);
  $('#soakBtn').addEventListener('click', () => {
    if (card3d.classList.contains('flipped')) { soak($('#backFinal')); return; }
    frontFace.classList.remove('soaked'); void frontFace.offsetWidth; frontFace.classList.add('soaked');
  });
  function download(cv, name) {
    cv.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  }
  $$('[data-dl]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.dl, cv = state.files[k]; if (!cv) return;
    download(cv, `butterfly-effect-${state.no}-${{ front: 'front', back: 'back', acid: 'message-acid-layer' }[k]}.png`);
  }));
  $('#printBtn').addEventListener('click', () => window.print());
  $('#copyLink').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(boothUrl(state.boothId)); e.target.textContent = 'Copied'; }
    catch { prompt('Copy this link', boothUrl(state.boothId)); }
  });
  $('#openTheirs').addEventListener('click', () => {
    history.replaceState(null, '', '#booth=' + state.boothId);
    wipe.classList.add('closed');
    setTimeout(async () => { await openReceiver(state.boothId); setTimeout(() => wipe.classList.remove('closed'), 350); }, 950);
  });
  $('#againBtn').addEventListener('click', () => {
    state.no = String(Math.floor(Math.random() * 9000) + 1000);
    state.boothId = null; state.left = []; state.right = []; state.role = 'sender';
    $$('input[name="extra"]').forEach(x => { x.checked = false; }); syncMake();
    msgI.value = ''; syncWrite();
    curtainTo('shop');
  });

  $('#toTop')?.addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $$('[data-scroll]').forEach(b => b.addEventListener('click', () => $(b.dataset.scroll).scrollIntoView({ behavior: 'smooth', block: 'start' })));

  /* ───────────── featured keepsakes on the line ───────────── */
  const KEEPSAKES = GALLERY.map(([n, w, h, cap]) => [n, w, h, 'butterfly pea ink · ' + cap]);
  $('#samples').innerHTML = KEEPSAKES.map(([n, w, h, cap], i) => `
    <li style="--tilt:${[-1.6, 1.2, -0.8, 1.8, -1.2, 0.9, -1.8, 1.4][i]}deg">
      <span class="pin"></span>
      <figure>
        <img src="img/gallery/${n}.webp" width="${w}" height="${h}" loading="lazy" alt="Our painting: ${cap}">
        <figcaption>No. ${n}</figcaption>
      </figure>
    </li>`).join('');



  syncMake();
  syncBag();
  syncWrite();
  syncBar();
  // a QR from an envelope lands here with #booth=<id>
  const m = location.hash.match(/^#booth=([a-z0-9]+)/);
  if (m) openReceiver(m[1]);
})();
