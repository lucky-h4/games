import { $, el, bar, gap, iconBtn, icon, modal, snd, rnd, pick, clamp, store, toast, loop, tone, noise } from '../shared/ui.js';
import { SCENES, setArt } from './scenes.js'; import { person, SKIN, HC, OC, HAIR, FIT, FACE, MOOD, PAINT } from './people.js';
import { THINGS as T, art, GARMENTS } from './things.js'; import { star, heart, C, E, P, L, R, N, GLOW } from './draw.js'; import { mapView } from './map.js';
/* An "ent" is a person or a thing: {id, k:kind | look, sc:scene, x, y, at:prop it is on, in:prop it is inside, pose, by:held by, slot, st:state, c:colour}.
   A "prop" is furniture from scenes.js; its state lives in S.f[scene][id]. */

/* ---------- the saved world ---------- */
const KEY = 'world.v2', SIZE = { baby: .56, kid: .8, adult: 1 }, MAXP = 60, MAXT = 130; let S = store.get(KEY), nid = 1;
const thing = (k, sc, x, y, c, st) => { const e = { id: nid++, k, sc, x: Math.round(x), y: Math.round(y) }; if (c) e.c = c; if (st) e.st = st; return e; };
const stock = n => SCENES[n].start.map(([k, x, y, c, st]) => thing(k, n, x, y, c, st));
if (!S?.ents) {
  S = { v: 2, scene: 'Home', night: false, f: {}, cam: {}, ents: [] };
  for (const n in SCENES) { S.ents.push(...stock(n)); for (const [look, x, y] of SCENES[n].people) S.ents.push({ id: nid++, look, sc: n, x, y }); }
  const old = store.get('world.v1'); // people made in the first version move in too
  const known = new Set(['short.tee', 'long.dress', 'curly.dungarees', 'bun.stripes', 'spiky.hero', 'plaits.dungarees', 'pony.tee', 'none.robe']);
  (old?.ents || []).filter(e => e.look && !known.has(e.look.hair + '.' + e.look.fit)).slice(0, 12).forEach((e, i) => S.ents.push({ id: nid++, look: { ...e.look, bc: OC[7], size: 'kid' }, sc: 'Home', x: 700 + i * 130, y: 625 }));
}
nid = Math.max(0, ...S.ents.map(e => e.id)) + 1; if (!SCENES[S.scene]) S.scene = 'Home'; S.ents = S.ents.filter(e => (e.look || T[e.k]) && (e.sc === null || SCENES[e.sc]));
{ const ids = new Set(S.ents.map(e => e.id)); S.ents.forEach(e => { delete e.vy; delete e.ty; delete e.mouth; if (e.by && !ids.has(e.by)) { delete e.by; delete e.slot; } }); }
let sv; const write = () => { if (S) store.set(KEY, S); }, save = () => { clearTimeout(sv); sv = setTimeout(write, 500); }; addEventListener('pagehide', write); addEventListener('visibilitychange', () => { if (document.hidden) write(); });

/* ---------- drawing ---------- */
const NS = 'http://www.w3.org/2000/svg', view = el('div', { id: 'v' }), svg = document.createElementNS(NS, 'svg'); svg.id = 's'; svg.innerHTML = GLOW + '<g id="art"></g><g id="ents"></g><g id="dark"></g><g id="glow"></g><g id="fx"></g>'; view.append(svg); document.body.append(view);
const g = id => $('#' + id, svg), sc = () => SCENES[S.scene], props = () => sc().props, st = p => ((S.f[S.scene] ||= {})[p.id] ||= { ...p.init });
const byId = id => S.ents.find(e => e.id === +id), prop = id => props().find(p => p.id === id), held = c => S.ents.filter(e => e.by === c.id), here = () => S.ents.filter(e => e.sc === S.scene && !e.by);
const sz = e => SIZE[e.look?.size] || .8, root = e => { while (e?.by) e = byId(e.by); return e; }, zOf = p => p.z ?? p.y;
const PERIOD = { swing: 2.2, seesaw: 2.4, sway: 4, rock: 1.6, boing: .9 }, sync = n => `style="animation-delay:-${(performance.now() / 1000 % PERIOD[n]).toFixed(3)}s"`;
const moving = p => { const s = st(p); return s.go || p.move?.[0] === 'sway' || S.ents.some(e => e.at === p.id && e.sc === S.scene); };
const spin = (n, px, py, inner) => `<g transform="translate(${px} ${py})"><g class="a-${n}" ${sync(n)}><g transform="translate(${-px} ${-py})">${inner}</g></g></g>`;
const hit = (w, h) => { const W = Math.max(w, 56), H = Math.max(h, 52); return `<rect x="${-W / 2}" y="${2 - H}" width="${W}" height="${H}" fill="#0000"/>`; };
const surfOf = e => { const p = e.at && prop(e.at); return p && p.surf[e.si || 0]; };
function drawThing(e) {
  const t = T[e.k], hs = held(e), kids = hs.filter(h => h.slot[0] === 'r').map(h => { const r = t.ride[+h.slot[1]], stand = r[2] === 'stand'; return `<g data-id="${h.id}" transform="translate(${r[0]} ${r[1]})">${drawPerson(h, !stand)}</g>`; }).join('') + hs.filter(h => h.slot === 'b').map(h => `<g data-id="${h.id}" transform="translate(${h.dx} ${h.dy})">${drawThing(h)}</g>`).join('');
  return `<g class="bod">${hit(t.w, t.h)}${t.d(e.st, e.c)}${kids}${t.front ? t.front(e.st, e.c) : ''}</g>`;
}
const HAND = { l: [-56, -72], r: [56, -72] }, HATY = -214, FACEY = -155;
function drawPerson(e, sit, lie, tub) {
  const hs = held(e), s = sz(e), off = sit ? 52 : 0; let wear = '', back = '', hands = '';
  for (const h of hs) { const t = T[h.k], w = t?.wear, node = (x, y, z = 1) => `<g data-id="${h.id}" transform="translate(${x} ${y})${z !== 1 ? ` scale(${z})` : ''}">${h.look ? drawPerson(h, true) : `<g class="bod">${t.d(h.st, h.c)}</g>`}</g>`;
    if (h.slot === 'h') wear += node(t.wx || 0, HATY + (t.wy || 0)); else if (h.slot === 'f') wear += node(0, FACEY + (t.wy || 0)); else if (h.slot === 'k') back += node(0, -24 + (t.wy || 0)); else { const q = HAND[h.slot]; hands += node(q[0], q[1] + off + (h.look ? 10 : t.h * .42 + 4)); } }
  return `<g class="bod">${`<g transform="scale(${s})">${person(e.look, { sit, tub, sleep: lie, mouth: e.mouth ?? MOOD[e.mood || 0], wear, back })}${hands}</g>`}</g>`;
}
const BONES = `<g fill="none" stroke="#eaf6ff" stroke-linecap="round"><path stroke-width="9" d="M-18-56V-14M18-56V-14M-30-114L-54-82M30-114L54-82"/><path stroke-width="7" d="M0-126V-62M-24-114H24M-22-100H22M-20-88H20M-17-76H17M-20-58Q0-50 20-58M-60-72l-2 10M-52-70v11M52-70v11M60-72l2 10M-26-8h16M10-8h16"/></g>` + `<path d="M-46-188C-46-222-28-228 0-228S46-222 46-188C46-166 34-158 28-154V-138Q0-128-28-138V-154C-34-158-46-166-46-188Z" fill="#eaf6ff"/>` + C(-19, -180, 13, '#23305e') + C(19, -180, 13, '#23305e') + P('M0-166l6 10h-12z', '#23305e') + L('M-16-144V-136M-5-143V-134M6-143V-134M17-144V-136', '#23305e', 4);
function inner(e) {
  if (e.look && e.at) { const p = prop(e.at); if (p?.xray && st(p).on) return `<g class="bod"><g transform="scale(${sz(e)})"><g opacity=".22">${person(e.look)}</g>${BONES}</g></g>`; }
  if (!e.look) return drawThing(e); const f = surfOf(e), b = e.pose === 'bed', s = sz(e);
  let h = drawPerson(e, e.pose === 'seat' || e.pose === 'bath', b, e.pose === 'bath'); if (b) { h = `<g transform="rotate(-90) translate(${24 * s} ${178 * s})">${h}</g>` + `<g class="zz">${L('M-16-96h22l-22 24h22', '#8f7fd0', 6)}${L('M18-134h14l-14 16h14', '#8f7fd0', 5)}</g>`; }
  if (f && prop(e.at).port) { const p = prop(e.at); return `<clipPath id="port"><circle cx="${p.x - e.x}" cy="${p.y - 236 - e.y}" r="52"/></clipPath><g clip-path="url(#port)">${h}</g>`; }
  if (f?.[4]) { const p = prop(e.at), px = p.x + f[5] - e.x, py = p.y + f[6] - e.y; h = f[4] === 'boing' ? `<g class="a-boing" ${sync('boing')}>${h}</g>` : spin(f[4], f[5] === undefined ? 0 : px, f[6] === undefined ? 0 : py, h); } return h;
}
const node = e => svg.querySelector(`#ents>[data-id="${e.id}"]`), mk = (a, v) => { const n = document.createElementNS(NS, 'g'); n.setAttribute(a, v); return n; };
const place = e => node(e)?.setAttribute('transform', `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})`);
const hidden = e => { if (!e.in) return false; const p = prop(e.in); return p && !st(p).open; };
function drawEnt(e) { if (e.by) return drawEnt(root(e)); if (e.sc !== S.scene) return; let n = node(e); if (!n) { n = mk('data-id', e.id); g('ents').append(n); } n.innerHTML = inner(e); n.style.display = hidden(e) ? 'none' : ''; place(e); }
function drawProp(p) {
  const s = st(p), N = S.night, n = g('ents').querySelector(`[data-prop="${p.id}"]`) || g('ents').appendChild(mk('data-prop', p.id)); n.setAttribute('transform', `translate(${p.x} ${p.y})`);
  let h = p.d(s, N); if (p.move) { const [a, px, py, f, xs] = p.move; h += (xs || [px]).map(x => { const body = f(); return moving(p) ? `<g transform="translate(${x} ${py})"><g class="a-${a}" ${sync(a)}>${a === 'swing' || a === 'seesaw' ? body : `<g transform="translate(${-x} ${-py})">${body}</g>`}</g></g>` : `<g transform="translate(${a === 'swing' || a === 'seesaw' ? `${x} ${py}` : '0 0'})">${body}</g>`; }).join(''); } n.innerHTML = h;
  if (p.front) { let f = g('ents').querySelector(`[data-front="${p.id}"]`); if (!f) { f = mk('data-front', p.id); g('ents').append(f); } f.setAttribute('transform', `translate(${p.x} ${p.y})`); const o = p.hx ? here().filter(e => e.at === p.id && e.pose === 'bed').reduce((a, e) => a | 1 << (e.si || 0), 0) : 0; f.innerHTML = p.front(s, N, o); }
}
const occupants = p => here().filter(e => e.at === p.id || e.in === p.id);
function refresh(p) { drawProp(p); occupants(p).forEach(drawEnt); lights(); order(); }
function lights() {
  let d = '', w = ''; const s = sc(), N = S.night, off = id => { const p = prop('light-' + id); return p && st(p).off; };
  if (N && !s.space) { const T0 = s.top - 1000; d += `<rect x="0" y="${T0}" width="${s.w}" height="${1700 - T0}" fill="#1a2058" opacity=".16"/>`; }
  for (const r of s.rooms) if (off(r.id)) d += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="642" fill="#141a48" opacity=".6"/>`;
  for (const p of props()) { const q = p.glow?.(st(p), N); if (q) w += `<g transform="translate(${p.x} ${p.y})">${q}</g>`; } g('dark').innerHTML = d; g('glow').innerHTML = w;
}
/* Everything is painted back to front: furniture, what is on it, then its front piece. */
function depth(e) { if (e.at || e.in) { const p = prop(e.at || e.in); if (p) { const f = p.surf[e.si || 0], inside = f && f[3] && f[3] !== 'hob' && f[3] !== 'shut'; return zOf(p) + (inside ? 1.5 : 4.4) + e.y * 1e-5; } } return e.y + (T[e.k]?.float ? 40 : 0); }
function order() {
  const box = g('ents'), l = []; for (const n of box.children) { const d = n.dataset; let z; if (d.id) { const e = byId(d.id); if (!e) continue; z = [...drags.values()].some(q => q.e === e && q.moved) ? 1e6 : depth(e); } else if (d.prop) z = zOf(prop(d.prop)); else { const p = prop(d.front); z = zOf(p) + (p.zf || 3); } l.push([z, n]); }
  l.sort((a, b) => a[0] - b[0]); let c = box.firstChild; for (const [, n] of l) if (n === c) c = c.nextSibling; else box.insertBefore(n, c);
}

/* ---------- looking around: slide, pinch, wheel ---------- */
const cam = { x: 0, y: 0, z: 1 }; let K = 1, zt, vx = 0, vy = 0, W = innerWidth, H = innerHeight; const zmin = () => Math.max(W / sc().w, H / (1300 - sc().top), W < H ? .2 : .16), zmax = () => W < 600 ? 1.25 : 1.6, z0 = () => clamp(Math.max(Math.min(H / 1120, W / (W > 600 ? 1050 : 820)), .4), zmin(), zmax());
const T0 = () => sc().top - 1000, HH = () => 1700 - T0();
function clampCam() { const s = sc(), h = H / cam.z, w = W / cam.z, lo = 690 - h, hi = Math.min(lo, s.top - 40); cam.x = clamp(cam.x, 0, Math.max(0, s.w - w)); cam.y = clamp(cam.y, hi, lo + 30); }
function show() { clampCam(); svg.style.transform = `translate3d(${-cam.x * cam.z}px,${(T0() - cam.y) * cam.z}px,0) scale(${cam.z / K})`; }
function crisp() { if (K === cam.z && svg.dataset.s === S.scene) return; K = cam.z; svg.dataset.s = S.scene; svg.setAttribute('viewBox', `0 ${T0()} ${sc().w} ${HH()}`); svg.style.width = sc().w * K + 'px'; svg.style.height = HH() * K + 'px'; show(); }
function zoomAt(z, px, py) { const n = clamp(z, zmin(), zmax()), wx = cam.x + px / cam.z, wy = cam.y + py / cam.z; cam.z = n; cam.x = wx - px / n; cam.y = wy - py / n; show(); clearTimeout(zt); zt = setTimeout(crisp, 160); }
let glide = null; const flyTo = (x, y, z = cam.z) => { glide = { x: x - W / z / 2, y: y - H / z / 2, z: clamp(z, zmin(), zmax()), t: 0, a: { ...cam } }; vx = vy = 0; };
const pt = e => [e.clientX / cam.z + cam.x, e.clientY / cam.z + cam.y], scr = (x, y) => [(x - cam.x) * cam.z, (y - cam.y) * cam.z];
addEventListener('resize', () => { const cx = cam.x + W / cam.z / 2, b = cam.y + H / cam.z, r = cam.z / z0(); W = innerWidth; H = innerHeight; cam.z = clamp(z0() * r, zmin(), zmax()); cam.x = cx - W / cam.z / 2; cam.y = b - H / cam.z; show(); crisp(); });
function go(n, first) {
  if (!first) S.cam[S.scene] = [cam.x + W / cam.z / 2, cam.y + H / cam.z]; for (const d of drags.values()) finish(d); drags.clear(); fingers.clear(); pinch = null; glide = null; vx = vy = 0; S.scene = n; const s = sc(); setArt(s); falling.clear(); K = 0;
  drawArt(); g('ents').replaceChildren(); g('fx').replaceChildren(); s.props.forEach(drawProp); here().forEach(e => { if (!S.seen?.[n]) seat(e); drawEnt(e); }); (S.seen ||= {})[n] = 1; lights(); order();
  const c = S.cam[n]; cam.z = z0(); cam.x = (c ? c[0] : s.rooms[0] ? s.rooms[0].x + Math.min(W / cam.z / 2 - 60, 620) : W / cam.z / 2) - W / cam.z / 2; cam.y = (c ? c[1] : 690) - H / cam.z; show(); crisp(); save();
}
function drawArt() { setArt(sc()); g('art').innerHTML = sc().art.map(f => f(S.night)).join(''); document.body.style.background = sc().space ? '#171d44' : S.night ? '#1d2654' : '#8fd6f7'; }

/* ---------- sparkles and noises ---------- */
const FX = { heart: heart(0, 0, 15, '#f2506a'), star: star(0, 0, 18, '#ffcb47'), sparkle: star(0, 0, 13, '#fff3b0'), note: P('M-4 12a9 7 0 1 1-1-8V-24l22-5v24a9 7 0 1 1-6-6v-10l-10 2z', '#8f6bdc'), drops: P('M0-14Q-12 4 0 9Q12 4 0-14Z', '#7ccdf5'), bubble: C(0, 0, 13, '#d4f1fccc') + C(-4, -5, 3, '#fff'), leaf: P('M0 14C-14 4-8-12 0-16C8-12 14 4 0 14Z', '#66c06a'), coin: C(0, 0, 13, '#e9b42e') + C(0, -2, 11, '#ffcb47'), steam: C(0, 0, 14, '#ffffffc0'), hair: L('M-6 4Q0-8 8 0', '#6d4028', 5), smile: C(0, 0, 18, '#ffd54f') + L('M-6-5v1M6-5v1', '#6d4028', 5) + L('M-8 4Q0 13 8 4', '#6d4028', 4) };
function fx(x, y, t, n = 5, spread = 100) { for (let i = 0; i < n; i++) { const q = mk('class', 'fxp'); q.innerHTML = `<g>${FX[t] || t}</g>`; q.setAttribute('transform', `translate(${x} ${y})`); g('fx').append(q); q.firstChild.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${rnd(-spread, spread)}px,${rnd(-150, -40)}px) scale(1.1)`, opacity: 0 }], { duration: rnd(700, 1200), easing: 'ease-out' }).onfinish = () => q.remove(); } }
const seq = (a, o, d = .15, base = 262) => a.forEach((s, i) => s !== null && tone(base * 2 ** (s / 12), d * 1.4, { type: 'triangle', at: i * d, vol: .2, ...o }));
const thump = at => { tone(130, .14, { to: 45, vol: .5, at }); }, hat = at => noise(.05, { f: 6000, vol: .12, at });
const SAY = {
  click: snd.tap, ding: () => { tone(1320, .5, { vol: .25 }); tone(1760, .6, { at: .1, vol: .2 }); }, rustle: () => noise(.35, { f: 3000, vol: .2 }), whirr: () => { tone(160, 1.4, { type: 'sawtooth', to: 340, vol: .08 }); noise(1.4, { f: 900, vol: .1 }); }, flush: () => noise(1.3, { f: 1500, to: 250, vol: .35 }), water: () => noise(.9, { f: 2200, vol: .14 }), sand: () => noise(.3, { f: 700, vol: .3 }), fire: () => [0, .1, .24, .3, .5].forEach(a => noise(.08, { f: 1500 + a * 2000, vol: .22, at: a })), sizzle: () => noise(1.8, { f: 4500, vol: .12 }),
  tune: () => seq([0, 4, 7, 9, 7, 4, 0, 12]), chime: () => seq([12, 8, 10, 3, 3, 10, 12, 8], {}, .24, 392), kaching: () => { noise(.08, { f: 3000, vol: .2 }); tone(1568, .4, { at: .08, vol: .2 }); tone(2093, .5, { at: .16, vol: .2 }); }, coffee: () => noise(1, { f: 1800, to: 500, vol: .18 }), clunk: () => { snd.drop(); noise(.1, { f: 300, vol: .4, at: .12 }); }, pops: () => { for (let i = 0; i < 12; i++) tone(rnd(500, 900), .05, { at: i * .07 + rnd(.04), vol: .16 }); }, game: () => seq([0, 7, 12, 7, 16, 12], { type: 'square', vol: .07 }, .09, 392), claw: () => { tone(300, .5, { to: 500, vol: .1, type: 'square' }); snd.sparkle(); }, blub: () => [300, 420, 360].forEach((f, i) => tone(f, .14, { to: f * 1.7, at: i * .16, vol: .2 })), chalk: () => { noise(.1, { f: 5000, vol: .1 }); noise(.1, { f: 4400, vol: .1, at: .14 }); }, paint: () => noise(.25, { f: 1200, to: 2600, vol: .12 }), swish: () => noise(.25, { f: 1400, to: 3000, vol: .15 }), door: () => { tone(200, .22, { to: 260, type: 'triangle', vol: .2 }); snd.drop(); }, boing: () => tone(160, .35, { to: 520, vol: .25 }), whee: () => tone(400, .7, { to: 1100, vol: .15, type: 'triangle' }), splash: snd.splash, zip: () => tone(300, .3, { to: 1400, type: 'sawtooth', vol: .06 }), cluck: () => [500, 420, 560, 700].forEach((f, i) => tone(f, .09, { type: 'sawtooth', at: i * .13, vol: .1 })), woof: () => [0, .22].forEach(a => tone(420, .13, { type: 'sawtooth', to: 260, at: a, vol: .14 })), meow: () => tone(700, .4, { type: 'sawtooth', to: 480, vol: .1 }), beep: () => [880, 1175, 880].forEach((f, i) => tone(f, .09, { type: 'square', at: i * .11, vol: .07 })), heart: () => [0, .16, .8, .96].forEach((a, i) => tone(i % 2 ? 70 : 90, .13, { at: a, vol: .6 })), pump: () => tone(200, .3, { to: 320, vol: .2 }), icevan: () => seq([7, 12, 12, 14, 16, 12, 12, null, 16, 14, 16, 17, 14], {}, .16, 523),
  drums: () => { [0, .3, .45, .6, .9, 1.05].forEach(thump); [.15, .45, .75, 1.05].forEach(hat); noise(.16, { f: 1900, vol: .3, at: .3 }); noise(.16, { f: 1900, vol: .3, at: .9 }); noise(.6, { f: 7000, vol: .16, at: 1.2 }); }, dance: () => { for (let i = 0; i < 8; i++) { thump(i * .4); hat(i * .4 + .2); } seq([0, 0, 7, 5, 3, 3, 5, 7, 0, 0, 7, 10, 12, 10, 7, 5], { type: 'square', vol: .06 }, .2, 220); }, trumpet: () => seq([0, 0, 0, 4, 7, null, 4, 7], { type: 'sawtooth', vol: .1 }, .13, 349), guitar: () => [0, 4, 7, 12, 16].forEach((s, i) => tone(196 * 2 ** (s / 12), .9, { type: 'triangle', at: i * .05, vol: .16 })), bells: () => seq([0, 4, 7, 12, 7, 12, 16], {}, .13, 784), drum: () => { thump(0); thump(.18); thump(.36); noise(.14, { f: 1500, vol: .3, at: .54 }); }, ring: () => [0, .12, .5, .62].forEach(a => tone(1175, .1, { at: a, vol: .15, type: 'square' })), alarm: () => { for (let i = 0; i < 8; i++) tone(i % 2 ? 1700 : 1400, .06, { at: i * .08, vol: .15 }); }, horn: () => { tone(330, .18, { type: 'square', vol: .1 }); tone(330, .35, { type: 'square', vol: .1, at: .24 }); }, snip: () => [0, .14, .28].forEach(a => noise(.05, { f: 5000, vol: .3, at: a })), spray: () => noise(.6, { f: 6000, vol: .15 }), rocket: () => noise(2.4, { f: 250, to: 900, vol: .6 }), lift: () => tone(180, .9, { to: 260, vol: .12, type: 'triangle' }),
};
function bounce(e, big) { const n = node(e); const b = n && $('.bod', n); b?.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${big ? -60 : -30}px) rotate(3deg)` }, { transform: 'translateY(0)' }, { transform: 'translateY(-12px) rotate(-3deg)' }, { transform: 'translateY(0)' }], 520); }
function dance(x, y) { here().filter(e => e.look && e.pose !== 'bed' && Math.abs(e.x - x) < 620 && Math.abs(e.y - y) < 420).forEach((e, i) => { const b = $('.bod', node(e)); e.mouth = 'laugh'; drawEnt(e); $('.bod', node(e))?.animate([{ transform: 'rotate(0)' }, { transform: 'translate(-10px,-14px) rotate(-7deg)' }, { transform: 'rotate(0)' }, { transform: 'translate(10px,-14px) rotate(7deg)' }, { transform: 'rotate(0)' }], { duration: 800, iterations: 4, delay: i * 60 }).finished.then(() => { delete e.mouth; if (S) drawEnt(e); }, () => { }); }); fx(x, y - 160, 'note', 6); }
const music = (x, y, k) => { SAY[k]?.(); fx(x, y - 60, 'note', 4); dance(x, y); };

/* ---------- putting things down ---------- */
const falling = new Set();
const zoneAt = (x, y) => sc().floors.find(([a, b, c, d]) => x >= a - 40 && x <= b + 40 && y >= c - 4 && y <= d + 26);
function tops(e) { // every surface this ent could rest on: [prop, index, x1, x2, y, type]
  const o = []; for (const p of props()) (p.surf || []).forEach((f, i) => { const t = f[3], s = st(p); if (t === 'in' && !s.open) return; if (t === 'shut' && s.open) return; if (['seat', 'bed', 'bath', 'swing', 'slide'].includes(t)) return; if (t === 'stand' && !e.look && !T[e.k].pet) return; o.push([p, i, p.x + f[0], p.x + f[1], p.y + f[2], t]); }); return o;
}
function seat(e) { // snap to whatever is right here (used for the starting layout)
  const f = tops(e).find(q => Math.abs(q[4] - e.y) < 5 && e.x > q[2] - 6 && e.x < q[3] + 6); if (f) { e.at = f[0].id; e.si = f[1]; if (f[5] === 'in') e.in = f[0].id; e.y = f[4]; } else if (e.look) for (const p of props()) p.surf?.forEach((f, i) => { if (f[3] === 'seat' && Math.abs(p.y + f[2] - e.y) < 6 && Math.abs(p.x + (f[0] + f[1]) / 2 - e.x) < 40) { e.at = p.id; e.si = i; e.pose = 'seat'; e.y = p.y + f[2]; } });
}
const loose = e => { delete e.at; delete e.si; delete e.in; delete e.pose; };
function settle(e, quiet) {
  loose(e); const s = sz(e);
  if (e.look) { // sit, lie, bathe, slide
    let best, bd = 1e9; const hip = e.y - 54 * s;
    for (const p of props()) (p.surf || []).forEach((f, i) => { const t = f[3]; if (!['seat', 'bed', 'bath', 'slide'].includes(t)) return; const Y = p.y + f[2], x = clamp(e.x, p.x + f[0], p.x + f[1]), dx = Math.abs(e.x - x), dy = t === 'slide' ? e.y - Y : hip - Y; if (dx > 46 || dy > 74 || dy < -96) return; const taken = here().some(q => q !== e && q.at === p.id && q.si === i && q.look && (t === 'bed' || Math.abs(q.x - x) < 44)); const d = Math.abs(dy) + dx + (taken ? 500 : 0); if (d < bd && !(taken && (t === 'bed' || f[1] - f[0] < 90))) { bd = d; best = [p, i, x, Y, t]; } });
    if (best) { const [p, i, x, Y, t] = best; if (t === 'slide') return ride(e, p); e.at = p.id; e.si = i; e.pose = t; const f = p.surf[i]; e.x = t === 'bed' ? p.x + p.hx + 8 * s : f[4] || f[1] - f[0] < 90 ? p.x + (f[0] + f[1]) / 2 : x; e.y = p.port ? p.y - 236 + 122 * s : Y; if (f[4]) fxs(e); quiet || snd.drop(); drawEnt(e); if (p.move || p.hx) drawProp(p); order(); save(); return; }
  }
  const near = tops(e).filter(q => e.x > q[2] - 26 && e.x < q[3] + 26), snap = near.filter(q => (e.y - q[4] < 22 || e.look && ['stand', 'lift'].includes(q[5]) && e.y < q[0].y + 16) && e.y - q[4] > -60 + (e.look ? 0 : 16)).sort((a, b) => Math.abs(e.y - a[4]) - Math.abs(e.y - b[4]))[0]; let to = snap;
  const z = zoneAt(e.x, e.y); if (!to && !z) { // fall to the next thing below
    const fl = sc().floors.filter(f => e.x >= f[0] - 40 && e.x <= f[1] + 40 && f[2] + 30 > e.y).map(f => [null, 0, f[0], f[1], Math.min(f[3], f[2] + 44 + e.id % 5 * 12)]); to = [...near.filter(q => q[4] > e.y), ...fl].sort((a, b) => a[4] - b[4])[0];
    if (!to) { const f = [...sc().floors].sort((a, b) => Math.hypot(clamp(e.x, a[0], a[1]) - e.x, a[2] - e.y) - Math.hypot(clamp(e.x, b[0], b[1]) - e.x, b[2] - e.y))[0]; to = [null, 0, f[0], f[1], f[2] + 60]; } }
  if (to) { e.x = clamp(e.x, to[2] + 4, to[3] - 4); if (to[0]) { e.at = to[0].id; e.si = to[1]; if (to[5] === 'in') e.in = to[0].id; if (to[0].surf[to[1]][4]) SAY.boing(); } e.ty = to[4]; }
  else { e.x = clamp(e.x, z[0], z[1]); e.y = e.ty = clamp(e.y, z[2], z[3]); }
  if (T[e.k]?.float) { e.ty = Math.min(e.ty, e.y); } if (e.y >= e.ty - 2) { e.y = e.ty; delete e.ty; quiet || snd.drop(); landed(e); } else { e.vy = 0; falling.add(e); } drawEnt(e); order(); save();
}
function landed(e) { const p = e.at && prop(e.at); if (p && st(p).on && p.surf[e.si]?.[3] === 'hob') cookOn(p); if (p?.xray) refresh(p); if (e.look && p && p.surf[e.si][4]) drawEnt(e); }
const fxs = e => SAY.whee();
function ride(e, p) { const pts = p.path.map(([a, b]) => [p.x + a, p.y + b]), t0 = performance.now(); SAY.whee(); e.mouth = 'laugh'; e.pose = 'seat'; e.at = p.id; e.si = 0; drawEnt(e); order(); (function f() { if (e.sc !== S.scene || [...drags.values()].some(d => d.e === e)) { delete e.mouth; return; } const t = Math.min(1, (performance.now() - t0) / 1000), u = t * t * (pts.length - 1), i = Math.min(pts.length - 2, u | 0), v = u - i; e.x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * v; e.y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * v; place(e); if (t < 1) requestAnimationFrame(f); else { loose(e); delete e.mouth; e.x += 40; e.y = p.y + 30; settle(e); bounce(e); } })(); }
function give(e, c, slot, dx, dy) { loose(e); e.by = c.id; e.slot = slot; if (slot === 'b') { e.dx = dx; e.dy = dy; } node(e)?.remove(); held(e).forEach(h => h.sc = c.sc); e.sc = c.sc; drawEnt(c); bounce(root(c)); snd.pop(slot === 'h' ? 8 : 3); save(); }
function gone(e) { held(e).forEach(gone); S.ents.splice(S.ents.indexOf(e), 1); const r = e.by && byId(e.by); node(e)?.remove(); if (r) drawEnt(r); }
function become(e, k, c) { e.k = k; delete e.st; if (c) e.c = c; else delete e.c; drawEnt(e); }
function eat(e, c) { // three bites, then yum
  const s = sz(c), t = T[e.k], pet = !c.look, x = pet ? c.x - T[c.k].w * .3 : c.x, y = pet ? c.y - T[c.k].h * .5 : c.y - (c.pose === 'seat' ? 96 : 148) * s; loose(e); e.x = x; e.y = y + t.h * .5; e.busy = 1; drawEnt(e); g('ents').append(node(e)); let n = 0;
  (function bite() { const q = node(e); if (n < 3) { noise(.09, { f: 900, vol: .3 }); if (!pet) { c.mouth = 'open'; drawEnt(c); setTimeout(() => { if (c.mouth === 'open') { c.mouth = 'yum'; drawEnt(c); } }, 130); } else bounce(c); n++; if (q) q.style.clipPath = `inset(-10% ${n * 32}% -10% -10%)`; setTimeout(bite, 280); return; } gone(e); snd.coin(); fx(c.x, y - 60, 'heart', 3, 70); setTimeout(() => { delete c.mouth; if (S.ents.includes(c)) drawEnt(c); save(); }, 700); })();
}
const HATS = { h: 'h', f: 'f', b: 'k' };
function drop(e, d) {
  const t = T[e.k], small = !e.look ? t.w <= 104 && !t.ride && !t.big : e.look.size === 'baby';
  const L0 = [...here().filter(c => c !== e && !hidden(c)), ...S.ents.filter(c => c.by && c.look && c.sc === S.scene && root(c) !== e)].sort((a, b) => b.y - a.y);
  const pos = c => { if (!c.by) return [c.x, c.y, c.pose === 'seat' || c.pose === 'bath']; const r = byId(c.by); if (r.by || c.slot[0] !== 'r') return null; const q = T[r.k].ride[+c.slot[1]]; return [r.x + q[0], r.y + q[1], q[2] !== 'stand']; };
  for (const c of L0) {
    const p0 = pos(c); if (!p0) continue; const [cx, cy, sit] = p0, s = sz(c), m = e.look ? 0 : t.h * .45, off = sit ? 52 : 0, near = (x, y, r) => Math.hypot(e.x - cx - x * s, e.y - m - cy - (y + off) * s) < r;
    if (c.look && !e.look) {
      const bed = c.pose === 'bed'; if (bed && Math.hypot(e.x - cx, e.y - m - cy + 20) > 90) continue; const head = bed || near(0, -170, 78 * s + 20), body = near(0, -100, 86);
      if (t.use && (head || body)) return tool(e, c, d); if (t.eat && (head || near(0, -146, 72))) return eat(e, c); if (t.magic && (head || body)) return magic(e, c, d); if (bed) continue;
      if (t.fit && (head || body)) { const l = c.look, n = [l.fit, l.oc, l.bc]; [l.fit, l.oc, l.bc] = [e.c[0], e.c[1], e.c[2] || l.bc]; e.c = n; e.x = cx + 90; e.y = c.y; if (c.by) e.y = cy + 40; drawEnt(c); bounce(root(c)); snd.sparkle(); fx(cx, cy - 120, 'sparkle', 6); return settle(e); }
      if (t.wear && (t.wear === 'b' ? body || head : near(0, -190, 90 * s + 16))) { const sl = HATS[t.wear]; held(c).filter(h => h.slot === sl).forEach(h => { delete h.by; delete h.slot; h.x = cx + 90; h.y = cy - 60; settle(h); }); return give(e, c, sl); }
      if (small) for (const q of ['l', 'r']) if (!held(c).some(h => h.slot === q) && near(HAND[q][0], HAND[q][1], 52)) return give(e, c, q);
    } else if (c.look && e.look && small && c.look.size !== 'baby') { for (const q of ['l', 'r']) if (!held(c).some(h => h.slot === q) && Math.hypot(e.x - cx - HAND[q][0] * s, e.y - 40 - cy - (HAND[q][1] + off) * s) < 56) return give(e, c, q); }
    else if (!c.look && !c.by) {
      const q = T[c.k]; if (e.look && q.ride) { let b, bd = 120; q.ride.forEach((r, i) => { if (held(c).some(h => h.slot === 'r' + i)) return; const D = Math.hypot(e.x - c.x - r[0], (e.y - (r[2] === 'stand' ? 0 : 54 * sz(e)) - c.y - r[1]) * .9); if (D < bd) { bd = D; b = i; } }); if (b !== undefined) { SAY.whee(); return give(e, c, 'r' + b); } }
      if (!e.look) { const over = Math.abs(e.x - c.x) < q.w * .5 && e.y > c.y - q.h - 20 && e.y < c.y + 24; if (!over) continue; if (t.eat && q.pet && c.at !== e.at) return eat(e, c); if (t.magic) return magic(e, c, d); if (t.water && c.k === 'plant') { c.st = 1 + (c.st || 0) % 2; drawEnt(c); pour(e); return back(e, d); } if ((q.hold || c.k === 'basketb') && small && !q.pet) return give(e, c, 'b', clamp(e.x - c.x, -30, 28), c.k === 'basketb' ? -22 : -38); }
    }
  }
  if (t?.water) for (const p of props()) if (p.tap?.grow && Math.abs(p.x - e.x) < 110 && Math.abs(p.y - e.y) < 110) { pour(e); const s = st(p); s.g = 3; setTimeout(() => { refresh(p); fx(p.x, p.y - 40, 'leaf', 5); snd.sparkle(); save(); }, 500); return back(e, d); }
  if (t?.clean) { fx(e.x, e.y - 20, 'sparkle', 5); SAY.swish(); }
  settle(e);
}
const back = (e, d) => { e.x = d.x0; e.y = d.y0; loose(e); if (d.p0) { const c = byId(d.p0[0]); if (c && c.sc === S.scene) return give(e, c, d.p0[1], d.p0[2], d.p0[3]); } seat(e); if (!e.at) return settle(e); drawEnt(e); order(); save(); };
const pour = e => { SAY.water(); fx(e.x + 30, e.y - 30, 'drops', 7, 50); };
function tool(e, c, d) {
  const l = c.look, u = T[e.k].use, y = c.y - 170 * sz(c), next = (k, a) => l[k] = a[(a.indexOf(l[k]) + 1) % a.length];
  if (u === 'cut') { next('hair', HAIR); SAY.snip(); fx(c.x, y, 'hair', 7); } else if (u === 'dye') { l.hc = HC[e.st || 0]; if (l.hair === 'none') l.hair = 'curl'; SAY.spray(); fx(c.x, y, 'bubble', 6); } else if (u === 'dry') { SAY.whirr(); fx(c.x, y, 'sparkle', 6); c.mood = 1; } else if (u === 'paint') { l.paint = PAINT[(PAINT.indexOf(l.paint || '') + 1) % PAINT.length]; SAY.paint(); fx(c.x, y, 'star', 4); } else if (u === 'plaster') { l.plaster = !l.plaster; snd.pop(6); fx(c.x, y, 'heart', 3); } else if (u === 'heart') { SAY.heart(); fx(c.x, c.y - 100 * sz(c), 'heart', 5); } else if (u === 'temp') { SAY.beep(); c.mood = c.mood === 5 ? 0 : 5; fx(c.x, y, 'star', 3); } else { SAY.blub(); c.mood = 1; l.plaster = false; fx(c.x, y, 'heart', 6); }
  drawEnt(c); bounce(root(c)); back(e, d);
}
function magic(e, c, d) {
  snd.sparkle(); setTimeout(snd.sparkle, 140); const y = c.y - 110; fx(c.x, y, 'star', 10, 140); if (c.look) { const [f, o, b] = pick(GARMENTS); Object.assign(c.look, { fit: f, oc: pick(OC), bc: b || pick(OC), hair: pick(HAIR), hc: pick(HC) }); } else { const cat = T[c.k].cat, l = Object.keys(T).filter(k => T[k].cat === cat && k !== c.k && !T[k].fit && !T[k].magic); if (!held(c).length) become(c, pick(l)); } drawEnt(c); bounce(root(c), 1); back(e, d);
}

/* ---------- tapping a person, animal or thing ---------- */
const COL = k => /\bc = '#/.test(T[k].d + (T[k].front || '')), tintable = k => COL(k) ? pick(OC.slice(0, 9)) : undefined;
function poke(e) {
  const r = root(e), t = T[e.k], [px, py] = e.by ? [r.x, r.y - 60] : [e.x, e.y];
  if (e.look) { bounce(r); if (e.pose === 'bed') { tone(110, .7, { to: 80, vol: .25 }); return; } e.mood = ((e.mood || 0) + 1) % MOOD.length; const p = (e.look.size === 'baby' ? 700 : e.look.size === 'kid' ? 480 : 300) + e.id % 7 * 24, m = MOOD[e.mood]; if (m === 'sad') tone(p, .5, { type: 'triangle', to: p * .6 }); else if (m === 'cross') tone(p * .5, .3, { type: 'sawtooth', to: p * .45, vol: .12 }); else { tone(p, .12, { type: 'triangle', to: p * 1.4 }); tone(p * 1.2, .18, { type: 'triangle', to: p * 1.7, at: .13 }); } drawEnt(e); if (m === 'love') fx(px, py - 200 * sz(e), 'heart', 3); save(); return; }
  if (t.st) { e.st = ((e.st || 0) + 1) % t.st; drawEnt(e); } if (r === e || !r.look) bounce(e);
  if (t.lay) { const v = t.say; tone(v[0], .3, { type: 'sawtooth', to: v[1], vol: .12 }); if (count() < MAXT) { const o = thing(t.lay, S.scene, e.x + rnd(-70, 70), e.y - 20); S.ents.push(o); settle(o); fx(o.x, o.y - 40, 'star', 3); } }
  else if (t.say) { const v = t.say; for (let i = 0; i < v[2]; i++) tone(v[0], v[3] || .13, { type: 'sawtooth', to: v[1], at: i * .16, vol: .13 }); } else if (t.tune) music(px, py, t.tune);
  else if (t.gift) { const l = Object.keys(T).filter(k => ['Toys', 'Dress up'].includes(T[k].cat) && k !== 'gift'); if (!e.by) { const k = pick(l); become(e, k, tintable(k)); fx(px, py - 40, 'star', 9, 130); snd.win(); bounce(e, 1); } } else if (t.horn) SAY.horn(); else if (t.flash) { noise(.08, { f: 5000, vol: .4 }); const f = el('div', { class: 'flash' }); document.body.append(f); setTimeout(() => f.remove(), 350); } else if (t.cheer) { snd.win(); fx(px, py - 60, 'star', 9, 150); } else if (t.bubbles) { SAY.blub(); fx(px, py - 30, 'bubble', 8, 120); } else if (t.water) pour(e); else if (t.coin) { snd.coin(); fx(px, py - 20, 'coin', 4); } else if (t.magic) { snd.sparkle(); fx(px, py - 50, 'sparkle', 7); } else if (t.clean) { SAY.swish(); fx(px, py - 10, 'sparkle', 5); } else snd.pop(e.id % 8); save();
}

/* ---------- tapping furniture ---------- */
const count = () => S.ents.filter(e => e.sc === S.scene && !e.look).length;
function spawn(k, x, y, c = tintable(k)) { if (count() >= MAXT) { snd.no(); toast('It’s full here! Drag some things to Put away.'); return; } const o = thing(k, S.scene, x, y, c); if (k === 'icecream') o.st = rnd(6) | 0; if (k === 'outfit') o.c = pick(GARMENTS); S.ents.push(o); settle(o, true); bounce(o); return o; }
const cooked = e => { const t = T[e.k]; return t?.cook; };
function cookOn(p) { const s = st(p); SAY.sizzle(); const l = occupants(p).filter(e => cooked(e) && e.at === p.id && p.surf[e.si][3] === 'hob'); setTimeout(() => { if (!l.length || !S) return; l.filter(e => S.ents.includes(e) && e.at === p.id && e.sc === S.scene && (s.on || p.tap.cook === 'push')).forEach(e => { become(e, cooked(e)); bounce(e); fx(e.x, e.y - 50, 'steam', 4, 40); SAY.ding(); }); save(); }, 1800); }
function useProp(id, act) {
  const p = prop(id), s = st(p), t = p.tap, x = p.x, y = p.y; if (!t) return; const say = () => t.say && SAY[t.say]?.(); if (t.fxs) fx(x, y - 110, t.fxs, 6); if (t.fx) fx(x, y - 60, t.fx, 4, 60);
  if (t.night) { S.night = !S.night; S.night ? tone(500, .6, { to: 200 }) : snd.sparkle(); drawArt(); props().forEach(drawProp); lights(); order(); return save(); }
  if (t.light) { s.off = !s.off; snd.tap(); } else if (t.tog) { s.on = !s.on; if (s.on || !['water', 'fire', 'whirr'].includes(t.say)) say(); if (t.wash && s.on) { const [a, b] = [x, y - 100]; fx(a, b, 'bubble', 5); } if (t.dance && s.on) dance(x, y + (p.y % 660 ? 0 : 600)); }
  else if (t.cyc) { s[t.cyc] = ((s[t.cyc] || 0) + 1) % t.n; say(); if (t.tv && s.ch) seq([0, 7, 12], {}, .1); if (t.cyc === 'n' && t.say === 'sand' && s.n === 3) { snd.win(); fx(x, y - 100, 'star', 6); } }
  else if (t.spawn) { say(); if (t.spawn.length) { const k = pick(t.spawn), o = spawn(k, x + t.dx + rnd(-24, 24), y + t.dy); if (o && t.say === 'claw') { fx(x, y - 80, 'star', 7); snd.win(); } } }
  else if (t.grow) { s.g = (s.g || 0) + 1; snd.pop(s.g * 2); if (s.g > 3) { s.g = 0; for (const q of [-34, 34]) spawn(t.grow, x + q, y - 30); snd.win(); } else fx(x, y - 30, 'leaf', 3, 50); }
  else if (t.door) { s.open = !s.open; snd.tap(); tone(s.open ? 260 : 340, .12, { to: s.open ? 340 : 220, type: 'triangle', vol: .2 }); if (s.open) restock(p); }
  else if (t.stove) { if (act === 'hob' && !t.micro) { s.on = !s.on; snd.tap(); if (s.on) cookOn(p); } else if (s.bake) return; else { s.open = !s.open; snd.tap(); if (!s.open) { const l = occupants(p).filter(e => e.in === p.id && !e.look); if (l.length) { s.bake = 1; SAY.whirr(); const sn = S.scene; setTimeout(() => { delete s.bake; l.forEach(e => { if (!S.ents.includes(e) || e.in !== p.id) return; if (cooked(e)) { e.k = cooked(e); delete e.c; delete e.st; } }); s.open = true; if (S.scene === sn) { refresh(p); SAY.ding(); fx(x, y - 60, 'steam', 5, 60); } save(); }, 2200); } } } }
  else if (t.cook) { if (t.cook === 'toggle') { s.on = !s.on; if (s.on) { say(); cookOn(p); } else SAY.swish(); } else if (!s.busy) { say(); s.busy = 1; const l = occupants(p), sn = S.scene; setTimeout(() => { delete s.busy; if (S.scene !== sn) return; let ok; l.filter(e => S.ents.includes(e) && e.at === p.id && !e.look).forEach(e => { const j = T[e.k].juice; if (t.cook === 'blend' ? j : cooked(e)) { ok = 1; t.cook === 'blend' ? become(e, 'smoothie', j) : become(e, cooked(e)); if (t.cook === 'blend') { e.x += 62; settle(e); } bounce(e, 1); } }); ok ? SAY.ding() : snd.pop(2); refresh(p); save(); }, 1300); } }
  else if (t.washm) { if (s.busy) return; if (s.open === undefined || !s.open) { s.open = true; snd.tap(); } else { s.open = false; snd.tap(); const l = occupants(p).filter(e => e.in === p.id && !e.look); if (l.length) { s.busy = 1; const sn = S.scene; SAY.water(); SAY.whirr(); setTimeout(() => { delete s.busy; s.open = true; l.forEach(e => { if (T[e.k].fit) e.c = [e.c[0], pick(OC), pick(OC)]; else if (COL(e.k)) e.c = pick(OC); }); if (S.scene === sn) { refresh(p); fx(x, y - 90, 'bubble', 9, 120); SAY.ding(); } save(); }, 2600); } } }
  else if (t.keys) { const n = act ? +act.slice(1) : null; if (n === null) { SAY.tune(); dance(x, y); } else { tone(262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][n] / 12), .7, { type: 'triangle', vol: .3 }); fx(x - 100 + n * 22, y - 110, 'note', 1, 20); s.k = n; setTimeout(() => { if (s.k === n) { delete s.k; if (prop(id) === p) drawProp(p); } }, 180); } }
  else if (t.swing) { s.go = !s.go; if (s.go) SAY.whee(); else snd.tap(); } else if (t.lift) return useLift(p, act); else if (t.rocket) return launch(p); else { say(); if (t.dance) dance(x, y); if (!t.say) snd.pop(4); const n = g('ents').querySelector(`[data-prop="${p.id}"]`); n?.firstElementChild?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.04,.95)' }, { transform: 'scale(.97,1.04)' }, { transform: 'scale(1,1)' }], 320); if (t.fxs === 'leaf' || t.fxs) return; }
  refresh(p); save();
}
function restock(p) { if (!p.stock?.length) return; const s = st(p); if (occupants(p).some(e => e.in === p.id) || count() + p.stock.length > MAXT || (s.stocked && !['milk', 'icelolly', 'fish'].includes(p.stock[0]) && Date.now() - s.stocked < 6e4)) return; s.stocked = Date.now(); const ins = p.surf.map((f, i) => [f, i]).filter(([f]) => f[3] === 'in'), per = Math.ceil(p.stock.length / ins.length); p.stock.forEach((q, j) => { const [k, c] = Array.isArray(q) ? q : [q], tall = k === 'outfit', [f, i] = p.hang ? tall ? ins[0] : ins.at(-1) : ins[j / per | 0], row = p.hang ? p.stock.filter(a => Array.isArray(a) === tall) : p.stock.slice((j / per | 0) * per, ((j / per | 0) + 1) * per), n = p.hang ? row.indexOf(q) : j % per; const o = thing(k, S.scene, p.x + f[0] + (f[1] - f[0]) * (n + .5) / row.length, p.y + f[2], c || (k === 'outfit' ? pick(GARMENTS) : tintable(k))); o.at = o.in = p.id; o.si = i; S.ents.push(o); drawEnt(o); }); }
function useLift(p, act) {
  const s = st(p), all = props().filter(q => q.tap?.lift && Math.abs(q.x - p.x) < 60), up = act === 'up' ? 1 : act === 'down' ? -1 : p.lvl < p.top ? 1 : -p.top, q = all.find(a => a.lvl === p.lvl + up); if (!q || s.shut) return; const s2 = st(q), l = occupants(p); s.shut = s2.shut = 1; SAY.lift(); refresh(p); refresh(q);
  setTimeout(() => { l.filter(e => S.ents.includes(e) && e.at === p.id && ![...drags.values()].some(d => d.e === e)).forEach(e => { e.at = q.id; e.y += q.y - p.y; e.x += q.x - p.x; }); flyTo(cam.x + W / cam.z / 2, clamp(cam.y + H / cam.z / 2 + q.y - p.y, -1e4, 1e4)); }, 650); setTimeout(() => { delete s.shut; delete s2.shut; if (prop(p.id) !== p) return; SAY.ding(); refresh(p); refresh(q); save(); }, 1500);
}
function launch(p) {
  const s = st(p); if (s.on) return; s.on = 1; SAY.rocket(); refresh(p); const ns = [...g('ents').children].filter(n => n.dataset.prop === p.id || n.dataset.front === p.id || occupants(p).some(e => n.dataset.id == e.id)), z = p.y, y0 = p.y, l = occupants(p), t0 = performance.now(), sn = S.scene, D = 7000; const ey = l.map(e => e.y);
  (function f() { if (S.scene !== sn) { l.forEach((e, i) => { e.y = ey[i]; }); p.y = y0; delete p.z; delete s.on; return; } const t = Math.min(1, (performance.now() - t0) / D), h = 780 * Math.sin(Math.PI * t) ** 1.4 + (t < 1 ? rnd(-2, 2) : 0); p.z = z; p.y = y0 - h; ns.slice(0, 0); for (const n of g('ents').children) if (n.dataset.prop === p.id || n.dataset.front === p.id) n.setAttribute('transform', `translate(${p.x} ${p.y})`); l.forEach((e, i) => { if (e.at === p.id) { e.y = ey[i] - h; place(e); } }); if (h > 200 && !pinch && !fingers.size) { const ty = p.y - H / cam.z * .5; cam.y += (ty - 200 - cam.y) * .06; show(); } if (t < 1) requestAnimationFrame(f); else { p.y = y0; delete p.z; l.forEach((e, i) => { if (e.at === p.id) e.y = ey[i]; }); delete s.on; refresh(p); snd.bump(); fx(p.x, p.y, 'steam', 10, 200); snd.win(); save(); } })();
}

/* ---------- fingers: several children can drag at once; two fingers on anything pinch ---------- */
const drags = new Map(), fingers = new Map(); let pinch = null;
function grab(pid, e, ev, moved) { const [x, y] = pt(ev), r = root(e); let ox = e.x - x, oy = e.y - y; if (e.by) { const b = svg.querySelector(`#ents [data-id="${e.id}"]`)?.getBoundingClientRect(); ox = 0; oy = b ? (b.bottom - ev.clientY) / cam.z : 40; } if (e.pose === 'bed') { ox = 0; oy = 90; } drags.set(pid, { e, pid, sx: ev.clientX, sy: ev.clientY, t: performance.now(), moved: false, ox: clamp(ox, -160, 160), oy: clamp(oy, -40, 260), x0: e.by ? r.x + 90 : e.x, y0: e.y, p0: e.by && [e.by, e.slot, e.dx, e.dy] }); if (moved) lift(drags.get(pid)); }
function lift(d) { const e = d.e; d.moved = true; falling.delete(e); delete e.vy; delete e.ty; const p = e.at && prop(e.at); if (e.by) { const c = byId(e.by); e.sc = c.sc; delete e.by; delete e.slot; drawEnt(c); } if (e.pose === 'seat' || e.pose === 'bath') d.oy = Math.max(d.oy + 20, 40); loose(e); if (p && (p.move || p.xray || p.hx)) drawProp(p); drawEnt(e); node(e).classList.add('drag'); order(); snd.pop(1); bagMode(); }
function startPinch() { const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; vx = vy = 0; }
view.addEventListener('pointerdown', ev => {
  ev.preventDefault(); closeDrawer(); glide = null; vx = vy = 0; try { view.setPointerCapture(ev.pointerId); } catch { } const t = ev.target, id = t.closest?.('[data-id]')?.dataset.id, pr = t.closest?.('[data-prop],[data-front]'), now = performance.now(), F = { x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, t: now, moved: false, prop: pr && (pr.dataset.prop || pr.dataset.front), act: t.closest?.('[data-act]')?.dataset.act };
  // a second finger landing just after the first is a pinch, whatever it lands on
  const early = [...drags.values()].find(d => !d.moved && now - d.t < 350); if (early && !fingers.size) { drags.delete(early.pid); fingers.set(early.pid, { x: early.sx, y: early.sy, sx: early.sx, sy: early.sy, t: early.t, moved: true }); }
  if (fingers.size === 1 && !pinch) { const [o] = fingers.values(); if (!id || now - o.t < 350) { o.moved = F.moved = true; fingers.set(ev.pointerId, F); return startPinch(); } } if (fingers.size >= 2) return;
  if (id) { const e = byId(id); if (!e || e.busy || [...drags.values()].some(d => d.e === e)) return; return grab(ev.pointerId, e, ev); } fingers.set(ev.pointerId, F);
});
view.addEventListener('pointermove', ev => {
  const d = drags.get(ev.pointerId); if (d) { d.cx = ev.clientX; d.cy = ev.clientY; if (!d.moved) { if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 8) return; lift(d); } follow(d); $('#bag').classList.toggle('hot', overBag(ev)); return; }
  const f = fingers.get(ev.pointerId); if (!f) return; const now = performance.now(), dx = ev.clientX - f.x, dy = ev.clientY - f.y; f.x = ev.clientX; f.y = ev.clientY;
  if (pinch && fingers.size > 1) { const [a, b] = [...fingers.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.x -= (mx - pinch.mx) / cam.z; cam.y -= (my - pinch.my) / cam.z; pinch.mx = mx; pinch.my = my; zoomAt(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, mx, my); return; }
  if (!f.moved) { if (Math.hypot(ev.clientX - f.sx, ev.clientY - f.sy) < 8) return; f.moved = true; f.l = now; return; } const dt = Math.max(1, now - (f.l || now)); f.l = now; vx = vx * .5 - dx / cam.z / dt * 500; vy = vy * .5 - dy / cam.z / dt * 500; cam.x -= dx / cam.z; cam.y -= dy / cam.z; show();
});
function follow(d) { const e = d.e, [x, y] = pt({ clientX: d.cx, clientY: d.cy }), s = sc(); e.x = clamp(x + d.ox, 24, s.w - 24); e.y = clamp(y + d.oy, s.top - 200, 670); place(e); }
function finish(d) { node(d.e)?.classList.remove('drag'); if (d.moved) settle(d.e, true); }
function up(ev) {
  const d = drags.get(ev.pointerId); if (d) { drags.delete(ev.pointerId); bagMode(); if (!d.moved) return ev.type === 'pointerup' && poke(d.e); node(d.e)?.classList.remove('drag'); if (ev.type === 'pointerup' && overBag(ev)) return putAway(d.e); return drop(d.e, d); }
  const f = fingers.get(ev.pointerId); if (!f) return; fingers.delete(ev.pointerId); if (pinch) { pinch = null; crisp(); for (const o of fingers.values()) { o.moved = true; o.l = performance.now(); } return; } if (performance.now() - (f.l || 0) > 90) vx = vy = 0; if (!f.moved && ev.type === 'pointerup') { vx = vy = 0; if (f.prop) useProp(f.prop, f.act); }
}
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
view.addEventListener('wheel', ev => { ev.preventDefault(); glide = null; if (ev.ctrlKey || !ev.deltaX && Math.abs(ev.deltaY) >= 50) zoomAt(cam.z * Math.exp(-ev.deltaY * (ev.ctrlKey ? .01 : .0016)), ev.clientX, ev.clientY); else { cam.x += ev.deltaX / cam.z; cam.y += ev.deltaY / cam.z; show(); } }, { passive: false });
addEventListener('keydown', e => { const k = { '+': 1.25, '=': 1.25, '-': .8 }[e.key]; if (k) zoomAt(cam.z * k, W / 2, H / 2); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { cam.x += m[0] * 90; cam.y += m[1] * 90; show(); } });

/* ---------- the toy box ---------- */
const bag = el('button', { id: 'bag', onclick: () => drawer ? closeDrawer() : openDrawer() }); let drawer = null, tab = 'People', page = {};
const TABS = ['People', 'Clothes', 'Dress up', 'Food', 'Animals', 'Toys', 'Things', 'Rides'];
function bagMode() { const away = [...drags.values()].some(d => d.moved); bag.className = away ? 'away' : ''; bag.innerHTML = away ? 'Put away here' : icon('bag') + 'Toy box'; }
const overBag = ev => { const r = bag.getBoundingClientRect(); return ev.clientX > r.left - 10 && ev.clientX < r.right + 10 && ev.clientY > r.top - 6; };
function putAway(e) { snd.gulp(1.2); if (e.look) { [...held(e)].forEach(h => { if (h.look) { delete h.by; delete h.slot; h.sc = null; } else gone(h); }); node(e)?.remove(); loose(e); e.sc = null; } else { held(e).filter(h => h.look).forEach(h => { delete h.by; delete h.slot; h.x = e.x; h.y = e.y; settle(h, true); }); gone(e); } save(); }
function closeDrawer() { if (drawer) page[tab] = $('.things', drawer).scrollLeft; drawer?.remove(); drawer = null; }
const mid = () => [clamp(cam.x + W / cam.z / 2 + rnd(-90, 90), 40, sc().w - 40), cam.y + (H - 200) / cam.z * .42];
const thumb = (k, c) => { const t = T[k], w = Math.max(t.w, 40) + 12, h = t.h + 14, z = Math.max(w, h * .82, 58); return `<svg viewBox="${-z / 2} ${-t.h / 2 - z * .6} ${z} ${z * 1.2}">${art(k, 0, c)}</svg>`; };
// drag a thing straight up out of the drawer, or just tap it
function pullable(b, make) { b.addEventListener('pointerdown', ev => { let on = 1; const x = ev.clientX, y = ev.clientY, mv = e => { if (!on || e.pointerId !== ev.pointerId) return; const dy = e.clientY - y; if (dy < -16 && -dy > Math.abs(e.clientX - x)) { off(); const o = make([e.clientX / cam.z + cam.x, e.clientY / cam.z + cam.y], true); if (!o) return; closeDrawer(); try { b.releasePointerCapture(e.pointerId); view.setPointerCapture(e.pointerId); } catch { } grab(e.pointerId, o, e, true); const d = drags.get(e.pointerId); d.ox = 0; d.oy = (o.look ? 120 : T[o.k].h / 2); d.cx = e.clientX; d.cy = e.clientY; follow(d); } }, off = () => { on = 0; removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); }); }
function bring(e, [x, y], hold) { if (e.by) { const c = byId(e.by); delete e.by; delete e.slot; if (c.sc === S.scene) drawEnt(c); } node(e)?.remove(); falling.delete(e); loose(e); e.sc = S.scene; held(e).forEach(h => h.sc = S.scene); e.x = x; e.y = y; drawEnt(e); if (!hold) { settle(e, true); snd.whoosh(); } return e; }
function openDrawer() {
  closeDrawer(); snd.tap(); const things = el('div', { class: 'things' }), tabs = el('div', { class: 'tabs' }, ...TABS.map(t => el('button', { 'aria-pressed': String(t === tab), onclick: () => { closeDrawer(); tab = t; openDrawer(); } }, t)), el('button', { class: 'x', onclick: () => { snd.tap(); closeDrawer(); } }, 'Close'));
  if (tab === 'People') { things.append(el('div', {}, el('button', { class: 'p new', 'aria-label': 'Make someone new', html: icon('plus') + '<b>New</b>', onclick: () => { closeDrawer(); maker(null); } })));
    const ps = S.ents.filter(e => e.look), rank = e => e.sc === null ? 0 : e.sc === S.scene ? 1 : 2; ps.sort((a, b) => rank(a) - rank(b)).forEach((e, i) => { const b = el('button', { class: 'p', 'aria-label': 'Bring person ' + (i + 1) + ' here', html: `<svg viewBox="-84 -290 168 300">${`<g transform="scale(${.4 + sz(e) * .6})">${person(e.look)}</g>`}</svg>`, onclick: () => { closeDrawer(); bring(e, mid()); } }); pullable(b, (at, h) => bring(e, at, h)); things.append(el('div', {}, b, el('button', { class: 'ed', onclick: () => { closeDrawer(); maker(e); } }, 'Change'))); }); }
  else { const l = tab === 'Clothes' ? GARMENTS.map(c => ['outfit', c]) : Object.keys(T).filter(k => T[k].cat === tab).map(k => [k, tintable(k)]); l.forEach(([k, c]) => { const b = el('button', { 'aria-label': 'Add ' + k, html: thumb(k, c), onclick: () => { const [x, y] = mid(); if (spawn(k, x, y, c)) snd.whoosh(); } }); pullable(b, ([x, y]) => { if (count() >= MAXT) return snd.no(), toast('It’s full here! Drag some things to Put away.'), null; const o = thing(k, S.scene, x, y, c); S.ents.push(o); drawEnt(o); return o; }); things.append(b); }); }
  drawer = el('div', { id: 'draw' }, tabs, things); document.body.append(drawer); things.scrollLeft = page[tab] || 0; $('[aria-pressed=true]', tabs)?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function maker(e) {
  const l = e ? { ...e.look } : { hair: pick(HAIR), hc: pick(HC), fit: pick(FIT), skin: pick(SKIN.slice(0, 5)), oc: pick(OC), bc: pick(OC), face: pick(FACE), size: 'kid' }, box = el('div', { class: 'maker' }), pv = document.createElementNS(NS, 'svg'), f = el('div', { class: 'f' }), pane = el('div', { class: 'pane' }); pv.setAttribute('viewBox', '-96 -296 192 310'); l.size ||= 'kid'; let part = 'Hair';
  const dr = () => { pv.innerHTML = `<g transform="scale(${.4 + SIZE[l.size] * .6})">${person(l)}</g>`; }, sw = (key, a) => el('div', { class: 'sw' }, ...a.map(c => el('button', { style: 'background:' + c, 'aria-label': key + ' ' + c, 'aria-pressed': String(l[key] === c), onclick: () => { l[key] = c; snd.tap(); dr(); fillPane(); } })));
  const pickr = (key, a, vb, q = {}) => el('div', { class: 'opts' }, ...a.map(v => el('button', { 'aria-label': key + ' ' + (v || 'none'), 'aria-pressed': String((l[key] || '') === v), html: `<svg viewBox="${vb}">${person({ ...l, ...q, [key]: v })}</svg>`, onclick: () => { l[key] = v; snd.pop(4); dr(); fillPane(); } })));
  const fillPane = () => { const y = pane.firstElementChild?.scrollTop, HEAD = '-92 -296 184 184'; pane.replaceChildren(...({ Hair: () => [pickr('hair', HAIR, HEAD), sw('hc', HC)], Face: () => [pickr('face', FACE, HEAD), pickr('paint', PAINT, HEAD)], Clothes: () => [pickr('fit', FIT, '-80 -150 160 160'), sw('oc', OC), sw('bc', OC)], Body: () => [sw('skin', SKIN), el('div', { class: 'sizes' }, ...['baby', 'kid', 'adult'].map(v => el('button', { class: 'w', 'aria-pressed': String(l.size === v), onclick: () => { l.size = v; snd.pop(5); dr(); fillPane(); } }, { baby: 'Baby', kid: 'Child', adult: 'Grown-up' }[v])))] })[part]()); if (y) pane.firstElementChild.scrollTop = y; };
  const tabs = el('div', { class: 'mt' }, ...['Hair', 'Face', 'Clothes', 'Body'].map(t => el('button', { 'aria-pressed': String(t === part), onclick: ev => { part = t; snd.tap(); [...tabs.children].forEach(b => b.setAttribute('aria-pressed', String(b === ev.currentTarget))); fillPane(); } }, t))); f.append(tabs, pane); box.append(pv, f); dr(); fillPane();
  modal({ title: e ? 'New look' : 'Make a person', body: box, buttons: [['Done', () => { if (e) { e.look = l; if (e.sc === S.scene) { drawEnt(e); bounce(root(e)); order(); } } else { if (S.ents.filter(q => q.look).length >= MAXP) return toast('That’s a full house already!'); const [x, y] = mid(), n = { id: nid++, look: l, sc: S.scene, x, y }; S.ents.push(n); settle(n, true); } snd.sparkle(); save(); }]] }); $('.card', [...document.querySelectorAll('.veil')].at(-1)).classList.add('wide');
}
const places = () => { closeDrawer(); mapView(S.scene, S.night, n => { snd.whoosh(); if (n !== S.scene) go(n); }); };
function tidy() {
  closeDrawer(); modal({ title: 'Tidy up?', text: 'Tidying puts the toys, food and furniture here back to how they started. People stay as they are.', buttons: [['Tidy this place', () => { const n = S.scene; held; S.ents.filter(e => e.look && e.by && e.sc === n && !byId(e.by).look).forEach(e => { const r = root(e); delete e.by; delete e.slot; e.x = r.x; e.y = r.y; }); S.ents = S.ents.filter(e => e.look || e.sc !== n || root(e).look); S.f[n] = {}; S.ents.push(...stock(n)); S.ents.filter(e => e.look && e.sc === n && !e.by).forEach(loose); S.seen[n] = 0; go(n); snd.sparkle(); }], ['Keep playing', null, 'quiet'], ['Start the whole world again', () => modal({ title: 'Really start again?', text: 'Everyone you made will be gone, in every place.', buttons: [['Keep my world', null], ['Start again', () => { S = null; clearTimeout(sv); try { localStorage.removeItem('games.' + KEY); localStorage.removeItem('games.world.v1'); } catch { } location.reload(); }, 'quiet']] }), 'quiet']] });
}
const far = () => { const s = sc(), out = cam.z <= zmin() * 1.05; flyTo(cam.x + W / cam.z / 2, out ? cam.y + H / cam.z / 2 + 200 : cam.y + H / cam.z / 2, out ? z0() : zmin()); };
bagMode(); document.body.append(bag); bar(iconBtn('map', 'Go somewhere else', places), iconBtn('zoom', 'See everything, or come closer', far), gap(), iconBtn('restart', 'Tidy up', tidy));
go(S.scene, true); if (!store.get('world.hi2')) { store.set('world.hi2', 1); toast('Drag anything. Tap things to use them. Pinch to zoom in and out. Tap the map to visit 12 places!', 6500); }

/* ---------- every frame ---------- */
loop(dt => {
  if (!S) return;
  for (const e of [...falling]) { if (e.sc !== S.scene || e.by) { falling.delete(e); continue; } e.vy += (sc().low ? 620 : 2800) * dt; e.y += e.vy * dt; if (e.y >= e.ty) { e.y = e.ty; if (e.vy > 300) { e.vy *= -.28; snd.drop(); } else { falling.delete(e); delete e.vy; delete e.ty; landed(e); order(); save(); } } place(e); }
  if (glide) { glide.t = Math.min(1, glide.t + dt / .55); const u = 1 - (1 - glide.t) ** 3, a = glide.a, cx = a.x + W / a.z / 2 + (glide.x + W / glide.z / 2 - a.x - W / a.z / 2) * u, cy = a.y + H / a.z / 2 + (glide.y + H / glide.z / 2 - a.y - H / a.z / 2) * u; cam.z = a.z + (glide.z - a.z) * u; cam.x = cx - W / cam.z / 2; cam.y = cy - H / cam.z / 2; show(); if (glide.t === 1) { glide = null; crisp(); } }
  let ex = 0, ey = 0; for (const d of drags.values()) if (d.moved) { const m = 48; ex = d.cx < m ? -1 : d.cx > W - m ? 1 : 0; ey = d.cy < m ? -1 : d.cy > H - m && !bag.classList.contains('hot') ? 1 : 0; if (ex || ey) { cam.x += ex * 520 / cam.z * .7 * dt; cam.y += ey * 420 / cam.z * .7 * dt; show(); follow(d); } }
  if (!fingers.size && !drags.size && Math.abs(vx) + Math.abs(vy) > 12) { cam.x += vx * dt; cam.y += vy * dt; const f = Math.exp(-dt * 4.5); vx *= f; vy *= f; show(); }
});
window.__l = { get S() { return S; }, go, useProp, cam, props, scr, settle, drop, drawEnt, flyTo, show, crisp, z0, zmin, get K() { return K; }, T, count };
