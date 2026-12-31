// The jointed animal. Every part keeps its own layers (fur, paint, grime, foam, water, cream), so it can wave its arms about without smudging your work.
import { SPECIES, drawings, nailsOf, BOX, SHOULDER, NECK, EYE, LIPS } from './animals.js';
import { INK, U, withPen, dk, lt } from '../world/draw.js';
import { clamp, rnd, pick } from '../shared/ui.js';
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; // older iPads
const NS = 'http://www.w3.org/2000/svg', HS = 1.2, HY = 34;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export async function raster(svg, [x, y, w, h], z) {
  const im = new Image(), u = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="${Math.ceil(w * z)}" height="${Math.ceil(h * z)}" viewBox="${x} ${y} ${w} ${h}">${svg}</svg>`], { type: 'image/svg+xml' }));
  im.src = u; try { await im.decode(); } catch { await new Promise(r => { im.onload = im.onerror = r; }); }
  const c = canvas(w * z, h * z); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c;
}
const still = c => window.createImageBitmap ? createImageBitmap(c).catch(() => c) : c; // a picture that will not change is cheaper to draw from
const layer = (b, z) => { const c = canvas(b[2] * z, b[3] * z), g = c.getContext('2d'); return { c, g, z, on: 0 }; };
const ORDER = ['tail', 'body', 'armL', 'armR', 'head'], EFF = ['grime', 'wet', 'foam', 'cream'];
// Scratch space comes in sizes: copying a small canvas is quick, and a brush only ever needs a small one.
const pads = {}; const pad = (w, h) => { let n = 192; while (n < w || n < h) n *= 1.5; n = Math.ceil(n); return pads[n] ||= (() => { const c = canvas(n, n); return { c, g: c.getContext('2d') }; })(); };
const MUCK = { mud: ['#8a5c38', '#744a2b', '#9b6d44'], grass: ['#6f9b45', '#8a5c38', '#557f35'], jam: ['#c9364f', '#8f2f63', '#dc5a4a'], dust: ['#b79f7f', '#a38a68', '#c7b291'], choc: ['#5a3524', '#6e432d', '#4a2a1c'] };
export const BITS = { mud: ['twig', 'leaf', 'burr'], grass: ['leaf', 'burr', 'daisy'], jam: ['plaster', 'sweet', 'leaf'], dust: ['burr', 'twig', 'leaf'], choc: ['sweet', 'star', 'plaster'] };

export class Rig {
  constructor(name) { this.name = name; this.S = SPECIES[name]; this.pose = { armL: .34, armR: .34, tilt: 0, lift: 0, squash: 0, lean: 0, tail: 0, nod: 0 }; this.eyes = { open: 1, want: 1, kind: 'rest', x: 0, y: 0, wink: 0 }; this.mouth = 'sad'; this.parts = {}; this.bits = []; this.x = 0; this.y = 0; this.hair = 0; this.nailsAt = nailsOf(name); }
  async load(z) {
    const zs = { head: z, body: z * .8, arm: z * .8, tail: z * .7 }, made = {};
    await Promise.all(['tail', 'body', 'arm', 'head'].map(async k => { const d = drawings(this.name, k), b = BOX[k], [base, lines, mask] = await Promise.all([raster(d.base, b, zs[k]), raster(d.lines, b, zs[k]), raster(d.mask, b, zs[k])]); made[k] = { base: await still(base), lines: await still(lines), mask: await still(mask) }; }));
    this.top = await raster(this.S.top(), BOX.head, z); this.topZ = z;
    for (const id of ORDER) {
      const k = id.slice(0, 3) === 'arm' ? 'arm' : id, b = BOX[k], q = zs[k], p = this.parts[id] = { id, k, b, z: q, ...made[k], flat: canvas(b[2] * q, b[3] * q), paint: layer(b, q), dirty: null, pts: [], m: new DOMMatrix(), inv: new DOMMatrix() };
      p.fg = p.flat.getContext('2d'); for (const e of EFF) if (e !== 'cream' || id === 'head') p[e] = layer(b, q * .62); { const e = p.grime.c, m = p.small = canvas(e.width, e.height); m.getContext('2d').drawImage(p.mask, 0, 0, b[2] * q, b[3] * q, 0, 0, b[2] * q * .62, b[3] * q * .62); }
      const g = 6, W = Math.ceil(b[2] / g), H = Math.ceil(b[3] / g), c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(p.mask, 0, 0, W, H); p.hit = { g, W, H, d: x.getImageData(0, 0, W, H).data }; this.touch(p);
    }
    this.place();
    for (const p of this.all()) for (let y = p.b[1] + 12; y < p.b[1] + p.b[3]; y += 24) for (let x = p.b[0] + 12; x < p.b[0] + p.b[2]; x += 24) { if (!this.solid(p, x, y)) continue; const w = p.m.transformPoint({ x, y }), t = this.at(w.x, w.y); if (t && t.p === p) p.pts.push({ x, y, grime: 0, foam: 0, wet: 0, cream: 0, paint: 0 }); }
    return this;
  }
  free() { for (const p of Object.values(this.parts)) for (const k of [p.flat, p.small, ...['paint', ...EFF].map(e => p[e]?.c)]) if (k) k.width = 0; } // hand the memory back straight away: tablets do not have much
  all() { return ORDER.map(k => this.parts[k]); }
  /* where everything is just now */
  place() {
    const o = this.pose, M = new DOMMatrix().translate(this.x, this.y - o.lift).rotate(o.lean * 57.3).scale(1 + o.squash * .5, 1 - o.squash), P = this.parts, T = this.S.tailAt; this.M = M;
    P.tail.m = M.translate(...T).rotate(o.tail * 57.3); P.body.m = M;
    P.armR.m = M.translate(...SHOULDER).rotate(-o.armR * 57.3); P.armL.m = M.scale(-1, 1).translate(...SHOULDER).rotate(-o.armL * 57.3);
    P.head.m = M.translate(0, NECK[1] + HY + o.nod).rotate(o.tilt * 57.3).scale(HS, HS).translate(0, -NECK[1]);
    for (const p of this.all()) p.inv = p.m.inverse();
  }
  solid(p, x, y) { const h = p.hit, u = Math.floor((x - p.b[0]) / h.g), v = Math.floor((y - p.b[1]) / h.g); return u >= 0 && v >= 0 && u < h.W && v < h.H && h.d[(v * h.W + u) * 4 + 3] > 100; }
  at(x, y, only) { for (let i = 4; i >= 0; i--) { const p = this.parts[ORDER[i]]; if (only && !only.includes(p.id)) continue; const q = p.inv.transformPoint({ x, y }); if (this.solid(p, q.x, q.y)) return { p, x: q.x, y: q.y }; } return null; }
  near(x, y, r) { return this.all().map(p => { const q = p.inv.transformPoint({ x, y }); return { p, x: q.x, y: q.y, r: p.k === 'head' ? r / HS : r }; }).filter(t => t.x > t.p.b[0] - t.r && t.x < t.p.b[0] + t.p.b[2] + t.r && t.y > t.p.b[1] - t.r && t.y < t.p.b[1] + t.p.b[3] + t.r); }

  /* ---- putting things on and taking them off ---- */
  touch(p, x0, y0, x1, y1) { const r = x0 === undefined ? [0, 0, p.flat.width, p.flat.height] : [Math.max(0, Math.floor((x0 - p.b[0]) * p.z) - 2), Math.max(0, Math.floor((y0 - p.b[1]) * p.z) - 2), Math.min(p.flat.width, Math.ceil((x1 - p.b[0]) * p.z) + 2), Math.min(p.flat.height, Math.ceil((y1 - p.b[1]) * p.z) + 2)]; if (r[2] <= r[0] || r[3] <= r[1]) return; const d = p.dirty; p.dirty = d ? [Math.min(d[0], r[0]), Math.min(d[1], r[1]), Math.max(d[2], r[2]), Math.max(d[3], r[3])] : r; }
  /* draw fn into a layer, kept inside the animal (and inside `clip` if there is one) */
  put(p, name, [x0, y0, x1, y1], fn, { clip, alpha = 1, free, op } = {}) {
    const l = p[name]; if (!l) return; const z = l.z, X = Math.max(0, Math.floor((x0 - p.b[0]) * z)), Y = Math.max(0, Math.floor((y0 - p.b[1]) * z)), W = Math.min(l.c.width, Math.ceil((x1 - p.b[0]) * z)) - X, H = Math.min(l.c.height, Math.ceil((y1 - p.b[1]) * z)) - Y; if (W <= 0 || H <= 0) return;
    const { c: scratch, g: sg } = pad(W, H); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, W, H); sg.save(); sg.beginPath(); sg.rect(0, 0, W, H); sg.clip(); sg.setTransform(z, 0, 0, z, -X - p.b[0] * z, -Y - p.b[1] * z); if (clip) sg.clip(...clip); fn(sg); sg.restore();
    if (!free) { sg.globalCompositeOperation = 'destination-in'; const m = z === p.z ? p.mask : p.small, w = Math.min(W, m.width - X), h = Math.min(H, m.height - Y); sg.drawImage(m, X, Y, w, h, 0, 0, w, h); }
    l.g.globalAlpha = alpha; if (op) l.g.globalCompositeOperation = op; l.g.drawImage(scratch, 0, 0, W, H, X, Y, W, H); l.g.globalAlpha = 1; l.g.globalCompositeOperation = 'source-over'; l.on = 1; this.touch(p, x0, y0, x1, y1);
  }
  rub(p, name, x, y, r, a = 1) { // soft-edged eraser
    const l = p[name]; if (!l || !l.on) return; const g = l.g, z = l.z, X = (x - p.b[0]) * z, Y = (y - p.b[1]) * z, q = r * z, f = g.createRadialGradient(X, Y, q * .55, X, Y, q); f.addColorStop(0, `rgba(0,0,0,${a})`); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(X - q, Y - q, 2 * q, 2 * q); g.globalCompositeOperation = 'source-over'; this.touch(p, x - r, y - r, x + r, y + r);
  }
  clear(name, only) { for (const p of only || this.all()) { const l = p[name]; if (l) { l.g.clearRect(0, 0, l.c.width, l.c.height); l.on = 0; this.touch(p); } for (const q of p.pts) q[name] = 0; } }
  flag(p, name, x, y, r, v) { let n = 0; const rr = r * r; for (const q of p.pts) if ((q.x - x) ** 2 + (q.y - y) ** 2 < rr && q[name] !== v) { q[name] = v; n++; } return n; }
  count(name, only) { let a = 0, b = 0; for (const p of only ? [this.parts[only]] : this.all()) for (const q of p.pts) { b++; if (q[name]) a++; } return [a, b]; }
  splat(kind) {
    const C = MUCK[kind], seen = this.all().filter(p => p.pts.length);
    for (const p of seen) {
      const n = { head: 10, body: 8, armL: 3, armR: 3, tail: 2 }[p.id];
      for (let i = 0; i < n; i++) {
        const q = pick(p.pts), r = p.k === 'head' ? rnd(26, 52) : rnd(26, 58), c = pick(C), a = [...Array(11)].map((_, k) => [k / 11 * 6.283, r * rnd(.72, 1.12)]), sq = rnd(.7, 1), pts = a.map(([t, d]) => [q.x + Math.cos(t) * d, q.y + Math.sin(t) * d * sq]), dots = [...Array(5)].map(() => { const t = rnd(6.28), d = r * rnd(1.15, 1.6); return [q.x + Math.cos(t) * d, q.y + Math.sin(t) * d * sq, rnd(4, 9)]; });
        const blob = g => { g.beginPath(); pts.forEach((v, k) => { const w = pts[(k + 1) % 11], m = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2]; k ? g.quadraticCurveTo(v[0], v[1], m[0], m[1]) : g.moveTo(m[0], m[1]); }); const v = pts[0], w = pts[1]; g.quadraticCurveTo(v[0], v[1], (v[0] + w[0]) / 2, (v[1] + w[1]) / 2); g.closePath(); };
        this.put(p, 'grime', [q.x - r * 1.8, q.y - r * 1.8, q.x + r * 1.8, q.y + r * 1.8], g => { g.fillStyle = c; g.strokeStyle = dk(c, .4); g.lineWidth = 5; blob(g); g.fill(); g.stroke(); for (const d of dots) { g.beginPath(); g.arc(d[0], d[1], d[2], 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); } g.fillStyle = lt(c, .28); g.beginPath(); g.ellipse(q.x - r * .3, q.y - r * .32 * sq, r * .26, r * .13, -.5, 0, 7); g.fill(); });
        this.flag(p, 'grime', q.x, q.y, r * .95, 1);
      }
    }
    this.bits = []; const taken = [], spots = { head: 4, body: 3, armL: 1, armR: 1, tail: 1 };
    for (const p of seen) for (let i = 0, t = 0; i < spots[p.id] && t < 40; t++) { const q = pick(p.pts), w = p.m.transformPoint(q); if (taken.some(o => Math.hypot(o.x - w.x, o.y - w.y) < 120) || p.id === 'head' && Math.hypot(Math.abs(q.x) - EYE.x, q.y - EYE.y) < 86 || q.y > -40 && p.id === 'body') continue; taken.push(w); this.bits.push({ p: p.id, x: q.x, y: q.y, k: pick(BITS[kind]), r: rnd(-.8, .8) }); i++; }
  }
  /* wild tufts of fur round the edge, for the clippers */
  fluff() {
    const out = [], base = canvas(1, 1), bg = base.getContext('2d', { willReadFrequently: true });
    for (const p of this.all()) { const { g, W, H, d } = p.hit, on = (u, v) => u >= 0 && v >= 0 && u < W && v < H && d[(v * W + u) * 4 + 3] > 100, l = [];
      for (let v = 2; v < H - 2; v += 2) for (let u = 2; u < W - 2; u += 2) { if (!on(u, v)) continue; let nx = 0, ny = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (!on(u + a, v + b)) { nx += a; ny += b; } const m = Math.hypot(nx, ny); if (m < 34) continue; l.push([p.b[0] + (u + .5) * g, p.b[1] + (v + .5) * g, nx / m, ny / m]); }
      l.sort(() => Math.random() - .5); for (const [x, y, nx, ny] of l) { const w = p.m.transformPoint({ x: x + nx * 34, y: y + ny * 34 }), q = p.m.transformPoint({ x, y }); if (q.y > -90 || this.at(w.x, w.y) || this.at(q.x, q.y)?.p !== p || out.some(o => Math.hypot(o.wx - q.x, o.wy - q.y) < 74)) continue; bg.clearRect(0, 0, 1, 1); bg.drawImage(p.base, (x - nx * 24 - p.b[0]) * p.z, (y - ny * 24 - p.b[1]) * p.z, 1, 1, 0, 0, 1, 1); const c = bg.getImageData(0, 0, 1, 1).data; if (c[0] + c[1] + c[2] < 130) c.set([90, 80, 100]); out.push({ p: p.id, x: x - nx * 10, y: y - ny * 10, a: Math.atan2(ny, nx), c: `rgb(${c[0]},${c[1]},${c[2]})`, wx: q.x, wy: q.y, l: rnd(.85, 1.25), o: rnd(6) }); }
    } return out;
  }
  /* put the layers back together, only where something changed */
  bake() {
    for (const p of this.all()) {
      const d = p.dirty; if (!d) continue; p.dirty = null; const [X, Y, x1, y1] = d, W = x1 - X, H = y1 - Y, g = p.fg; g.clearRect(X, Y, W, H); g.drawImage(p.base, X, Y, W, H, X, Y, W, H);
      if (p.paint.on) { const { c: scratch, g: sg } = pad(W, H); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, scratch.width, scratch.height); sg.drawImage(p.paint.c, X, Y, W, H, 0, 0, W, H); sg.globalCompositeOperation = 'multiply'; sg.drawImage(p.lines, X, Y, W, H, 0, 0, W, H); sg.globalCompositeOperation = 'destination-in'; sg.drawImage(p.paint.c, X, Y, W, H, 0, 0, W, H); sg.globalCompositeOperation = 'source-over'; g.drawImage(scratch, 0, 0, W, H, X, Y, W, H); }
      for (const e of EFF) { const l = p[e]; if (!l || !l.on) continue; const k = l.z / p.z; g.globalAlpha = e === 'wet' ? .27 : 1; g.drawImage(l.c, X * k, Y * k, W * k, H * k, X, Y, W, H); } g.globalAlpha = 1;
    }
  }
  /* ---- drawing ---- */
  draw(g, look, wear = {}) {
    this.place(); this.bake(); const base = g.getTransform(), use = p => { const m = p.m; g.setTransform(base); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); }, P = this.parts, flat = p => { wear.before?.(g, p.id); g.drawImage(p.flat, p.b[0], p.b[1], p.b[2], p.b[3]); }, W = (slot, k) => wear.draw?.(g, slot, k), gems = p => wear.after?.(g, p.id);
    use(P.body); W('back', 'body'); use(P.tail); flat(P.tail); gems(P.tail); use(P.head); W('hair', 'behind'); W('hat', 'behind');
    use(P.body); flat(P.body); this.nails(g, 'body', look.nails, 0); W('feet', 'body'); W('clothes', 'body'); W('neck', 'body'); gems(P.body);
    for (const id of ['armL', 'armR']) { use(P[id]); flat(P[id]); this.nails(g, 'arm', look.nails, id === 'armL' ? 6 : 9); W('clothes', 'arm'); if (id === 'armR') W('hold', 'arm'); gems(P[id]); }
    use(P.head); flat(P.head); this.face(g, look); W('hair', 'head'); W('glasses', 'head'); W('hat', 'head'); gems(P.head); g.setTransform(base);
  }
  nails(g, k, on, from) { this.nailsAt[k].forEach((n, i) => { g.beginPath(); g.ellipse(n[0], n[1], n[2], n[3], 0, 0, 7); const c = on?.[from + i]; g.fillStyle = c || this.S.nail || '#fff6e6'; g.fill(); g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke(); if (c) { g.fillStyle = '#ffffffb0'; g.beginPath(); g.ellipse(n[0] - n[2] * .3, n[1] - n[3] * .3, n[2] * .3, n[3] * .24, -.4, 0, 7); g.fill(); } }); }
  face(g, look) {
    const e = this.eyes, S = this.S; g.drawImage(this.top, ...BOX.head); if (look.lipHint) { const p = lipPath(S); g.fillStyle = '#ff7f9755'; g.fill(p); g.setLineDash([9, 9]); g.lineWidth = 4; g.strokeStyle = '#c2476a'; g.stroke(p); g.setLineDash([]); } if (look.lipGloss) { g.strokeStyle = '#ffffffc0'; g.lineWidth = 6; g.lineCap = 'round'; const m = S.mouth || [0, -652, 46]; g.beginPath(); if (S.beak) { g.moveTo(-30, -752); g.quadraticCurveTo(-18, -764, -4, -764); } else { g.moveTo(m[0] - m[2] * .55, m[1] + 19); g.quadraticCurveTo(m[0] - m[2] * .3, m[1] + 26, m[0] - m[2] * .1, m[1] + 27); } g.stroke(); }
    this.drawMouth(g); for (const s of [-1, 1]) drawEye(g, s, e.wink && s === e.wink ? 0 : e.open, e, look, S.eye); if (look.cucumber) for (const s of [-1, 1]) if (look.cucumber[s < 0 ? 0 : 1]) cucumber(g, s * EYE.x, EYE.y + 2);
  }
  drawMouth(g) {
    const S = this.S, [x, y, w] = S.mouth || [0, -652, 46], m = this.mouth; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 7; const hole = (a, b, dy = 4) => { const q = new Path2D(); q.moveTo(x - a, y - 6 + dy); q.quadraticCurveTo(x, y + 6 + dy, x + a, y - 6 + dy); q.bezierCurveTo(x + a * .96, y + b * 1.4 + dy, x - a * .96, y + b * 1.4 + dy, x - a, y - 6 + dy); q.closePath(); g.fillStyle = '#7c2740'; g.fill(q); g.save(); g.clip(q); g.fillStyle = '#ff7f97'; g.beginPath(); g.ellipse(x, y + b + dy + 6, a * .7, b * .5, 0, 0, 7); g.fill(); g.restore(); g.stroke(q); };
    if (S.beak) { // a beak opens downwards
      if (m === 'happy' || m === 'wide' || m === 'ooh') { const d = m === 'wide' ? 46 : 28; g.fillStyle = '#7c2740'; g.beginPath(); g.moveTo(-40, -668); g.quadraticCurveTo(0, -590 + d, 40, -668); g.quadraticCurveTo(0, -622, -40, -668); g.fill(); g.stroke(); g.fillStyle = '#e9b23c'; g.beginPath(); g.moveTo(-30, -640); g.quadraticCurveTo(0, -604 + d * .6, 30, -640); g.quadraticCurveTo(0, -560 + d * 1.2, -30, -640); g.fill(); g.stroke(); }
      else { g.beginPath(); m === 'sad' ? (g.moveTo(-42, -676), g.quadraticCurveTo(0, -706, 42, -676)) : (g.moveTo(-50, -694), g.quadraticCurveTo(0, -652, 50, -694)); g.stroke(); } return;
    }
    if (m === 'happy') { hole(w * .8, 34); return; }
    if (m === 'wide') { const a = w * 1.15, h = 50; g.beginPath(); g.roundRect(x - a, y - 26, a * 2, h * 2, 44); g.fillStyle = '#7c2740'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff7f97'; g.beginPath(); g.ellipse(x, y + 74, a * .6, 26, 0, 0, 7); g.fill(); const n = 6, tw = a * 2 / n; for (let i = 0; i < n; i++) { const d = this.teeth?.[i] ?? 0; for (const r of [0, 1]) { g.fillStyle = d > 0 ? `rgb(${255 - 14 * d},${253 - 38 * d},${246 - 130 * d})` : '#fffdf6'; g.beginPath(); g.roundRect(x - a + i * tw + 1, r ? y + 38 : y - 28, tw - 2, r ? 40 : 40, 9); g.fill(); g.lineWidth = 3; g.strokeStyle = '#21161d88'; g.stroke(); } } g.restore(); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.roundRect(x - a, y - 26, a * 2, h * 2, 44); g.stroke(); return; }
    if (m === 'ooh') { g.beginPath(); g.ellipse(x, y + 12, 17, 21, 0, 0, 7); g.fillStyle = '#7c2740'; g.fill(); g.stroke(); return; }
    if (m === 'kiss') { g.beginPath(); g.moveTo(x - 4, y - 12); g.bezierCurveTo(x + 24, y - 12, x + 16, y + 6, x, y + 6); g.bezierCurveTo(x + 18, y + 6, x + 22, y + 26, x - 4, y + 24); g.stroke(); return; }
    g.beginPath(); if (m === 'sad') { g.moveTo(x - w * .7, y + 20); g.quadraticCurveTo(x, y - 14, x + w * .7, y + 20); }
    else if (w > 60) { g.moveTo(x - w, y - 4); g.quadraticCurveTo(x, y + 34, x + w, y - 4); } else { g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .5, y + 26, x, y); g.quadraticCurveTo(x + w * .5, y + 26, x + w, y); } g.stroke();
    if (m === 'tongue') { g.beginPath(); g.moveTo(x - 16, y + 14); g.bezierCurveTo(x - 20, y + 52, x + 20, y + 52, x + 16, y + 14); g.fillStyle = '#ff7f97'; g.fill(); g.stroke(); }
  }
}
export function tuft(g, c, k = 1) { // one clump, pointing along +x
  g.scale(k, 1); g.beginPath(); g.moveTo(-14, -34); g.quadraticCurveTo(30, -40, 54, -58); g.quadraticCurveTo(44, -34, 38, -24); g.quadraticCurveTo(62, -18, 82, -4); g.quadraticCurveTo(54, 0, 40, 8); g.quadraticCurveTo(54, 24, 60, 46); g.quadraticCurveTo(28, 30, -14, 34); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill();
}
export const lipPath = S => new Path2D(S.lips || LIPS);
export const lidPath = (() => { const p = new Path2D(); for (const s of [-1, 1]) { p.moveTo(s * EYE.x + EYE.a + 17, EYE.y - 22); p.ellipse(s * EYE.x, EYE.y - 22, EYE.a + 17, EYE.b + 28, 0, 0, 6.2832); } return p; })();
function cucumber(g, x, y) { g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = '#5fae4c'; g.beginPath(); g.arc(x, y, 60, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#d9f2b4'; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); g.fillStyle = '#b9dd8c'; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.047); g.beginPath(); g.ellipse(24, 0, 13, 7, 0, 0, 7); g.fill(); g.restore(); } }
const tri = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
export function iris(g, x, y, r, c) { // c is a colour or the name of a special lens
  if (c === 'rainbow') { const f = g.createConicGradient ? g.createConicGradient(0, x, y) : null; if (f) ['#ff5a5f', '#ffb52e', '#ffe14d', '#3fc77a', '#3aa6f0', '#a46bff', '#ff5a5f'].forEach((k, i) => f.addColorStop(i / 6, k)); g.fillStyle = f || '#3aa6f0'; } else if (c === 'galaxy') { const f = g.createRadialGradient(x, y, 4, x, y, r); f.addColorStop(.3, '#ff7ad9'); f.addColorStop(.65, '#6a4be0'); f.addColorStop(1, '#22206b'); g.fillStyle = f; } else g.fillStyle = { cat: '#c6e84a', heart: '#ff8fc0', star: '#5b8dff' }[c] || c;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (c[0] === '#') { g.fillStyle = lt(c, .3); g.beginPath(); g.ellipse(x, y + r * .56, r * .56, r * .32, 0, 0, 7); g.fill(); }
  g.lineWidth = 3.5; g.strokeStyle = '#21161d88'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = '#17101a';
  if (c === 'cat') { g.beginPath(); g.ellipse(x, y, r * .22, r * .8, 0, 0, 7); g.fill(); }
  else if (c === 'heart') { const s = r * .62; g.beginPath(); g.moveTo(x, y + s * .95); g.bezierCurveTo(x - s * 1.7, y - s * .1, x - s * .8, y - s * 1.15, x, y - s * .3); g.bezierCurveTo(x + s * .8, y - s * 1.15, x + s * 1.7, y - s * .1, x, y + s * .95); g.fill(); }
  else if (c === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.571, q = (i % 2 ? .34 : .74) * r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  else { g.beginPath(); g.arc(x, y, r * .6, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .34, y - r * .4, r * .28, 0, 7); g.fill(); g.globalAlpha *= .85; g.beginPath(); g.arc(x + r * .36, y + r * .36, r * .13, 0, 7); g.fill(); g.globalAlpha = 1;
  if (c === 'galaxy') { g.fillStyle = '#fff'; for (const [a, b] of [[-.5, .3], [.3, -.6], [.66, -.1], [-.1, .74]]) g.fillRect(x + a * r, y + b * r, 4, 4); }
}
const LASH = { flick: [[-.52, 26, 6], [-.2, 24, 6], [.12, 20, 5.5]], long: [[-.62, 38, 6], [-.4, 40, 6], [-.14, 38, 6], [.12, 32, 5.5], [.36, 24, 5]], big: [[-.66, 34, 11], [-.36, 40, 12], [-.02, 38, 12], [.3, 30, 10]], rainbow: [[-.66, 40, 10, '#ff5a7f'], [-.42, 42, 10, '#ff9d2e'], [-.16, 42, 10, '#ffd52e'], [.1, 38, 10, '#3fc77a'], [.36, 32, 10, '#3aa6f0']] };
export const LASHES = Object.keys(LASH);
export function drawEye(g, s, open, e, look, own) {
  const { a, b, y } = EYE, x = s * EYE.x, top = y - b + (1 - open) * b * 1.7; g.lineCap = g.lineJoin = 'round'; let ly, lx;
  if (open > .1) {
    g.save(); if (open < .98) { g.beginPath(); g.moveTo(x - a - 20, top + 14); g.quadraticCurveTo(x, top - 12, x + a + 20, top + 14); g.lineTo(x + a + 20, y + b + 20); g.lineTo(x - a - 20, y + b + 20); g.clip(); }
    g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); iris(g, x - s * 5 + e.x * 13, y + 3 + e.y * 12, 41, look.eye || own); g.fillStyle = '#2a103018'; g.beginPath(); g.ellipse(x, y - b, a * 1.1, b * .5, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.stroke(); g.restore();
    g.lineWidth = 10; g.strokeStyle = INK; g.beginPath(); if (open < .98) { const t = clamp((top - y + 6) / b, -1, 1), w = a * Math.sqrt(1 - t * t); g.moveTo(x - w, top + 9); g.quadraticCurveTo(x, top - 9, x + w, top + 9); } else g.ellipse(x, y, a, b, 0, 3.75, 5.67); g.stroke();
    if (look.lash) for (const [t, l, w, c] of LASH[look.lash]) { const an = -1.571 + (-t) * s * 1.35, k = open < .98 ? clamp((top - y) / b, -1, 1) : 0; lx = x + Math.cos(an) * a; ly = open < .98 ? top + 6 - Math.cos(an + 1.571) * 6 : y + Math.sin(an) * b; lash(g, lx, ly, an, l * (1 - Math.max(0, k + .4) * .5), w, c, s); }
  } else {
    g.lineWidth = 9; g.strokeStyle = INK; const cy = y + 16; g.beginPath();
    if (e.kind === 'happy') { g.moveTo(x - a * .82, cy + 6); g.quadraticCurveTo(x, cy - 50, x + a * .82, cy + 6); } else if (e.kind === 'tight') { g.moveTo(x + s * a * .7, cy - 30); g.lineTo(x - s * a * .62, cy - 4); g.lineTo(x + s * a * .7, cy + 20); } else { g.moveTo(x - a * .9, cy - 8); g.quadraticCurveTo(x, cy + 34, x + a * .9, cy - 8); } g.stroke();
    if (look.lash && e.kind !== 'tight') for (const [t, l, w, c] of LASH[look.lash]) { const u = -t * s * 1.3, up = e.kind === 'happy'; lash(g, x + u * a, up ? cy - 22 + u * u * 30 : cy + 13 - u * u * 22, (up ? -1.571 : 1.571) + u * (up ? .9 : -.9), l * .8, w, c, up ? s : -s); }
  }
}
function lash(g, x, y, an, l, w, c, s) { const ex = x + Math.cos(an) * l, ey = y + Math.sin(an) * l, k = s * l * .3; const seg = (q, col) => { g.lineWidth = q; g.strokeStyle = col; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (ex - x) * .5 - Math.sin(an) * -k * .3, y + (ey - y) * .6, ex + k, ey - Math.abs(k) * .2); g.stroke(); }; if (c) { seg(w + 6, INK); seg(w, c); } else seg(w, INK); }
