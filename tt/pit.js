// The Grandstand pits: eight garages, a crew of four for each, and everything they do in a stop.
// Everything lives in one group whose middle is the start line: x to the right, -z along the road.
import * as T from 'three';
import { build, box, cyl, ball } from '../shared/geo.js';
import { clamp, lerp, rnd, tone, noise } from '../shared/ui.js';
import { PIT, BOX } from './course.js';
import { HUBS, wheelGeo } from './bikes.js';
const H = Math.PI / 2, BX = PIT.box, DK = '#20242f', SV = '#c3c9d6', ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TEAMS = 8, MINE = 7;

/* ---------- what stands there ---------- */
function yard() {
  const p = [[box(9, 3.2, 104), '#d3d8e2', [25.500, 1.6, 22]], [box(.4, 5.600, 36), '#1f5a3c', [-13.500, 3.800, 38]], [box(.5, .5, 36.600), '#fffaf0', [-13.500, 6.800, 38]], ...[24, 38, 52].map(z => [box(.5, 2, .5), DK, [-13.700, .6, z]])];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 14; c++) p.push([box(.08, 1.150, 1.900), '#f4f1e4', [-13.260, 2.200 + r * 1.500, 22.300 + c * 2.420]], [box(.1, .62, .34), DK, [-13.230, 2.200 + r * 1.500, 22 + c * 2.420]], [box(.1, .62, .34), (r + c) % 3 ? DK : '#d6362f', [-13.230, 2.200 + r * 1.500, 22.650 + c * 2.420]]);
  p.push([box(.3, 8, .3), '#2a3145', [-7.600, 4, 0]], [box(.3, 8, .3), '#2a3145', [6.600, 4, 0]], [box(14.500, .3, .3), '#2a3145', [-.5, 8, 0]], [box(12.200, .02, .7), '#ffffff', [.5, .035, 0]], [box(.2, 3.400, .2), '#2a3145', [14.100, 1.700, -81]], [box(.5, 1.100, .5), DK, [14.100, 3.200, -81]], [ball(.2, 8), '#35d07a', [13.840, 3, -81]], [ball(.2, 8), '#5a1f1c', [13.840, 3.450, -81]]);
  for (let i = 0; i < TEAMS; i++) {
    const z = -BOX(i), tint = i % 2 ? '#e9edf4' : '#f6f3ea';
    p.push([box(5.300, .05, 9), '#bfc5d1', [17.300, .035, z]], [box(.2, 3.600, 9), tint, [19.900, 1.800, z]], [box(5.200, 3.600, .16), tint, [17.300, 1.800, z + 4.420]], [box(5.200, 3.600, .16), tint, [17.300, 1.800, z - 4.420]], [box(5.900, .22, 9), '#3a4258', [17, 3.700, z]],
      [box(.5, 1, 2.200), '#d6362f', [19.400, .5, z + 2.600]], ...[.25, .5, .75].map(y => [box(.06, .05, 2), '#ffffff', [19.130, y, z + 2.600]]), [box(.4, .5, 1.200), '#3a4258', [19.400, 1.250, z + 2.900]], [box(.1, 1.300, 2.600), '#9aa3b8', [19.760, 2.300, z - .3]], ...[-.9, -.4, .1, .6].map((o, j) => [box(.08, .7 - j * .1, .1), DK, [19.680, 2.300, z - .3 + o]]),
      ...[0, 1, 2, 3].map(q => [new T.TorusGeometry(.25, .11, 6, 14), q % 2 ? '#33394a' : DK, [18.900, .15 + q * .23, z - 3.300], [H, 0, 0]]), [cyl(.3, .3, .85, 10), '#2f8de4', [18.900, .45, z - 2.300]],
      ...[-2.150, 2.150].map(o => [box(2.400, .02, .12), '#ffd23f', [BX, .03, z + o]]), ...[-1.200, 1.200].map(o => [box(.12, .02, 4.300), '#ffd23f', [BX + o, .03, z]]), [box(.9, .021, .1), '#ffffff', [BX, .03, z - .74 - .4]],
      [cyl(.06, .08, 2.900, 8), SV, [14.050, 1.450, z + 2.700]], [cyl(.36, .36, .8, 12), '#ffd23f', [14.050, 2.300, z + 2.700]], [cyl(.375, .375, .14, 12), DK, [14.050, 2.300, z + 2.700]], [box(.09, .09, 2.500), SV, [14, 2.760, z + 1.500]], [box(.26, .1, .5), DK, [14.050, .05, z + 2.700]]);
  }
  return build(p);
}

/* ---------- people: six shapes drawn many times over ---------- */
const PARTS = {
  body: [[cyl(.19, .23, .58, 10), '#fff', [0, .29, 0]], [cyl(.237, .24, .09, 10), DK, [0, .05, 0]], [box(.24, .3, .06), '#e8ebf2', [0, .36, .19]], [box(.4, .08, .1), '#fff', [0, .54, 0]]],
  head: [[ball(.2, 12), '#fff', [0, .18, 0]], [box(.05, .07, .03), DK, [-.075, .2, -.185]], [box(.05, .07, .03), DK, [.075, .2, -.185]], [box(.1, .025, .03), '#a8524a', [0, .09, -.18]]],
  cap: [[new T.SphereGeometry(.215, 12, 6, 0, 6.284, 0, H), '#fff', [0, .22, 0]], [box(.26, .04, .2), '#fff', [0, .24, -.25]]],
  arm: [[cyl(.075, .065, .42, 7), '#fff', [0, -.2, 0]], [ball(.085, 7), DK, [0, -.45, 0]]],
  thigh: [[cyl(.11, .09, .42, 7), '#fff', [0, -.2, 0]]],
  shin: [[cyl(.09, .08, .36, 7), '#fff', [0, -.18, 0]], [box(.15, .1, .27), DK, [0, -.36, -.05]]],
};
const SKIN = ['#f0c39e', '#8a5a3a', '#e8b48c', '#c98d62', '#f5d2b3'];
/* a pose: hip height, lean, right arm, left arm, how wide the arms are, right thigh and knee, left thigh and knee */
const POSE = {
  idle: [.8, .02, .12, .12, .12, 0, 0, 0, 0], ready: [.72, .3, .75, .75, .1, .35, -.5, .15, -.5], kneel: [.46, .42, 1.200, 1.150, -.06, 1.500, -1.500, .05, -1.500], gun: [.46, .5, 1.350, 1.150, -.1, 1.500, -1.500, .05, -1.500],
  hold: [.8, .16, 1.500, 1.250, -.12, .12, -.05, -.1, -.05], board: [.8, 0, 1.450, .1, .05, 0, 0, 0, 0], lift: [.8, -.05, 2.500, .3, .1, 0, 0, 0, 0], cheer: [.86, -.05, 2.900, 2.900, .35, 0, 0, 0, 0], push: [.66, .6, 1.100, 1.100, 0, 0, 0, 0, 0],
};
const M = Array.from({ length: 5 }, () => new T.Matrix4()), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), ZERO = new T.Matrix4().makeScale(0, 0, 0), UP = new T.Vector3(0, 1, 0), V2 = new T.Vector3(), V3 = new T.Vector3();
const bone = (out, parent, x, y, z, rx = 0, ry = 0, rz = 0) => { out.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); return out.premultiply(parent); };

/* where a wheel is during a tyre change, p from 0 to 1: out along the bike, across to the garage, back again */
export const wheelAt = p => p < .36 ? { z: ss(.28, .36, p) * .74, x: 0, on: true } : p < .47 ? { z: .74, x: 2.300, on: false } : { z: .74 * (1 - ss(.6, .67, p)), x: 2.200 * (1 - ss(.47, .6, p)), on: true };
export const jackAt = p => .13 * ss(.05, .12, p) * (1 - ss(.9, .97, p));
const gunning = p => p > .13 && p < .27 || p > .69 && p < .87;

export class Pits {
  constructor(scene, vm, sign) {
    this.g = new T.Group(); scene.add(this.g); this.vm = vm; this.sign = sign; const add = (geo, m = vm) => { const o = new T.Mesh(geo, m); this.g.add(o); return o; }; add(yard());
    const plate = (t, c, w, y, z) => { const o = new T.Mesh(new T.PlaneGeometry(w, w * .1875), sign(t, c)); o.position.set(-.5, y, z); this.g.add(o); return o; }; this.lines = [plate('START', '#157a48', 9, 7, .2), plate('FINISH', '#b3202a', 9, 7, .2), plate('LAP 2', '#1d2742', 9, 7, .2), plate('LAP 3', '#1d2742', 9, 7, .2)];
    const sb = new T.Mesh(new T.PlaneGeometry(14, 1.300), sign('TT SCOREBOARD', '#163f2b', '#ffd23f', 1024, 96)); sb.position.set(-13.200, 7.900, 38); sb.rotation.y = H; this.g.add(sb);
    this.names = Array.from({ length: TEAMS }, (_, i) => { const o = new T.Mesh(new T.PlaneGeometry(8.800, 1.050)); o.position.set(14.020, 3.420, -BOX(i)); o.rotation.y = -H; this.g.add(o); return o; });
    const inst = (geo, n, m = vm) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); this.g.add(o); return o; };
    this.p = {}; for (const k in PARTS) this.p[k] = inst(build(PARTS[k]), TEAMS * 4 * (['arm', 'thigh', 'shin'].includes(k) ? 2 : 1));
    this.pop = inst(build([[cyl(.03, .03, 1.700, 6), '#fff', [0, -.35, 0]], [cyl(.36, .36, .05, 18), '#d6362f', [0, .75, .028], [H, 0, 0]], [cyl(.36, .36, .05, 18), '#22a565', [0, .75, -.028], [H, 0, 0]], [new T.TorusGeometry(.36, .035, 6, 20), '#fff', [0, .75, 0]]]), TEAMS);
    this.word = new T.Group(); for (const [t, c, z, r] of [['STOP', '#d6362f', .06, 0], ['GO', '#22a565', -.06, Math.PI]]) { const o = new T.Mesh(new T.PlaneGeometry(.56, .26), sign(t, c, '#fff', 200, 92)); o.material.side = 0; o.position.set(0, .75, z); o.rotation.y = r; this.word.add(o); } this.g.add(this.word);
    /* the tools that belong to your own crew */
    this.hose = inst(cyl(1, 1, 1, 7), 18, new T.MeshLambertMaterial({ color: '#2b3040' })); this.noz = add(build([[cyl(.05, .035, .34, 8), SV, [0, -.05, 0]], [box(.1, .13, .24), '#d6362f', [0, .16, .06]], [box(.05, .05, .2), DK, [0, .1, .17]], [cyl(.075, .075, .05, 8), DK, [0, .03, 0]]]));
    const gun = build([[box(.34, .13, .12), '#ff8a1f', [.12, 0, 0]], [cyl(.045, .055, .16, 8), SV, [-.1, 0, 0], [0, 0, H]], [box(.09, .22, .1), DK, [.2, -.14, 0]], [cyl(.025, .025, .4, 5), DK, [.26, -.4, 0], [0, 0, .25]]]); this.guns = [add(gun), add(gun)];
    const st = build([[box(.05, .05, .8), '#d6362f', [-.24, .08, .35]], [box(.05, .05, .8), '#d6362f', [.24, .08, .35]], [box(.53, .05, .05), '#d6362f', [0, .08, .75]], [box(.05, .34, .05), '#d6362f', [-.24, .22, 0]], [box(.05, .34, .05), '#d6362f', [.24, .22, 0]], [cyl(.05, .05, .1, 8), DK, [-.24, .05, .1], [0, 0, H]], [cyl(.05, .05, .1, 8), DK, [.24, .05, .1], [0, 0, H]]]); this.stands = [add(st), add(st)]; this.stands[0].rotation.y = Math.PI;
    this.old = [0, 1].map(() => { const o = new T.Mesh(new T.BufferGeometry(), vm); o.rotation.order = 'YXZ'; this.g.add(o); return o; });
    this.spark = inst(new T.BoxGeometry(.05, .05, .05), 40, new T.MeshBasicMaterial({ color: '#ffd84a' })); this.sp = []; this.drip = inst(new T.SphereGeometry(.035, 5, 4), 16, new T.MeshBasicMaterial({ color: '#ff9ec4' })); this.dr = [];
    this.men = []; this.sound = 0; this.t = 0; for (let i = 0; i < TEAMS; i++) for (let r = 0; r < 4; r++) this.men.push({ i, r, x: 0, z: 0, yaw: 0, y: 0, ph: rnd(9), a: [...POSE.idle], run: 0, flip: 0 });
  }
  /* list: [{ n, col, cap }] from the back of the pit lane to the front */
  teams(list, bike) {
    const c = new T.Color(); list.forEach((q, i) => { const o = this.names[i]; if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } o.material = this.sign(q.n.toUpperCase(), q.col, ['#ffcf2a', '#f4f6fb', '#ff8a1f'].includes(q.col) ? '#26304a' : '#ffffff', 700, 84);
      for (let r = 0; r < 4; r++) { const m = i * 4 + r; c.set(q.col); this.p.body.setColorAt(m, c); for (const k of ['arm', 'thigh', 'shin']) { this.p[k].setColorAt(m * 2, c); this.p[k].setColorAt(m * 2 + 1, c); } this.p.cap.setColorAt(m, c.set(q.cap)); this.p.head.setColorAt(m, c.set(SKIN[(i * 3 + r) % 5])); } }); for (const k in this.p) this.p[k].instanceColor.needsUpdate = true;
    this.bike = bike; this.hubs = HUBS(bike); this.old.forEach((o, i) => { o.geometry.dispose(); o.geometry = wheelGeo(this.hubs[i], 'Road', true); }); this.sp = []; this.dr = []; for (const m of this.men) { const h = this.home(m); Object.assign(m, { x: h[0], z: h[1], yaw: h[2] }); }
  }
  home(m) { const z = -BOX(m.i); return [[15.300, z - 1.100, H], [15.300, z + .9, H], [14.500, z + 1.900, H], [14.700, z - 2.700, H]][m.r]; }
  walk(m, dt, x, z, yaw, pose, sp = 4.600) {
    const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz), go = l > .22; if (l > .01) { const s = Math.min(l, sp * dt); m.x += dx / l * s; m.z += dz / l * s; } m.run = lerp(m.run, go ? 1 : 0, 1 - Math.exp(-dt * 14)); const w = go ? Math.atan2(-dx, -dz) : yaw; let d = w - m.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); m.yaw += d * (1 - Math.exp(-dt * 13));
    m.ph += dt * (go ? 13 : 2.200); const to = POSE[go ? 'idle' : pose], e = 1 - Math.exp(-dt * 12); for (let i = 0; i < 9; i++) m.a[i] = lerp(m.a[i], to[i], e); m.y = pose === 'cheer' && !go ? Math.abs(Math.sin(m.ph * 4)) * .16 : 0; return !go;
  }
  /* one per garage. st: 0 nobody, 1 on the way in, 2 stopped, 3 just left. Yours also has p (tyre change), pour, up, fuel */
  update(dt, q, near) {
    this.t += dt; const t = this.t; for (const m of this.men) {
      const s = q[m.i] || { st: 0 }, z = -BOX(m.i), h = this.home(m), mine = m.i === MINE, wide = mine && this.hubs[1][1] < .3 ? .75 : 0, busy = s.st === 2; m.hand = 0;
      if (s.st === 3 && s.t < 1.700) { this.walk(m, dt, m.r === 3 ? 14 : 13.900, z + [-1, 1, .1, -2.700][m.r], H + .9, 'cheer'); continue; }
      if (m.r === 3) { const out = s.st === 1 || busy; this.walk(m, dt, out ? BX + .75 : h[0], out ? z - 2.700 : h[1], out ? Math.PI : H, out ? s.go ? 'lift' : 'board' : 'idle'); m.flip = lerp(m.flip, s.go || s.st === 3 ? 1 : 0, 1 - Math.exp(-dt * 12)); m.bob = s.st === 1; continue; }
      if (m.r === 2) { this.walk(m, dt, busy ? BX + .82 + wide : h[0], busy ? z + .06 : h[1], busy ? H + .25 : H, busy ? 'hold' : s.st === 1 ? 'ready' : 'idle'); continue; }
      const f = m.r === 0 ? -1 : 1, hz = z + (mine ? this.hubs[m.r][0] : f * .74); if (!busy) { this.walk(m, dt, h[0], h[1], H, s.st === 1 ? 'ready' : 'idle'); continue; }
      const p = mine ? s.p ?? 0 : null; if (p === null || p < .28 || p > .67 || p === 0) { const on = p === null ? Math.sin(t * 1.700 + m.i + m.r * 2) > -.2 : gunning(p); this.walk(m, dt, BX + .92 + wide * (m.r ? .2 : 1), hz + f * .1, H, on ? 'gun' : p >= 1 || p === 0 ? 'ready' : 'kneel'); m.hand = on ? Math.sin(t * 90 + m.r) * .06 : 0; } else { const w = wheelAt(p), old = p < .47, k = old ? ss(.36, .46, p) * 2.200 : w.x; this.walk(m, dt, BX + .62 + wide * .5 + k, hz + f * .8, p > .36 && p < .46 ? -H : H, 'push', 9); }
    }
    this.draw(q, dt, near);
    const s = q[MINE]; this.mine(s?.st ? s : { st: 0 }, dt);
  }
  draw(q, dt, near) {
    const P = this.p, put = (k, i, m) => P[k].setMatrixAt(i, m); this.men.forEach((m, n) => {
      if (!near(m.i)) { for (const k in P) if (P[k].count > this.men.length) { put(k, n * 2, ZERO); put(k, n * 2 + 1, ZERO); } else put(k, n, ZERO); if (m.r === 3) this.pop.setMatrixAt(m.i, ZERO); return; }
      const a = m.a, r = m.run, sw = Math.sin(m.ph), bob = r * Math.abs(Math.cos(m.ph)) * .06 + (1 - r) * Math.sin(m.ph) * .008, hip = a[0] + bob + m.y, root = bone(M[0], M[4].identity(), m.x, hip, m.z, 0, m.yaw, 0), tor = bone(M[1], root, 0, 0, 0, -(a[1] + r * .22)); put('body', n, tor); put('head', n, bone(M[2], tor, 0, .6, 0, a[1] * .5)); put('cap', n, M[2]);
      const hd = m.hand || 0, arms = [[1, a[2] + r * sw * .9 + hd], [-1, a[3] - r * sw * .9 - hd]]; arms.forEach(([s, w], j) => put('arm', n * 2 + j, bone(M[2], tor, s * .25, .51, 0, w + a[1], 0, s * a[4])));
      [[1, a[5] - r * sw * .85, a[6] - r * Math.max(0, .5 - Math.cos(m.ph)) * .8], [-1, a[7] + r * sw * .85, a[8] - r * Math.max(0, .5 + Math.cos(m.ph)) * .8]].forEach(([s, w, k], j) => { bone(M[2], root, s * .11, 0, 0, w); put('thigh', n * 2 + j, M[2]); put('shin', n * 2 + j, bone(M[3], M[2], 0, -.4, 0, k)); });
      if (m.r === 3) { const y = 1.550 + ss(1.500, 2.400, a[2]) * .5 + (m.bob ? Math.sin(this.t * 7) * .09 : 0), c = Math.cos(m.yaw), s = Math.sin(m.yaw), fx = .25 * c - .46 * s, fz = -.25 * s - .46 * c; bone(M[2], M[4].identity(), m.x + fx, y, m.z + fz, 0, m.yaw + Math.PI + m.flip * Math.PI, 0); this.pop.setMatrixAt(m.i, M[2]); if (m.i === MINE) { this.word.position.set(m.x + fx, y, m.z + fz); this.word.rotation.y = m.yaw + Math.PI + m.flip * Math.PI; } }
    }); for (const k in P) P[k].instanceMatrix.needsUpdate = true; this.pop.instanceMatrix.needsUpdate = true;
  }
  mine(s, dt) {
    const Z = -BOX(MINE), p = s.st === 2 ? s.p ?? 0 : 0, up = s.up || 0, busy = s.st === 2, side = this.hubs[1][1] < .3, f = this.men[MINE * 4 + 2], at = busy && Math.hypot(f.x - BX - .82 - (side ? .75 : 0), f.z - Z) < .35; this.ready = at;
    /* the hose: from the boom to the filler cap, or hung up on the tower */
    const n = this.noz, tx = at ? BX + .02 : busy ? f.x - .5 : 13.850, ty = at ? (side ? 1 : 1.230) + up : busy ? 1.350 : 1.450, tz = at ? Z - (side ? .35 : .14) : busy ? f.z : Z + 2.300, e = 1 - Math.exp(-dt * (at ? 16 : 11)); n.position.x = lerp(n.position.x, tx, e); n.position.y = lerp(n.position.y, ty + (s.pour ? Math.sin(this.t * 60) * .006 : 0), e); n.position.z = lerp(n.position.z, tz, e); n.rotation.set(0, 0, lerp(n.rotation.z, at ? -.35 : 0, e)); if (n.position.lengthSq() < 1 || n.position.distanceTo(V.set(tx, ty, tz)) > 9) n.position.set(tx, ty, tz);
    const a = V2.set(14, 2.740, Z + .3), b = V3.copy(n.position); b.y += .22; b.x += .06; const mx = (a.x + b.x) / 2 + .15, my = Math.min(a.y, b.y) - .25 + Math.abs(a.y - b.y) * .3, mz = (a.z + b.z) / 2, pt = (i, o) => { const u = i / 18, w = 1 - u; return o.set(w * w * a.x + 2 * w * u * mx + u * u * b.x, w * w * a.y + 2 * w * u * my + u * u * b.y, w * w * a.z + 2 * w * u * mz + u * u * b.z); }, c = new T.Vector3(), d = new T.Vector3();
    for (let i = 0; i < 18; i++) { pt(i, c); pt(i + 1, d); const L = c.distanceTo(d), g = s.pour ? 1 + .75 * Math.max(0, Math.sin((i / 18 * 2.500 - this.t * 3) * 6.283)) ** 3 : 1, r = .042 * g; V.copy(d).sub(c).normalize(); Q.setFromUnitVectors(UP, V); M[2].compose(c.add(d).multiplyScalar(.5), Q, d.set(r, L * 1.080, r)); this.hose.setMatrixAt(i, M[2]); } this.hose.instanceMatrix.needsUpdate = true;
    /* stands, guns and the worn wheels on their way out */
    const on = p > 0 && p < 1; this.stands.forEach((o, i) => { o.visible = on; const f = i ? 1 : -1; o.position.set(BX, up, Z + this.hubs[i][0] + f * (1.600 * (1 - ss(0, .05, p)) + 1.600 * ss(.95, 1, p))); });
    const gn = busy && gunning(p); this.guns.forEach((o, i) => { o.visible = on && (p < .3 || p > .67) && p < .9; const j = gn ? Math.sin(this.t * 80 + i * 2) * .012 : 0; o.position.set(BX + (side && !i ? .5 : .3) + (gn ? 0 : .22) + j, this.hubs[i][1] + up + j, Z + this.hubs[i][0]); o.rotation.x = gn ? 0 : .3; });
    this.old.forEach((o, i) => { const f = i ? 1 : -1, r = this.hubs[i][1]; o.visible = p >= .36; const k = ss(.36, .46, p), l = ss(.46, .54, p); o.position.set(BX + k * 2.550 + l * .4, r + Math.abs(Math.sin(k * 9)) * .07 * (1 - k) - l * (r - .13), Z + this.hubs[i][0] + f * (.74 + l * .5)); o.rotation.set(l * H * .97, k * H, 0); o.rotation.x += k < 1 ? -k * 7 : 0; });
    if (gn && Math.random() < dt * 60) { const i = Math.random() * 2 | 0; for (let k = 0; k < 2; k++) this.sp.push({ x: BX + .16, y: this.hubs[i][1] + up, z: Z + this.hubs[i][0], a: rnd(.3, 2), b: rnd(-.5, 2.200), c: rnd(-2, 2), l: 1 }); } if (at && !s.pour && this.was && this.dr.length < 12) for (let k = 0; k < 6; k++) this.dr.push({ x: n.position.x, y: n.position.y - .15, z: n.position.z, a: rnd(-.7, .7), b: rnd(.2, 1.200), c: rnd(-.7, .7), l: 1 }); this.was = s.pour;
    for (const [arr, mesh, max, life] of [[this.sp, this.spark, 40, 2.600], [this.dr, this.drip, 16, 1.500]]) { for (let i = 0; i < max; i++) { const o = arr[i]; if (o) { o.b -= 9 * dt; o.x += o.a * dt; o.y += o.b * dt; o.z += o.c * dt; o.l -= dt * life; if (o.y < .03) { o.y = .03; o.b *= -.4; } M[2].makeScale(o.l, o.l, o.l).setPosition(o.x, o.y, o.z); } mesh.setMatrixAt(i, o && o.l > 0 ? M[2] : ZERO); } mesh.instanceMatrix.needsUpdate = true; } this.sp = this.sp.filter(o => o.l > 0); this.dr = this.dr.filter(o => o.l > 0);
    /* noises: rattling guns, a glugging tank, and a clonk for each big moment */
    this.sound -= dt; if (this.sound <= 0) { if (gn) { this.sound = .055; tone(150 + Math.random() * 40, .05, { type: 'sawtooth', vol: .16 }); noise(.05, { f: 2600, vol: .16 }); } else if (s.pour) { this.sound = .13; const h = 190 + (s.fuel || 0) * 330; tone(h, .1, { to: h * 1.500, vol: .22 }); noise(.12, { f: 700 + (s.fuel || 0) * 900, vol: .07 }); } }
    const step = [.05, .36, .47, .66, .93].filter(x => p >= x).length; if (p > 0 && step > (this.step || 0)) { if (step === 1 || step === 5) { tone(190, .12, { type: 'square', to: 90, vol: .2 }); noise(.08, { f: 1800, vol: .25 }); } else if (step === 4) tone(300, .1, { type: 'square', to: 160, vol: .16 }); else [0, .12, .22].forEach((o, i) => tone(130 - i * 12, .1, { to: 60, vol: .4 - i * .1, at: o })); } this.step = p > 0 ? step : 0;
  }
}
