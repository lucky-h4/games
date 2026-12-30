import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, confetti, store, toast, loop, clamp, noise } from '../shared/ui.js';
const C = ['#ff4b5c', '#3aa0ff', '#ffd02e', '#3fd07a', '#b86bff', '#ff8f2e'], FACE = 6, cv = el('canvas', { id: 'c' }), x = cv.getContext('2d'); document.body.append(cv);
let W, H, R, COLS = 9, ox, oy, floor, dpr, level = store.get('bubbles.level', 1), grid, cur, next, ball = null, aim = null, parts = [], falling = [], misses = 0, state = 'play', score = 0, offRow = 0, slide = 0, stars = [];
const chip = el('div', { class: 'chip' });
function size() { dpr = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; const r0 = Math.min(30, (H - 130) / 20), n = clamp(Math.floor((W - 8) / (2 * r0)) - 1, 9, 15), re = grid && n !== COLS; COLS = n; const bw = Math.min(W - 8, r0 * (COLS * 2 + 1)); R = bw / (COLS * 2 + 1); ox = (W - bw) / 2 + R; const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0; oy = 70 + sat + R; floor = H - Math.max(R * 2.2, 54) - 20; stars = Array.from({ length: 50 }, () => [rnd(W), rnd(H), rnd(.6, 2)]); if (re) start(); } addEventListener('resize', size); size();
const RH = () => R * 1.735, pos = (r, c) => [ox + c * R * 2 + ((r + offRow) % 2 ? R : 0), oy + r * RH() - slide], colours = () => Math.min(6, 3 + (level > 2) + (level > 6) + (level > 13));
const left = () => { const s = new Set(); grid.forEach(r => r.forEach(v => v != null && v < 6 && s.add(v))); return [...s]; };
const newBall = () => { if (Math.random() < .06 && score) return FACE; const l = left(); return l.length ? pick(l) : 0; };
function row(near) { const a = []; for (let c = 0; c < COLS; c++) a.push(Math.random() < .36 && c ? a[c - 1] : near && near[c] != null && near[c] < 6 && Math.random() < .3 ? near[c] : rnd(colours()) | 0); return a; }
function start() { offRow = 0; slide = 0; grid = []; const n = Math.min(9, 5 + Math.floor(level / 3)); for (let i = 0; i < n; i++) grid.push(row(grid[i - 1])); score = 0; misses = 0; parts = []; falling = []; ball = null; cur = newBall(); next = newBall(); state = 'play'; chip.textContent = 'Level ' + level; if (level === 1) toast('Drag to aim, let go to shoot. Match 3!', 4000); }
const near = (r, c) => { const o = (r + offRow) % 2 ? 1 : 0; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < COLS && a < grid.length); };
const gun = () => [W / 2, floor + 14];
function flood(r, c, ok) { const seen = new Set([r * 99 + c]), q = [[r, c]]; for (const [a, b] of q) for (const [m, n] of near(a, b)) if (grid[m][n] != null && !seen.has(m * 99 + n) && ok(grid[m][n])) { seen.add(m * 99 + n); q.push([m, n]); } return q; }
function burst(r, c, i) { const v = grid[r][c], [px, py] = pos(r, c); grid[r][c] = null; score += 10; setTimeout(() => { snd.pop(Math.min(i, 16)); for (let k = 0; k < 8; k++) parts.push({ x: px, y: py, vx: rnd(-190, 190), vy: rnd(-230, 90), l: 1, c: v === FACE ? pick(C) : C[v], s: rnd(2, R * .32) }); parts.push({ x: px, y: py, vx: 0, vy: 0, l: 1, c: v === FACE ? '#fff' : C[v], ring: 1 }); }, i * 32); }
function land() {
  let best, bd = 1e9; const maxR = grid.length; if (!grid[maxR]) grid.push(Array(COLS).fill(null));
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] == null) { const [a, b] = pos(r, c), d = Math.hypot(a - ball.x, b - ball.y); if (d < bd && (r === 0 || near(r, c).some(([m, n]) => grid[m][n] != null))) { bd = d; best = [r, c]; } }
  const v = ball.v; ball = null; if (!best) return; const [r, c] = best; grid[r][c] = v; let hit;
  if (v === FACE) hit = [[r, c], ...near(r, c).filter(([a, b]) => grid[a][b] != null), ...near(r, c).flatMap(([a, b]) => near(a, b)).filter(([a, b]) => grid[a][b] != null)].filter((p, i, a) => a.findIndex(q => q[0] === p[0] && q[1] === p[1]) === i); else hit = flood(r, c, q => q === v);
  if (v === FACE || hit.length >= 3) {
    if (v === FACE) { snd.bump(); } hit.forEach(([a, b], i) => burst(a, b, i)); const safe = new Set(); grid[0].forEach((q, n) => { if (q != null && !safe.has(n)) flood(0, n, () => true).forEach(([a, b]) => safe.add(a * 99 + b)); });
    let f = 0; grid.forEach((w, a) => w.forEach((q, b) => { if (q != null && !safe.has(a * 99 + b)) { const [px, py] = pos(a, b); falling.push({ x: px, y: py, v: q, vx: rnd(-60, 60), vy: rnd(-90, 0) }); grid[a][b] = null; score += 20; f++; } })); if (f > 3) { snd.whoosh(); toast(pick(['Wow!', 'Avalanche!', 'Super drop!', 'Amazing!']), 900); }
  } else { snd.drop(); if (++misses >= Math.max(4, 7 - Math.floor(level / 5))) { misses = 0; const top = row(grid[0]); offRow = (offRow + 1) % 2; grid.unshift(top); slide = RH(); noise(.3, { f: 200, vol: .3 }); } }
  while (grid.length && grid.at(-1).every(q => q == null)) grid.pop();
  if (!grid.length) { state = 'won'; const l = level++; store.set('bubbles.level', level); setTimeout(() => { snd.win(); confetti(); modal({ title: `Level ${l} popped!`, stars: 3, text: `${score} points.`, buttons: [['Next level', start]] }); }, 700); return; }
  if (oy + (grid.length - 1) * RH() + R > floor - R * 1.200) { state = 'lost'; setTimeout(() => { snd.no(); modal({ title: 'So close!', text: 'The bubbles reached the bottom.', buttons: [['Try again', start]] }); }, 500); return; }
  const l = left(); if (cur < 6 && !l.includes(cur)) cur = newBall(); if (next < 6 && !l.includes(next)) next = newBall();
}
const free = (a, b) => { if (b < oy) return false; for (let r = 0; r < grid.length; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] != null) { const [m, n] = pos(r, c); if ((m - a) ** 2 + (n - b) ** 2 < (R * 1.72) ** 2) return false; } return true; };
const LW = () => ox, RWx = () => ox + COLS * 2 * R - R;
function advance(b, d) { b.x += b.dx * d; b.y += b.dy * d; if (b.x < LW()) { b.x = 2 * LW() - b.x; b.dx *= -1; b.hit = 1; } if (b.x > RWx()) { b.x = 2 * RWx() - b.x; b.dx *= -1; b.hit = 1; } }
function setAim(e) { const [a, b] = gun(); let t = Math.atan2(e.clientY - b, e.clientX - a); if (e.clientY > b - 10) { aim = null; return; } aim = clamp(t, -Math.PI + .16, -.16); }
let pid = null, swap = false;
cv.addEventListener('pointerdown', e => { if (state !== 'play' || pid !== null) return; pid = e.pointerId; cv.setPointerCapture(pid); swap = e.clientY > gun()[1] - R * 1.500; setAim(e); }); cv.addEventListener('pointermove', e => { if (e.pointerId === pid) { setAim(e); if (aim != null) swap = false; } else if (e.pointerType === 'mouse' && pid === null) setAim(e); });
cv.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = null; if (state !== 'play') return; if (swap && aim == null) { [cur, next] = [next, cur]; snd.tap(); return; } if (aim == null || ball || slide) return; const [a, b] = gun(); ball = { x: a, y: b, dx: Math.cos(aim), dy: Math.sin(aim), v: cur }; cur = next; next = newBall(); snd.whoosh(); if (e.pointerType !== 'mouse') aim = null; }); cv.addEventListener('pointercancel', () => { pid = null; aim = null; });
const cache = {}; function bub(v, a, b, r = R) {
  const k = v + '_' + Math.round(r * dpr); if (!cache[k]) { const s = Math.ceil(r * 2 * dpr) + 2, c = cache[k] = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), m = s / 2, q = m - 1; if (v === FACE) { const w = g.createConicGradient(0, m, m); C.concat(C[0]).forEach((h, i) => w.addColorStop(i / 6, h)); g.fillStyle = w; } else g.fillStyle = C[v]; g.beginPath(); g.arc(m, m, q, 0, 7); g.fill(); let sh = g.createRadialGradient(m * .75, m * .6, q * .2, m, m, q); sh.addColorStop(0, '#ffffff66'); sh.addColorStop(.5, '#ffffff00'); sh.addColorStop(1, '#00003048'); g.fillStyle = sh; g.fill(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(m * .68, m * .52, q * .24, q * .14, -.6, 0, 7); g.fill(); g.strokeStyle = '#ffffff50'; g.lineWidth = q * .07; g.beginPath(); g.arc(m, m, q * .84, .5, 1.500); g.stroke(); }
  x.drawImage(cache[k], a - r, b - r, r * 2, r * 2);
}
function draw() {
  x.setTransform(dpr, 0, 0, dpr, 0, 0); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d2358'); g.addColorStop(1, '#4a3a94'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff70'; for (const [a, b, s] of stars) x.fillRect(a, b, s, s);
  x.fillStyle = '#ffffff10'; x.fillRect(LW() - R, 0, COLS * 2 * R + R, H); x.strokeStyle = '#ffffff50'; x.setLineDash([8, 10]); x.lineWidth = 2; x.beginPath(); x.moveTo(LW() - R, floor - R * 1.200); x.lineTo(RWx() + R, floor - R * 1.200); x.stroke(); x.setLineDash([]);
  grid.forEach((w, r) => w.forEach((v, c) => { if (v != null) bub(v, ...pos(r, c)); }));
  const [a, b] = gun(); if (aim != null && !ball && state === 'play') { const q = { x: a, y: b, dx: Math.cos(aim), dy: Math.sin(aim) }; let n = 0; for (; n < 160; n++) { advance(q, R * .45); if (!free(q.x, q.y)) break; if (n % 3 === 2) { x.globalAlpha = Math.max(.25, 1 - n / 110); x.fillStyle = '#fff'; x.beginPath(); x.arc(q.x, q.y, R * .15, 0, 7); x.fill(); } } x.globalAlpha = .35; bub(cur, q.x, Math.max(q.y, oy)); x.globalAlpha = 1; }
  for (const f of falling) bub(f.v, f.x, f.y); if (ball) bub(ball.v, ball.x, ball.y);
  for (const p of parts) { x.globalAlpha = Math.max(0, p.l); if (p.ring) { x.strokeStyle = p.c; x.lineWidth = 4 * p.l; x.beginPath(); x.arc(p.x, p.y, R * (1 + (1 - p.l) * .8), 0, 7); x.stroke(); } else { x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s * p.l, 0, 7); x.fill(); } } x.globalAlpha = 1;
  x.fillStyle = '#ffffff28'; x.beginPath(); x.arc(a, b, R * 1.450, 0, 7); x.fill(); bub(cur, a, b); bub(next, a - R * 3.200, b + R * .25, R * .68); x.fillStyle = '#fff'; x.font = `700 ${Math.max(13, R * .6)}px Grandstander,sans-serif`; x.textAlign = 'center'; x.fillText('swap', a - R * 3.200, b - R * .75);
}
bar(chip, gap(), iconBtn('restart', 'Start this level again', start)); start();
loop(dt => {
  if (slide) slide = Math.max(0, slide - dt * R * 12); if (ball) { const d = Math.max(R * 34, 700) * dt, n = Math.ceil(d / (R * .3)); for (let i = 0; i < n && ball; i++) { advance(ball, d / n); if (ball.hit) { ball.hit = 0; snd.tap(); } if (!free(ball.x, ball.y)) land(); } }
  for (const f of falling) { f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } falling = falling.filter(f => f.y < H + 60); for (const p of parts) { p.l -= dt * 2.2; p.vy += p.ring ? 0 : 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.l > 0); draw();
});
window.__b = { get grid() { return grid; }, get state() { return state; }, get cur() { return cur; }, gun, pos, set level(v) { level = v; start(); } };
