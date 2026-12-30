import { $, el, bar, gap, iconBtn, modal, snd, rnd, confetti, store, toast, loop, clamp, lerp, noise } from '../shared/ui.js';
const BW = 400, BH = 520, LINE = 74, FR = [
  { n: 'cherry', r: 17, c: '#e8304a', d: '#b31c35' }, { n: 'strawberry', r: 24, c: '#ff5a6e', d: '#d13350' }, { n: 'grapes', r: 32, c: '#9b5cf0', d: '#7238c4' }, { n: 'clementine', r: 40, c: '#ff9a2e', d: '#d97410' }, { n: 'lemon', r: 49, c: '#ffe04a', d: '#d9b312' }, { n: 'apple', r: 59, c: '#e2403a', d: '#ad2722' },
  { n: 'pear', r: 70, c: '#b8dc4a', d: '#8ab022' }, { n: 'peach', r: 83, c: '#ffb08a', d: '#e8805c' }, { n: 'pineapple', r: 97, c: '#ffcb3a', d: '#cf9410' }, { n: 'melon', r: 113, c: '#a9e08a', d: '#6fb85a' }, { n: 'watermelon', r: 134, c: '#3fae55', d: '#23803a' }];
const cv = el('canvas', { id: 'c' }), x = cv.getContext('2d'); document.body.append(cv);
let W, H, k, ox, oy, dpr, B, cur, next, aim = BW / 2, wait = 0, score, best = store.get('fruit.best', 0), over = 0, state = 'play', shakes, jolt = 0, fx = [], top = store.get('fruit.top', 0), pid = null;
const chip = el('div', { class: 'chip' });
function size() { dpr = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; k = Math.min((W - 28) / BW, (H - 84 - 76) / (BH + 40)); ox = (W - BW * k) / 2; oy = 84 + 40 * k + Math.max(0, (H - 160 - (BH + 40) * k) / 2); } addEventListener('resize', size); size();
const mk = (t, X, Y) => ({ t, x: X, y: Y, px: X, py: Y, r: FR[t].r, a: rnd(-.3, .3), w: 0, age: 0 });
const roll = () => Math.random() * Math.min(5, 3 + Math.floor((B?.length || 0) / 4)) | 0;
function start() { B = []; score = 0; over = 0; shakes = 3; state = 'play'; cur = 0; next = roll(); wait = 0; fx = []; label(); keep(); }
const label = () => { chip.innerHTML = `${score}<small>best ${Math.max(best, score)}</small>`; sb.setAttribute('aria-label', `Shake the box, ${shakes} left`); sb.style.opacity = shakes ? 1 : .4; };
const keep = () => store.set('fruit.save', state === 'play' && B.length ? { b: B.map(b => [b.t, Math.round(b.x), Math.round(b.y)]), score, shakes, cur, next } : null);
function merge(a, b) {
  const X = (a.x + b.x) / 2, Y = (a.y + b.y) / 2, t = a.t; B = B.filter(q => q !== a && q !== b); score += (t + 1) * (t + 2) / 2;
  for (let i = 0; i < 9 + t; i++) fx.push({ x: X, y: Y, vx: rnd(-200, 200), vy: rnd(-260, 60), l: 1, c: FR[t].c, s: rnd(3, 5 + t) });
  if (t < FR.length - 1) { const n = mk(t + 1, X, Y); n.r = FR[t].r; n.age = .3; B.push(n); snd.pop(12 - t); if (t + 1 > top) { top = t + 1; store.set('fruit.top', top); if (top > 4) { toast(`First ${FR[top].n}!`); snd.sparkle(); } } if (t + 1 === 10) { confetti(200); snd.win(); toast('WATERMELON! Amazing!', 3000); } }
  else { score += 100; confetti(250); snd.win(); toast('Double watermelon! +100', 3000); } if (t > 4) navigator.vibrate?.(25); label();
}
function phys(dt) {
  const S = 6, h = dt / S; for (const b of B) { b.r = Math.min(FR[b.t].r, b.r + dt * 160); b.age += dt; }
  for (let s = 0; s < S; s++) {
    for (const b of B) { let vx = (b.x - b.px) * .9985, vy = (b.y - b.py) * .9985; const m = 1300 * h; vx = clamp(vx, -m, m); vy = clamp(vy, -m, m); b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + 1700 * h * h; b.c = 0; }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r; if (Math.abs(dx) > R || Math.abs(dy) > R) continue; const d = Math.hypot(dx, dy) || .01; if (d >= R) continue; if (a.t === b.t && !a.hit && !b.hit) { a.hit = b.hit = b; return merge(a, b); }
        const o = (R - d) * .8, ma = a.r * a.r, mb = b.r * b.r, fa = mb / (ma + mb), nx = dx / d, ny = dy / d; const ax = -nx * o * fa, ay = -ny * o * fa, bx = nx * o * (1 - fa), by = ny * o * (1 - fa); a.x += ax; a.y += ay; b.x += bx; b.y += by; a.px += ax * .55; a.py += ay * .55; b.px += bx * .55; b.py += by * .55; a.c = b.c = 1;
        if (!it) { const tx = -ny, ty = nx, vt = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty, f = vt * .05; a.px -= tx * f * fa; a.py -= ty * f * fa; b.px += tx * f * (1 - fa); b.py += ty * f * (1 - fa); }
      }
      for (const b of B) { if (b.x < b.r) { b.x = b.r; b.px = lerp(b.px, b.x, .6); } if (b.x > BW - b.r) { b.x = BW - b.r; b.px = lerp(b.px, b.x, .6); } if (b.y > BH - b.r) { if (b.age < 9 && !b.th && b.y - b.py > 2) { snd.drop(); b.th = 1; } b.y = BH - b.r; b.py = lerp(b.py, b.y, .7); b.px = lerp(b.px, b.x, .03); b.c = 1; } }
    }
    for (const b of B) { b.w = lerp(b.w, b.c ? (b.x - b.px) / b.r : b.w, .3); b.a += b.w; }
  }
}
function drop() { if (wait > 0 || state !== 'play') return; const r = FR[cur].r; B.push(mk(cur, clamp(aim, r + 1, BW - r - 1), LINE - 60 + r)); snd.whoosh(); cur = next; next = roll(); wait = .55; keep(); }
function shake() { if (!shakes || state !== 'play') { snd.no(); return; } shakes--; jolt = .5; noise(.4, { f: 200, vol: .5 }); for (const b of B) { b.px -= rnd(-2.4, 2.4); b.py += rnd(.6, 2.6); } label(); }
function end() {
  state = 'over'; keep(); const nb = score > best; if (nb) { best = score; store.set('fruit.best', best); confetti(); snd.win(); } else snd.no();
  modal({ title: nb ? 'New best score!' : 'The box is full!', stars: score > 1500 ? 3 : score > 600 ? 2 : 1, text: `${score} points. ${nb ? '' : `Your best is ${best}.`}`, buttons: [['Play again', start], ['Clear the little ones and carry on', () => { B = B.filter(b => b.t > 3); over = 0; state = 'play'; snd.whoosh(); }, 'alt']] });
}
/* ---------- drawing ---------- */
const E = (a, b, c, d, f, r = 0) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, c, d, r, 0, 7); x.fill(); };
function fruit(t, X, Y, r, a = 0, face = 0) {
  const f = FR[t]; x.save(); x.translate(X, Y); x.rotate(a); x.scale(r, r); x.lineCap = 'round';
  const leaf = (lx, ly, ro, s = .24) => E(lx, ly, s, s * .45, '#4fae58', ro), stem = () => { x.strokeStyle = '#7a4c2e'; x.lineWidth = .09; x.beginPath(); x.moveTo(0, -.86); x.quadraticCurveTo(.02, -1.05, .12, -1.16); x.stroke(); };
  if (t === 8) for (let i = -2; i < 3; i++) E(i * .15, -1.06 + Math.abs(i) * .06, .1, .32, i % 2 ? '#3f9a4d' : '#57b862', i * .32); if ([0, 5, 6, 7].includes(t)) stem();
  E(0, 0, 1, 1, f.d); E(-.03, -.03, .94, .94, f.c); x.save(); x.beginPath(); x.arc(0, 0, .97, 0, 7); x.clip();
  if (t === 1) { x.fillStyle = '#ffe9a8'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(Math.cos(i * 2.4) * (.3 + i * .045), Math.sin(i * 2.4) * (.3 + i * .045), .04, .065, 0, 0, 7); x.fill(); } for (let i = -2; i < 3; i++) E(i * .22, -.88, .13, .26, '#4fae58', i * .5); }
  if (t === 2) for (const [p, q] of [[-.5, -.45], [0, -.6], [.5, -.45], [-.62, .1], [.62, .1], [-.35, .62], [.35, .62]]) { E(p, q, .32, .32, '#8a49e0'); E(p - .08, q - .08, .11, .09, '#c9a2ff'); }
  if (t === 3) { x.fillStyle = '#d9741055'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(Math.cos(i * 2.4) * i * .058, Math.sin(i * 2.4) * i * .058, .03, 0, 7); x.fill(); } E(0, -.84, .2, .1, '#4fae58'); }
  if (t === 6) E(.25, .3, .7, .7, '#ffffff26'); if (t === 7) { E(.45, -.1, .7, 1, '#ff8a7455'); x.strokeStyle = '#e8805c'; x.lineWidth = .05; x.beginPath(); x.arc(-1.1, 0, 1.15, -.9, .9); x.stroke(); }
  if (t === 8) { x.strokeStyle = '#cf941088'; x.lineWidth = .045; for (let i = -4; i < 5; i++) { x.beginPath(); x.moveTo(i * .36 - 1, -1); x.lineTo(i * .36 + 1, 1); x.moveTo(i * .36 + 1, -1); x.lineTo(i * .36 - 1, 1); x.stroke(); } }
  if (t === 9) { x.strokeStyle = '#d9f3c4'; x.lineWidth = .045; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(0, 0, .2 + i * .22, 1, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(0, 0, 1, .15 + i * .22, 0, 0, 7); x.stroke(); } }
  if (t === 10) { x.strokeStyle = '#1d6b31'; x.lineWidth = .15; for (let i = -2; i < 3; i++) { x.beginPath(); for (let j = -10; j <= 10; j++) x.lineTo(i * .42 * Math.cos(j * .13) + Math.sin(j * 1.7) * .05, j * .1); x.stroke(); } }
  x.restore(); if ([0, 5, 7].includes(t)) leaf(.28, -1.02, -.35); if (t === 4) { E(.98, 0, .16, .13, f.d); E(-.98, 0, .16, .13, f.d); }
  E(-.45, -.52, .2, .12, '#ffffff80', -.6);
  x.rotate(-a * .0); const ink = '#3a2430'; for (const s of [-1, 1]) { E(s * .3, .05, .085, face ? .025 : .115, ink); if (!face) E(s * .3 + .025, .01, .03, .04, '#fff'); E(s * .5, .25, .12, .08, '#ff5a7a50'); } x.strokeStyle = ink; x.lineWidth = .06; x.beginPath(); x.arc(0, .2, .13, .3, 2.840); x.stroke(); x.restore();
}
const g0 = () => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe3bd'); g.addColorStop(1, '#ffb98a'); return g; };
function draw(t) {
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = g0(); x.fillRect(0, 0, W, H); x.save(); x.translate(ox + (jolt > 0 ? Math.sin(t * 70) * jolt * 16 : 0), oy); x.scale(k, k);
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-9, LINE - 30, BW + 18, BH - LINE + 39, [0, 0, 26, 26]); x.fill(); x.fillStyle = '#fff1d8'; x.fillRect(0, LINE - 30, BW, BH - LINE + 30); 
  x.strokeStyle = over > .3 ? '#ff3b4e' : '#e8b98a'; x.lineWidth = 3; x.setLineDash([10, 9]); x.beginPath(); x.moveTo(0, LINE); x.lineTo(BW, LINE); x.stroke(); x.setLineDash([]);
  if (state === 'play') { const r = FR[cur].r, X = clamp(aim, r + 1, BW - r - 1); if (wait <= 0) { x.strokeStyle = '#d98f5a70'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, LINE); x.lineTo(X, BH); x.stroke(); fruit(cur, X, LINE - 60 + r * .6, r); } }
  for (const b of B) fruit(b.t, b.x, b.y, b.r, b.a, (t * .7 + b.x) % 5 < .13 || b.r < FR[b.t].r);
  for (const p of fx) { x.globalAlpha = Math.max(0, p.l); E(p.x, p.y, p.s * p.l, p.s * p.l, p.c); } x.globalAlpha = 1; x.restore();
  const n = FR.length, w = Math.min(W - 24, 520) / n, y = Math.min(H - 34, oy + BH * k + 42); for (let i = 0; i < n; i++) { const X = W / 2 + (i - (n - 1) / 2) * w; if (i > Math.max(top, 3)) { E(X, y, w * .3, w * .3, '#d98f5a60'); x.fillStyle = '#fffaf0'; x.font = `800 ${w * .4}px Grandstander`; x.textAlign = 'center'; x.fillText('?', X, y + w * .16); } else fruit(i, X, y, w * (.27 + i * .012)); }
}
const at = e => { aim = (e.clientX - ox) / k; };
cv.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; cv.setPointerCapture(pid); at(e); }); cv.addEventListener('pointermove', e => { if (e.pointerId === pid || e.pointerType === 'mouse') at(e); }); cv.addEventListener('pointerup', e => { if (e.pointerId === pid) { pid = null; at(e); drop(); } }); cv.addEventListener('pointercancel', () => { pid = null; });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') aim = clamp(aim - 14, 0, BW); if (e.key === 'ArrowRight') aim = clamp(aim + 14, 0, BW); if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!$('.veil')) drop(); } });
const nx = el('canvas', { width: 80, height: 80, style: 'width:40px;height:40px', 'aria-label': 'Next fruit' }), sb = el('button', { class: 'ib', html: '<svg viewBox="0 0 24 24"><path d="M7 6h10v12H7zM3.500 9v6M20.500 9v6"/></svg>', onclick: shake });
function drawNext() { const c = nx.getContext('2d'), o = x.getTransform(); x.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 80, 80); const real = document.createElement('canvas'); real.width = real.height = 80; swap(real.getContext('2d'), () => fruit(next, 40, 44, 30)); c.drawImage(real, 0, 0); x.setTransform(o); }
function swap(ctx, fn) { const save = ['save', 'restore', 'translate', 'rotate', 'scale', 'beginPath', 'ellipse', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo', 'quadraticCurveTo', 'clip']; const old = {}; for (const m of save) { old[m] = x[m]; x[m] = (...a) => ctx[m](...a); } const P = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap']; for (const p of P) Object.defineProperty(x, p, { configurable: true, set: v => ctx[p] = v, get: () => ctx[p] }); fn(); for (const m of save) delete x[m]; for (const p of P) delete x[p]; }
bar(chip, el('div', { class: 'chip', style: 'padding:4px 8px;gap:4px' }, el('small', {}, 'Next'), nx), gap(), sb, iconBtn('restart', 'Start again', () => modal({ title: 'Start again?', buttons: [['Keep playing', null], ['Start again', start, 'quiet']] })));
const sv = store.get('fruit.save'); start(); if (sv?.b) { B = sv.b.map(([t, a, b]) => Object.assign(mk(t, a, b), { age: 9, th: 1 })); score = sv.score; shakes = sv.shakes; cur = sv.cur; next = sv.next; label(); } else toast('Drop fruit. Two the same squash into a bigger one!', 4000);
let shown = -1; loop((dt, t) => {
  jolt = Math.max(0, jolt - dt); wait = Math.max(0, wait - dt); if (next !== shown) { shown = next; drawNext(); }
  if (state === 'play' && !$('.veil')) { phys(Math.min(dt, 1 / 40)); const hi = B.some(b => b.age > 1.4 && b.y - b.r < LINE); over = hi ? over + dt : 0; if (over > 2.2) end(); }
  for (const p of fx) { p.l -= dt * 1.900; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } fx = fx.filter(p => p.l > 0); draw(t);
});
window.__f = { get B() { return B; }, set B(v) { B = v; }, mk, phys, drop, get state() { return state; }, get score() { return score; }, set aim(v) { aim = v; }, set wait(v) { wait = v; }, get cur() { return cur; }, FR };
