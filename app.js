/* Student AI Committee site. Plain JS, no libraries, nothing leaves the page. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let RM = false; try { RM = localStorage.getItem('saic-motion') === 'off'; } catch (e) {}
document.documentElement.classList.toggle('still', RM);
{ const b = $('#motion'); b.textContent = 'motion: ' + (RM ? 'off' : 'on'); b.setAttribute('aria-pressed', !RM);
  b.addEventListener('click', () => { try { localStorage.setItem('saic-motion', RM ? 'on' : 'off'); } catch (e) {} location.reload(); }); }
const INK = [12, 11, 10], BONE = [239, 233, 221], RED = [255, 65, 39], CY = [127, 231, 220];
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const onView = (els, fn, opt = { threshold: .25 }) => {
  const io = new IntersectionObserver(es => es.forEach(e => fn(e.target, e.isIntersecting, io)), opt);
  [].concat(els).forEach(e => e && io.observe(e)); return io;
};

/* ---------- reveal, scramble, counters ---------- */
onView($$('.rv'), (el, vis, io) => { if (vis) { el.classList.add('in'); io.unobserve(el); } }, { threshold: .12 });

const GLY = '01<>/\\[]{}#%&*+=ΣλΔ∴';
onView($$('[data-scramble]'), (el, vis, io) => {
  if (!vis) return; io.unobserve(el);
  if (RM) return;
  const txt = el.textContent; let f = 0; const total = 34;
  el.setAttribute('aria-label', txt);
  (function tick() {
    const done = Math.floor(txt.length * f / total);
    el.textContent = txt.slice(0, done) + [...txt.slice(done)].map(c => c === ' ' ? ' ' : GLY[Math.random() * GLY.length | 0]).join('');
    if (f++ < total) setTimeout(tick, 28); else el.textContent = txt;
  })();
}, { threshold: .5 });

onView($('.stats'), (el, vis, io) => {
  if (!vis) return; io.unobserve(el);
  $$('[data-count]', el).forEach((b, i) => {
    const n = +b.dataset.count, t0 = performance.now() + i * 140, dur = RM ? 1 : 1200;
    (function tick(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 4);
      b.textContent = Math.round(n * e); if (k < 1) requestAnimationFrame(tick);
    })(performance.now());
  });
});

/* ---------- typed line ---------- */
(() => {
  const el = $('#typed'), lines = [
    '> rule.default = "ask first"',
    '> rule.default = "allowed, unless told otherwise"',
    '> levels = [0, 1, 2, 3]',
    '> if worried: start_a_conversation()',
  ];
  if (RM) { el.textContent = lines[1]; return; }
  let li = 0, ci = 0, del = false;
  (function tick() {
    const s = lines[li];
    el.textContent = s.slice(0, ci);
    let wait = del ? 16 : 38;
    if (!del && ci === s.length) { del = true; wait = 1900; }
    else if (del && ci === 2) { del = false; li = (li + 1) % lines.length; wait = 250; }
    else ci += del ? -1 : 1;
    setTimeout(tick, wait);
  })();
})();

/* ---------- context meter ---------- */
(() => {
  const bar = $('#ctxbar'), pct = $('#ctxpct'), tok = $('#ctxtok');
  const total = Math.round($('main').innerText.split(/\s+/).length * 1.3);
  const upd = () => {
    const p = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    bar.style.width = p * 100 + '%'; pct.textContent = Math.round(p * 100) + '%';
    tok.textContent = Math.round(total * p).toLocaleString('en-US');
  };
  addEventListener('scroll', upd, { passive: true }); upd();
})();

/* ---------- particle field ---------- */
(() => {
  const cv = $('#field'), ctx = cv.getContext('2d', { alpha: false });
  let W, H, D, P = [], T = [], mx = -9999, my = -9999, heroH = 0, t = 0, burst = 0;
  const mobile = () => innerWidth < 760;
  function targets() {
    const o = document.createElement('canvas'); o.width = W; o.height = H;
    const c = o.getContext('2d');
    const size = mobile() ? Math.min(W * .62, H * .34) : Math.min(W * .44, H * .7);
    c.font = `900 ${size}px "Inter Tight","Arial Black",Impact,sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    c.fillText('AI', mobile() ? W * .5 : W * .7, mobile() ? H * .25 : H * .4);
    const d = c.getImageData(0, 0, W, H).data, step = Math.max(3, Math.round(4 * D)), pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    T = pts;
  }
  function size() {
    D = Math.min(1.5, devicePixelRatio || 1);
    W = cv.width = Math.round(innerWidth * D); H = cv.height = Math.round(innerHeight * D);
    heroH = $('#hero').offsetHeight;
    targets();
    const n = Math.min(T.length, mobile() ? 1500 : 4200);
    while (P.length < n) P.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: Math.random() });
    P.length = n;
    if (RM) P.forEach((p, i) => { p.x = T[i % T.length][0]; p.y = T[i % T.length][1]; });
    ctx.fillStyle = rgb(INK); ctx.fillRect(0, 0, W, H);
    if (RM) frame();
  }
  let last = 0;
  function frame(now) {
    const steps = RM ? 1 : Math.max(1, Math.min(4, Math.round(((now || 0) - last) / 16.7))); last = now || 0;
    for (let k = 1; k < steps; k++) sim(false);
    sim(true);
    if (!RM && !document.hidden) requestAnimationFrame(frame);
  }
  function sim(paint) {
    t += .004;
    const sy = scrollY * D, form = scrollY < heroH * .55, n = P.length;
    if (paint) { ctx.fillStyle = rgb(INK, RM ? 1 : .28); ctx.fillRect(0, 0, W, H); }
    const s = Math.max(1, 1.5 * D), R = 130 * D, R2 = R * R;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? rgb(RED, form ? .95 : .5) : rgb(BONE, form ? .85 : .3);
      for (let i = pass; i < n; i += 1) {
        if ((i % 6 === 0) !== !!pass) continue;
        const p = P[i];
        if (!pass || true) {
          if (form) {
            const g = T[i % T.length];
            p.vx = (p.vx + (g[0] - p.x) * .012) * .88; p.vy = (p.vy + (g[1] - sy - p.y) * .012) * .88;
          } else {
            const a = Math.sin(p.x * .0021 / D + t * 2) * 2.2 + Math.cos(p.y * .0027 / D - t * 1.4) * 2.2 + p.r * .6;
            p.vx = (p.vx + Math.cos(a) * .05 * D) * .965; p.vy = (p.vy + Math.sin(a) * .05 * D - .004) * .965;
            if (p.x < 0) p.x += W; else if (p.x > W) p.x -= W;
            if (p.y < 0) p.y += H; else if (p.y > H) p.y -= H;
          }
          const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 1) { const f = (1 - d2 / R2) * (burst ? 9 : 1.6) / Math.sqrt(d2); p.vx += dx * f; p.vy += dy * f; }
          p.x += p.vx; p.y += p.vy;
        }
        if (paint) ctx.fillRect(p.x, p.y, s, s);
      }
    }
    burst = 0;
  }
  addEventListener('pointermove', e => { mx = e.clientX * D; my = e.clientY * D; }, { passive: true });
  addEventListener('pointerdown', e => { mx = e.clientX * D; my = e.clientY * D; burst = 1; }, { passive: true });
  addEventListener('pointerleave', () => { mx = my = -9999; });
  let rt, lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW && mobile()) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(size, 180); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !RM) requestAnimationFrame(frame); });
  size(); if (!RM) requestAnimationFrame(frame); else addEventListener('scroll', () => { P.forEach((p, i) => { p.x = T[i % T.length][0]; p.y = T[i % T.length][1] - scrollY * D; p.vx = p.vy = 0; }); ctx.fillStyle = rgb(INK); ctx.fillRect(0, 0, W, H); const s = 1.5 * D; ctx.fillStyle = rgb(BONE, .8); P.forEach(p => ctx.fillRect(p.x, p.y, s, s)); }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { targets(); if (RM) frame(); });
})();

/* ---------- the flip ---------- */
(() => {
  const sec = $('#flip'), sw = $('#sw'); let touched = false;
  const set = on => { sec.dataset.state = on ? 'new' : 'old'; sw.setAttribute('aria-checked', on); };
  sw.addEventListener('click', () => { touched = true; set(sec.dataset.state === 'old'); });
  onView($('.flipwrap'), (el, vis, io) => { if (!vis) return; io.unobserve(el); setTimeout(() => { if (!touched) set(true); }, 1700); }, { threshold: .6 });
})();

/* ---------- levels ---------- */
(() => {
  const L = [
    { n: 'Off', d: 'AI cannot be used in any form. Reserved for secure tests and in-class assignments.', k: 'Like: a closed-book exam.', b: 'Only when the teacher sets it' },
    { n: 'Assist', d: 'AI helps you research, brainstorm and work through problems. It doesn\'t write or rewrite your work.', k: 'Like: a search engine, Khan Academy, YouTube.', b: 'Allowed by default' },
    { n: 'Refine', d: 'AI can make minor revisions and refinements to what you wrote, and make graphics. You cite it.', k: 'Like: the Peer Editing Network, a tutor, a parent.', b: 'Allowed by default · cite it' },
    { n: 'Generate', d: 'AI can significantly change or create content. You cite it, and you still answer for every word.', k: 'Like: nothing that came before. That\'s why it needs a yes.', b: 'Teacher permission required · cite it' },
  ];
  const box = $('#lv'), num = $('#lvnum'), rng = $('#lvrange'), tabs = $$('.ticks button'), es = $$('.essay .e');
  es.forEach(e => e.dataset.old = e.textContent);
  function set(l) {
    l = +l; box.dataset.level = l; num.textContent = l; rng.value = l;
    $('#lvname').textContent = L[l].n; $('#lvdesc').textContent = L[l].d; $('#lvlike').textContent = L[l].k;
    $('#lvbadge').textContent = L[l].b; $('#lvstamp').textContent = 'LEVEL ' + l;
    tabs.forEach(b => { b.classList.toggle('on', +b.dataset.l === l); b.setAttribute('aria-selected', +b.dataset.l === l); });
    es.forEach(e => e.textContent = l >= 2 ? e.dataset.new : e.dataset.old);
    num.classList.add('pop'); setTimeout(() => num.classList.remove('pop'), 180);
  }
  rng.addEventListener('input', () => set(rng.value));
  tabs.forEach(b => b.addEventListener('click', () => set(b.dataset.l)));
  set(1);

  const bar = $('#detbar'), txt = $('#dettxt');
  onView($('.det'), (el, vis, io) => {
    if (!vis) return; io.unobserve(el);
    setTimeout(() => { bar.style.width = '87%'; }, 500);
    setTimeout(() => { txt.textContent = 'verdict: 87% AI-generated. (It wasn\'t.)'; txt.classList.add('bad'); }, 1500);
    setTimeout(() => { txt.textContent = 'better: ask the student how they made it.'; txt.classList.remove('bad'); bar.style.width = '0%'; }, 5200);
  }, { threshold: .7 });
})();

/* ---------- frontier cards ---------- */
(() => {
  const C = [
    { k: 'lean', tag: 'Math', stat: '#1196', h: 'An amateur and a chatbot closed an Erdős problem', p: 'A 23-year-old amateur prompted GPT-5.4 Pro through Erdős Problem #1196, open for about 60 years. The proof was then machine-checked in Lean, line by line.', s: 'heise online', u: 'https://heise.de/-11276442' },
    { k: 'unit', tag: 'Math', stat: '1946 → 2026', h: 'An 80-year-old conjecture got a counterexample', p: 'In May an unreleased OpenAI model found a counterexample to Erdős\'s unit distance conjecture. Human mathematicians improved on it within weeks.', s: 'Quanta Magazine', u: 'https://www.quantamagazine.org/how-ai-tore-through-a-mathematical-community-20260803/' },
    { k: 'metr', tag: 'Agents', stat: '27 hrs', h: 'How long a task AI can finish alone', p: 'METR measures the length of work models complete half the time. November\'s number: up to 27 hours, doubling roughly every 110 days.', s: 'METR', u: 'https://metr.org/time-horizons/' },
    { k: 'swarm', tag: 'Software', stat: '1 week', h: 'A swarm of agents wrote a web browser', p: 'Cursor let a swarm of coding agents run for a week with nobody steering. The browser, in the CEO\'s words, "kind of works." Critics agree with the "kind of."', s: 'Fortune', u: 'https://fortune.com/2026/01/23/cursor-built-web-browser-with-swarm-ai-agents-powered-openai/' },
    { k: 'storm', tag: 'Weather', stat: '0.3%', h: 'Hurricane tracks from a fraction of the compute', p: 'NOAA says the AI version of its global model uses 0.3% of the computing of the physics one. AI tracks now feed official forecasts. Intensity is still its weak spot.', s: 'National Weather Service', u: 'https://www.weather.gov/news/261102-AI-Hurricane-Forecasting' },
    { k: 'homes', tag: 'Robots', stat: '56%', h: 'A humanoid walked into 30 homes it had never seen', p: 'Figure\'s robot finished its chores in 56% of trials. So it failed 44% of the time, which is the honest state of home robots.', s: 'TechRepublic', u: 'https://www.techrepublic.com/article/news-figure-helix-2-5-30-homes-56-percent/' },
    { k: 'brain', tag: 'Medicine', stat: '125,000', h: 'Words a brain implant can decode at home', p: 'A man who lost his speech uses a UC Davis brain-computer interface in his own house. It turns the attempt to speak into text from a 125,000-word vocabulary.', s: 'NIH', u: 'https://www.nih.gov/news-events/nih-research-matters/brain-computer-device-helps-man-speak' },
    { k: 'drug', tag: 'Drugs', stat: 'Phase IIa', h: 'A drug where AI picked the target and drew the molecule', p: 'Rentosertib, for a deadly lung disease, met its safety goal in a human trial and showed a dose-dependent sign of working. Bigger trials decide the rest.', s: 'Springer Nature', u: 'https://communities.springernature.com/posts/ai-meets-ipf-taking-an-ai-designed-drug-from-target-discovery-to-phase-iia' },
  ];
  const grid = $('#cards'), live = new Set();
  C.forEach((c, i) => {
    const a = document.createElement('a');
    a.className = 'card rv'; a.href = c.u; a.target = '_blank'; a.rel = 'noopener'; a.style.transitionDelay = (i % 4) * 70 + 'ms';
    a.innerHTML = `<canvas aria-hidden="true"></canvas><div class="in"><span class="mono tag">${c.tag}</span><span class="stat">${c.stat}</span><h3>${c.h}</h3><p>${c.p}</p><span class="mono srcl">${c.s} ↗</span></div>`;
    grid.appendChild(a); c.cv = $('canvas', a); c.seed = i * 7.3;
  });
  onView($$('.card', grid), (el, vis, io) => { if (vis) { el.classList.add('in'); } }, { threshold: .1 });
  onView(C.map(c => c.cv), (el, vis) => { const c = C.find(x => x.cv === el); vis ? live.add(c) : live.delete(c); }, { threshold: 0 });

  const srcs = [
    ['Brophy College Preparatory, AI Guidelines for Academic Integrity (Fall 2024)', 'https://www.brophyprep.org/ai-and-brophy'],
    ['Khan Academy, "How Brophy College Prep Built a Culture of Student-Led AI Use"', 'https://blog.khanacademy.org/?p=19575'],
    ['The Roundup, "Jesuit schools establish AI policies"', 'https://roundup.brophyprep.org/19620/news/jesuit-schools-establish-ai-policies/'],
    ...C.map(c => [c.s + ': ' + c.h, c.u]),
  ];
  $('#srclist').innerHTML = srcs.map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]} ↗</a></li>`).join('');

  const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const draw = {
    lean(g, w, h, t) { // proof lines being checked
      const rows = 7, k = (t * 2.2) % (rows + 3);
      for (let i = 0; i < rows; i++) {
        const y = h * (.16 + i * .105), len = w * (.3 + rnd(i + 2) * .45), ok = i < k;
        g.fillStyle = rgb(BONE, ok ? .75 : .18); g.fillRect(w * .1, y, len, h * .028);
        g.fillStyle = rgb(ok ? CY : BONE, ok ? 1 : .15); g.fillRect(w * .86, y - h * .012, h * .05, h * .05);
      }
      if (k > rows) { g.fillStyle = rgb(CY); g.font = `600 ${h * .08}px monospace`; g.fillText('QED', w * .1, h * .94); }
    },
    unit(g, w, h, t) { // points + all pairs at exactly unit distance
      const u = h * .2, pts = [], cx = w / 2, cy = h / 2, a = t * .25;
      for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
        const x = (i + j * .5) * u, y = j * u * .866;
        pts.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);
      }
      const q = [cx + Math.cos(t * .9) * u * 1.3, cy + Math.sin(t * 1.3) * u * .9];
      g.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (Math.abs(d - u) < 1) { g.strokeStyle = rgb(BONE, .16); g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[j]); g.stroke(); }
      }
      pts.forEach(p => {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]), hit = Math.abs(d - u) < u * .09;
        if (hit) { g.strokeStyle = rgb(RED); g.lineWidth = 1.5; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
        g.fillStyle = rgb(hit ? RED : BONE, hit ? 1 : .6); g.beginPath(); g.arc(p[0], p[1], hit ? 3.5 : 2, 0, 7); g.fill();
      });
      g.fillStyle = rgb(RED); g.beginPath(); g.arc(q[0], q[1], 4, 0, 7); g.fill();
    },
    metr(g, w, h, t) { // exponential curve
      const k = (t * .28) % 1.25, x0 = w * .1, y0 = h * .86, x1 = w * .92, y1 = h * .12;
      g.strokeStyle = rgb(BONE, .2); g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
      g.strokeStyle = rgb(RED); g.lineWidth = 2; g.beginPath();
      const f = u => (Math.exp(u * 4.6) - 1) / (Math.exp(4.6) - 1), kk = Math.min(1, k);
      for (let u = 0; u <= kk; u += .01) { const x = x0 + (x1 - x0) * u, y = y0 - (y0 - y1) * f(u); u ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      for (let i = 0; i <= 8; i++) { const u = i / 8; if (u > kk) break; g.fillStyle = rgb(BONE); g.beginPath(); g.arc(x0 + (x1 - x0) * u, y0 - (y0 - y1) * f(u), 2.6, 0, 7); g.fill(); }
      g.fillStyle = rgb(BONE, .5); g.font = `${h * .065}px monospace`; g.fillText('2019', x0, h * .96); g.fillText('now', x1 - h * .14, h * .96);
    },
    swarm(g, w, h, t) { // agents working
      const cols = 16, rows = 9, s = Math.min(w / (cols + 2), h / (rows + 2)), ox = (w - cols * s) / 2, oy = (h - rows * s) / 2;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const n = i * 31 + j * 17, ph = rnd(n) * 6.28, v = Math.sin(t * (1 + rnd(n + 1) * 3) + ph);
        g.fillStyle = v > .93 ? rgb(RED) : rgb(v > 0 ? CY : BONE, v > 0 ? .25 + v * .6 : .1);
        g.fillRect(ox + i * s + 1, oy + j * s + 1, s - 3, s - 3);
      }
    },
    storm(g, w, h, t) { // spiral
      const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 260; i++) {
        const r = rnd(i) * h * .46 + h * .03, a = rnd(i + 9) * 6.28 + t * (1.6 - r / h * 2.2) + Math.log(r) * 2.4;
        g.fillStyle = rgb(i % 9 ? BONE : RED, .25 + (1 - r / (h * .5)) * .7);
        g.fillRect(cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r, 2, 2);
      }
      g.fillStyle = rgb(INK); g.beginPath(); g.arc(cx, cy, h * .035, 0, 7); g.fill();
    },
    homes(g, w, h, t) { // 30 homes, 17 succeed
      const cols = 10, s = w / (cols + 2), k = Math.floor((t * 6) % 44);
      for (let i = 0; i < 30; i++) {
        const x = s + (i % cols) * s + s * .15, y = h * .2 + Math.floor(i / cols) * h * .25, b = s * .62;
        const ok = rnd(i + 3) < .56, shown = i < k;
        g.fillStyle = !shown ? rgb(BONE, .12) : ok ? rgb(BONE, .9) : rgb(RED, .85);
        g.beginPath(); g.moveTo(x, y + b * .45); g.lineTo(x + b / 2, y); g.lineTo(x + b, y + b * .45); g.lineTo(x + b, y + b); g.lineTo(x, y + b); g.fill();
      }
    },
    brain(g, w, h, t) { // signal to words
      for (let r = 0; r < 4; r++) {
        g.strokeStyle = rgb(r === 1 ? RED : BONE, r === 1 ? .9 : .35); g.lineWidth = 1.2; g.beginPath();
        for (let x = 0; x < w * .6; x += 2) {
          const u = x * .09 + t * 5 + r * 9, y = h * (.2 + r * .2) + Math.sin(u) * Math.sin(u * .37 + r) * Math.sin(u * 2.3) * h * .08;
          x ? g.lineTo(x + w * .05, y) : g.moveTo(x + w * .05, y);
        }
        g.stroke();
      }
      const words = ['I', 'have', 'a', 'lot', 'to', 'say'], n = Math.floor(t * 1.6) % (words.length + 2);
      g.font = `${h * .085}px monospace`; g.fillStyle = rgb(CY);
      words.slice(0, n).forEach((wd, i) => g.fillText(wd, w * .72, h * (.2 + i * .12)));
    },
    drug(g, w, h, t) { // molecule
      const cx = w / 2, cy = h / 2, R = h * .2, a0 = t * .4, N = [];
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
        const a = a0 + i * Math.PI / 3, ox = (ring ? 1 : -1) * R * .866;
        N.push([cx + (ox + Math.cos(a + (ring ? Math.PI / 6 : -Math.PI / 6) - a0 + Math.PI / 6) * R) , cy + Math.sin(a - a0 + Math.PI / 6 + (ring ? Math.PI / 6 : -Math.PI / 6)) * R * Math.cos(a0 * .7) + Math.sin(a0) * 4]);
      }
      g.strokeStyle = rgb(BONE, .55); g.lineWidth = 1.5;
      for (let ring = 0; ring < 2; ring++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const p = N[ring * 6 + i % 6]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
      N.forEach((p, i) => { g.fillStyle = rgb(i % 5 === 0 ? RED : i % 4 === 0 ? CY : BONE); g.beginPath(); g.arc(p[0], p[1], i % 5 === 0 ? 5 : 3.2, 0, 7); g.fill(); });
    },
  };
  function fit(c) { const d = Math.min(2, devicePixelRatio || 1), r = c.cv.getBoundingClientRect(); const w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.cv.width !== w || c.cv.height !== h) { c.cv.width = w; c.cv.height = h; } }
  function loop(ms) {
    live.forEach(c => {
      fit(c); const g = c.cv.getContext('2d'), w = c.cv.width, h = c.cv.height;
      if (!w || !h) return;
      g.fillStyle = rgb(INK); g.fillRect(0, 0, w, h);
      draw[c.k](g, w, h, RM ? 3.1 + c.seed : ms / 1000 + c.seed);
    });
    if (!RM) requestAnimationFrame(loop);
  }
  if (RM) { C.forEach(c => live.add(c)); setTimeout(() => loop(0), 300); } else requestAnimationFrame(loop);
})();

/* ---------- lab 1: neural network ---------- */
(() => {
  const cv = $('#nn'), g = cv.getContext('2d'), stat = $('#nnstat');
  const S = [2, 12, 12, 1], G = 56, off = document.createElement('canvas'); off.width = off.height = G;
  const og = off.getContext('2d'), img = og.createImageData(G, G);
  let Wt, Bs, M, V, A, pts = [], epoch = 0, cls = 1, vis = false, loss = 0;
  function init() {
    Wt = []; Bs = []; M = []; V = []; epoch = 0;
    for (let l = 0; l < 3; l++) {
      const n = S[l] * S[l + 1], w = new Float32Array(n), sc = Math.sqrt(1.6 / S[l]);
      for (let i = 0; i < n; i++) w[i] = (Math.random() * 2 - 1) * sc;
      Wt.push(w); Bs.push(new Float32Array(S[l + 1]));
      M.push([new Float32Array(n), new Float32Array(S[l + 1])]); V.push([new Float32Array(n), new Float32Array(S[l + 1])]);
    }
    A = S.map(n => new Float32Array(n));
  }
  function fwd(x, y) {
    A[0][0] = x; A[0][1] = y;
    for (let l = 0; l < 3; l++) {
      const ni = S[l], no = S[l + 1], w = Wt[l], a = A[l], o = A[l + 1];
      for (let j = 0; j < no; j++) { let z = Bs[l][j]; for (let i = 0; i < ni; i++) z += w[j * ni + i] * a[i]; o[j] = l < 2 ? Math.tanh(z) : 1 / (1 + Math.exp(-z)); }
    }
    return A[3][0];
  }
  function train() {
    const n = pts.length; if (!n) return;
    const gW = Wt.map(w => new Float32Array(w.length)), gB = Bs.map(b => new Float32Array(b.length));
    loss = 0;
    for (const p of pts) {
      const out = fwd(p.x, p.y); loss -= p.c ? Math.log(out + 1e-7) : Math.log(1 - out + 1e-7);
      let d = new Float32Array([out - p.c]);
      for (let l = 2; l >= 0; l--) {
        const ni = S[l], no = S[l + 1], a = A[l], w = Wt[l], dp = new Float32Array(ni);
        for (let j = 0; j < no; j++) { const dj = d[j]; gB[l][j] += dj; for (let i = 0; i < ni; i++) { gW[l][j * ni + i] += dj * a[i]; dp[i] += w[j * ni + i] * dj; } }
        if (l) for (let i = 0; i < ni; i++) dp[i] *= 1 - a[i] * a[i];
        d = dp;
      }
    }
    epoch++; loss /= n;
    const lr = .03, b1 = .9, b2 = .999, c1 = 1 - Math.pow(b1, epoch), c2 = 1 - Math.pow(b2, epoch);
    for (let l = 0; l < 3; l++) [[Wt[l], gW[l], 0], [Bs[l], gB[l], 1]].forEach(([p, gr, k]) => {
      const m = M[l][k], v = V[l][k];
      for (let i = 0; i < p.length; i++) { const gi = gr[i] / n; m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi; p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); }
    });
  }
  function render() {
    const d = img.data;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const p = fwd(i / (G - 1) * 2 - 1, j / (G - 1) * 2 - 1), c = p > .5 ? RED : BONE, k = p > .5 ? (p - .5) * 1.25 : (.5 - p) * .62, o = (j * G + i) * 4;
      d[o] = INK[0] + (c[0] - INK[0]) * k; d[o + 1] = INK[1] + (c[1] - INK[1]) * k; d[o + 2] = INK[2] + (c[2] - INK[2]) * k; d[o + 3] = 255;
    }
    og.putImageData(img, 0, 0);
    const W = cv.width; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(off, 0, 0, W, W);
    for (const p of pts) {
      g.beginPath(); g.arc((p.x + 1) / 2 * W, (p.y + 1) / 2 * W, W * .013, 0, 7);
      g.fillStyle = rgb(p.c ? RED : BONE); g.fill(); g.lineWidth = W * .005; g.strokeStyle = rgb(INK); g.stroke();
    }
    stat.textContent = `epoch ${epoch.toLocaleString('en-US')} · loss ${pts.length ? loss.toFixed(3) : '–'}`;
  }
  const sets = {
    moons() { const o = []; for (let i = 0; i < 45; i++) { const a = Math.PI * i / 44, j = () => (Math.random() - .5) * .14; o.push({ x: Math.cos(a) * .55 - .2 + j(), y: -Math.sin(a) * .5 + .1 + j(), c: 1 }, { x: -Math.cos(a) * .55 + .2 + j(), y: Math.sin(a) * .5 - .15 + j(), c: 0 }); } return o; },
    rings() { const o = []; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random() * .25; o.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, c: 1 }); const b = Math.random() * 6.28, q = .62 + Math.random() * .2; o.push({ x: Math.cos(b) * q, y: Math.sin(b) * q, c: 0 }); } return o; },
    spiral() { const o = []; for (let i = 0; i < 60; i++) { const r = .1 + i / 60 * .75, a = i / 60 * 4.4; o.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, c: 1 }, { x: -Math.cos(a) * r, y: -Math.sin(a) * r, c: 0 }); } return o; },
    clear() { return []; },
  };
  $$('[data-set]').forEach(b => b.addEventListener('click', () => { pts = sets[b.dataset.set](); init(); render(); }));
  $$('[data-cls]').forEach(b => b.addEventListener('click', () => { cls = +b.dataset.cls; $$('[data-cls]').forEach(x => x.classList.toggle('on', x === b)); }));
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    pts.push({ x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1, c: cls });
    if (RM) { for (let i = 0; i < 400; i++) train(); render(); }
  });
  function loop() { if (vis && !document.hidden) { for (let i = 0; i < 10; i++) train(); render(); } requestAnimationFrame(loop); }
  init(); pts = sets.moons();
  if (RM) { for (let i = 0; i < 1500; i++) train(); render(); }
  else { onView(cv, (el, v) => { vis = v; }, { threshold: 0 }); requestAnimationFrame(loop); }
})();

/* ---------- lab 2: tiny language model ---------- */
(() => {
  const corpus = 'the student ai committee is a group of brophy students who wanted a say in how ai is used at school. one email went out and eighty students signed up. the committee recommended that the school flip its guidelines so that some level of ai is always acceptable unless a teacher says otherwise. the students identified four levels of ai use, from level zero where ai is off, to level three where ai can generate content with a citation. when a teacher is worried about ai use, the first step is to start a conversation with the student. the committee runs workshops for students and for teachers and keeps asking how ai should be used at brophy. ';
  const ORD = 4, tabs = [];
  for (let k = 0; k <= ORD; k++) {
    const m = new Map();
    for (let i = k; i < corpus.length; i++) { const key = corpus.slice(i - k, i), ch = corpus[i]; let o = m.get(key); if (!o) m.set(key, o = {}); o[ch] = (o[ch] || 0) + 1; }
    tabs.push(m);
  }
  const out = $('#lmout'), temp = $('#temp'), stat = $('#lmstat'), cap = out.parentElement.querySelector('.cap');
  cap.textContent = cap.textContent.replace('650', corpus.length);
  function next(ctx, T) {
    const w = {};
    for (let k = ORD; k >= 0; k--) {
      const o = tabs[k].get(ctx.slice(ctx.length - k)); if (!o) continue;
      const tot = Object.values(o).reduce((a, b) => a + b, 0), lam = Math.pow(.06, ORD - k);
      for (const ch in o) w[ch] = (w[ch] || 0) + lam * o[ch] / tot;
    }
    let sum = 0; const ks = Object.keys(w), ps = ks.map(c => { const p = Math.pow(w[c], 1 / T); sum += p; return p; });
    let r = Math.random() * sum; for (let i = 0; i < ks.length; i++) if ((r -= ps[i]) <= 0) return ks[i];
    return ks[ks.length - 1];
  }
  let timer, run = 0;
  function go() {
    clearTimeout(timer); const id = ++run, T = +temp.value; let s = 'the ', n = 0; const max = 330;
    stat.textContent = 'temperature ' + T.toFixed(2);
    if (RM) { while (n++ < max) s += next(s, T); out.textContent = s; return; }
    out.textContent = s;
    (function tick() { if (id !== run) return; for (let i = 0; i < 2; i++) s += next(s, T); n += 2; out.textContent = s; if (n < max) timer = setTimeout(tick, 34); })();
  }
  temp.addEventListener('input', go); $('#lmgo').addEventListener('click', go);
  onView(out, (el, vis, io) => { if (vis) { io.unobserve(el); go(); } }, { threshold: .3 });
})();

console.log('%cStudent AI Committee', 'font:italic 28px Georgia;color:#ff4127', '\nYou opened the console. You should probably join: #join');
})();
