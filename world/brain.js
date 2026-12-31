// How everybody gets about: finding the way through doors, stairs and lifts, and deciding what to do next.
import { clamp, rnd, pick } from '../shared/ui.js';
import { THINGS as T } from './things.js';
const RT = new WeakMap(); export const rt = e => { let r = RT.get(e); if (!r) RT.set(e, r = { dir: 0, dist: rnd(9), wait: rnd(1, 7), blink: rnd(4), s: 0 }); return r; };
let W; export const setWorld = w => { W = w; };
const SEATS = ['seat', 'bed', 'bath'];
export const zoneAt = (x, y, F = W.sc().floors) => { let b = -1, bd = 1e9; F.forEach(([a, c, t, u], i) => { const d = Math.hypot(x - clamp(x, a, c), (y - clamp(y, t, u)) * 1.4); if (d < bd) { bd = d; b = i; } }); return b; };
export const spot = e => { const p = e.at && W.prop(e.at); return p ? [e.x, Math.max(e.y, p.y + 12)] : [e.x, e.y]; };
function route(a, b) { if (a === b) return []; const L = W.sc().links.filter(l => !l.k.startsWith('pass')), prev = new Map([[a, null]]), q = [a]; while (q.length) { const z = q.shift(); for (const l of L) { const o = l.a === z ? l.b : l.b === z ? l.a : -1; if (o < 0 || prev.has(o)) continue; prev.set(o, [z, l]); if (o === b) { const r = []; let c = b; while (prev.get(c)) { const [pz, k] = prev.get(c); r.unshift({ l: k, rev: k.a !== pz }); c = pz; } return r; } q.push(o); } } return null; }
/* Set off for a place. goal is what to do on arriving. */
export function walkTo(e, x, y, goal, run, secret) { // secret: the passage to go through at the end
  const r = rt(e), F = W.sc().floors, [sx, sy] = spot(e), a = zoneAt(sx, sy), b = zoneAt(x, y), way = route(a, secret ? zoneAt(W.prop(secret[0]).x, W.prop(secret[0]).y + 20) : b); if (!way) return false; if (e.look && (e.at || e.pose)) W.standUp(e);
  const path = []; for (const { l, rev } of way) { if (l.k === 'door') path.push({ x: l.x, y: clamp(l.y + (e.id * 37 % 5 - 2) * 14, 0 + F[l.a][2] + 40, F[l.a][3] - 40) }); else { const from = rev ? l.q : l.p, to = rev ? l.p : l.q, last = path.at(-1); if (l.k === 'lift' && last?.via === 'lift') last.to = to; else { const p = W.prop(from); path.push({ x: p.x, y: p.y + 10, via: l.k, from, to, up: !rev }); } } }
  if (secret) { const p = W.prop(secret[0]); path.push({ x: p.x, y: p.y + 10, via: 'pass', from: secret[0], to: secret[1] }); } const f = F[b]; path.push({ x: clamp(x, f[0], f[1]), y: clamp(y, f[2], f[3]) }); r.path = path; r.goal = goal || null; r.run = run; r.act = null; r.talk = null; return true;
}
export const stop = e => { const r = rt(e); r.path = r.goal = r.act = r.talk = null; delete r.trip; r.a = 1; };
const say = (e, k, s = 2.2) => { const r = rt(e); r.bub = k; r.bubT = s; }, act = (e, a, s) => { const r = rt(e); r.act = a; r.actT = s; r.actS = s; };
export const doAct = act, bubble = say;
const free = (p, i) => !W.here().some(q => q.at === p.id && (q.si || 0) === i && q.look) && !W.here().some(q => q.look && rt(q).goal?.p === p && rt(q).goal.i === i);
export function sitGoal(e, p, i) { const f = p.surf[i], x = p.x + (f[1] - f[0] < 90 ? (f[0] + f[1]) / 2 : clamp(e.x - p.x, f[0] + 20, f[1] - 20)); return [x, p.y + 18, { t: 'sit', p, i, x }]; }
export const seatOf = p => (p.surf || []).findIndex((f, i) => (SEATS.includes(f[3]) || f[3] === 'slide' || f[3] === 'stand' && f[4]) && free(p, i));
function arrive(e) {
  const r = rt(e), g = r.goal; r.goal = r.path = null; r.wait = rnd(1.5, 5); if (!g) return;
  if (g.t === 'sit') { if (W.sit(e, g.p, g.i, g.x)) r.wait = g.p.surf[g.i][3] === 'bed' ? rnd(18, 45) : rnd(9, 26); } else if (g.t === 'use') { act(e, 'reach', .7); r.dir = Math.sign(g.p.x - e.x); setTimeout(() => W.use(g.p, e), 300); r.wait = rnd(3, 8); } else if (g.t === 'talk') { const o = g.o; if (Math.hypot(o.x - e.x, o.y - e.y) > 190 || rt(o).path) return; chat(e, o); } else if (g.t === 'pet') { act(e, 'reach', 1.4); r.dir = Math.sign(g.o.x - e.x); W.fx(g.o.x, g.o.y - T[g.o.k].h, 'heart', 3); W.hop(g.o); } else if (g.t === 'eat' && W.canTake(g.o)) W.eat(g.o, e); else if (g.t === 'play' && W.canTake(g.o)) { W.hold(g.o, e); act(e, 'dance', 3.2); setTimeout(() => W.putDown(g.o, e), 6500 + rnd(5e3)); r.wait = 12; }
}
const TOPIC = ['heart', 'star', 'note', 'smile', 'sun', 'cake', 'cat', 'ball', 'icecream', 'dog', 'pizza', 'toyrocket', 'gift', 'butterfly', 'unicorn', 'hotair'];
export function chat(a, b) { const n = 2 + (rnd(3) | 0), A = rt(a), B = rt(b); if (!a.pose) A.dir = Math.sign(b.x - a.x); if (!b.pose) B.dir = Math.sign(a.x - b.x); A.talk = { o: b, n: n * 2, t: 0 }; B.wait = Math.max(B.wait, n * 3 + 2); A.wait = n * 3 + 2; }
/* What shall I do? Things nearby are offered with a weight, and one is drawn from the hat. */
function decide(e) {
  const r = rt(e), F = W.sc().floors, z = zoneAt(...spot(e)), f = F[z], night = W.night(), o = [], add = (w, fn) => w > 0 && o.push([w, fn]), near = p => Math.abs(p.x - e.x) < 1000 && Math.abs(p.y - e.y) < 700, baby = e.look.size === 'baby';
  if (e.pose && rnd() < .45) { r.wait = rnd(6, 14); if (e.pose !== 'bed' && rnd() < .5) say(e, pick(TOPIC)); return; }
  add(5, () => walkTo(e, rnd(f[0], f[1]), rnd(f[2] + 40, f[3])));
  const doors = W.sc().links.filter(l => l.a === z || l.b === z); if (!baby) add(doors.length ? 3.2 : 0, () => { const l = pick(doors), q = F[l.a === z ? l.b : l.a]; walkTo(e, rnd(q[0], q[1]), rnd(q[2] + 40, q[3])); });
  const P = W.props().filter(near), seats = P.map(p => [p, seatOf(p)]).filter(q => q[1] >= 0), kind = t => seats.filter(([p, i]) => t(p.surf[i])); const go = l => { const [p, i] = pick(l), [x, y, g] = sitGoal(e, p, i); walkTo(e, x, y, g); };
  const chairs = kind(q => q[3] === 'seat' && !q[4]), beds = kind(q => q[3] === 'bed'), fun = kind(q => q[4] || q[3] === 'slide'), kidF = e.look.size !== 'adult' ? 1.8 : .5; add(chairs.length && 3.4, () => go(chairs)); add(beds.length && (night ? 9 : .25), () => go(beds)); add(fun.length && 3 * kidF, () => go(fun));
  const ppl = W.here().filter(q => q.look && q !== e && q.pose !== 'bed' && !rt(q).path && near(q)); add(ppl.length && 4, () => { const q = pick(ppl), [x, y] = spot(q), d = e.x < q.x ? -1 : 1; walkTo(e, x + d * 105, y + (q.at ? 20 : rnd(-8, 8)), { t: 'talk', o: q }); });
  const toys = P.filter(p => p.fun && !W.hush(p)); add(toys.length && 2.4, () => { const p = pick(toys); walkTo(e, p.x + rnd(-30, 30), p.y + 26, { t: 'use', p }); });
  const it = W.here().filter(q => !q.look && !q.in && W.canTake(q) && near(q)), food = it.filter(q => T[q.k].eat && T[q.k].cat === 'Food'), toy = it.filter(q => T[q.k].cat === 'Toys' && T[q.k].w < 90), pets = it.filter(q => T[q.k].pet); add(food.length && .5, () => { const q = pick(food), [x, y] = spot(q); walkTo(e, x, y + 14, { t: 'eat', o: q }); }); add(toy.length && 1.3 * kidF, () => { const q = pick(toy), [x, y] = spot(q); walkTo(e, x + 20, y + 14, { t: 'play', o: q }); }); add(pets.length && 1.6, () => { const q = pick(pets), [x, y] = spot(q); walkTo(e, x + (e.x < x ? -80 : 80), y + 4, { t: 'pet', o: q }); });
  add(1.4, () => { act(e, pick(['wave', 'jump', 'dance', 'look']), 1.8); r.wait = rnd(2, 5); }); add(1, () => { say(e, pick(TOPIC)); r.wait = rnd(2, 6); });
  let n = rnd(o.reduce((s, q) => s + q[0], 0)); for (const [w, fn] of o) if ((n -= w) <= 0) { fn(); break; } if (!r.path && r.wait <= 0) r.wait = rnd(2, 5);
}
function wander(e) { // animals
  const r = rt(e), t = T[e.k], f = W.sc().floors[zoneAt(e.x, e.y)], boss = W.focus(); r.wait = rnd(2, 9); if (e.at || t.float || !f) { if (rnd() < .4) W.hop(e); return; } if ((e.k === 'dog' || e.k === 'cat') && boss && !boss.by && rnd() < .5 && zoneAt(...spot(boss)) === zoneAt(e.x, e.y)) return walkTo(e, boss.x + (e.x < boss.x ? -110 : 110), spot(boss)[1] + 16);
  if (rnd() < .3) return W.hop(e); const d = t.w > 100 ? 200 : 130; walkTo(e, clamp(e.x + rnd(-d, d), f[0], f[1]), clamp(e.y + rnd(-50, 50), f[2] + 20, f[3]));
}
/* moves one person or animal along; true while something is happening */
export function think(e, dt, auto) {
  const r = rt(e); if (r.actT > 0 && (r.actT -= dt) <= 0) r.act = null; if (r.bubT > 0 && (r.bubT -= dt) <= 0) r.bub = null;
  if (r.trip) return trip(e, r, dt);
  if (r.path) {
    const q = r.path[0], t = T[e.k], v = (e.look ? (r.run ? 400 : e === W.focus() ? 290 : 135) * (e.look.size === 'baby' ? .6 : e.look.size === 'kid' ? .92 : 1) : t.ride && !t.pet ? 330 : t.w > 90 ? 80 : 95), dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy * 1.5), s = v * dt;
    if (Math.abs(dx) > 6) r.dir = Math.sign(dx); r.dist += Math.min(s, d); if (d <= s) { e.x = q.x; e.y = q.y; r.path.shift(); if (q.via) { r.trip = { ...q, t: 0 }; r.dir = 0; return true; } if (!r.path.length) { r.path = null; W.moved(e); e.look ? arrive(e) : 0; } } else { e.x += dx / d * s; e.y += dy / d * s; } return true;
  }
  if (r.talk) { const k = r.talk; if ((k.t -= dt) <= 0) { if (!k.n-- || !W.here().includes(k.o) || Math.hypot(k.o.x - e.x, k.o.y - e.y) > 240) { r.talk = null; } else { const who = k.n % 2 ? e : k.o; say(who, pick(TOPIC), 1.25); act(who, 'talk', 1.2); if (!k.n && rnd() < .5) { W.fx((e.x + k.o.x) / 2, e.y - 220, 'heart', 3); } k.t = 1.5; } } return true; }
  if (auto && (r.wait -= dt) <= 0) e.look ? decide(e) : wander(e); return false;
}
function trip(e, r, dt) { // going up or down: stairs, ladder or lift
  const k = r.trip, p = W.prop(k.from), q = W.prop(k.to); k.t += dt; if (k.via === 'lift') { if (!k.go) { k.go = 1; e.at = p.id; e.si = 0; e.x = p.x; e.y = p.y - 8; W.liftGo(p, q); } if (e.at === q.id && k.t > 1.5 || k.t > 5) { delete e.at; delete e.si; e.y = q.y + 12; delete r.trip; } return true; }
  const lad = k.via === 'ladder', T1 = lad ? 1.5 : p.rise ? 1.350 : .85, T2 = .8, rise = lad ? 470 : k.via === 'pass' ? 8 : p.rise || 92; if (k.via === 'pass' && !k.go) { k.go = 1; W.open(p); W.open(q); } if (k.t < T1) { const u = k.t / T1; e.at = p.id; e.si = 0; e.x = p.x; e.y = p.y - (k.up || !lad ? u * rise : -u * 20); r.a = clamp((1 - u) * 4, 0, 1); r.dist += dt * 160; } else if (k.t < T1 + T2) { const u = (k.t - T1) / T2; e.at = q.id; e.si = 0; e.x = q.x; e.y = q.y + 12 - (1 - u) * (lad ? (k.up ? -10 : 300) : 70); r.a = clamp(u * 4, 0, 1); r.dist += dt * 160; } else { delete e.at; delete e.si; e.x = q.x; e.y = q.y + 12; r.a = 1; delete r.trip; } W.trip?.(e); return true;
}
