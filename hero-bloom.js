// Home header: the pointer is a wet brush. Water soaks into the paper and pushes the
// painting's pigment outward: pale centres, dark cauliflower edges, feathered bleeding
// and granulation in the paper grain, like water dropped into drying watercolor.
// WebGL2 only; without it (or with reduced motion) the plain image stays.
(() => {
  const hero = document.querySelector('.home-hero');
  const img = hero && hero.querySelector(':scope > img');
  if (!hero || !img) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-bloom';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
  gl.getExtension('OES_texture_float_linear');

  const VS = `#version 300 es
  in vec2 p; out vec2 uv;
  void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  // water (r), last frame's water (g), and what the water leaves behind on the paper:
  // b = paleness where it pooled (backrun centre), a = pigment piled at its drying edge.
  // b and a only grow, and are capped, so the paper keeps the marks like real watercolor.
  const WATER = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o;
  uniform sampler2D W, N; uniform vec2 tx, a, b, nScale; uniform float r, amt, aspect;
  float seg(vec2 q, vec2 s, vec2 e) {
    vec2 qa = (q - s) * vec2(aspect, 1.), ba = (e - s) * vec2(aspect, 1.);
    float h = clamp(dot(qa, ba) / max(dot(ba, ba), 1e-8), 0., 1.);
    return length(qa - ba * h);
  }
  void main() {
    vec4 c = texture(W, uv);
    float w = c.r;
    float l = texture(W, uv - vec2(tx.x, 0.)).r, rr = texture(W, uv + vec2(tx.x, 0.)).r;
    float d = texture(W, uv - vec2(0., tx.y)).r, u = texture(W, uv + vec2(0., tx.y)).r;
    float n = texture(N, uv * nScale).r, n2 = texture(N, uv * nScale * 3.1 + .37).r;
    float perm = mix(.18, 1., smoothstep(.3, .75, n));          // fibres carry water, gaps hold it back
    float nb = (l + rr + d + u) * .25;
    w += (nb - w) * .2 * perm;
    w += amt * smoothstep(r, r * .2, seg(uv, a, b)) * (.5 + n2);
    w = clamp(w, 0., .9);
    float wNew = max(w * .9955 - .0003, 0.);                      // slow drying
    // marks left on the paper
    vec2 g = vec2(rr - l, u - d) * .5;
    float rel = length(g) / max(wNew, .02);                       // steep, thin water = the front
    float drying = max(c.r - wNew, 0.);
    float blot = smoothstep(.3, .7, texture(N, uv * nScale * .55 + .2).r);   // blooms open unevenly
    float pale = max(c.b, smoothstep(.0, .6, wNew) * smoothstep(.0, .3, wNew) * (.16 + .55 * blot) * (.6 + .9 * n2 * n2));
    float edge = min(c.a + drying * 42. * smoothstep(.05, .25, rel) * (.25 + 1.4 * n * n), 1.);
    pale *= .9975;                                                // the bloom fades and the paper rests
    o = vec4(wNew, c.r, min(pale, .72), 0.);
  }`;

  // pigment (absorbance, 1 - colour), pushed outward by the water and bleeding a little while wet
  const PIGMENT = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o;
  uniform sampler2D P, W, N, O; uniform vec2 tx, nScale; uniform float flow;
  void main() {
    float w = texture(W, uv).r;
    float l = texture(W, uv - vec2(tx.x, 0.)).r, r = texture(W, uv + vec2(tx.x, 0.)).r;
    float d = texture(W, uv - vec2(0., tx.y)).r, u = texture(W, uv + vec2(0., tx.y)).r;
    vec2 g = vec2(r - l, u - d) * .5;
    float n = texture(N, uv * nScale).r, n2 = texture(N, uv * nScale * 2.3 + .51).r;
    float wet = smoothstep(.01, .2, w);
    vec2 v = -g * flow + (vec2(n, n2) - .5) * length(g) * flow * 1.6;   // outward, broken up by the fibres
    float m = length(v); if (m > .6) v *= .6 / m;                       // never faster than ~half a pixel
    vec3 p = texture(P, uv - v * tx).rgb;
    vec3 pn = (texture(P, uv - vec2(tx.x, 0.)).rgb + texture(P, uv + vec2(tx.x, 0.)).rgb +
               texture(P, uv - vec2(0., tx.y)).rgb + texture(P, uv + vec2(0., tx.y)).rgb) * .25;
    p = mix(p, pn, .03 * wet);
    p = mix(p, texture(O, uv).rgb, .006 * (1. - wet * .8));        // settles back to the painting
    o = vec4(p, 1.);
  }`;

  const INIT = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o; uniform sampler2D I;
  void main() { o = vec4(1. - texture(I, uv).rgb, 1.); }`;

  // show: wet paper reads a touch deeper and glossier than dry
  const SHOW = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o; uniform sampler2D P, W, N; uniform vec2 nScale;
  void main() {
    vec3 p = texture(P, uv).rgb;
    vec4 wv = texture(W, uv);
    float n = texture(N, uv * nScale * 1.7).r;
    p *= 1. - wv.b * (.68 + .3 * n);                 // pale, mottled backrun where the water pooled
    // no dark tide line: the bloom fades out softly
    vec3 c = 1. - clamp(p, 0., 1.);
    c = mix(c, c * c * 1.06, wv.r * .08);            // wet paper reads a touch deeper
    o = vec4(c, 1.);
  }`;

  function prog(fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  let progs;
  try { progs = { water: prog(WATER), pig: prog(PIGMENT), init: prog(INIT), show: prog(SHOW) }; } catch (e) { console.warn('hero bloom', e); return; }

  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function tex(w, h, internal, format, type, data, wrap = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  function target(w, h) {
    const t = tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  }

  // paper fibre noise: layered value noise, stretched a little along the grain
  function paperNoise(S = 256) {
    const out = new Uint8Array(S * S * 4);
    const grid = (g, seed) => { const a = new Float32Array(g * g); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
    const oct = [[8, .5, 11], [16, .25, 23], [32, .15, 37], [64, .1, 53]].map(([g, amp, seed]) => [g, amp, grid(g, seed)]);
    const sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0;
      for (const [g, amp, a] of oct) {
        const fx = x / S * g, fy = y / S * g * .6 + x / S * g * .08;
        const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
        const at = (i, j) => a[((j % g + g) % g) * g + ((i % g + g) % g)];
        v += amp * ((at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty);
      }
      const k = (y * S + x) * 4; out[k] = out[k + 1] = out[k + 2] = Math.max(0, Math.min(255, v * 255)); out[k + 3] = 255;
    }
    return tex(S, S, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, out, gl.REPEAT);
  }
  const noise = paperNoise();

  let W, H, water, pig, orig, active = false, lastInput = 0, raf = 0, ready = false;
  let brush = null;                                   // {a:[x,y], b:[x,y], amt}

  function draw(pr, targetFb, bind) {
    gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, targetFb); gl.viewport(0, 0, W, H);
    let unit = 0;
    for (const [name, v] of Object.entries(bind)) {
      const loc = pr.u[name]; if (loc == null) continue;
      if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
      else if (Array.isArray(v)) gl['uniform' + v.length + 'f'](loc, ...v);
      else gl.uniform1f(loc, v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function setup() {
    const rect = hero.getBoundingClientRect();
    if (!rect.width || !img.naturalWidth) return;
    const s = Math.min(window.devicePixelRatio || 1, 1.25);
    W = Math.min(1800, Math.round(rect.width * s)); H = Math.round(W * rect.height / rect.width);
    canvas.width = W; canvas.height = H;
    // the painting, cropped the same way as object-fit: cover
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    c2.getContext('2d').drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const src = tex(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c2);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    water = [target(W, H), target(W, H)]; pig = [target(W, H), target(W, H)]; orig = target(W, H);
    for (const t of water) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    draw(progs.init, pig[0].f, { I: src }); draw(progs.init, orig.f, { I: src });
    gl.deleteTexture(src);
    render();
    if (!ready) { ready = true; hero.classList.add('blooming'); }
  }

  const nScale = () => [W / 420, H / 420];
  function step() {
    const tx = [1 / W, 1 / H];
    const b = brush || { a: [-9, -9], b: [-9, -9], amt: 0 };
    draw(progs.water, water[1].f, { W: water[0].t, N: noise, tx, a: b.a, b: b.b, r: 62 / canvas.clientHeight, amt: b.amt, aspect: W / H, nScale: nScale() });
    water.reverse();
    draw(progs.pig, pig[1].f, { P: pig[0].t, W: water[0].t, N: noise, O: orig.t, tx, nScale: nScale(), flow: 9 });
    pig.reverse();
    brush = null;
  }
  function render() { draw(progs.show, null, { P: pig[0].t, W: water[0].t, N: noise, nScale: nScale() }); }

  function loop(t) {
    raf = 0;
    step(); step();                                     // two slow sub-steps per frame
    render();
    if (performance.now() - lastInput < 9000) raf = requestAnimationFrame(loop);
    else active = false;
  }
  function wake() { lastInput = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }

  let last = null;
  function uvAt(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }
  hero.addEventListener('pointermove', e => {
    if (!ready) return;
    const p = uvAt(e);
    if (last) {
      const dx = (p[0] - last[0]) * W, dy = (p[1] - last[1]) * H, dist = Math.hypot(dx, dy);
      const amt = Math.min(.06, .012 + dist * .0008);   // a slow hand leaves water steadily, a quick one in a streak
      brush = { a: last, b: p, amt };
    }
    last = p; wake();
  });
  hero.addEventListener('pointerleave', () => { last = null; });

  hero.insertBefore(canvas, img.nextSibling);
  const start = () => { try { setup(); } catch (e) { console.warn('hero bloom', e); } };
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, { once: true });
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (ready) start(); }, 250); }).observe(hero);
})();
