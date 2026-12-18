/* "Made by AI" section: sketch/render slider, fluid solver, evolving drones. Plain JS. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STILL = document.documentElement.classList.contains('still');
const INK = [12, 11, 10], BONE = [239, 233, 221], RED = [255, 65, 39], CY = [127, 231, 220];
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const watch = (el, fn) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold: .05 }).observe(el);
function fit(cv) {
  const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
  if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  return d;
}

/* ---------- house: sketched live, then rendered (replay of four ChatGPT prompts) ---------- */
(() => {
  const box = $('#house'), cmp = $('#cmp'), over = $('#over'), bar = $('#cmpbar'), rng = $('#cmprange');
  const cv = $('#draw'), g = cv.getContext('2d'), ptxt = $('#ptxt'), pn = $('#pn'), sk = $('img', over), SK = window.SKETCH;
  const PAPER = '#f0dcb8', MW = 768, MH = 512;
  const mask = document.createElement('canvas'), tmp = document.createElement('canvas'); mask.width = tmp.width = MW; mask.height = tmp.height = MH;
  const mg = mask.getContext('2d'), tg = tmp.getContext('2d');
  const pts = SK ? Uint8Array.from(atob(SK.d), c => c.charCodeAt(0)) : null;
  const PROMPTS = ['sketch a single-story desert house in Phoenix. pencil on tracing paper.', 'now render that exact sketch as a real photo. late morning.', 'same house, same camera. blue hour.', 'take me inside the living room.'];
  let run = 0;
  const setSplit = v => { over.style.clipPath = `inset(0 ${100 - v}% 0 0)`; bar.style.left = v + '%'; rng.value = v; };
  const view = v => { box.dataset.view = v; $$('.chip[data-view]', box).forEach(x => x.classList.toggle('on', x.dataset.view === v)); };
  const sleep = (ms, id) => new Promise((res, rej) => setTimeout(() => id === run ? res() : rej(0), ms));
  const frames = (dur, id, fn) => new Promise((res, rej) => { const t0 = performance.now(); (function tick(t) { if (id !== run) return rej(0); const k = Math.min(1, (t - t0) / dur); fn(k); k < 1 ? requestAnimationFrame(tick) : res(); })(t0); });
  async function type(i, id) {
    pn.textContent = `prompt ${i + 1} of 4`; const s = PROMPTS[i];
    for (let c = 0; c <= s.length; c += 2) { ptxt.textContent = s.slice(0, c); await sleep(22, id); }
    ptxt.textContent = s; await sleep(380, id);
  }
  function finish() { run++; box.classList.remove('playing'); box.classList.add('done'); cv.style.opacity = 0; view('day'); setSplit(50); pn.textContent = 'your turn'; ptxt.textContent = 'drag the line. sketch on the left, render on the right.'; }
  async function play() {
    const id = ++run; box.classList.add('playing'); box.classList.remove('done');
    view('day'); setSplit(0); cv.width = MW; cv.height = MH; cv.style.opacity = 1;
    mg.clearRect(0, 0, MW, MH); g.fillStyle = PAPER; g.fillRect(0, 0, MW, MH);
    try {
      await type(0, id);
      // 1. the pen: stamp along the traced path, revealing the real sketch underneath
      const sx = MW / SK.w, sy = MH / SK.h, total = SK.n1 + SK.n2; let done = 0;
      await frames(6200, id, k => {
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, upto = Math.floor(total * e); let x = 0, y = 0;
        mg.fillStyle = '#fff';
        for (; done < upto; done++) { x = pts[done * 2] * sx; y = pts[done * 2 + 1] * sy; mg.beginPath(); mg.arc(x, y, done < SK.n1 ? 5.5 : 9, 0, 7); mg.fill(); }
        tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, MW, MH); tg.drawImage(mask, 0, 0);
        tg.globalCompositeOperation = 'source-in'; tg.drawImage(sk, 0, 0, MW, MH);
        g.fillStyle = PAPER; g.fillRect(0, 0, MW, MH); g.drawImage(tmp, 0, 0);
        if (k < 1 && done) { const i = Math.max(0, done - 1), px = pts[i * 2] * sx, py = pts[i * 2 + 1] * sy;   // the pencil
          g.save(); g.translate(px, py); g.rotate(-.9); g.fillStyle = '#2a2622'; g.fillRect(0, -4, 70, 8); g.beginPath(); g.moveTo(0, -4); g.lineTo(-12, 0); g.lineTo(0, 4); g.fill(); g.fillStyle = '#ff4127'; g.fillRect(58, -4, 12, 8); g.restore(); }
      });
      await frames(700, id, k => { g.globalAlpha = k; g.drawImage(sk, 0, 0, MW, MH); g.globalAlpha = 1; });
      await sleep(700, id);
      await type(1, id);
      // 2. the render: resolves from coarse noisy blocks to the final image, like a diffusion model
      const day = $('.v-day', box);
      await frames(2800, id, k => {
        const e = k * k, cell = Math.max(1, Math.round(64 * Math.pow(1 - e, 2.2))), w = Math.ceil(MW / cell), h = Math.ceil(MH / cell);
        tg.globalCompositeOperation = 'source-over'; tg.imageSmoothingEnabled = true; tg.clearRect(0, 0, MW, MH); tg.drawImage(day, 0, 0, w, h);
        g.imageSmoothingEnabled = false; g.globalAlpha = Math.min(1, .25 + k * 1.3); g.drawImage(tmp, 0, 0, w, h, 0, 0, MW, MH); g.globalAlpha = 1; g.imageSmoothingEnabled = true;
        const n = Math.round(2600 * (1 - e)); for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)'; g.fillRect(Math.random() * MW, Math.random() * MH, cell * .6 + 1, cell * .6 + 1); }
      });
      await frames(500, id, k => { cv.style.opacity = 1 - k; });
      await sleep(1500, id);
      await type(2, id); view('dusk'); await sleep(2600, id);
      await type(3, id); view('in'); await sleep(2800, id);
      view('day'); await sleep(700, id); await frames(900, id, k => setSplit(50 * (k * k * (3 - 2 * k))));
      finish();
    } catch (e) { /* superseded by a newer run or a skip */ }
  }
  rng.addEventListener('input', () => setSplit(+rng.value));
  $$('.chip[data-view]', box).forEach(b => b.addEventListener('click', () => { if (box.classList.contains('playing')) finish(); view(b.dataset.view); }));
  $('#replay').addEventListener('click', () => (STILL || !pts) ? finish() : play());
  cmp.addEventListener('click', () => { if (box.classList.contains('playing')) finish(); });
  setSplit(50);
  if (STILL || !pts) { finish(); return; }
  new IntersectionObserver((es, io) => es.forEach(e => { if (!e.isIntersecting) return; io.disconnect(); sk.decode ? sk.decode().then(play, play) : play(); }), { threshold: .6 }).observe(cmp);
})();

/* ---------- fluid: semi-Lagrangian solver (Stam, "Stable Fluids") ---------- */
(() => {
  const cv = $('#fluid'), g = cv.getContext('2d'), W = 112, H = 70, S = W + 2, N = S * (H + 2);
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const og = off.getContext('2d'), img = og.createImageData(W, H);
  let u = new Float32Array(N), v = new Float32Array(N), u0 = new Float32Array(N), v0 = new Float32Array(N);
  let a = new Float32Array(N), a0 = new Float32Array(N), b = new Float32Array(N), b0 = new Float32Array(N);
  const p = new Float32Array(N), dv = new Float32Array(N), solid = new Uint8Array(N);
  let post = true, t = 0, vis = false, px = -1, py = -1;
  const I = (i, j) => i + S * j, OX = 30, OY = H / 2 + .5, OR = 6.5;
  function mask() { for (let j = 0; j <= H + 1; j++) for (let i = 0; i <= W + 1; i++) solid[I(i, j)] = post && Math.hypot(i - OX, j - OY) < OR ? 1 : 0; }
  function project() {
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) { const k = I(i, j); dv[k] = -.5 * (u[k + 1] - u[k - 1] + v[k + S] - v[k - S]); p[k] = 0; }
    for (let it = 0; it < 14; it++) for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) { const k = I(i, j); p[k] = (dv[k] + p[k - 1] + p[k + 1] + p[k - S] + p[k + S]) * .25; }
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) { const k = I(i, j); u[k] -= .5 * (p[k + 1] - p[k - 1]); v[k] -= .5 * (p[k + S] - p[k - S]); }
  }
  function advect(d, d0, fade) {
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) {
      const k = I(i, j); let x = i - u0[k], y = j - v0[k];
      x = x < .5 ? .5 : x > W + .5 ? W + .5 : x; y = y < .5 ? .5 : y > H + .5 ? H + .5 : y;
      const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, q = I(i0, j0);
      d[k] = ((1 - s1) * ((1 - t1) * d0[q] + t1 * d0[q + S]) + s1 * ((1 - t1) * d0[q + 1] + t1 * d0[q + S + 1])) * fade;
    }
  }
  function swirl() {                           // vorticity confinement: puts back the small eddies the grid smears away
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) { const k = I(i, j); dv[k] = .5 * (v[k + 1] - v[k - 1] - u[k + S] + u[k - S]); }
    for (let j = 2; j < H; j++) for (let i = 2; i < W; i++) {
      const k = I(i, j); let gx = Math.abs(dv[k + 1]) - Math.abs(dv[k - 1]), gy = Math.abs(dv[k + S]) - Math.abs(dv[k - S]);
      const len = Math.hypot(gx, gy) + 1e-5; gx /= len; gy /= len;
      u[k] += .34 * gy * dv[k]; v[k] -= .34 * gx * dv[k];
    }
  }
  function bounds() {
    for (let j = 0; j <= H + 1; j++) { u[I(W + 1, j)] = u[I(W, j)]; v[I(W + 1, j)] = v[I(W, j)]; }
    for (let i = 0; i <= W + 1; i++) { v[I(i, 0)] = v[I(i, 1)] = 0; v[I(i, H + 1)] = v[I(i, H)] = 0; }
    if (post) for (let k = 0; k < N; k++) if (solid[k]) { u[k] = v[k] = 0; a[k] = b[k] = 0; }
  }
  function step() {
    t++;
    for (let j = 1; j <= H; j++) {            // steady inflow from the left, with striped smoke
      const band = Math.abs(j - OY), k = I(1, j);
      u[k] = u[k + 1] = 1.35; v[k] = .16 * Math.sin(t * .07 + j * .35);
      if (band < 22) { const stripe = Math.floor((j + 400) / 3) % 2; a[k + 1] = stripe ? 1 : 0; b[k + 1] = stripe ? 0 : .9; }
    }
    bounds(); swirl(); project();
    u0.set(u); v0.set(v); advect(u, u0, 1); advectV(v0);
    bounds(); project();
    u0.set(u); v0.set(v); a0.set(a); b0.set(b); advect(a, a0, .9985); advect(b, b0, .9985);
    bounds();
  }
  function advectV(src) {                      // advect v using the pre-advection field (u0, v0)
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) {
      const k = I(i, j); let x = i - u0[k], y = j - v0[k];
      x = x < .5 ? .5 : x > W + .5 ? W + .5 : x; y = y < .5 ? .5 : y > H + .5 ? H + .5 : y;
      const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, q = I(i0, j0);
      v[k] = (1 - s1) * ((1 - t1) * src[q] + t1 * src[q + S]) + s1 * ((1 - t1) * src[q + 1] + t1 * src[q + S + 1]);
    }
  }
  function render() {
    const d = img.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = I(i + 1, j + 1), o = (j * W + i) * 4, ra = Math.min(1, a[k]), rb = Math.min(1, b[k]);
      d[o] = INK[0] + ra * (RED[0] - INK[0]) + rb * (BONE[0] - INK[0]) * .8;
      d[o + 1] = INK[1] + ra * (RED[1] - INK[1]) + rb * (BONE[1] - INK[1]) * .8;
      d[o + 2] = INK[2] + ra * (RED[2] - INK[2]) + rb * (BONE[2] - INK[2]) * .8; d[o + 3] = 255;
    }
    og.putImageData(img, 0, 0); fit(cv);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(off, 0, 0, cv.width, cv.height);
    if (post) {
      const sx = cv.width / W, sy = cv.height / H;
      g.beginPath(); g.ellipse((OX - .5) * sx, (OY - .5) * sy, OR * sx, OR * sy, 0, 0, 7);
      g.fillStyle = rgb(INK); g.fill(); g.lineWidth = Math.max(1, sx * .25); g.strokeStyle = rgb(BONE, .8); g.stroke();
    }
  }
  function stir(e) {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W + 1, y = (e.clientY - r.top) / r.height * H + 1;
    if (px >= 0) {
      const dx = x - px, dy = y - py;
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
        const xi = Math.round(x) + i, yj = Math.round(y) + j; if (xi < 1 || xi > W || yj < 1 || yj > H) continue;
        const w = Math.exp(-(i * i + j * j) / 6), k = I(xi, yj);
        u[k] += dx * w * .9; v[k] += dy * w * .9; a[k] = Math.min(1.4, a[k] + w * .25);
      }
    }
    px = x; py = y;
  }
  cv.addEventListener('pointermove', stir); cv.addEventListener('pointerleave', () => { px = -1; }); cv.addEventListener('pointerdown', e => { px = -1; stir(e); });
  function clear() { [u, v, a, b].forEach(f => f.fill(0)); }
  $$('[data-fl]').forEach(bt => bt.addEventListener('click', () => {
    const k = bt.dataset.fl;
    if (k === 'reset') clear(); else { post = k === 'post'; mask(); $$('[data-fl=post],[data-fl=open]').forEach(x => x.classList.toggle('on', x === bt)); }
    if (STILL) { for (let i = 0; i < 260; i++) step(); render(); }
  }));
  mask();
  if (STILL) { for (let i = 0; i < 320; i++) step(); render(); addEventListener('resize', render); return; }
  watch(cv, s => { vis = s; });
  (function loop() { if (vis && !document.hidden) { step(); render(); } requestAnimationFrame(loop); })();
})();

/* ---------- evolving drones: 36 tiny neural nets, selection + mutation, no training data ---------- */
(() => {
  const cv = $('#evo'), g = cv.getContext('2d'), stat = $('#evstat');
  const WW = 160, HH = 100, DX = 34, POP = 36, NI = 4, NH = 6, NW = NI * NH + NH + NH + 1, SPACE = 48, SPEED = .9;
  let GAP = 24, solved = 0, pop, gates, gen = 1, steps = 0, speed = 1, vis = false, record = 0, passed = 0, trail = [];
  const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) * 1.73; };
  const brain = () => Float32Array.from({ length: NW }, () => Math.random() * 2 - 1);
  function fresh(ws) { return ws.map((w, i) => ({ w, y: 50, vy: 0, alive: true, fit: 0, thrust: false, elite: i === 0 && gen > 1 })); }
  function world() { gates = []; for (let i = 0; i < 5; i++) gates.push({ x: 110 + i * SPACE, gy: 26 + Math.random() * 48 }); steps = 0; passed = 0; trail = []; }
  function think(d, gt) {
    const w = d.w, x = [d.y / 50 - 1, d.vy / 2.5, (gt.gy - d.y) / 50, (gt.x - DX) / SPACE]; let o = w[NW - 1];
    for (let h = 0; h < NH; h++) { let z = w[NI * NH + h]; for (let i = 0; i < NI; i++) z += w[h * NI + i] * x[i]; o += Math.tanh(z) * w[NI * NH + NH + h]; }
    return o > 0;
  }
  function step() {
    steps++;
    for (const gt of gates) gt.x -= SPEED;
    if (gates[0].x < -6) { gates.shift(); gates.push({ x: gates[gates.length - 1].x + SPACE, gy: 18 + Math.random() * 64 }); }
    const nxt = gates.find(gt => gt.x > DX - 3);
    let alive = 0, lead = null;
    for (const d of pop) {
      if (!d.alive) continue;
      d.thrust = think(d, nxt); d.vy += d.thrust ? -.17 : .12; d.vy = Math.max(-2.5, Math.min(2.5, d.vy)); d.y += d.vy;
      const hit = d.y < 2 || d.y > HH - 2 || gates.some(gt => Math.abs(gt.x - DX) < 2.5 && Math.abs(d.y - gt.gy) > GAP / 2 - 1.5);
      if (hit) { d.alive = false; d.fit = steps - Math.abs(d.y - nxt.gy) * .6; } else { alive++; if (!lead || d.elite) lead = d; }
    }
    for (const gt of gates) if (!gt.done && gt.x < DX - 3) { gt.done = true; if (alive) passed++; }
    if (lead) { trail.push(lead.y); if (trail.length > 46) trail.shift(); }
    if (!alive || passed >= 30) evolve(alive);
    return alive;
  }
  function evolve(alive) {
    for (const d of pop) if (d.alive) d.fit = steps + 50;
    record = Math.max(record, passed); if (passed >= 30) { solved++; GAP = Math.max(13, GAP - 3); }
    pop.sort((p, q) => q.fit - p.fit);
    const top = pop.slice(0, 8).map(d => d.w), next = top.slice(0, 4).map(w => Float32Array.from(w));
    while (next.length < POP) {
      const pa = top[Math.floor(Math.random() * Math.random() * top.length)], pb = top[Math.floor(Math.random() * top.length)], c = Float32Array.from(pa);
      const cross = Math.random() < .2, sig = next.length > POP - 5 ? .9 : .3;
      for (let i = 0; i < NW; i++) { if (cross && Math.random() < .5) c[i] = pb[i]; if (Math.random() < .35) c[i] += gauss() * sig; }
      next.push(c);
    }
    gen++; pop = fresh(next); world();
  }
  function draw() {
    const d = fit(cv), w = cv.width, h = cv.height, sx = w / WW, sy = h / HH;
    g.fillStyle = rgb(INK); g.fillRect(0, 0, w, h);
    g.fillStyle = rgb(BONE, .05); for (let i = 0; i < 9; i++) g.fillRect(((i * 23 - steps * SPEED * .4) % 200 + 200) % 200 * sx - 20 * sx, 0, 1, h);
    for (const gt of gates) {
      const x = gt.x * sx, t0 = (gt.gy - GAP / 2) * sy, b0 = (gt.gy + GAP / 2) * sy, gw = 2.2 * sx;
      g.fillStyle = rgb(BONE, .16); g.fillRect(x - gw / 2, 0, gw, t0); g.fillRect(x - gw / 2, b0, gw, h - b0);
      g.fillStyle = rgb(RED); g.fillRect(x - gw, t0 - 2 * d, gw * 2, 2 * d); g.fillRect(x - gw, b0, gw * 2, 2 * d);
    }
    g.strokeStyle = rgb(RED, .5); g.lineWidth = 1.5 * d; g.beginPath();
    trail.forEach((y, i) => { const x = (DX - (trail.length - 1 - i) * SPEED) * sx; i ? g.lineTo(x, y * sy) : g.moveTo(x, y * sy); }); g.stroke();
    let alive = 0;
    for (const dr of pop) {
      if (!dr.alive) continue; alive++;
      const x = DX * sx, y = dr.y * sy, s = (dr.elite ? 3.4 : 2.7) * sx;
      g.strokeStyle = dr.elite ? rgb(RED) : rgb(BONE, .45); g.lineWidth = (dr.elite ? 2 : 1.2) * d;
      g.beginPath(); g.moveTo(x - s, y - s * .5); g.lineTo(x + s, y + s * .5); g.moveTo(x - s, y + s * .5); g.lineTo(x + s, y - s * .5); g.stroke();
      if (dr.thrust) { g.fillStyle = rgb(CY, dr.elite ? 1 : .5); g.fillRect(x - s * .3, y + s * .7, s * .6, s * .7); }
    }
    stat.textContent = `generation ${gen} · ${alive}/${POP} flying · gates ${passed}/30` + (solved ? ` · gap narrowed ${solved}×` : record ? ` · best ${record}` : '');
  }
  function reset() { gen = 1; record = 0; solved = 0; GAP = 24; pop = fresh(Array.from({ length: POP }, brain)); world(); }
  $$('[data-ev]').forEach(bt => bt.addEventListener('click', () => {
    if (bt.dataset.ev === 'reset') reset(); else { speed = +bt.dataset.ev; $$('[data-ev="1"],[data-ev="6"]').forEach(x => x.classList.toggle('on', x === bt)); }
    if (STILL) draw();
  }));
  reset();
  if (STILL) { for (let i = 0; i < 60000 && gen < 12; i++) step(); for (let i = 0; i < 90; i++) step(); draw(); addEventListener('resize', draw); return; }
  watch(cv, s => { vis = s; });
  (function loop() { if (vis && !document.hidden) { for (let i = 0; i < speed; i++) step(); draw(); } requestAnimationFrame(loop); })();
})();
})();
