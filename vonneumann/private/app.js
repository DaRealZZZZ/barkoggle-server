'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad2 = (n) => String(n).padStart(2, '0');
const bin4 = (n) => (n & 15).toString(2).padStart(4, '0');
const SVGNS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/* =========================================================
   1) 3D-MONITOR, BITS, MASKOTTCHEN
   ========================================================= */
function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function extrude(el, depth, step, c1, c2) {
  const n = Math.round(depth / step);
  for (let i = n; i >= 1; i--) {
    const d = document.createElement('div');
    d.className = 'ext';
    d.style.background = mix(c1, c2, i / n);
    d.style.transform = `translateZ(${-i * step}px)`;
    el.insertBefore(d, el.firstChild);
  }
}
extrude($('#monitor'), 80, 2.5, '#e8d3a8', '#a8875a');
extrude($('#neck'), 60, 3, '#e2cb9e', '#b4955f');
extrude($('#base'), 30, 2.5, '#dcc395', '#a8875a');

// schwebende 3D-Bits
const palette = [['#8fdcff', '#2f9fe0'], ['#ffa3c7', '#e0457f'], ['#a9ffd0', '#2fbf78'], ['#c7b5ff', '#6e4ee6'], ['#fff08a', '#e0a800']];
const spots = [[2, 8, 70], [3, 70, 58], [1, 40, 44], [95, 12, 64], [97, 55, 50], [94, 84, 76], [6, 92, 60], [50, 96, 40], [90, 36, 36]];
const bitEls = [];
spots.forEach(([x, y, s], i) => {
  const d = document.createElement('div');
  d.className = 'bit';
  const [a, b] = palette[i % palette.length];
  d.style.cssText = `left:${x}%;top:${y}%;width:${s}px;height:${s}px;font-size:${s * 0.5}px;margin:-${s / 2}px 0 0 -${s / 2}px;
    background:radial-gradient(circle at 32% 28%,#fff 0%,${a} 28%,${b} 100%);
    box-shadow:inset -${s * 0.08}px -${s * 0.1}px ${s * 0.18}px rgba(0,0,0,.18),0 ${s * 0.25}px ${s * 0.3}px rgba(120,50,0,.28)`;
  d.textContent = i % 3 ? '1' : '0';
  d.dataset.depth = s / 80;
  d.dataset.ph = i;
  $('#bits').appendChild(d);
  bitEls.push(d);
});

// Maskottchen „Chippy“
function chippyHTML() {
  let pins = '';
  [44, 64, 84].forEach((v) => {
    pins += `<i class="pin" style="left:${v}px;top:6px;width:12px;height:22px"></i><i class="pin" style="left:${v}px;bottom:6px;width:12px;height:22px"></i>`;
    pins += `<i class="pin" style="top:${v}px;left:6px;width:22px;height:12px"></i><i class="pin" style="top:${v}px;right:6px;width:22px;height:12px"></i>`;
  });
  return pins + '<i class="shadow"></i><i class="top"></i><i class="inner"></i><i class="eye" style="left:44px"></i><i class="eye" style="left:74px"></i><i class="cheek" style="left:38px"></i><i class="cheek" style="left:88px"></i><i class="mouth"></i>';
}
$$('[data-chippy]').forEach((c) => (c.innerHTML = chippyHTML()));
addEventListener('pointermove', (e) => {
  $$('.slide.on [data-chippy]').forEach((c) => {
    const r = c.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(dx, dy) || 1;
    c.style.setProperty('--ex', (dx / l) * 4 + 'px');
    c.style.setProperty('--ey', (dy / l) * 4 + 'px');
  });
});
function talk(el, ms = 1400) {
  if (!el) return;
  el.classList.add('talk');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('talk'), ms);
}

// Größe an Fenster anpassen
function fit() {
  const s = Math.min((innerWidth * 0.97) / 1300, (innerHeight * 0.97) / 860);
  const fitEl = $('#fit');
  fitEl.style.setProperty('--s', s);
  fitEl.style.setProperty('--ty', Math.max(4, (innerHeight - 850 * s) / 2 - 6) + 'px');
}
addEventListener('resize', fit);
fit();

// sanftes Kippen mit der Maus – über dem Bildschirm wird er gerade (gut zum Klicken)
const rig = $('#rig');
let tx = 0, ty = 0, cx = 0, cy = 0, mx = 0, my = 0, overScreen = false, lastMove = -1e9;
addEventListener('pointermove', (e) => {
  mx = e.clientX / innerWidth - 0.5;
  my = e.clientY / innerHeight - 0.5;
  lastMove = performance.now();
});
$('#screen').addEventListener('pointerenter', () => (overScreen = true));
$('#screen').addEventListener('pointerleave', () => (overScreen = false));
function loop(t) {
  if (overScreen) { tx = 0; ty = 0; }
  else if (performance.now() - lastMove > 5000) { tx = Math.sin(t / 3000) * 3; ty = 1; }
  else { tx = mx * 8; ty = -my * 5 + 1; }
  const nx = cx + (tx - cx) * 0.06, ny = cy + (ty - cy) * 0.06;
  // nur neu zeichnen, wenn sich wirklich etwas bewegt (schont schwache Schul-PCs)
  if (Math.abs(nx - cx) > 0.002 || Math.abs(ny - cy) > 0.002) {
    cx = nx; cy = ny;
    rig.style.setProperty('--ry', cx.toFixed(3) + 'deg');
    rig.style.setProperty('--rx', cy.toFixed(3) + 'deg');
  }
  bitEls.forEach((b) => {
    const k = b.dataset.depth * 26, f = Math.sin(t / 1100 + +b.dataset.ph) * 12;
    b.style.transform = `translate(${-mx * k}px,${-my * k + f}px)`;
  });
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* =========================================================
   2) NAVIGATION
   ========================================================= */
const slides = $$('.slide');
let cur = 0;
const hooks = {}; // index -> {enter, leave, next}
function hook(title, h) {
  const i = slides.findIndex((s) => s.dataset.t === title);
  hooks[i] = h;
}
function go(i) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (i === cur && slides[i].classList.contains('on')) return;
  hooks[cur]?.leave?.();
  slides[cur].classList.remove('on');
  cur = i;
  slides[cur].classList.add('on');
  const f = $('#flick');
  f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  const ch = slides[cur].dataset.ch;
  $$('.nb[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === ch));
  const same = slides.filter((s) => s.dataset.ch === ch);
  $('#pages').innerHTML = same.map((s) => `<i class="${s === slides[cur] ? 'on' : ''}"></i>`).join('');
  hooks[cur]?.enter?.();
  try { sessionStorage.setItem('vn-slide', cur); } catch {}
}
function next() { if (hooks[cur]?.next?.()) return; go(cur + 1); }
function prev() { go(cur - 1); }
$('#next').onclick = next;
$('#prev').onclick = prev;
$$('.nb[data-nav]').forEach((b) => (b.onclick = () => go(slides.findIndex((s) => s.dataset.ch === b.dataset.nav))));
$$('[data-go]').forEach((b) => (b.onclick = () => go(+b.dataset.go)));
addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if ($('.overlay.on')) { if (e.key === 'Escape') $$('.overlay').forEach((o) => o.classList.remove('on')); return; }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
  if (e.key === 'Home') go(0);
});
$('#power').onclick = async () => {
  if (!confirm('Rechner ausschalten und abmelden?')) return;
  try { await fetch('/api/logout', { method: 'POST' }); } catch {}
  location.href = '/';
};

/* =========================================================
   3) KAPITEL 1
   ========================================================= */
// 1.1 Karten nacheinander aufdecken
(function () {
  const cards = $$('#story .card'), btn = $('#storyNext');
  let shown = 1;
  function reveal() {
    if (shown < cards.length) {
      cards[shown++].classList.add('show');
      if (shown === cards.length) btn.textContent = 'Zum Mini-Spiel ▶';
      return true;
    }
    return false;
  }
  btn.onclick = () => { if (!reveal()) next(); };
  hook('Vorher', { next: reveal });
})();

// 1.2 Mini-Spiel: Steckbrett vs. Speicher
(function () {
  const board = $('#board');
  const A = 5, B = 3;
  const nodes = {
    A: { x: 20, y: 40, w: 90, h: 56, label: 'A = 5', fill: '#8fdcff' },
    B: { x: 20, y: 150, w: 90, h: 56, label: 'B = 3', fill: '#8fdcff' },
    ADD: { x: 225, y: 10, w: 100, h: 56, label: 'ADD +', fill: '#ffd84d' },
    SUB: { x: 225, y: 95, w: 100, h: 56, label: 'SUB −', fill: '#ffd84d' },
    MUL: { x: 225, y: 180, w: 100, h: 56, label: 'MUL ×', fill: '#ffd84d' },
    OUT: { x: 415, y: 95, w: 100, h: 56, label: 'Ausgabe', fill: '#5fe3a1' },
  };
  const sockets = {
    'A.o': [nodes.A.x + nodes.A.w, nodes.A.y + 28], 'B.o': [nodes.B.x + nodes.B.w, nodes.B.y + 28],
    'ADD.i': [225, 38], 'ADD.o': [325, 38], 'SUB.i': [225, 123], 'SUB.o': [325, 123], 'MUL.i': [225, 208], 'MUL.o': [325, 208], 'OUT.i': [415, 123],
  };
  const colors = ['#ff6fa5', '#4fc3ff', '#9b7bff', '#ff9f4a', '#2fbf78'];
  let cables = [], sel = null, cntL = 0, cntR = 0, mode = 'add', rOp = 'ADD', done = false;
  const gCab = svg('g'), gNodes = svg('g'), gSock = svg('g');
  board.append(gNodes, gCab, gSock);
  for (const k in nodes) {
    const n = nodes[k];
    svg('rect', { x: n.x, y: n.y + 6, width: n.w, height: n.h, rx: 14, fill: 'rgba(0,0,0,.22)' }, gNodes);
    svg('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 14, fill: n.fill, stroke: '#2a2140', 'stroke-width': 2.5 }, gNodes);
    const t = svg('text', { x: n.x + n.w / 2 + (k === 'OUT' ? 6 : 0), y: n.y + n.h / 2 + 6, 'text-anchor': 'middle', 'font-family': 'Fredoka', 'font-weight': 700, 'font-size': 17, fill: '#2a2140' }, gNodes);
    t.textContent = n.label;
  }
  for (const id in sockets) {
    const [x, y] = sockets[id];
    const g = svg('g', { class: 'socket', 'data-id': id }, gSock);
    svg('circle', { class: 'ring', cx: x, cy: y, r: 13, fill: '#fff', stroke: '#2a2140', 'stroke-width': 2.5 }, g);
    svg('circle', { class: 'hole', cx: x, cy: y, r: 6, fill: '#2a2140' }, g);
    g.addEventListener('click', () => clickSock(id, g));
  }
  function clickSock(id, g) {
    if (done) return;
    if (!sel) { sel = id; g.classList.add('sel'); return; }
    $$('.socket', board).forEach((s) => s.classList.remove('sel'));
    if (sel !== id && sel.split('.')[0] !== id.split('.')[0] && !cables.some((c) => c.has(sel) && c.has(id))) {
      cables.push(new Set([sel, id]));
      cntL++;
    }
    sel = null;
    draw();
  }
  function draw() {
    gCab.innerHTML = '';
    cables.forEach((c, i) => {
      const [p, q] = [...c].map((s) => sockets[s]);
      const sag = 40 + Math.abs(p[0] - q[0]) * 0.15;
      const d = `M${p[0]} ${p[1]} C${p[0] + 50} ${p[1] + sag},${q[0] - 50} ${q[1] + sag},${q[0]} ${q[1]}`;
      svg('path', { d, class: 'cable', stroke: 'rgba(0,0,0,.25)', 'stroke-width': 9, transform: 'translate(0,4)' }, gCab);
      const pth = svg('path', { d, class: 'cable', stroke: colors[i % colors.length], 'stroke-width': 7 }, gCab);
      pth.addEventListener('click', () => { if (done) return; cables.splice(i, 1); cntL++; draw(); });
    });
    $('#cntL').textContent = cntL;
    const res = $('#resL');
    const need = mode === 'add' ? 'ADD' : 'SUB';
    const want = [['A.o', need + '.i'], ['B.o', need + '.i'], [need + '.o', 'OUT.i']];
    const ok = cables.length === 3 && want.every(([a, b]) => cables.some((c) => c.has(a) && c.has(b)));
    // irgendein vollständiger Pfad (auch falscher Operator) zeigt dessen Ergebnis
    let shown = '–', err = false;
    for (const op of ['ADD', 'SUB', 'MUL']) {
      const w = [['A.o', op + '.i'], ['B.o', op + '.i'], [op + '.o', 'OUT.i']];
      if (w.every(([a, b]) => cables.some((c) => c.has(a) && c.has(b)))) {
        shown = op === 'ADD' ? A + B : op === 'SUB' ? A - B : A * B;
        if (cables.length > 3) { shown = 'Kabelsalat! ⚡'; err = true; }
      }
    }
    res.textContent = shown;
    res.classList.toggle('err', err || (shown !== '–' && !ok));
    $('#gChange').disabled = mode === 'add' && !ok;
    check(ok);
  }
  function drawR() {
    const rows = [['00', 'LAD 12', 0], ['01', rOp + ' 13', 1], ['02', 'AUS', 0], ['12', '5', 2], ['13', '3', 2]];
    $('#vmem').innerHTML = rows.map(([a, c, k]) => `<div class="vrow"><span class="a">${a}</span><span class="c ${k === 1 ? 'click' : k === 2 ? 'data' : ''}" ${k === 1 ? 'id="vop"' : ''}>${c}${k === 1 ? '  ✎' : ''}</span></div>`).join('');
    $('#vop').onclick = () => { if (done) return; rOp = rOp === 'ADD' ? 'SUB' : 'ADD'; cntR++; drawR(); draw(); };
    $('#cntR').textContent = cntR;
    $('#resR').textContent = rOp === 'ADD' ? A + B : A - B;
  }
  function check(okL) {
    const okR = (mode === 'add' && rOp === 'ADD') || (mode === 'sub' && rOp === 'SUB');
    if (mode === 'sub' && okL && okR && !done) {
      done = true;
      const v = $('#verdict');
      v.innerHTML = `Steckbrett: <b>${cntL}</b> Handgriffe · Speicher: <b>${cntR}</b> – Speicher gewinnt! 🏆`;
      v.classList.add('show');
      $('#gChange').textContent = '↺ Nochmal spielen';
      $('#gChange').disabled = false;
    }
  }
  $('#gChange').onclick = () => {
    if (done) { cables = []; cntL = cntR = 0; mode = 'add'; rOp = 'ADD'; done = false; $('#verdict').classList.remove('show');
      $('#gChange').textContent = '📢 Chef: „Jetzt bitte A − B!“'; $('#gTaskL').innerHTML = 'Auftrag: Berechne <b>A + B</b>. Klicke zwei Buchsen nacheinander an, um ein Kabel zu stecken. Kabel anklicken = entfernen.'; drawR(); draw(); return; }
    mode = 'sub';
    $('#gChange').disabled = true;
    $('#gChange').textContent = 'Jetzt umbauen: A − B …';
    $('#gTaskL').innerHTML = 'Neuer Auftrag: <b>A − B</b>! Kabel abziehen und neu stecken …';
    draw();
  };
  drawR();
  draw();
})();

// 1.3 Speicher-Animation
const OPS = {
  0: { m: 'HLT', d: 'Halt – das Programm endet.' },
  1: { m: 'EIN', d: 'Eingabe: Wert vom Eingabewerk in Zeile {a} schreiben.' },
  2: { m: 'AUS', d: 'Ausgabe: Inhalt von Zeile {a} ans Ausgabewerk senden.' },
  4: { m: 'SPR', d: 'Sprung: Befehlszähler auf Zeile {a} setzen.' },
  5: { m: 'LAD', d: 'Laden: Inhalt von Zeile {a} in den Akkumulator holen.' },
  6: { m: 'SPE', d: 'Speichern: Akkumulator in Zeile {a} schreiben.' },
  7: { m: 'SPN', d: 'Bedingter Sprung: nur wenn Akku = 0, zu Zeile {a} springen.' },
  9: { m: 'ADD', d: 'Addieren: Inhalt von Zeile {a} zum Akkumulator addieren.' },
  10: { m: 'SUB', d: 'Subtrahieren: Inhalt von Zeile {a} vom Akkumulator abziehen.' },
};
const mnemo = (v) => (OPS[v >> 4] ? `${OPS[v >> 4].m} ${pad2(v & 15)}` : '???');
hook('Die Neuerung', {
  enter() {
    const lines = [[0, 0x5c, 'p'], [1, 0x9d, 'p'], [2, 0x6e, 'p'], [3, 0x2e, 'p'], [4, 0x00, 'p'], [12, 5, 'd'], [13, 3, 'd'], [14, 8, 'd']];
    $('#memdemo').innerHTML = lines.map(([a, v, k], i) =>
      `<div class="mline" style="animation-delay:${i * 0.12}s"><span>${pad2(a)}</span><span>${bin4(v >> 4)} ${bin4(v)} &nbsp;<span style="color:${k === 'p' ? '#8fdcff' : '#ffa3c7'}">${k === 'p' ? mnemo(v) : '= ' + v}</span></span><span class="t ${k === 'p' ? 'prog' : 'dat'}">${k === 'p' ? 'Programm' : 'Daten'}</span></div>`).join('');
  },
});

/* =========================================================
   4) KAPITEL 2
   ========================================================= */
(function timeline() {
  const T = [
    { y: '1805', i: '🧵', n: 'Jacquard-Webstuhl', c: '#ffd84d', s: 0, t: 'Lochkarten steuern das Webmuster. Programmierbar – aber das „Programm“ ist fest auf den Karten: keine Sprünge, keine Schleifen.' },
    { y: '1941', i: '⚙️', n: 'Zuse Z3', c: '#ff9f4a', s: 0, t: 'Konrad Zuse baut in Berlin den ersten funktionsfähigen, frei programmierbaren Digitalrechner. Das Programm liest er von einem gelochten Filmstreifen – nicht aus dem Speicher.' },
    { y: '1945', i: '🔌', n: 'ENIAC', c: '#ff6fa5', s: 0, t: 'Riesiger elektronischer Rechner in den USA (fertig Ende 1945, vorgestellt 1946). Er rechnet schnell – aber für jedes neue Programm müssen Kabel und Schalter umgesteckt werden.' },
    { y: '1945', i: '📄', n: 'First Draft (EDVAC)', c: '#9b7bff', s: 2, t: 'John von Neumann beschreibt im „First Draft of a Report on the EDVAC“ einen Rechner, der sein Programm im selben Speicher ablegt wie die Daten. Viele Ideen stammen auch aus dem ENIAC-Team (u. a. J. Presper Eckert und John Mauchly).' },
    { y: '1948', i: '👶', n: 'Manchester „Baby“', c: '#4fc3ff', s: 1, t: 'Am 21. Juni 1948 läuft in Manchester das erste Programm, das aus dem elektronischen Speicher eines Rechners ausgeführt wird. Der Beweis: Die Idee funktioniert!' },
    { y: '1949', i: '🎓', n: 'EDSAC', c: '#5fe3a1', s: 1, t: 'Der EDSAC in Cambridge (Maurice Wilkes) ist einer der ersten speicherprogrammierten Rechner im echten Einsatz – Forschende lösen damit wissenschaftliche Aufgaben.' },
    { y: '1981', i: '🖥️', n: 'IBM PC', c: '#ffd84d', s: 1, t: 'Computer erobern Büros und Kinderzimmer. Drinnen: ein Mikroprozessor, der Befehle und Daten aus demselben Arbeitsspeicher holt – ganz nach Von Neumann.' },
    { y: 'heute', i: '📱', n: 'Smartphone & Co.', c: '#ff6fa5', s: 1, t: 'Milliarden Geräte – Laptop, Handy, Konsole – arbeiten im Kern nach demselben Prinzip. Ergänzt um Caches, mehrere Kerne und Pipelining.' },
  ];
  const tl = $('#tl');
  T.forEach((e, i) => {
    const b = document.createElement('button');
    b.className = 'st';
    b.style.left = 4 + (i * 92) / (T.length - 1) + '%';
    b.innerHTML = `<span class="yr">${e.y}</span><span class="dot">${e.i}</span><span class="nm">${e.n}</span>`;
    b.onclick = () => show(i);
    tl.appendChild(b);
  });
  function show(i) {
    $$('.st', tl).forEach((b, k) => b.classList.toggle('on', k === i));
    const e = T[i];
    const tag = e.s === 1 ? '<span class="tag yes">✔ Programm im Speicher</span>' : e.s === 2 ? '<span class="tag yes" style="background:#e5dcff;color:#5b3fc0">💡 Die Idee: Programm in den Speicher!</span>' : '<span class="tag no">✖ Programm NICHT im Speicher</span>';
    $('#tlcard').innerHTML = `<div class="icon" style="background:${e.c}">${e.i}</div><div><span class="year">${e.y}</span><h3>${e.n}</h3><p>${e.t}</p>${tag}</div>`;
  }
  show(0);
  let idx = 0;
  hook('Zeitstrahl', {
    enter() { idx = 0; show(0); },
    next() { if (idx < T.length - 1) { show(++idx); return true; } return false; },
  });
  $$('.st', tl).forEach((b, k) => b.addEventListener('click', () => (idx = k)));
})();

(function importance() {
  $$('#imp .card').forEach((c) => (c.onclick = () => c.classList.toggle('open')));
  const D = [
    ['💻', 'Laptop', 'vn', 'Programme & Daten im gemeinsamen Arbeitsspeicher → Von Neumann ✔'],
    ['📱', 'Smartphone', 'vn', 'Apps werden in den Arbeitsspeicher geladen und ausgeführt → Von Neumann ✔'],
    ['🎮', 'Spielkonsole', 'vn', 'Spiel wird von Disk/SSD in den Speicher geladen → Von Neumann ✔'],
    ['🫧', 'Waschmaschine', 'hv', 'Kleiner Mikrocontroller – oft Harvard-Architektur: Programm & Daten getrennt gespeichert'],
  ];
  $('#devices').innerHTML = D.map(([i, n, k, t]) => `<button class="dev"><div class="in"><div class="f"><span>${i}</span>${n}</div><div class="b ${k}">${t}</div></div></button>`).join('');
  $$('#devices .dev').forEach((d) => (d.onclick = () => d.classList.toggle('flip')));
  hook('Bedeutung', {
    next() {
      const closed = $$('#imp .card:not(.open)');
      if (closed.length) { closed[0].classList.add('open'); return true; }
      const unf = $$('#devices .dev:not(.flip)');
      if (unf.length) { unf.forEach((d, i) => setTimeout(() => d.classList.add('flip'), i * 150)); return true; }
      return false;
    },
  });
})();

// 2.3 Flaschenhals-Animation (Canvas)
(function bottleneck() {
  const cv = $('#neckCv'), ctx = cv.getContext('2d');
  let W = 0, H = 0, running = false, last = 0;
  let cache = false, harvard = false, tempo = 2, wait = 0;
  const lanes = [{ q: [], tr: null }, { q: [], tr: null }];
  let pending = 0, demandAcc = 0, kindToggle = 0, sparks = [], consumed = 0;
  const names = ['langsam', 'normal', 'schnell', 'sehr schnell', 'TURBO'];
  $('#cpuSpd').oninput = (e) => { tempo = +e.target.value; $('#cpuV').textContent = names[tempo - 1]; };
  $('#tCache').onclick = (e) => { cache = !cache; e.target.textContent = '🧠 Cache: ' + (cache ? 'AN' : 'AUS'); };
  $('#tHarv').onclick = (e) => { harvard = !harvard; e.target.textContent = '🛣️ Harvard: ' + (harvard ? 'AN' : 'AUS'); lanes.forEach((l) => { l.q = []; l.tr = null; }); pending = 0; };
  function size() {
    W = cv.clientWidth * 2; H = cv.clientHeight * 2;
    if (W && H) { cv.width = W; cv.height = H; }
  }
  function rr(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = 5; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function clay(x, y, w, h, r, c1, c2, sh) {
    rr(x, y + 14, w, h, r, sh);
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
    rr(x, y, w, h, r, g);
  }
  function txt(t, x, y, size, col = '#2a2140', w = 700) {
    ctx.font = `${w} ${size}px Fredoka, sans-serif`; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(t, x, y);
  }
  function ball(x, y, kind) {
    const g = ctx.createRadialGradient(x - 10, y - 10, 3, x, y, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, kind ? '#ffa3c7' : '#8fdcff'); g.addColorStop(1, kind ? '#e0457f' : '#2f9fe0');
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fillStyle = g; ctx.fill();
  }
  function laneY(i) { return harvard ? (i === 0 ? H * 0.32 : H * 0.68) : H * 0.5; }
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.25, (t - (last || t)) / 1000); last = t;
    if (!W) size();
    // Nachfrage der CPU
    const rate = tempo * 0.6;
    if (pending < 6) demandAcc += rate * dt;
    while (demandAcc >= 1) {
      demandAcc -= 1;
      const kind = (kindToggle++) % 2; // 0 Befehl, 1 Daten
      if (cache && Math.random() < 0.65) { sparks.push({ k: kind, life: 0.5 }); consumed++; continue; }
      const lane = harvard ? lanes[kind] : lanes[0];
      lane.q.push(kind); pending++;
    }
    // Bus: immer nur ein Paket pro Leitung unterwegs
    const busTime = 1.1;
    lanes.forEach((l) => {
      if (!l.tr && l.q.length) l.tr = { k: l.q.shift(), p: 0 };
      if (l.tr) { l.tr.p += dt / busTime; if (l.tr.p >= 1) { l.tr = null; pending--; consumed++; } }
    });
    const waiting = pending > 0 ? 1 : 0;
    wait += (waiting * Math.min(1, pending / 2.5) - wait) * dt * 1.5;
    $('#waitM').style.width = Math.round(wait * 100) + '%';
    sparks.forEach((s) => (s.life -= dt)); sparks = sparks.filter((s) => s.life > 0);

    // Zeichnen
    ctx.clearRect(0, 0, W, H);
    const cpuX = W * 0.05, cpuW = W * 0.27, memX = W * 0.68, memW = W * 0.27, top = H * 0.14, hh = H * 0.72;
    // Busse
    const ys = harvard ? [laneY(0), laneY(1)] : [laneY(0)];
    ys.forEach((y, i) => {
      const bx = cpuX + cpuW, bw = memX - bx;
      rr(bx, y - 40, bw, 80, 40, 'rgba(0,0,0,.35)');
      rr(bx, y - 34, bw, 68, 34, i === 0 && harvard ? 'rgba(79,195,255,.25)' : harvard ? 'rgba(255,111,165,.25)' : 'rgba(255,255,255,.12)');
      // Flaschenhals-Verengung
      if (!harvard) { ctx.fillStyle = 'rgba(255,216,77,.9)'; txt('BUS (nur 1 Spur!)', bx + bw / 2, y - 56, 32, '#ffd84d'); }
    });
    if (harvard) { txt('Befehls-Bus', (cpuX + cpuW + memX) / 2, laneY(0) - 40, 28, '#8fdcff'); txt('Daten-Bus', (cpuX + cpuW + memX) / 2, laneY(1) + 66, 28, '#ffa3c7'); }
    // CPU
    clay(cpuX, top, cpuW, hh, 46, '#c7b5ff', '#7d5cf0', '#4b2fb0');
    txt('CPU', cpuX + cpuW / 2, top + 80, 56, '#fff');
    txt(wait > 0.45 ? 'wartet … 😴' : 'rechnet ⚡', cpuX + cpuW / 2, top + 140, 36, '#fff', 600);
    if (cache) { clay(cpuX + 40, top + hh - 210, cpuW - 80, 150, 26, '#fff7b0', '#ffd84d', '#c99a12'); txt('Cache', cpuX + cpuW / 2, top + hh - 120, 36); }
    sparks.forEach((s) => { ctx.globalAlpha = s.life * 2; ball(cpuX + cpuW / 2 + (s.k ? 40 : -40), top + hh - 240 - (0.5 - s.life) * 120, s.k); ctx.globalAlpha = 1; });
    // Speicher
    if (harvard) {
      clay(memX, top, memW, hh * 0.45, 40, '#c3ecff', '#4fc3ff', '#1f8ac4'); txt('Befehls-', memX + memW / 2, top + 90, 38); txt('speicher', memX + memW / 2, top + 135, 38);
      clay(memX, top + hh * 0.55, memW, hh * 0.45, 40, '#ffd3e5', '#ff6fa5', '#c23c75'); txt('Daten-', memX + memW / 2, top + hh * 0.55 + 90, 38); txt('speicher', memX + memW / 2, top + hh * 0.55 + 135, 38);
    } else {
      clay(memX, top, memW, hh, 46, '#c3ecff', '#4fc3ff', '#1f8ac4');
      txt('Speicher', memX + memW / 2, top + 80, 50, '#fff');
      txt('Befehle + Daten', memX + memW / 2, top + 130, 30, '#fff', 600);
    }
    // Warteschlangen + Pakete
    lanes.slice(0, harvard ? 2 : 1).forEach((l, i) => {
      const y = laneY(i);
      l.q.forEach((k, j) => ball(memX + memW / 2 - 76 + (j % 3) * 76, (harvard ? (i === 0 ? top + 200 : top + hh * 0.55 + 200) : top + 210) + Math.floor(j / 3) * 76, k));
      if (l.tr) { const x0 = memX - 24, x1 = cpuX + cpuW + 24; ball(x0 + (x1 - x0) * l.tr.p, y, l.tr.k); }
    });
    requestAnimationFrame(frame);
  }
  hook('Flaschenhals', {
    enter() { size(); running = true; last = 0; requestAnimationFrame(frame); },
    leave() { running = false; },
  });
})();

/* =========================================================
   5) KAPITEL 3
   ========================================================= */
// 3.1 Aufbau
(function arch() {
  const s = $('#archSvg');
  const defs = svg('defs', {}, s);
  const mk = svg('marker', { id: 'ad', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
  svg('path', { d: 'M0 0L10 5L0 10z', fill: '#e8f4ff' }, mk);
  const mk2 = svg('marker', { id: 'ac', viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: 'auto-start-reverse' }, defs);
  svg('path', { d: 'M0 0L10 5L0 10z', fill: '#ffd84d' }, mk2);
  const F = {
    in: ['data', 'M2 62 H28'], out: ['data', 'M690 62 H716'],
    d1: ['data', 'M190 62 H248'], d2: ['data', 'M470 62 H528'],
    d3: ['data', 'M345 94 V178'], d4: ['data', 'M375 180 V96'],
    d5: ['data', 'M400 244 V368'], d6: ['data', 'M455 94 V368'],
    c1: ['ctrl', 'M110 370 V98'], c2: ['ctrl', 'M270 370 V98'], c3: ['ctrl', 'M320 370 V248'], c4: ['ctrl', 'M610 370 V98'],
  };
  const P = {};
  for (const k in F) {
    const [type, d] = F[k];
    if (type === 'ctrl') {
      P[k] = svg('path', { d, class: 'flow ctrl', 'marker-end': 'url(#ac)' }, s);
      svg('path', { d, class: 'flow ctrl2' }, s);
    } else P[k] = svg('path', { d, class: 'flow data', 'marker-end': 'url(#ad)' }, s);
  }
  const B = {
    e: { x: 30, y: 30, w: 160, h: 64, f: '#5fe3a1', t: 'Eingabewerk' },
    s: { x: 250, y: 30, w: 220, h: 64, f: '#8fdcff', t: 'Speicherwerk' },
    a: { x: 530, y: 30, w: 160, h: 64, f: '#5fe3a1', t: 'Ausgabewerk' },
    r: { x: 300, y: 180, w: 120, h: 64, f: '#ffd84d', t: 'Rechenwerk' },
    st: { x: 30, y: 370, w: 660, h: 64, f: '#ff8fbf', t: 'Steuerwerk' },
  };
  const INFO = {
    e: ['Eingabewerk', '⌨️', 'Ein- und Ausgabewerke verbinden den Computerkern (Von-Neumann-Rechner) mit der Umwelt, sodass Eingaben und Ausgaben (u. a. vom und zum Benutzer) möglich sind. Über das Eingabewerk kommen <b>Programm und Daten</b> in den Speicher.'],
    a: ['Ausgabewerk', '🖨️', 'Ein- und Ausgabewerke verbinden den Computerkern mit der Umwelt. Über das Ausgabewerk gelangen Ergebnisse z. B. auf den Bildschirm oder Drucker.'],
    s: ['Speicherwerk', '💾', 'Im Speicherwerk werden <b>Daten und Programme</b> in durchnummerierten Zeilen als Bitfolge gespeichert. Jede Zeile hat einen Befehls- und einen Adressteil. Daten können an Rechen- <i>und</i> Steuerwerk gesendet werden.'],
    r: ['Rechenwerk', '🧮', 'Das Rechenwerk führt <b>arithmetische Berechnungen und logische Operationen</b> auf Bitebene durch.'],
    st: ['Steuerwerk', '🎛️', 'Das Steuerwerk <b>koordiniert die Aktionen</b> unter Berücksichtigung der zeitlichen Abläufe. Es schickt Steuersignale (doppelte Linien) an alle anderen Werke.'],
  };
  const G = {};
  for (const k in B) {
    const b = B[k];
    const g = svg('g', { class: 'blk', 'data-k': k }, s);
    svg('rect', { x: b.x, y: b.y + 7, width: b.w, height: b.h, rx: 18, fill: 'rgba(0,0,0,.35)' }, g);
    svg('rect', { class: 'main', x: b.x, y: b.y, width: b.w, height: b.h, rx: 18, fill: b.f }, g);
    svg('rect', { x: b.x + 10, y: b.y + 6, width: b.w - 20, height: 12, rx: 6, fill: 'rgba(255,255,255,.45)' }, g);
    const t = svg('text', { x: b.x + b.w / 2, y: b.y + b.h / 2 + 8, 'text-anchor': 'middle' }, g);
    t.textContent = b.t;
    g.addEventListener('click', () => info(k));
    G[k] = g;
  }
  const dotLayer = svg('g', {}, s);
  const box = $('#archInfo');
  function base() {
    $$('.blk', s).forEach((g) => g.classList.remove('on'));
    box.innerHTML = `<h3>EVA-Prinzip</h3><p>Die Datenverarbeitung läuft nach dem klassischen <b>EVA-Prinzip</b>:</p>
      <div class="eva"><b style="background:#5fe3a1">Eingabe</b><b style="background:#ffd84d">Verarbeitung</b><b style="background:#8fdcff">Ausgabe</b></div>
      <p id="evaTxt" style="min-height:96px">Klickt auf ein Werk – oder spielt den Datenfluss ab.</p>
      <button class="b3 p" id="evaBtn" style="margin-top:8px">▶ Datenfluss abspielen</button>`;
    $('#evaBtn').onclick = play;
  }
  function info(k) {
    const [h, i, t] = INFO[k];
    $$('.blk', s).forEach((g) => g.classList.toggle('on', g.dataset.k === k));
    box.innerHTML = `<div class="icon" style="background:${B[k].f};margin-bottom:12px">${i}</div><h3>${h}</h3><p>${t}</p><button class="b3 w sm" style="margin-top:16px" id="infoBack">← EVA-Prinzip</button>`;
    $('#infoBack').onclick = base;
  }
  function travel(path, color, dur = 900) {
    return new Promise((res) => {
      const L = path.getTotalLength();
      const c = svg('circle', { r: 11, fill: color, stroke: '#fff', 'stroke-width': 3 }, dotLayer);
      c.style.filter = `drop-shadow(0 0 8px ${color})`;
      path.classList.add('act');
      const t0 = performance.now();
      (function f(t) {
        const p = Math.min(1, (t - t0) / dur), pt = path.getPointAtLength(L * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
        c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
        if (p < 1) requestAnimationFrame(f); else { c.remove(); path.classList.remove('act'); res(); }
      })(t0);
    });
  }
  let playing = false;
  async function play() {
    if (playing) return; playing = true;
    const evas = $$('.eva b', box), say = (t) => ($('#evaTxt').innerHTML = t), ev = (i) => evas.forEach((b, k) => b.classList.toggle('on', k === i));
    const hi = (k) => $$('.blk', s).forEach((g) => g.classList.toggle('on', g.dataset.k === k));
    ev(0); hi('e'); say('<b>1. Eingabe:</b> Das Steuerwerk aktiviert das Eingabewerk. <b>Programm und Daten</b> wandern in das gleiche Speicherwerk.');
    await travel(P.c1, '#ffd84d', 700); await Promise.all([travel(P.in, '#5fe3a1', 600)]); await Promise.all([travel(P.d1, '#4fc3ff'), sleep(250).then(() => travel(P.d1, '#ff6fa5'))]);
    ev(1); hi('st'); say('<b>2. Befehl holen:</b> Das Steuerwerk holt den nächsten Befehl aus dem Speicherwerk.');
    await travel(P.d6, '#4fc3ff', 1000);
    hi('r'); say('<b>3. Steuern:</b> Das Steuerwerk schickt Steuersignale an Speicher und Rechenwerk.');
    await Promise.all([travel(P.c2, '#ffd84d', 900), travel(P.c3, '#ffd84d', 800)]);
    say('<b>4. Rechnen:</b> Das Rechenwerk holt Daten aus dem Speicher und rechnet.');
    await travel(P.d3, '#ff6fa5', 800);
    say('<b>5. Ergebnis:</b> Das Ergebnis geht zurück in den Speicher (und eine Rückmeldung ans Steuerwerk).');
    await Promise.all([travel(P.d4, '#5fe3a1', 800), travel(P.d5, '#5fe3a1', 900)]);
    ev(2); hi('a'); say('<b>6. Ausgabe:</b> Das Steuerwerk aktiviert das Ausgabewerk – das Ergebnis erscheint beim Benutzer. 🎉');
    await travel(P.c4, '#ffd84d', 800); await travel(P.d2, '#5fe3a1', 700); await travel(P.out, '#5fe3a1', 500);
    playing = false;
  }
  base();
  hook('Aufbau', { enter: base });
})();

// 3.2 Befehlswort
(function word() {
  const bits = [0, 1, 0, 1, 1, 1, 0, 0];
  const mk = (cont, from, cls) => {
    for (let i = from; i < from + 4; i++) {
      const b = document.createElement('button');
      b.className = 'bitbtn ' + cls;
      b.onclick = () => { bits[i] ^= 1; upd(); };
      cont.appendChild(b);
    }
  };
  mk($('#bsB'), 0, 'bt'); mk($('#bsA'), 4, 'ad');
  function val() { return bits.reduce((a, b) => a * 2 + b, 0); }
  function upd() {
    const btns = [...$$('#bsB .bitbtn'), ...$$('#bsA .bitbtn')];
    btns.forEach((b, i) => { b.textContent = bits[i]; b.classList.toggle('one', !!bits[i]); });
    const v = val(), op = OPS[v >> 4];
    $('#wMn').textContent = op ? `${op.m} ${pad2(v & 15)}` : `??? ${pad2(v & 15)}`;
    $('#wMean').innerHTML = (op ? op.d.replace('{a}', '<b>' + pad2(v & 15) + '</b>') : 'Diesen Befehlsteil kennt unser Rechner nicht.') +
      ` <span style="opacity:.6">(als Zahl gelesen: ${v})</span>`;
  }
  const ot = $('#optable');
  Object.entries(OPS).forEach(([k, o]) => {
    const r = document.createElement('div');
    r.className = 'r';
    r.innerHTML = `<span class="b">${bin4(+k)}</span><span class="m">${o.m}</span><span>${o.d.replace('{a}', 'a').replace(/\s*\(.*\)/, '')}</span>`;
    r.onclick = () => { const kk = +k; for (let i = 0; i < 4; i++) bits[i] = (kk >> (3 - i)) & 1; upd(); };
    ot.appendChild(r);
  });
  upd();
})();

// 3.3 Steuerwerk & Rechenwerk – Teile erklären
(function parts() {
  const T = {
    sw: ['Speicherwerk', 'Von hier kommt der nächste Befehl – nämlich die Zeile, auf die der Befehlszähler zeigt.'],
    br: ['Befehlsregister', 'Hält den gerade geholten Befehl. Es ist aufgeteilt in den <b>Befehlsteil</b> (WAS soll passieren?) und den <b>Adressteil</b> (welche Speicherzeile?).'],
    bz: ['Befehlszähler', 'Merkt sich, welche Zeile als Nächstes dran ist. Normalerweise wird er <b>um 1 erhöht</b> – bei einem Sprung auf die gelesene <b>Sprungadresse</b> gesetzt.'],
    dec: ['Decodierer', 'Übersetzt den Befehlsteil: Der Befehl wird anhand der vorgegebenen Verarbeitungsmechanismen <b>entschlüsselt</b> – z. B. heißt 0101 „LAD“.'],
    mi: ['Mikroinstruktionen', 'Die winzigen Einzelschritte, mit denen der Prozessor den Befehl <b>auf Maschinenebene</b> abarbeitet.'],
    rw: ['→ Rechenwerk', 'Soll „gerechnet“ werden, gelangen die decodierten Befehle an das Rechenwerk.'],
    ea: ['→ Ein- & Ausgabe', 'Bei Ein- und Ausgabebefehlen steuert das Steuerwerk die Ein- & Ausgabewerke.'],
    akk: ['Akkumulator', 'Das <b>einzige Speicherregister</b> im Rechenwerk (ressourcenschonend!). Er enthält den zuvor geladenen Wert – und danach das Ergebnis.'],
    sw2: ['Speicherwerk (zweiter Wert)', 'Rechenbefehle brauchen meist zwei Werte. Nur einer wird jeweils <b>aktuell aus dem Speicherwerk</b> geladen.'],
    alu: ['Rechenlogik', 'Führt mit beiden Werten <b>arithmetische</b> (+, −) oder <b>logische</b> Operationen durch.'],
    sw3: ['→ Speicherwerk', 'Das Ergebnis kann über den Akkumulator ans Speicherwerk weitergegeben werden …'],
    stw: ['→ Steuerwerk', '… oder ans Steuerwerk – z. B. für bedingte Sprünge („Ist das Ergebnis 0?“).'],
  };
  const box = $('#partInfo');
  function base() {
    $$('.part').forEach((p) => p.classList.remove('on'));
    box.innerHTML = `<h3>So arbeitet's zusammen</h3><p style="font-size:16px">Die Befehle werden ab der ersten Zeile <b>einer nach dem anderen</b> ins Steuerwerk geholt, decodiert und ausgeführt.</p>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:12px;font-weight:600;font-size:15px">
      <span style="background:#8fdcff;padding:5px 10px;border-radius:10px">1. Befehl holen</span><span style="background:#ffd84d;padding:5px 10px;border-radius:10px">2. Befehlszähler +1</span>
      <span style="background:#c7b5ff;padding:5px 10px;border-radius:10px">3. Decodieren</span><span style="background:#ff8fbf;padding:5px 10px;border-radius:10px">4. Ausführen</span></div>
      <p style="font-size:14px;opacity:.7;margin-top:12px">Tippt auf die Bauteile links! Live ansehen: nächste Folie → Simulator.</p>`;
  }
  $$('.part').forEach((p) => p.addEventListener('click', () => {
    const [h, t] = T[p.dataset.p];
    $$('.part').forEach((q) => q.classList.toggle('on', q === p));
    box.innerHTML = `<h3>${h}</h3><p style="font-size:17px">${t}</p><button class="b3 w sm" style="margin-top:16px" id="pBack">← Überblick</button>`;
    $('#pBack').onclick = base;
  }));
  base();
  hook('Steuer- & Rechenwerk', { enter: base });
})();

/* =========================================================
   6) SIMULATOR
   ========================================================= */
(function simulator() {
  const sim = $('#sim');
  const PROGS = [
    { n: 'Addition: 5 + 3', mem: { 0: 0x5c, 1: 0x9d, 2: 0x6e, 3: 0x2e, 4: 0x00, 12: 5, 13: 3, 14: 0 }, data: [12, 13, 14] },
    { n: 'Countdown (Schleife + Sprung)', mem: { 0: 0x5c, 1: 0xad, 2: 0x6c, 3: 0x2c, 4: 0x76, 5: 0x41, 6: 0x00, 12: 3, 13: 1 }, data: [12, 13] },
    { n: 'Eingabe verdoppeln', mem: { 0: 0x1c, 1: 0x5c, 2: 0x9c, 3: 0x6d, 4: 0x2d, 5: 0x00, 12: 0, 13: 0 }, data: [12, 13] },
    { n: 'Leer – selbst programmieren', mem: {}, data: [12, 13, 14, 15] },
  ];
  $('#prog').innerHTML = PROGS.map((p, i) => `<option value="${i}">📂 ${p.n}</option>`).join('');
  let mem, kinds, bz, br, akk, zw, phase, halted, takt, insAddr, running = false, busy = false, proto = [];

  function load(i) {
    const p = PROGS[i];
    mem = Array(16).fill(0); kinds = Array(16).fill('c');
    for (const k in p.mem) mem[k] = p.mem[k];
    p.data.forEach((a) => (kinds[a] = 'd'));
    reset();
  }
  function reset() {
    running = false; bz = 0; br = null; akk = 0; zw = null; phase = 'fetch'; halted = false; takt = 0; proto = [];
    $('#ioOut').innerHTML = ''; $('#rDec').textContent = '–'; $('#rMi').textContent = '–'; $('#rOp').textContent = '';
    $('#bRun').textContent = '▶ Auto';
    say('Bereit! Drückt <b>⏭ Schritt</b> und schaut genau hin, was im Rechner passiert. Mit <b>▶ Auto</b> läuft alles von allein.', null);
    render();
  }
  function render() {
    $('#mrows').innerHTML = mem.map((v, a) => {
      const isD = kinds[a] === 'd';
      const mn = isD ? `<i>Zahl</i> ${v}` : mnemo(v) === '???' ? '<i>???</i>' : mnemo(v);
      return `<div class="mrow ${a === bz && !halted ? 'pc' : ''}" data-a="${a}"><span class="ad">${pad2(a)}</span><span class="bt">${bin4(v >> 4)}</span><span class="as">${bin4(v)}</span><span class="mn">${mn}</span></div>`;
    }).join('');
    $$('.mrow').forEach((r) => (r.onclick = () => edit(+r.dataset.a)));
    $('#rBZ').textContent = pad2(bz);
    $('#rBT').innerHTML = `<span class="p1">${br == null ? '––––' : bin4(br >> 4)}</span>`;
    $('#rAT').innerHTML = `<span class="p2">${br == null ? '––––' : bin4(br)}</span>`;
    $('#rAK').textContent = akk;
    $('#rZW').textContent = zw == null ? '–' : zw;
    $$('#phases b').forEach((b) => {
      const on = b.dataset.ph === phase && !halted;
      b.classList.toggle('on', on);
      b.style.background = on ? { fetch: '#8fdcff', inc: '#ffd84d', dec: '#c7b5ff', exe: '#ff8fbf' }[phase] : '';
    });
    $('#bStep').disabled = halted;
    $('#protoBody').innerHTML = proto.map((p) => `<tr><td>${p.t}</td><td class="m">${p.bz}</td><td class="m">${p.bin}</td><td class="m"><b>${p.mn}</b></td><td class="m">${p.akk}</td><td>${p.txt}</td></tr>`).join('') || '<tr><td colspan="6" style="opacity:.6">Noch keine Befehle ausgeführt.</td></tr>';
  }
  const PH = { fetch: ['1 · HOLEN', '#2f9fe0'], inc: ['2 · BEFEHLSZÄHLER +1', '#c99a12'], dec: ['3 · DECODIEREN', '#6e4ee6'], exe: ['4 · AUSFÜHREN', '#e0457f'], end: ['FERTIG', '#249a62'] };
  function say(html, ph) {
    $('#simTxt').innerHTML = (ph ? `<span class="ph" style="background:${PH[ph][1]}">${PH[ph][0]}</span><br>` : '') + html;
    talk($('#simChip'), 1500);
  }
  // Position eines Elements relativ zum Simulator (unabhängig vom 3D-Kippen)
  function rel(el) {
    let x = 0, y = 0, e = el;
    while (e && e !== sim) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
  }
  const spd = () => [1.8, 1.25, 0.85, 0.5, 0.28][$('#speed').value - 1];
  function fly(from, to, label, cls = '') {
    const a = rel(from), b = rel(to);
    const p = document.createElement('div');
    p.className = 'pk ' + cls + (String(label).length > 3 ? ' wide' : '');
    p.textContent = label;
    sim.appendChild(p);
    const anim = p.animate([
      { transform: `translate(${a.x}px,${a.y}px) scale(.4)` },
      { transform: `translate(${a.x}px,${a.y}px) scale(1)`, offset: 0.12 },
      { transform: `translate(${b.x}px,${b.y}px) scale(1)`, offset: 0.88 },
      { transform: `translate(${b.x}px,${b.y}px) scale(.4)` },
    ], { duration: 900 * spd(), easing: 'ease-in-out' });
    return anim.finished.then(() => p.remove());
  }
  const row = (a) => $(`.mrow[data-a="${a}"]`);
  function hot(id, on = true) { $(id).classList.toggle('hot', on); }
  async function pulse(id) { hot(id); await sleep(500 * spd()); hot(id, false); }
  function flashRow(a) { const r = row(a); if (r) { r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); } }

  async function step() {
    if (busy || halted) return;
    busy = true;
    try {
      if (phase === 'fetch') {
        render();
        insAddr = bz;
        row(bz)?.classList.add('acc');
        say(`Der <b>Befehlszähler</b> zeigt auf Zeile <b>${pad2(bz)}</b>. Ihr Inhalt wird aus dem <b>Speicherwerk</b> ins <b>Befehlsregister</b> geholt.`, 'fetch');
        await pulse('#rBZ');
        await fly(row(bz), $('#rBT').parentElement, bin4(mem[bz] >> 4) + ' ' + bin4(mem[bz]), 'blue');
        br = mem[bz]; render(); hot('#rBT'); hot('#rAT'); await sleep(300 * spd()); hot('#rBT', false); hot('#rAT', false); phase = 'inc';
      } else if (phase === 'inc') {
        bz = (bz + 1) % 16;
        say(`Der Befehlszähler wird <b>um 1 erhöht</b>: Er zeigt jetzt schon auf Zeile <b>${pad2(bz)}</b> – den nächsten Befehl.`, 'inc');
        render(); await pulse('#rBZ'); phase = 'dec';
      } else if (phase === 'dec') {
        const op = br >> 4, a = br & 15, o = OPS[op];
        say(`Der Befehlsteil <b>${bin4(op)}</b> wandert zum <b>Decodierer</b> …`, 'dec');
        render();
        await fly($('#rBT'), $('#rDec'), bin4(op), 'pink');
        if (!o) {
          $('#rDec').textContent = `${bin4(op)} → ???`;
          say(`Der Decodierer kennt den Befehlsteil <b>${bin4(op)}</b> nicht – der Rechner hält an. (Vielleicht ist das eine Zahl und kein Befehl?)`, 'dec');
          halted = true; render(); return;
        }
        $('#rDec').textContent = `${bin4(op)} → ${o.m}`;
        $('#rMi').innerHTML = micro(o.m, a).map((m, i) => `${i + 1}. ${m}`).join('<br>');
        say(`Der <b>Decodierer</b> übersetzt <b>${bin4(op)}</b> in den Befehl <b>${o.m}</b>. Bedeutung: ${o.d.replace('{a}', pad2(a))}`, 'dec');
        render(); await pulse('#rDec'); phase = 'exe';
      } else if (phase === 'exe') {
        render();
        await execute();
        $$('.mrow.acc').forEach((r) => r.classList.remove('acc'));
        render();
        phase = 'fetch';
      }
    } finally { busy = false; }
  }
  function micro(m, a) {
    const A = pad2(a);
    return {
      LAD: [`Adresse ${A} ans Speicherwerk`, `Inhalt von Zeile ${A} lesen`, 'Wert in den Akkumulator schreiben'],
      ADD: [`Inhalt von Zeile ${A} als „zweiten Wert“ holen`, 'Rechenlogik: Akku + zweiter Wert', 'Ergebnis in den Akkumulator'],
      SUB: [`Inhalt von Zeile ${A} als „zweiten Wert“ holen`, 'Rechenlogik: Akku − zweiter Wert', 'Ergebnis in den Akkumulator'],
      SPE: [`Adresse ${A} ans Speicherwerk`, `Akku-Inhalt in Zeile ${A} schreiben`],
      SPR: [`Adressteil ${A} in den Befehlszähler laden`],
      SPN: ['Prüfen: Ist der Akku = 0?', `Wenn ja: ${A} in den Befehlszähler`],
      EIN: ['Wert vom Eingabewerk lesen', `In Zeile ${A} schreiben`],
      AUS: [`Inhalt von Zeile ${A} lesen`, 'An das Ausgabewerk senden'],
      HLT: ['Rechner anhalten'],
    }[m];
  }
  async function execute() {
    const op = br >> 4, a = br & 15, o = OPS[op], before = { bz: pad2(insAddr), bin: bin4(br >> 4) + ' ' + bin4(br), mn: mnemo(br) };
    let txt = '';
    switch (o.m) {
      case 'LAD':
        say(`<b>LAD ${pad2(a)}</b>: Der Wert <b>${mem[a]}</b> aus Zeile ${pad2(a)} wird in den <b>Akkumulator</b> geladen.`, 'exe');
        flashRow(a); await fly(row(a), $('#rAK'), mem[a]); akk = mem[a]; render(); await pulse('#rAK');
        txt = `Akku ← Zeile ${pad2(a)} (${mem[a]})`; break;
      case 'ADD': case 'SUB': {
        const plus = o.m === 'ADD';
        say(`<b>${o.m} ${pad2(a)}</b>: Der zweite Wert <b>${mem[a]}</b> kommt aus dem Speicherwerk, der erste (<b>${akk}</b>) steht schon im Akkumulator. Die <b>Rechenlogik</b> rechnet ${akk} ${plus ? '+' : '−'} ${mem[a]}.`, 'exe');
        flashRow(a); await fly(row(a), $('#rZW'), mem[a], 'pink'); zw = mem[a]; render();
        $('#rOp').textContent = plus ? '+' : '−';
        await Promise.all([fly($('#rAK'), $('#rALU'), akk), fly($('#rZW'), $('#rALU'), zw, 'pink')]);
        $('#rALU').classList.add('hot');
        let r = plus ? akk + zw : akk - zw; let note = '';
        if (r > 255) { r -= 256; note = ' (Überlauf! Nur 8 Bit)'; }
        if (r < 0) { r += 256; note = ' (unter 0 → 8-Bit-Überlauf)'; }
        await sleep(350 * spd()); $('#rALU').classList.remove('hot');
        await fly($('#rALU'), $('#rAK'), r, '');
        txt = `Akku ← ${akk} ${plus ? '+' : '−'} ${zw} = ${r}${note}`;
        akk = r; render(); await pulse('#rAK'); break;
      }
      case 'SPE':
        say(`<b>SPE ${pad2(a)}</b>: Der Akkumulator (<b>${akk}</b>) wird in Zeile <b>${pad2(a)}</b> des Speicherwerks geschrieben.`, 'exe');
        await fly($('#rAK'), row(a), akk); mem[a] = akk; kinds[a] = 'd'; render(); flashRow(a);
        txt = `Zeile ${pad2(a)} ← Akku (${akk})`; break;
      case 'SPR':
        say(`<b>SPR ${pad2(a)}</b>: Sprung! Der Adressteil <b>${pad2(a)}</b> wird in den <b>Befehlszähler</b> geladen. Als Nächstes kommt Zeile ${pad2(a)} dran.`, 'exe');
        await fly($('#rAT'), $('#rBZ'), pad2(a), 'blue'); bz = a; render(); await pulse('#rBZ');
        txt = `Befehlszähler ← ${pad2(a)} (Sprung)`; break;
      case 'SPN':
        if (akk === 0) {
          say(`<b>SPN ${pad2(a)}</b>: Der Akku ist <b>0</b> – also wird gesprungen! Befehlszähler ← <b>${pad2(a)}</b>.`, 'exe');
          await fly($('#rAT'), $('#rBZ'), pad2(a), 'blue'); bz = a; render(); await pulse('#rBZ');
          txt = `Akku = 0 → Sprung zu ${pad2(a)}`;
        } else {
          say(`<b>SPN ${pad2(a)}</b>: Der Akku ist <b>${akk}</b>, also nicht 0 – <b>kein Sprung</b>. Es geht normal weiter.`, 'exe');
          await pulse('#rAK'); txt = `Akku ≠ 0 → kein Sprung`;
        }
        break;
      case 'EIN': {
        let v = Math.max(0, Math.min(255, parseInt($('#ioIn').value, 10) || 0));
        $('#ioIn').value = v;
        say(`<b>EIN ${pad2(a)}</b>: Der Wert <b>${v}</b> aus dem <b>Eingabewerk</b> wird in Zeile ${pad2(a)} gespeichert.`, 'exe');
        await fly($('#ioIn'), row(a), v); mem[a] = v; kinds[a] = 'd'; render(); flashRow(a);
        txt = `Zeile ${pad2(a)} ← Eingabe (${v})`; break;
      }
      case 'AUS': {
        say(`<b>AUS ${pad2(a)}</b>: Der Inhalt von Zeile ${pad2(a)} (<b>${mem[a]}</b>) wird an das <b>Ausgabewerk</b> geschickt.`, 'exe');
        flashRow(a); await fly(row(a), $('#ioOut'), mem[a]);
        const s = document.createElement('span'); s.textContent = mem[a]; $('#ioOut').appendChild(s);
        txt = `Ausgabe: ${mem[a]}`; break;
      }
      case 'HLT':
        halted = true; running = false; $('#bRun').textContent = '▶ Auto';
        say(`<b>HLT</b>: Programm beendet! 🎉 Schaut euch im <b>📋 Protokoll</b> an, was Schritt für Schritt passiert ist.`, 'end');
        txt = 'Programm endet'; break;
    }
    takt++;
    proto.push({ t: takt, ...before, akk, txt });
  }
  async function run() {
    if (running) { running = false; $('#bRun').textContent = '▶ Auto'; return; }
    running = true; $('#bRun').textContent = '⏸ Pause';
    while (running && !halted) { await step(); await sleep(450 * spd()); }
    running = false; $('#bRun').textContent = '▶ Auto';
  }
  $('#bStep').onclick = () => { if (!running) step(); };
  $('#bRun').onclick = run;
  $('#bReset').onclick = () => { const i = +$('#prog').value; load(i); };
  $('#prog').onchange = (e) => load(+e.target.value);
  $('#bProto').onclick = () => { render(); $('#ovProto').classList.add('on'); };
  $$('[data-close]').forEach((b) => (b.onclick = () => b.closest('.overlay').classList.remove('on')));

  // Zeile bearbeiten
  function edit(a) {
    if (running || busy) return;
    const ov = $('#ovEdit'), c = $('#editCard');
    let isD = kinds[a] === 'd', v = mem[a];
    function draw() {
      const opts = Object.entries(OPS).map(([k, o]) => `<option value="${k}" ${+k === v >> 4 ? 'selected' : ''}>${o.m}</option>`).join('');
      const adr = Array.from({ length: 16 }, (_, i) => `<option value="${i}" ${i === (v & 15) ? 'selected' : ''}>${pad2(i)}</option>`).join('');
      c.innerHTML = `<h3>Zeile ${pad2(a)} bearbeiten</h3>
        <div class="row"><button class="b3 sm ${isD ? 'w' : 'bl'}" id="eC">Befehl</button><button class="b3 sm ${isD ? 'p' : 'w'}" id="eD">Zahl (Daten)</button></div>
        ${isD ? `<div class="row">Zahl (0–255): <input type="number" id="eV" min="0" max="255" value="${v}" style="width:120px"></div>`
              : `<div class="row">Befehl: <select id="eO">${opts}</select> Adresse: <select id="eA">${adr}</select></div>`}
        <div class="row">Im Speicher als Bits: <span class="bin"><span style="color:#c23c75">${bin4(v >> 4)}</span> <span style="color:#1f6fa8">${bin4(v)}</span></span></div>
        <p style="font-size:14px;opacity:.7">Merke: Befehl oder Zahl – im Speicher sind es immer nur 8 Bit!</p>
        <div class="row"><button class="b3 g" id="eOk">✔ Übernehmen</button><button class="b3 w" id="eX">Abbrechen</button></div>`;
      $('#eC').onclick = () => { isD = false; if (!OPS[v >> 4]) v = 0x50 | (v & 15); draw(); };
      $('#eD').onclick = () => { isD = true; draw(); };
      if (isD) $('#eV').oninput = (e) => { v = Math.max(0, Math.min(255, parseInt(e.target.value, 10) || 0)); c.querySelector('.bin').innerHTML = `<span style="color:#c23c75">${bin4(v >> 4)}</span> <span style="color:#1f6fa8">${bin4(v)}</span>`; };
      else { $('#eO').onchange = $('#eA').onchange = () => { v = (+$('#eO').value << 4) | +$('#eA').value; draw(); }; }
      $('#eOk').onclick = () => { mem[a] = v; kinds[a] = isD ? 'd' : 'c'; ov.classList.remove('on'); render(); flashRow(a); };
      $('#eX').onclick = () => ov.classList.remove('on');
    }
    draw();
    ov.classList.add('on');
  }
  load(0);
  hook('Simulator', { leave() { running = false; } });
})();

/* =========================================================
   7) QUIZ
   ========================================================= */
(function quiz() {
  const Q = [
    ['Was war die entscheidende Neuerung des Von-Neumann-Rechners?', ['Programm und Daten liegen im gemeinsamen Speicher', 'Er war der erste Rechner mit Strom', 'Er konnte nur noch addieren', 'Er wurde mit Lochkarten programmiert'], 0, 'Statt Kabel umzustecken, wird das Programm wie Daten im Speicherwerk abgelegt.'],
    ['Wie hieß der Bericht, den John von Neumann 1945 veröffentlichte?', ['First Draft of a Report on the EDVAC', 'The Art of Computer Programming', 'Das Kapital', 'ENIAC-Handbuch'], 0, '„First Draft of a Report on the EDVAC“ – EDVAC = Electronic Discrete Variable Automatic Computer.'],
    ['Welches Werk koordiniert die Abläufe im Rechner?', ['Rechenwerk', 'Steuerwerk', 'Ausgabewerk', 'Speicherwerk'], 1, 'Das Steuerwerk koordiniert die Aktionen unter Berücksichtigung der zeitlichen Abläufe.'],
    ['Was macht der Befehlszähler normalerweise nach dem Holen eines Befehls?', ['Er wird gelöscht', 'Er zählt rückwärts', 'Er wird um 1 erhöht', 'Er speichert das Ergebnis'], 2, 'Er wird um 1 erhöht – oder bei einem Sprung auf die Sprungadresse gesetzt.'],
    ['Wie heißt das einzige Speicherregister im Rechenwerk?', ['Decodierer', 'Akkumulator', 'Befehlsregister', 'Cache'], 1, 'Der Akkumulator hält den ersten Wert und danach das Ergebnis.'],
    ['Woraus besteht eine Zeile im Speicherwerk?', ['Aus Befehlsteil und Adressteil', 'Aus Bild und Ton', 'Aus Eingabe und Ausgabe', 'Nur aus einer Zahl zwischen 0 und 9'], 0, 'Jede Zeile ist eindeutig nummeriert und in Befehlsteil und Adressteil aufgeteilt.'],
    ['Was bedeutet in unserem Rechner die Zeile 0101 1100?', ['ADD 13', 'SPR 07', 'LAD 12', 'HLT'], 2, '0101 = LAD (laden), 1100 = 12 → „Lade den Inhalt von Zeile 12 in den Akku“.'],
    ['Was macht der Decodierer?', ['Er verschlüsselt Passwörter', 'Er übersetzt den Befehlsteil in auszuführende Mikroinstruktionen', 'Er speichert Daten dauerhaft', 'Er druckt Ergebnisse aus'], 1, 'Er entschlüsselt den Befehl, damit er auf Maschinenebene abgearbeitet werden kann.'],
    ['Nach welchem Prinzip läuft die Datenverarbeitung?', ['ABC-Prinzip', 'EVA-Prinzip', 'Prinzip Zufall', 'XYZ-Prinzip'], 1, 'Eingabe → Verarbeitung → Ausgabe.'],
    ['Was ist der „Von-Neumann-Flaschenhals“?', ['Ein besonders kleiner Computer', 'Befehle und Daten teilen sich einen Bus – die CPU muss oft warten', 'Ein Fehler im Bildschirm', 'Eine Flasche Wasser im Serverraum'], 1, 'Der Begriff stammt von John Backus (1977). Abhilfe: Cache, getrennte Busse (Harvard) u. v. m.'],
  ];
  let i, score, answered, res, cur_r;
  const main = $('#qMain');
  function start() { i = 0; score = 0; res = []; show(); }
  function prog() {
    $('#qProg').innerHTML = Q.map((_, k) => `<i class="${res[k] === 1 ? 'r' : res[k] === 0 ? 'w' : k === i ? 'c' : ''}"></i>`).join('');
    $('#qScore').textContent = score + ' / ' + Q.length + ' PUNKTE';
  }
  function show() {
    answered = false;
    if (i >= Q.length) return end();
    const [q, a0, r0] = Q[i];
    // Antworten mischen, richtige Antwort mitführen
    const order = a0.map((_, k) => k).sort(() => Math.random() - 0.5);
    const a = order.map((k) => a0[k]);
    cur_r = order.indexOf(r0);
    main.innerHTML = `<div class="kap">FRAGE ${i + 1} VON ${Q.length}</div><div class="qq">${q}</div>
      <div class="qa">${a.map((t, k) => `<button class="b3 ${['', 'p', 'bl', 'pu'][k]}" data-k="${k}">${'ABCD'[k]}) ${t}</button>`).join('')}</div>
      <div class="qexp" id="qExp"></div><div><button class="b3 g" id="qNext" style="visibility:hidden">Weiter ▶</button></div>`;
    $$('.qa .b3', main).forEach((b) => (b.onclick = () => answer(+b.dataset.k, b)));
    $('#qNext').onclick = () => { i++; show(); };
    prog();
  }
  function answer(k, b) {
    if (answered) return; answered = true;
    const exp = Q[i][3], r = cur_r;
    const btns = $$('.qa .b3', main);
    btns[r].classList.add('right');
    if (k === r) { score++; res[i] = 1; burst(40); $('#qExp').innerHTML = '✅ <b>Richtig!</b> ' + exp; }
    else { b.classList.add('wrong'); res[i] = 0; $('#qExp').innerHTML = '❌ <b>Leider falsch.</b> ' + exp; }
    btns.forEach((x) => (x.disabled = x !== btns[r] && x !== b));
    $('#qNext').style.visibility = 'visible';
    talk($('#quizChip'));
    prog();
  }
  function end() {
    prog();
    const msg = score === Q.length ? 'Perfekt! Ihr seid echte Von-Neumann-Profis! 🏆' : score >= 7 ? 'Stark! Fast alles gewusst. 🎉' : score >= 4 ? 'Gut gemacht – ein paar Sachen nochmal anschauen! 👍' : 'Kein Problem – schaut euch Kapitel 3 nochmal an! 💪';
    main.innerHTML = `<div class="qend"><div class="big">${score} / ${Q.length}</div><div class="qq" style="min-height:0">${msg}</div>
      <div style="display:flex;gap:12px"><button class="b3 p" id="qAgain">↺ Nochmal</button><button class="b3 w" id="qMenu">⌂ Zum Menü</button></div>
      <p class="src"><b>Quellen:</b> Schulbuch S. 128–129 („Die digitale Welt 011 – Der Von-Neumann-Rechner“) · J. von Neumann: First Draft of a Report on the EDVAC (1945) · J. Backus: „Can Programming Be Liberated from the von Neumann Style?“ (1977) · Wikipedia: Von-Neumann-Architektur, Manchester Baby, EDSAC, Zuse Z3<br>Referat von Serge, Marc &amp; Johannes</p></div>`;
    $('#qAgain').onclick = start;
    $('#qMenu').onclick = () => go(0);
    burst(score * 25 + 30);
  }
  // Konfetti
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  let parts = [], anim = false;
  function burst(n) {
    const cols = ['#ff6fa5', '#4fc3ff', '#ffd84d', '#5fe3a1', '#9b7bff', '#fff'];
    for (let k = 0; k < n; k++) parts.push({ x: 600, y: 330, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 18 - 4, r: Math.random() * 7 + 4, c: cols[k % cols.length], a: Math.random() * 6, life: 1 });
    if (!anim) { anim = true; requestAnimationFrame(tick); }
  }
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => { p.vy += 0.6; p.x += p.vx; p.y += p.vy; p.a += 0.2; p.life -= 0.012;
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
    parts = parts.filter((p) => p.life > 0 && p.y < 760);
    if (parts.length) requestAnimationFrame(tick); else { anim = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  start();
  hook('Quiz', {});
})();

/* =========================================================
   START
   ========================================================= */
let startAt = 0;
try { startAt = +sessionStorage.getItem('vn-slide') || 0; } catch {}
slides[0].classList.remove('on');
cur = startAt === 0 ? 1 : 0; // erzwingt Wechsel
go(startAt);
