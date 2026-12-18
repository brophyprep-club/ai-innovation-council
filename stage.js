/* "Agents at work": five replays of real runs. Plain JS, nothing leaves the page. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STILL = document.documentElement.classList.contains('still');
const stage = $('#stage'), stepsEl = $('#steps'), wtitle = $('#wtitle'), wstat = $('#wstat');
let run = 0, current = 'blender';
const sleep = (ms, id) => new Promise((res, rej) => setTimeout(() => id === run ? res() : rej(0), ms));
const frames = (dur, id, fn) => new Promise((res, rej) => { const t0 = performance.now(); (function tick(t) { if (id !== run) return rej(0); const k = Math.min(1, Math.max(0, (t - t0) / dur)); fn(k); k < 1 ? requestAnimationFrame(tick) : res(); })(t0); });
const setSteps = a => { stepsEl.innerHTML = a.map(s => `<li>${s}</li>`).join(''); };
const at = (i, stat) => { [...stepsEl.children].forEach((li, n) => { li.className = n < i ? 'ok' : n === i ? 'now' : ''; }); if (stat) wstat.textContent = stat; };
const finish = stat => { [...stepsEl.children].forEach(li => li.className = 'ok'); wstat.textContent = stat || 'done'; };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = (s, py) => esc(s).replace(py ? /(#.*$)|('[^'\n]*'|"[^"\n]*")|\b(def|for|in|import|if|else|return)\b/gm : /(\/\/.*$)|('[^'\n]*'|"[^"\n]*")|\b(const|let|function|return|if|else|await|async)\b/gm, (m, c, st, k) => `<span class="${c ? 'c' : st ? 's' : 'k'}">${m}</span>`);

/* ---------------- 01 blender ---------------- */
const vp = $('#vp'), draw = $('#draw'), g = draw.getContext('2d'), bcode = $('#bcode'), SK = window.SKETCH;
const MW = 768, MH = 512, mask = document.createElement('canvas'), tmp = document.createElement('canvas'); mask.width = tmp.width = MW; mask.height = tmp.height = MH;
const mg = mask.getContext('2d'), tg = tmp.getContext('2d'), pts = SK ? Uint8Array.from(atob(SK.d), c => c.charCodeAt(0)) : null, PAPER = '#f0dcb8';
const HOUSE = [
  "# house.py  ·  excerpt, written by Claude", "import bpy, bmesh, math", "",
  "box('earth_L', (-6.5, 3, FL + 1.6), (6, 7, 3.2), 'earth')", "box('roof', (1.2, 1.6, FL + 3.33), (21, 12, .22), 'steel')",
  "box('glass_front', (1.5, -.4, FL + 1.55), (10, .03, 3.1), 'glass')", "for i in range(8): box('mullion', ...)",
  "box('water', (PX, (PY0 + PY1) / 2, FL - .09), ...)", "saguaro(8.2, -6.0, 6.4, [(-1, 2.6, 2.3), (1, 3.3, 1.7)])", "",
  "def time_of_day(dusk):", "    elev = math.radians(-2 if dusk else 47)", "    sun.data.energy = .0 if dusk else 3.6", "",
  "scene.render.engine = 'CYCLES'", "still('wire.png', wire, samples=8)", "still('clay.png', clay)", "still('final.png')", "still('dusk.png', dusk=True)",
];
const setPass = p => { vp.dataset.pass = p; $$('.passes .chip').forEach(c => c.classList.toggle('on', c.dataset.pass === p)); };
$$('.passes .chip').forEach(c => c.addEventListener('click', () => { run++; vp.classList.remove('coding'); draw.style.opacity = 0; finish('your turn: pick a pass'); setPass(c.dataset.pass); }));
const BL = ['write house.py · 264 lines of Blender Python', 'line pass', 'wireframe', 'clay render · 64 samples', 'final render · Cycles, 128 samples', 're-light for dusk, render again'];
async function blender(id) {
  wtitle.textContent = 'Blender 5.3 · house.py'; setSteps(BL);
  if (STILL || !pts) { setPass('final'); finish('rendered on an RTX 3060'); return; }
  const lines = $('#linesimg'), fin = $('.p-final', vp);
  setPass(''); draw.width = MW; draw.height = MH; g.fillStyle = '#0b0a09'; g.fillRect(0, 0, MW, MH); draw.style.opacity = 0; bcode.innerHTML = '';
  at(0, 'writing the scene as code…'); vp.classList.add('coding');
  for (let i = 0; i < HOUSE.length; i++) { bcode.innerHTML += hl(HOUSE[i], true) + '\n'; bcode.scrollTop = bcode.scrollHeight; await sleep(HOUSE[i] ? 150 : 60, id); }
  await sleep(900, id); vp.classList.remove('coding');
  at(1, 'blender -b -P house.py'); await sleep(400, id);
  g.fillStyle = PAPER; g.fillRect(0, 0, MW, MH); mg.clearRect(0, 0, MW, MH); draw.style.opacity = 1;
  const sx = MW / SK.w, sy = MH / SK.h, total = SK.n1 + SK.n2; let done = 0;
  await frames(4600, id, k => {
    const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, upto = Math.floor(total * e); mg.fillStyle = '#fff';
    for (; done < upto; done++) { mg.beginPath(); mg.arc(pts[done * 2] * sx, pts[done * 2 + 1] * sy, done < SK.n1 ? 6 : 10, 0, 7); mg.fill(); }
    tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, MW, MH); tg.drawImage(mask, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.drawImage(lines, 0, 0, MW, MH);
    g.fillStyle = PAPER; g.fillRect(0, 0, MW, MH); g.drawImage(tmp, 0, 0);
    if (k < 1 && done) { const i = done - 1; g.save(); g.translate(pts[i * 2] * sx, pts[i * 2 + 1] * sy); g.rotate(-.9); g.fillStyle = '#2a2622'; g.fillRect(0, -4, 70, 8); g.beginPath(); g.moveTo(0, -4); g.lineTo(-12, 0); g.lineTo(0, 4); g.fill(); g.fillStyle = '#ff4127'; g.fillRect(58, -4, 12, 8); g.restore(); }
  });
  setPass('lines'); await frames(500, id, k => { draw.style.opacity = 1 - k; }); await sleep(700, id);
  at(2, 'wireframe · 8 samples'); setPass('wire'); await sleep(2200, id);
  at(3, 'clay · 64 samples'); setPass('clay'); await sleep(2000, id);
  at(4, 'Cycles · sample 1/128'); draw.style.opacity = 1;
  await frames(3400, id, k => {                                     // noisy first samples settling into the clean frame, as Cycles does
    const n = Math.max(1, Math.round(128 * k * k)); wstat.textContent = `Cycles · sample ${n}/128`;
    g.globalAlpha = 1; g.drawImage(fin, 0, 0, MW, MH);
    const grains = Math.round(9000 * Math.pow(1 - k, 2.2)); for (let i = 0; i < grains; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v * .9 | 0},${v * .8 | 0},.55)`; g.fillRect(Math.random() * MW, Math.random() * MH, 2.5, 2.5); }
  });
  setPass('final'); await frames(400, id, k => { draw.style.opacity = 1 - k; }); await sleep(2400, id);
  at(5, 'time_of_day(dusk=True)'); setPass('dusk'); await sleep(2600, id);
  finish('done · your turn: pick a pass');
}

/* ---------------- 02 video ---------------- */
const vid = $('#cut'), ph = $('#ph'), laneV = $('#laneV'), laneT = $('#laneT'), DUR = 6.75;
laneV.innerHTML = ['a', 'b', 'c'].map((t, i) => `<span class="clip" style="left:${i * 33.333}%;width:33.333%;background-image:linear-gradient(rgba(12,11,10,.1),rgba(12,11,10,.5)),url(img/t-${t}.jpg)">shot_${t}.mov</span>`).join('');
laneT.innerHTML = [[.35, 1.75, 'title'], [4.85, 1.7, 'end card']].map(([s, d, n]) => `<span class="clip t" style="left:${s / DUR * 100}%;width:${d / DUR * 100}%">${n}</span>`).join('');
(function head() { const lane = laneV.getBoundingClientRect(), box = $('#tl').getBoundingClientRect(); if (lane.width) ph.style.left = (lane.left - box.left + lane.width * Math.min(1, (vid.currentTime || 0) / DUR)) + 'px'; requestAnimationFrame(head); })();
const VD = ['render 3 camera moves in Blender · 162 frames', 'lay the shots on the timeline', 'trim each to 2.25 s, cut on the move', 'add a title and an end card', 'grade warmer, add a vignette', 'export · ffmpeg, 1280×720 h.264'];
async function video(id) {
  wtitle.textContent = 'edit.sh · ffmpeg'; setSteps(VD);
  const clips = $$('.clip', laneV), titles = $$('.clip', laneT);
  if (STILL) { [...clips, ...titles].forEach(c => c.classList.add('in')); vid.controls = true; finish('6.75 s · press play'); return; }
  [...clips, ...titles].forEach(c => c.classList.remove('in')); vid.pause(); try { vid.currentTime = 0; } catch (e) {}
  at(0, 'frames from house.py shots'); await sleep(1300, id);
  at(1, 'importing'); for (const c of clips) { c.classList.add('in'); await sleep(520, id); }
  at(2, 'trim=0:2.25'); await sleep(1100, id);
  at(3, 'drawtext'); for (const c of titles) { c.classList.add('in'); await sleep(520, id); }
  at(4, 'eq, vignette'); await sleep(1100, id);
  at(5, 'encoding…'); await sleep(900, id);
  finish('playing the export'); vid.play().catch(() => { vid.controls = true; });
}

/* ---------------- 03 study guide ---------------- */
const guide = $('#guide');
guide.innerHTML = `
<h4>Rotational motion, on one page</h4>
<p class="big-idea">Everything you know about straight-line motion has a spinning twin. Swap mass for moment of inertia and force for torque, and the same laws still work.</p>
<table><tr><th>Straight line</th><th>Spinning</th><th>Formula</th></tr>
<tr><td>Force</td><td>Torque</td><td>τ = rF sin θ</td></tr>
<tr><td>Mass</td><td>Moment of inertia</td><td>I = Σ mr²</td></tr>
<tr><td>F = ma</td><td>Newton's 2nd, rotating</td><td>τ_net = Iα</td></tr>
<tr><td>Momentum mv</td><td>Angular momentum</td><td>L = Iω</td></tr>
<tr><td>½mv²</td><td>Rotational energy</td><td>K = ½Iω²</td></tr>
<tr><td>Shapes</td><td>hoop · disk · rod (center)</td><td>MR² · ½MR² · ML²/12</td></tr></table>
<div class="cards">
<button class="fc"><span class="q">A skater pulls her arms in and spins faster. Why?</span><span class="a">No outside torque, so L = Iω can't change. Her I drops, so ω has to rise.</span></button>
<button class="fc"><span class="q">A hoop and a disk, same mass and radius, roll down a ramp. Who wins?</span><span class="a">The disk. Its I is ½MR², not MR², so less of the energy goes into spinning.</span></button>
<button class="fc"><span class="q">A 2 kg disk has radius 0.5 m. What is I about its center?</span><span class="a">½ × 2 × 0.5² = 0.25 kg·m². Off-center axis: add Md².</span></button>
</div>
<p class="check">Check before Friday: your notes had “torque = r × F??”. It's right. The size is rF sin θ. This was Level 1: the AI organized notes a student wrote, and the student still takes the test.</p>`;
$$('.fc', guide).forEach(b => b.addEventListener('click', () => b.classList.toggle('flip')));
const GD = ['read the notes', 'find the one idea underneath them', 'line up linear and rotational', 'write three flashcards', 'flag what to double-check'];
async function guideRun(id) {
  wtitle.textContent = 'study-guide.md'; setSteps(GD); const kids = [...guide.children];
  if (STILL) { kids.forEach(k => k.classList.add('in')); finish('tap a card to flip it'); return; }
  kids.forEach(k => k.classList.remove('in')); $$('.fc', guide).forEach(b => b.classList.remove('flip'));
  at(0, 'reading 8 lines of notes'); await sleep(1400, id);
  at(1, 'writing'); kids[0].classList.add('in'); await sleep(500, id); kids[1].classList.add('in'); await sleep(1500, id);
  at(2, 'writing'); kids[2].classList.add('in'); await sleep(1700, id);
  at(3, 'writing'); kids[3].classList.add('in'); await sleep(1500, id);
  at(4, 'checking formulas'); kids[4].classList.add('in'); await sleep(900, id);
  finish('done · tap a card to flip it');
  await sleep(900, id); $('.fc', guide).classList.add('flip');
}

/* ---------------- 04 chrome extension ---------------- */
const ecode = $('#ecode'), popframe = $('#popframe'), fileTabs = $$('#files span'), cache = {};
const getFile = f => cache[f] ? Promise.resolve(cache[f]) : fetch('extension/' + f).then(r => r.text()).then(t => cache[f] = t.trim());
const showFile = (f, text) => { fileTabs.forEach(s => s.classList.toggle('on', s.dataset.f === f)); if (text != null) ecode.innerHTML = hl(text); };
fileTabs.forEach(s => s.addEventListener('click', () => { run++; finish('your turn: try the popup'); getFile(s.dataset.f).then(t => showFile(s.dataset.f, t)); }));
const EX = ['write manifest.json', 'write popup.html and popup.css', 'write popup.js · no network calls', 'load it and press every button', 'zip the folder'];
async function ext(id) {
  wtitle.textContent = 'cite-it/ · Chrome extension'; setSteps(EX);
  const load = () => { if (!popframe.src) popframe.src = popframe.dataset.src; };
  if (STILL) { load(); getFile('popup.js').then(t => showFile('popup.js', t)); finish('your turn: try the popup'); return; }
  const files = ['manifest.json', 'popup.html', 'popup.js'];
  for (let i = 0; i < files.length; i++) {
    at(i, 'writing ' + files[i]); const t = await getFile(files[i]); if (id !== run) return; showFile(files[i], '');
    const max = Math.min(t.length, 1100); await frames(Math.min(2600, max * 3.2), id, k => { ecode.innerHTML = hl(t.slice(0, Math.floor(max * k))); ecode.scrollTop = ecode.scrollHeight; });
    ecode.innerHTML = hl(t); await sleep(500, id);
  }
  at(3, 'chrome://extensions → load unpacked'); load(); await sleep(1800, id);
  at(4, 'cite-it-extension.zip · 3 KB'); await sleep(900, id);
  finish('done · your turn: try the popup');
}

/* ---------------- 05 the log of this page ---------------- */
const term = $('#term');
const LOG = [
  [0, '<span class="v">goal</span>    "make a website for the Student AI Council. go all in. don\'t make it slop."'],
  [1, '<span class="g">search</span>  Brophy student AI policy  <span class="d">→ Khan Academy, The Roundup, brophyprep.org</span>'],
  [1, '<span class="g">read</span>    Brophy AI Guidelines, 8-page PDF  <span class="d">→ levels 0 to 3, “start a conversation”</span>'],
  [1, '<span class="g">read</span>    Khan Academy interview  <span class="d">→ one email, eighty students</span>'],
  [1, '<span class="g">search</span>  ten more queries on math, robots, weather, medicine, agents'],
  [2, '<span class="g">write</span>   index.html, style.css, app.js'],
  [3, '<span class="g">run</span>     headless Chrome at 1440 px and 390 px  <span class="d">→ 16 screenshots</span>'],
  [3, '<span class="v">fix</span>     header covered the text. animation speed depended on the screen.'],
  [2, '<span class="g">ask</span>     another model for four house images'],
  [3, '<span class="v">redo</span>    a person said they looked AI-made. he was right.'],
  [2, '<span class="g">write</span>   house.py  <span class="d">→ blender -b → 4 stills, 162 frames</span>'],
  [2, '<span class="g">run</span>     ffmpeg  <span class="d">→ cut.mp4, 6.75 s</span>'],
  [2, '<span class="g">write</span>   extension/ (4 files)  <span class="d">→ zip</span>'],
  [3, '<span class="g">run</span>     headless Chrome again, every tab, both sizes'],
  [4, '<span class="g">push</span>    main  <span class="d">→ live in about a minute</span>'],
  [4, '<span class="v">note</span>    a person looked at every version before the next one. that part is not optional.'],
];
const LG = ['understand the goal', 'research', 'build', 'check its own work', 'ship, then a person reviews'];
async function log(id) {
  wtitle.textContent = 'agent · this page'; setSteps(LG);
  if (STILL) { term.innerHTML = LOG.map(l => l[1]).join('\n'); finish('one conversation'); return; }
  term.innerHTML = '';
  for (const [s, line] of LOG) { at(s, 'working'); term.innerHTML += line + '\n'; await sleep(520, id); }
  finish('done · one conversation, one evening');
}

/* ---------------- tabs ---------------- */
const players = { blender, video, guide: guideRun, ext, log };
function show(tab) {
  current = tab; stage.dataset.tab = tab; const id = ++run; vid.pause(); vp.classList.remove('coding');
  $$('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('.panel', stage).forEach(p => p.hidden = p.id !== 'p-' + tab);
  players[tab](id).catch(() => {});
}
$$('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
$('#replay').addEventListener('click', () => show(current));
setSteps(BL); setPass('final');
new IntersectionObserver((es, io) => es.forEach(e => { if (!e.isIntersecting) return; io.disconnect(); show('blender'); }), { threshold: .35 }).observe($('.screen', stage));
})();
