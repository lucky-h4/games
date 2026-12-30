// Shared bits for every game: top bar, sound, saves, pop-ups, confetti.
export const $ = (s, r = document) => r.querySelector(s);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'html') n.innerHTML = v;
    else if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n[k] = v;
    else if (v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter(k => k != null));
  return n;
}

export const store = {
  get(k, d) { try { const v = localStorage.getItem('games.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('games.' + k, JSON.stringify(v)); return true; } catch { return false; } }
};

/* ---------- sound: all synthesised, nothing to download ---------- */
let ac, master, muted = store.get('muted', false);
export function audio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return { ac, master };
}
addEventListener('pointerdown', audio, { passive: true });
addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
export function tone(f, d = .15, { type = 'sine', to, vol = .3, at = 0 } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(master); o.start(t); o.stop(t + d + .02);
}
let nbuf;
export function noise(d = .2, { f = 1200, vol = .25, to, at = 0 } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + d);
}
export const snd = {
  tap: () => tone(520, .08, { type: 'triangle', to: 700 }),
  pop: (n = 0) => tone(380 + n * 45, .11, { to: 900 + n * 60, vol: .3 }),
  drop: () => tone(240, .13, { to: 120, vol: .35 }),
  gulp: (s = 1) => tone(330 / s, .16, { to: 90 / s, vol: .35 }),
  no: () => { tone(220, .12, { type: 'triangle' }); tone(170, .18, { type: 'triangle', at: .1 }); },
  coin: () => { tone(880, .08, { type: 'triangle' }); tone(1320, .2, { type: 'triangle', at: .07 }); },
  sparkle: () => [1200, 1600, 2100].forEach((f, i) => tone(f, .16, { at: i * .05, vol: .12 })),
  whoosh: () => noise(.25, { f: 500, to: 1800, vol: .2 }),
  splash: () => noise(.6, { f: 1500, to: 300, vol: .4 }),
  bump: () => { noise(.3, { f: 200, vol: .6 }); tone(110, .3, { to: 45, vol: .5 }); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, { type: 'triangle', at: i * .11 })),
};

/* ---------- top bar ---------- */
const I = {
  home: '<path d="M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10M10 19.5V14h4v5.5"/>',
  on: '<path d="M4 9.5v5h3.5L12 18.500V5.500L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  off: '<path d="M4 9.500v5h3.500L12 18.500V5.500L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  restart: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4.500h-4.500"/>',
  undo: '<path d="M8.500 5 4.500 9l4 4M5 9h9a5 5 0 0 1 0 10h-3"/>',
  hint: '<path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.500.400.500 1 .500 3.100h6c0-2.100 0-2.700.500-3.100A6 6 0 0 0 12 3.500z"/>',
  camera: '<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.200"/>',
  grid: '<path d="M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z"/>',
  bag: '<path d="M5 8.500h14l1 11.500H4zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/>',
  map: '<path d="m3.500 6.500 5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2zM9 4.500v13M15 6.500v13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const iconBtn = (n, label, fn) => el('button', { class: 'ib', 'aria-label': label, title: label, html: icon(n), onclick: () => { snd.tap(); fn(); } });
export function bar(...mid) {
  const s = el('button', { class: 'ib', 'aria-label': 'Sound on or off', html: icon(muted ? 'off' : 'on') });
  s.onclick = () => { muted = !muted; store.set('muted', muted); audio(); if (master) master.gain.value = muted ? 0 : .5; s.innerHTML = icon(muted ? 'off' : 'on'); snd.tap(); };
  const b = el('div', { class: 'bar' }, el('a', { class: 'ib', href: '../', 'aria-label': 'All games', html: icon('home') }), ...mid, s);
  document.body.append(b); return b;
}
export const gap = () => el('span', { class: 'gap' });

export const starSvg = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.200 3 6.300 6.900.900-5 4.800 1.300 6.900L12 17.700l-6.200 3.400 1.300-6.900-5-4.800 6.900-.900z" fill="${on ? '#ffc93c' : '#e6e3da'}" stroke="${on ? '#d99a0b' : '#cfcabb'}" stroke-width="1.200" stroke-linejoin="round"/></svg>`;
/* modal({title,text,stars,body,buttons:[[label,fn,class]]}) */
export function modal({ title, text, stars, body, buttons = [] }) {
  const veil = el('div', { class: 'veil', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const card = el('div', { class: 'card' });
  if (stars !== undefined) card.append(el('div', { class: 'stars', 'aria-label': stars + ' stars', html: [1, 2, 3].map(i => starSvg(i <= stars)).join('') }));
  card.append(el('h2', {}, title)); if (text) card.append(el('p', {}, text)); if (body) card.append(body);
  const close = () => veil.remove();
  if (buttons.length) card.append(el('div', { class: 'row' }, ...buttons.map(([l, fn, c = '']) => el('button', { class: 'btn ' + c, onclick: () => { snd.tap(); close(); fn && fn(); } }, l))));
  veil.append(card); document.body.append(veil); return close;
}
let tst, tt;
export function toast(t, ms = 2000) { tst?.remove(); clearTimeout(tt); tst = el('div', { class: 'toast', role: 'status' }, t); document.body.append(tst); tt = setTimeout(() => tst.remove(), ms); }

export function confetti(n = 120) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  $('#confetti')?.remove();
  const c = el('canvas', { id: 'confetti' }); document.body.append(c);
  const w = c.width = innerWidth, h = c.height = innerHeight, x = c.getContext('2d');
  const ps = Array.from({ length: n }, () => ({ x: w / 2 + rnd(-60, 60), y: h * .45, vx: rnd(-9, 9), vy: rnd(-17, -5), r: rnd(6), s: rnd(6, 13), c: pick(['#ff5a5f', '#ffc93c', '#22a565', '#2f80ed', '#b05cff', '#ff8fc7']) }));
  let k = 0; (function f() {
    x.clearRect(0, 0, w, h);
    for (const p of ps) { p.vy += .4; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += .15; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++k < 170) requestAnimationFrame(f); else c.remove();
  })();
}
export async function savePng(canvas, name) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function loop(fn) { let l = performance.now(); (function f(t) { requestAnimationFrame(f); const dt = Math.min(.05, Math.max(0, (t - l) / 1000)); l = t; if (!document.hidden) fn(dt, t / 1000); })(l); }
// Stop iOS pinch / double-tap zoom and long-press menus while playing.
if (document.body.classList.contains('game')) { for (const e of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(e, v => v.preventDefault()); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
