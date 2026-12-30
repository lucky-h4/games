import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, shuffle, confetti, store, toast, loop, clamp, noise, savePng } from '../shared/ui.js';
import { person, SKIN, HC, OC, HAIR, FIT, FACE } from '../world/people.js';
const N = 600, M = 300, FULL = 250, SAUCE = { tomato: '#d8391f', pesto: '#6f9a2c', barbecue: '#7a3014', chocolate: '#5a321c', slime: '#8fe83a' };
const TOP = ['pepperoni', 'mushroom', 'olive', 'pepper', 'tomato', 'sweetcorn', 'pineapple', 'basil', 'prawn', 'chilli', 'egg'], SILLY = ['sock', 'worm', 'sweet', 'banana', 'strawberry', 'fish'], EMO = { prawn: '🦐', chilli: '🌶️', egg: '🍳', sock: '🧦', worm: '🪱', sweet: '🍬', banana: '🍌', strawberry: '🍓', fish: '🐟' };
const OPEN = n => TOP.slice(0, Math.min(TOP.length, 5 + Math.floor(n / 3)));
let served = store.get('pizza.served', 0), stars = store.get('pizza.stars', 0), mode = 'shop', order, who, st, stage, tool, bake = 0, raf = 0, reveal = 0;
const cust = el('div', { id: 'cust' }), pz = el('canvas', { id: 'pz', 'aria-label': 'Your pizza' }), mid = el('div', { id: 'mid' }, pz), tray = el('div', { id: 'tray' }); pz.width = pz.height = N; document.body.append(cust, mid, tray); const x = pz.getContext('2d');
const layer = () => { const c = el('canvas'); c.width = c.height = N; return c; }, sauceC = layer(), sc = sauceC.getContext('2d', { willReadFrequently: true }), cheeseC = layer(), cc = cheeseC.getContext('2d', { willReadFrequently: true });
const fit = () => pz.classList.toggle('fit', mid.clientWidth < mid.clientHeight); addEventListener('resize', fit);
/* ---------- toppings ---------- */
function topping(g, k, X, Y, s, a = 0) {
  g.save(); g.translate(X, Y); g.rotate(a); g.scale(s, s); const O = (p, q, r, f, r2 = r) => { g.fillStyle = f; g.beginPath(); g.ellipse(p, q, r, r2, 0, 0, 7); g.fill(); };
  if (k === 'pepperoni') { O(0, 0, .5, '#a8281c'); O(0, 0, .43, '#cf3f2c'); for (const [p, q] of [[-.2, -.1], [.15, -.2], [.05, .18], [-.12, .22], [.26, .08]]) O(p, q, .05, '#eb8468'); }
  else if (k === 'mushroom') { g.fillStyle = '#e9dcc6'; g.beginPath(); g.arc(0, -.06, .44, Math.PI, 0); g.quadraticCurveTo(.4, .14, .16, .06); g.lineTo(.14, .42); g.lineTo(-.14, .42); g.lineTo(-.16, .06); g.quadraticCurveTo(-.4, .14, -.44, -.06); g.fill(); g.strokeStyle = '#a58a66'; g.lineWidth = .055; g.stroke(); }
  else if (k === 'olive') { g.strokeStyle = '#33303f'; g.lineWidth = .2; g.beginPath(); g.arc(0, 0, .26, 0, 7); g.stroke(); g.strokeStyle = '#6a657d'; g.lineWidth = .04; g.beginPath(); g.arc(0, 0, .3, 3.500, 4.700); g.stroke(); }
  else if (k === 'pepper') { g.strokeStyle = '#2f9a48'; g.lineWidth = .13; g.lineCap = 'round'; g.beginPath(); g.arc(0, .12, .4, 3.300, 6.150); g.stroke(); g.strokeStyle = '#8fdc84'; g.lineWidth = .04; g.beginPath(); g.arc(0, .14, .37, 3.400, 6); g.stroke(); }
  else if (k === 'tomato') { O(0, 0, .46, '#d92f27'); O(0, 0, .38, '#f2604c'); for (let i = 0; i < 5; i++) O(Math.cos(i * 1.257) * .2, Math.sin(i * 1.257) * .2, .09, '#ffc98f'); }
  else if (k === 'sweetcorn') for (const [p, q] of [[-.2, -.15], [.18, -.2], [0, .06], [-.24, .2], [.24, .18]]) { O(p, q, .12, '#d9a10f'); O(p - .015, q - .02, .095, '#ffd93b'); }
  else if (k === 'pineapple') { g.fillStyle = '#ffd447'; g.strokeStyle = '#d99f16'; g.lineWidth = .05; g.beginPath(); g.moveTo(-.12, -.32); g.lineTo(.12, -.32); g.lineTo(.42, .3); g.quadraticCurveTo(0, .46, -.42, .3); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -.25); g.lineTo(0, .3); g.moveTo(-.06, -.2); g.lineTo(-.22, .27); g.moveTo(.06, -.2); g.lineTo(.22, .27); g.stroke(); }
  else if (k === 'basil') { g.fillStyle = '#3f9a3a'; g.beginPath(); g.moveTo(-.46, 0); g.quadraticCurveTo(0, -.42, .46, 0); g.quadraticCurveTo(0, .42, -.46, 0); g.fill(); g.strokeStyle = '#9ed67e'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.38, 0); g.lineTo(.38, 0); g.stroke(); }
  else { g.font = '.9px sans-serif'; g.scale(.02, .02); g.font = '42px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(EMO[k], 0, 3); } g.restore();
}
function ico(k) { const c = el('canvas', { width: 108, height: 108 }), g = c.getContext('2d'); if (SAUCE[k]) { g.fillStyle = SAUCE[k]; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283; g.lineTo(54 + Math.cos(a) * (38 + Math.sin(a * 5) * 5), 54 + Math.sin(a) * (38 + Math.sin(a * 5) * 5)); } g.fill(); g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(42, 38, 10, 5, -.6, 0, 7); g.fill(); } else if (k === 'cheese') { g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(14, 66); g.lineTo(84, 26); g.lineTo(94, 60); g.lineTo(94, 86); g.lineTo(14, 86); g.fill(); g.fillStyle = '#e0a520'; for (const [a, b, r] of [[40, 74, 8], [68, 70, 6], [70, 46, 5]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } } else topping(g, k, 54, 54, 84); return c; }
/* ---------- the shop ---------- */
const newWho = silly => ({ hair: pick(HAIR), hc: pick(HC), fit: pick(FIT.filter(f => f !== 'hero')), skin: silly ? SKIN[5] : pick(SKIN.slice(0, 5)), oc: pick(OC), face: pick(FACE) });
function customer(m = mode) {
  mode = m; const silly = mode === 'shop' && served > 3 && served % 4 === 0; who = newWho(silly);
  order = mode === 'free' ? null : { sauce: silly ? pick(['slime', 'chocolate']) : pick(served < 2 ? ['tomato'] : ['tomato', 'tomato', 'pesto', 'barbecue']), cheese: served < 3 || Math.random() < .85, top: shuffle([...(silly ? SILLY : OPEN(served))]).slice(0, clamp(1 + Math.floor(served / 3), 1, 3)), silly };
  st = { r: 118, sauce: null, cheese: 0, tops: [], cuts: [], brown: 0, eaten: 0, pin: null }; sc.clearRect(0, 0, N, N); cc.clearRect(0, 0, N, N); bake = 0; reveal = 0; tool = null; cust.className = 'away'; face(); setTimeout(() => { cust.className = ''; snd.whoosh(); }, 80); go('roll');
}
let mouth = null; function face(m) { mouth = m; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-80 -262 160 270'); s.innerHTML = person(who, { mouth: m }); const old = $('svg', cust); old ? old.replaceWith(s) : cust.prepend(s); if (!$('.say', cust)) cust.append(el('div', { class: 'say' })); want(); }
const count = k => st.tops.filter(t => t.k === k).length, has = k => SAUCE[k] ? st.sauce === k && st.sc > .3 : k === 'cheese' ? st.cheese > .25 : count(k) >= 3;
function want() { const s = $('.say', cust); if (!order) return s.replaceChildren(pick.l ||= 'Surprise me!'); s.replaceChildren(order.silly ? 'Me want yucky pizza!' : 'I’d like…', el('div', { class: 'want' }, ...[order.sauce, order.cheese && 'cheese', ...order.top].filter(Boolean).map(k => { const c = el('span', { class: has(k) ? 'ok' : '', 'aria-label': k }, ico(k)); return c; }))); }
const btn = (t, fn, c = '') => el('button', { class: 'btn ' + c, onclick: () => { snd.tap(); fn(); } }, t);
const bins = (list, on) => { const b = el('div', { class: 'bins' }, ...list.map(k => el('button', { 'aria-label': k, 'aria-pressed': String(tool === k), onclick: e => { tool = k; snd.pop(3); on?.(k); [...b.children].forEach(q => q.setAttribute('aria-pressed', String(q === e.currentTarget))); } }, ico(k)))); return b; };
function go(s) {
  stage = s; tray.replaceChildren(); const free = mode === 'free';
  if (s === 'roll') tray.append(el('p', {}, 'Roll the dough! Rub it to make it bigger.'));
  if (s === 'sauce') { tool = 'tomato'; tray.append(el('p', {}, 'Pick a sauce and spread it'), bins(free || order.silly ? Object.keys(SAUCE) : ['tomato', 'pesto', 'barbecue'], k => { st.sauce = null; sc.clearRect(0, 0, N, N); }), btn('Next', () => go('cheese'))); }
  if (s === 'cheese') { tool = 'cheese'; tray.append(el('p', {}, 'Sprinkle on the cheese'), btn('Next', () => go('top'))); }
  if (s === 'top') { const list = free ? [...TOP, ...SILLY] : order.silly ? [...SILLY, ...OPEN(served).slice(0, 3)] : OPEN(served); tool = list[0]; const row = el('div', { style: 'display:flex;gap:12px' }, btn('Undo', () => { st.tops.pop(); want(); }, 'quiet'), btn('Bake it!', () => go('bake'))); tray.append(bins(list), row); if (!free) toast('Put at least 3 of each on', 1800); }
  if (s === 'bake') { bake = 0; tray.append(el('p', {}, 'Take it out when it’s golden!'), el('div', { class: 'heat', html: '<i></i>' }), btn('Take it out!', () => { st.brown = bake; snd.coin(); go('cut'); })); noise(.5, { f: 200, vol: .4 }); }
  if (s === 'cut') tray.append(el('p', {}, 'Swipe across the pizza to slice it. Three cuts!'));
  if (s === 'serve') { tray.append(el('p', {}, 'Dinner is served!')); serve(); } want(); requestAnimationFrame(fit);
}
function serve() {
  const silly = st.tops.some(t => SILLY.includes(t.k)) || ['slime', 'chocolate'].includes(st.sauce), burnt = st.brown > .8, raw = st.brown < .42, bad = []; let n;
  if (order) { if (!has(order.sauce)) bad.push('the sauce'); if (order.cheese !== st.cheese > .25) bad.push('the cheese'); if (order.top.some(k => !has(k)) || st.tops.some(t => !order.top.includes(t.k))) bad.push('the toppings'); if (burnt || raw) bad.push(burnt ? 'a bit burnt' : 'a bit doughy'); n = bad.length ? bad.length === 1 ? 2 : 1 : 3; } else n = silly || burnt || raw ? 1 : 3;
  let i = 0; const yum = order ? n > 1 : n === 3; (function bite() { if (i >= 6) return setTimeout(done, 350); st.eaten = ++i; face(i % 2 ? 'open' : null); noise(.12, { f: 800, vol: .35 }); setTimeout(bite, 330); })();
  function done() {
    face(yum ? 'yum' : 'open'); if (yum) { snd.win(); confetti(n === 3 ? 120 : 50); } else [300, 240, 180].forEach((f, k) => setTimeout(() => snd.no(), k * 160));
    if (order) { const before = OPEN(served).length; served++; stars += n; store.set('pizza.served', served); store.set('pizza.stars', stars); const fresh = OPEN(served).length > before ? OPEN(served).at(-1) : null; chip(); modal({ title: ['', 'Hmm. Interesting!', 'Tasty!', order.silly ? 'Yucky! Me love it!' : 'Perfect pizza!'][n], stars: n, text: bad.length ? `Next time check: ${bad.join(', ')}.` : 'Exactly what they ordered.', body: fresh ? el('p', {}, `New topping: ${fresh}!`) : null, buttons: [['Next customer', () => customer()]] }); }
    else modal({ title: yum ? 'Yum! Best pizza ever!' : silly ? 'EWWW! What is that?!' : burnt ? 'It’s all burnt!' : 'It’s all doughy!', text: silly && !yum ? 'That was gloriously disgusting.' : '', buttons: [['Make another', () => customer()], ['Open the shop', () => customer('shop'), 'alt']] });
  }
}
/* ---------- hands ---------- */
let on = null, last, acc = 0, from; const at = e => { const r = pz.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; };
const cover = (g, col) => { const d = g.getImageData(0, 0, N, N).data; let a = 0, n = 0; for (let y = 60; y < 540; y += 16) for (let i = 60; i < 540; i += 16) if (Math.hypot(i - M, y - M) < FULL - 34) { n++; if (d[(y * N + i) * 4 + 3] > 60) a++; } return a / n; };
function rub(a, b) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += d;
  if (stage === 'roll') { st.pin = [...b, Math.atan2(b[1] - a[1], b[0] - a[0])]; if (Math.hypot(b[0] - M, b[1] - M) < st.r + 60) st.r = Math.min(FULL, st.r + d * .045); if (acc > 90) { acc = 0; noise(.12, { f: 260, vol: .2 }); } if (st.r >= FULL) { on = null; st.pin = null; snd.sparkle(); go('sauce'); } }
  if (stage === 'sauce') { st.sauce = tool; sc.save(); sc.beginPath(); sc.arc(M, M, FULL - 28, 0, 7); sc.clip(); sc.strokeStyle = SAUCE[tool]; sc.lineCap = 'round'; sc.lineWidth = 78; sc.beginPath(); sc.moveTo(...a); sc.lineTo(b[0] + .1, b[1]); sc.stroke(); sc.restore(); if (acc > 110) { acc = 0; noise(.1, { f: 420, vol: .12 }); } }
  if (stage === 'cheese') { cc.save(); cc.beginPath(); cc.arc(M, M, FULL - 32, 0, 7); cc.clip(); cc.lineCap = 'round'; for (let i = 0; i < 5 + d / 9; i++) { const X = b[0] + rnd(-46, 46), Y = b[1] + rnd(-46, 46), q = rnd(3.140); cc.strokeStyle = pick(['#ffe59a', '#ffd970', '#fff0bd']); cc.lineWidth = rnd(6, 10); cc.beginPath(); cc.moveTo(X, Y); cc.lineTo(X + Math.cos(q) * 20, Y + Math.sin(q) * 20); cc.stroke(); } cc.restore(); if (acc > 70) { acc = 0; noise(.05, { f: 3200, vol: .07 }); } }
  if (stage === 'top' && Math.hypot(b[0] - M, b[1] - M) < FULL - 34) { const l = st.tops.at(-1); if (!l || !on.t || Math.hypot(l.x - b[0], l.y - b[1]) > 74) { if (st.tops.length > 60) return; st.tops.push({ k: tool, x: b[0], y: b[1], a: EMO[tool] ? rnd(-.5, .5) : rnd(6.280), s: 0 }); on.t = 1; snd.pop(st.tops.length % 10); want(); } }
}
pz.addEventListener('pointerdown', e => { if (on || !stage) return; on = { id: e.pointerId }; pz.setPointerCapture(e.pointerId); last = from = at(e); acc = 0; if (stage !== 'cut' && stage !== 'bake') rub(last, last); });
pz.addEventListener('pointermove', e => { if (on?.id !== e.pointerId) return; const p = at(e); if (stage === 'cut') st.pin = [...p, 0]; else rub(last, p); last = p; });
for (const t of ['pointerup', 'pointercancel']) pz.addEventListener(t, e => {
  if (on?.id !== e.pointerId) return; const p = at(e); on = null; st.pin = null;
  if (stage === 'sauce') { st.sc = cover(sc); want(); } if (stage === 'cheese') { st.cheese = cover(cc); want(); }
  if (stage === 'cut' && Math.hypot(p[0] - from[0], p[1] - from[1]) > 170) { let a = Math.atan2(p[1] - from[1], p[0] - from[0]); const free = [0, 1, 2].map(i => (st.a0 ?? a) + i * Math.PI / 3).filter(q => !st.cuts.some(c => Math.abs(Math.sin(c - q)) < .1)); st.a0 ??= a; free.sort((q, r) => Math.abs(Math.sin(q - a)) - Math.abs(Math.sin(r - a))); st.cuts.push(st.cuts.length ? free[0] : a); noise(.18, { f: 2400, to: 900, vol: .35 }); if (st.cuts.length === 3) setTimeout(() => go('serve'), 500); }
});
/* ---------- drawing ---------- */
function pie() {
  const b = st.brown || bake; x.fillStyle = '#c98a4c'; x.beginPath(); x.ellipse(M, M + 10, st.r + 3, st.r + 3, 0, 0, 7); x.fill();
  x.fillStyle = b > .8 ? '#6a4430' : b > .42 ? '#e0a35a' : '#f6dcae'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = st.r + Math.sin(a * 7) * 3 + Math.sin(a * 4 + 1) * 3; x.lineTo(M + Math.cos(a) * r, M + Math.sin(a) * r); } x.fill(); x.fillStyle = b > .8 ? '#7d543c' : b > .42 ? '#f0c27a' : '#fdebc8'; x.beginPath(); x.arc(M, M, Math.max(0, st.r - 24), 0, 7); x.fill();
  x.drawImage(sauceC, 0, 0); if (b > .35) { x.save(); x.filter = 'none'; x.globalAlpha = 1; for (const [p, q] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) x.drawImage(cheeseC, p * 1.5, q * 1.5); x.restore(); } x.drawImage(cheeseC, 0, 0);
  for (const t of st.tops) { t.s = Math.min(1, t.s + .12); topping(x, t.k, t.x, t.y, 74 * (1.600 - .6 * t.s), t.a); }
  if (b > .1) { x.fillStyle = b > .8 ? `rgba(40,18,8,${.3 + (b - .8) * 1.500})` : `rgba(190,95,20,${b * .22})`; x.beginPath(); x.arc(M, M, st.r, 0, 7); x.fill(); if (b > .42) for (let i = 0; i < 16; i++) { x.fillStyle = b > .8 ? '#2a160c66' : '#a8601c44'; x.beginPath(); x.arc(M + Math.cos(i * 2.400) * (30 + i * 12), M + Math.sin(i * 2.400) * (30 + i * 12), 7 + i % 4 * 3, 0, 7); x.fill(); } }
}
function draw(t) {
  x.clearRect(0, 0, N, N); if (!st) return; x.fillStyle = '#0000001a'; x.beginPath(); x.ellipse(M, M + 18, 288, 282, 0, 0, 7); x.fill(); x.fillStyle = '#c58550'; x.beginPath(); x.arc(M, M, 286, 0, 7); x.fill(); x.fillStyle = '#d99c65'; x.beginPath(); x.arc(M, M, 274, 0, 7); x.fill(); x.strokeStyle = '#c5855055'; x.lineWidth = 4; for (let i = -4; i < 5; i++) { x.beginPath(); const w = Math.sqrt(274 ** 2 - (i * 58) ** 2); x.moveTo(M - w, M + i * 58); x.lineTo(M + w, M + i * 58); x.stroke(); }
  if (st.eaten) { x.save(); x.beginPath(); const s = st.a0 || 0; x.moveTo(M, M); x.arc(M, M, 300, s + st.eaten * Math.PI / 3, s + Math.PI * 2); x.closePath(); if (st.eaten < 6) { x.clip(); pie(); cuts(); } x.restore(); } else { pie(); cuts(); }
  if (stage === 'roll' && st.pin) { x.save(); x.translate(st.pin[0], st.pin[1]); x.rotate(st.pin[2] + Math.PI / 2); x.fillStyle = '#a8653c'; x.beginPath(); x.roundRect(-150, -11, 300, 22, 11); x.fill(); x.fillStyle = '#e2a86c'; x.beginPath(); x.roundRect(-108, -27, 216, 54, 16); x.fill(); x.fillStyle = '#ffffff40'; x.fillRect(-98, -17, 196, 9); x.restore(); }
  if (stage === 'cut' && on && last) { x.strokeStyle = '#fff'; x.lineWidth = 6; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(...from); x.lineTo(...last); x.stroke(); x.setLineDash([]); x.fillStyle = '#c9d2e2'; x.beginPath(); x.arc(last[0], last[1], 30, 0, 7); x.fill(); x.fillStyle = '#e8433f'; x.beginPath(); x.arc(last[0], last[1], 10, 0, 7); x.fill(); }
  if (stage === 'bake') { const g = x.createRadialGradient(M, M, 120, M, M, 300); g.addColorStop(0, '#ff8a1f00'); g.addColorStop(1, `rgba(255,90,10,${.5 + Math.sin(t * 7) * .1})`); x.fillStyle = g; x.beginPath(); x.arc(M, M, 300, 0, 7); x.fill(); x.fillStyle = '#ffffff70'; for (let i = 0; i < 6; i++) { const q = (t * .5 + i / 6) % 1; x.globalAlpha = (1 - q) * .6; if (bake > .8) x.fillStyle = '#3a3a3a'; x.beginPath(); x.arc(130 + i * 68 + Math.sin(t * 2 + i) * 16, 420 - q * 360, 14 + q * 24, 0, 7); x.fill(); } x.globalAlpha = 1; }
}
function cuts() { x.strokeStyle = '#8a4f22'; x.lineWidth = 6; for (const a of st.cuts) { x.beginPath(); x.moveTo(M - Math.cos(a) * st.r, M - Math.sin(a) * st.r); x.lineTo(M + Math.cos(a) * st.r, M + Math.sin(a) * st.r); x.stroke(); } }
const cp = el('div', { class: 'chip' }), chip = () => { cp.textContent = `★ ${stars}`; cp.setAttribute('aria-label', stars + ' stars earned'); };
function menu() { $('.veil')?.remove(); modal({ title: 'Pizza Shop', text: served ? `You’ve served ${served} ${served === 1 ? 'customer' : 'customers'}.` : 'Roll it, top it, bake it, slice it!', buttons: [['Open the shop', () => customer('shop')], ['Make any pizza I like', () => customer('free'), 'alt']] }); }
chip(); bar(cp, gap(), iconBtn('camera', 'Save a picture', () => { snd.win(); savePng(pz, 'my-pizza.png'); }), iconBtn('grid', 'Choose how to play', menu)); customer('shop'); menu(); let ding = 0;
loop((dt, t) => { if (stage === 'bake' && !$('.veil')) { const b0 = bake; bake = Math.min(1, bake + dt / 8); $('.heat i').style.left = bake * 100 + '%'; if (b0 < .42 && bake >= .42) snd.coin(); if (bake > .8 && (ding -= dt) < 0) { ding = .8; snd.no(); } if (bake >= 1) { st.brown = 1; toast('Oh no, it’s burnt!'); go('cut'); } } draw(t); });
window.__p = { get st() { return st; }, get order() { return order; }, get stage() { return stage; }, get bake() { return bake; }, customer, set served(v) { served = v; } };
