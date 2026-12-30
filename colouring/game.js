import { $, el, bar, gap, iconBtn, modal, snd, rnd, confetti, store, savePng, noise } from '../shared/ui.js';
import { PAGES } from './pages.js';
const N = 800, COL = ['#ff3b4e', '#ff8a1f', '#ffd21f', '#8fd33a', '#22a565', '#25c4c4', '#4db5ff', '#2f63e0', '#7a4df0', '#c55cf5', '#ff62b6', '#ffb3cf', '#ffd9b0', '#b9783f', '#6b4326', '#9aa3b5', '#2b2f3f', '#ffffff'];
const mk = () => { const c = el('canvas'); c.width = c.height = N; return c; };
const view = el('canvas', { id: 'page', 'aria-label': 'Picture to colour in' }); view.width = view.height = N; const wrap = el('div', { id: 'wrap' }, view), vx = view.getContext('2d');
const paint = mk(), px = paint.getContext('2d', { willReadFrequently: true }), mask = mk(), kx = mask.getContext('2d'), tmp = mk(), tx = tmp.getContext('2d');
let name, ids, line, col = COL[0], mode = 'fill', undo = [], hue = 0;
function lines(pg, w = 7) { const c = mk(), x = c.getContext('2d'); x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#2b2f3f'; pg.s.forEach((s, i) => { const p = new Path2D(s); if (i) { x.globalCompositeOperation = 'destination-out'; x.fill(p); x.globalCompositeOperation = 'source-over'; x.stroke(p); } }); pg.d.forEach(s => { const p = new Path2D(s); x.stroke(p); if (/a/.test(s)) { x.fillStyle = '#2b2f3f'; x.fill(p); } }); return c; }
function open(n) {
  finish = null;  name = n; store.set('colour.last', n); const pg = PAGES[n]; line = lines(pg); ids = new Uint8Array(N * N); undo = [];
  const c = mk(), x = c.getContext('2d', { willReadFrequently: true });
  pg.s.forEach((s, i) => { x.clearRect(0, 0, N, N); x.fill(new Path2D(s)); const d = x.getImageData(0, 0, N, N).data; for (let k = 0; k < ids.length; k++) if (d[k * 4 + 3] > 127) ids[k] = i; });
  px.globalCompositeOperation = 'source-over'; px.fillStyle = '#fff'; px.fillRect(0, 0, N, N); draw(); const sv = store.get('colour.' + n); if (sv) { const im = new Image(); im.onload = () => { if (name === n) { px.drawImage(im, 0, 0); draw(); } }; im.src = sv; }
}
function draw() { vx.drawImage(paint, 0, 0); vx.drawImage(line, 0, 0); }
function setMask(id) { const im = kx.createImageData(N, N); for (let k = 0; k < ids.length; k++) if (ids[k] === id) im.data[k * 4 + 3] = 255; kx.putImageData(im, 0, 0); }
function snap() { const c = mk(); c.getContext('2d').drawImage(paint, 0, 0); undo.push(c); if (undo.length > 12) undo.shift(); }
let sv; const save = () => { clearTimeout(sv); const n = name; sv = setTimeout(() => { if (n === name) store.set('colour.' + n, paint.toDataURL('image/webp', .9)); }, 700); };
function flush() { finish?.(); clearTimeout(sv); if (undo.length) store.set('colour.' + name, paint.toDataURL('image/webp', .9)); }
function stamp(fn) { tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, N, N); fn(tx); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, 0, 0); px.drawImage(tmp, 0, 0); draw(); }
const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; };
let on = null, last, finish = null;
view.addEventListener('pointerdown', e => {
  if (on !== null) return; finish?.(); const [x, y] = last = at(e), id = ids[Math.min(N - 1, y | 0) * N + Math.min(N - 1, Math.max(0, x | 0))]; snap(); setMask(id);
  if (mode === 'fill') { snd.pop(id % 9); const c = col, t0 = performance.now(), full = R => stamp(t => { t.fillStyle = c; t.beginPath(); t.arc(x, y, R, 0, 7); t.fill(); });
    finish = () => { finish = null; full(1200); save(); }; const me = finish; (function grow() { if (finish !== me) return; const k = (performance.now() - t0) / 260; if (k >= 1) return finish(); full(40 + k * k * 1100); requestAnimationFrame(grow); })(); return; }
  on = e.pointerId; view.setPointerCapture(on); seg(last, [x + .1, y]);
});
function seg(a, b) { const w = mode === 'rub' ? 60 : 34; hue += 7; stamp(t => { t.lineCap = 'round'; t.lineWidth = w; t.strokeStyle = mode === 'rub' ? '#fff' : mode === 'magic' ? `hsl(${hue} 95% 62%)` : col; t.beginPath(); t.moveTo(...a); t.lineTo(...b); t.stroke(); if (mode === 'magic') { t.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { t.beginPath(); t.arc(b[0] + rnd(-15, 15), b[1] + rnd(-15, 15), rnd(1.5, 4), 0, 7); t.fill(); } } }); if (hue % 5 === 0) noise(.06, { f: 2600, vol: .03 }); }
view.addEventListener('pointermove', e => { if (e.pointerId !== on) return; const p = at(e); seg(last, p); last = p; });
for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (e.pointerId === on) { on = null; save(); } });
const modes = el('div', { class: 'modes' }), pal = el('div', { class: 'pal' });
const sync = () => { [...modes.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode))); [...pal.children].forEach((b, i) => b.setAttribute('aria-pressed', String(COL[i] === col))); };
[['fill', '🪣', 'Fill'], ['brush', '🖌️', 'Brush'], ['magic', '🌈', 'Magic'], ['rub', '🧽', 'Rub out']].forEach(([m, i, l]) => modes.append(el('button', { 'data-m': m, html: `<b>${i}</b>${l}`, onclick: () => { mode = m; snd.tap(); sync(); } })));
const NAMES = 'red,orange,yellow,lime,green,teal,sky blue,blue,purple,violet,pink,pale pink,peach,brown,dark brown,grey,black,white'.split(',');
COL.forEach((c, i) => pal.append(el('button', { style: 'background:' + c, 'aria-label': NAMES[i], onclick: () => { col = c; if (mode === 'magic' || mode === 'rub') mode = 'fill'; snd.tap(); sync(); } })));
document.body.append(wrap, el('div', { id: 'tray' }, modes, pal));
const fit = () => { const s = getComputedStyle(wrap); view.classList.toggle('fit', wrap.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) < wrap.clientHeight - parseFloat(s.paddingTop) - 14); }; addEventListener('resize', fit); fit();
function pics() { flush(); const g = el('div', { class: 'pics' }); let close; for (const n in PAGES) { const c = mk(); c.width = c.height = 240; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); const l = lines(PAGES[n], 12), s = store.get('colour.' + n); if (s) { const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, 240, 240); x.drawImage(l, 0, 0, 240, 240); }; im.src = s; } else x.drawImage(l, 0, 0, 240, 240); g.append(el('button', { 'aria-label': n, onclick: () => { snd.pop(); close(); open(n); } }, c)); } close = modal({ title: 'Pick a picture', body: g }); }
bar(iconBtn('grid', 'Pick a picture', pics), gap(), iconBtn('undo', 'Undo', () => { finish?.(); const u = undo.pop(); if (u) { px.drawImage(u, 0, 0); draw(); save(); } }), iconBtn('restart', 'Start this page again', () => modal({ title: 'Clear this picture?', buttons: [['Keep it', null], ['Clear it', () => { snap(); px.fillStyle = '#fff'; px.fillRect(0, 0, N, N); draw(); save(); }, 'quiet']] })), iconBtn('camera', 'Save the picture', () => { snd.win(); confetti(); savePng(view, name.toLowerCase() + '.png'); }));
addEventListener('pagehide', flush); sync(); open(PAGES[store.get('colour.last')] ? store.get('colour.last') : 'Fish'); pics();
