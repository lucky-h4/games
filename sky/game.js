import * as T from 'three';
import { build, box, cyl, ball, cone, ico } from '../shared/geo.js';
import { JETS, swingWing, flameGeo, lairGeo, carrierGeo, DECK, STRIP, WIRES, CAT, inStrip, fromStrip } from './jets.js';
import { FLY, Flight, Chase, high, topAt, mach } from './flight.js';
import { Engine, boom } from './sound.js';
import { tilt, startTilt, tiltChoice, setLevel } from '../shared/tilt.js';
import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, clamp, lerp, loop, confetti, store, toast, audio, noise, tone } from '../shared/ui.js';

const cv = el('canvas', { id: 'view' }); document.body.append(cv);
const R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(), SKY = '#8fd0f5'; scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 900, 3300);
const cam = new T.PerspectiveCamera(60, 1, .5, 16000);
const size = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 70 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
scene.add(new T.HemisphereLight('#ffffff', '#8fb87a', 2)); const sun = new T.DirectionalLight('#fff0cc', 2.4); sun.position.set(500, 900, 300); scene.add(sun);
const vmat = o => new T.MeshLambertMaterial({ vertexColors: true, ...o });

/* ---------- the world ---------- */
const ISLES = [{ x: 0, z: 0, r: 950, p: 90 }, { x: 1750, z: -1500, r: 800, p: 120 }, { x: 1650, z: 1500, r: 760, p: 260, snow: 1 }, { x: -1750, z: -1200, r: 680, p: 300, volcano: 1 }, { x: -1500, z: 1400, r: 460, p: 25 }];
const PORTS = [{ name: 'Sunny Island', x: 0, z: 0, a: 0 }, { name: 'Palm Bay', x: 1750, z: -1350, a: 1.1 }, { name: 'Snowy Peak', x: 1500, z: 1250, a: -.7 }];
const RL = 460, RW = 34, FLAT = 7, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const local = (p, x, z) => { const c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dz = z - p.z; return [dx * c - dz * s, dx * s + dz * c]; };
const world = (p, lx, lz) => { const c = Math.cos(p.a), s = Math.sin(p.a); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
const portAt = (x, z, mx = 60, mz = 60) => PORTS.find(p => { const [a, b] = local(p, x, z); return Math.abs(a) < RW / 2 + mx && Math.abs(b) < RL / 2 + mz; });
function H(x, z) {
  let h = -14;
  for (const i of ISLES) {
    const d = Math.hypot(x - i.x, z - i.z) / i.r + Math.sin(x * .006 + i.x) * .05 + Math.cos(z * .007 + i.z) * .05; if (d > 1.15) continue;
    let n = (Math.sin(x * .011 + i.z) * Math.cos(z * .013 + i.x) + 1) / 2 * .6 + (Math.sin(x * .023 + z * .017) + 1) / 2 * .4, v;
    if (i.volcano) v = d < .1 ? i.p * .75 : i.p * Math.pow(sm(1 - (d - .1) / .85), 1.5); else v = i.p * n * sm((1 - d) * 1.6);
    h = Math.max(h, v + sm((1 - d) * 5) * 20 - 14);
  }
  for (const p of PORTS) { const [a, b] = local(p, x, z), lb = Math.abs(b) - RL / 2, aa = Math.abs(a); if (aa < 260 && lb < 1000) { const cap = FLAT + Math.max(0, lb) * .045; if (h > cap) h = lerp(cap, h, Math.max(sm((aa - 80) / 180), sm((lb - 700) / 300))); } // keep the way in clear of hills
    const e = Math.max((Math.abs(a) - RW / 2 - 70) / 190, (Math.abs(b) - RL / 2 - 80) / 190); if (e < 1) h = lerp(FLAT, h, sm(e)); }
  return h;
}
{ // land
  const N = 210, S = 6200, P = [], C = [], c = new T.Color(), st = S / N, hs = []; for (let i = 0; i <= N; i++) { hs.push([]); for (let j = 0; j <= N; j++) hs[i].push(H(i * st - S / 2, j * st - S / 2)); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = hs[i][j], b = hs[i + 1][j], d = hs[i][j + 1], e = hs[i + 1][j + 1]; if (Math.max(a, b, d, e) < -3) continue; const x = i * st - S / 2, z = j * st - S / 2;
    const isl = ISLES.reduce((m, q) => Math.hypot(x - q.x, z - q.z) / q.r < Math.hypot(x - m.x, z - m.z) / m.r ? q : m);
    for (const t of [[[x, a, z], [x, d, z + st], [x + st, b, z]], [[x + st, b, z], [x, d, z + st], [x + st, e, z + st]]]) {
      const m = (t[0][1] + t[1][1] + t[2][1]) / 3, k = rnd(-.015, .015);
      c.set(m < 3.5 ? '#f3dfa2' : isl.volcano ? (m > 235 ? '#ff6b35' : m > 110 ? '#6e5a5c' : m > 60 ? '#8d8263' : '#6fb865') : isl.snow ? (m > 85 ? '#ffffff' : m > 55 ? '#a7a9b8' : '#79bb7f') : m > 85 ? '#a89f86' : m > 45 ? '#5fae62' : '#83cf6e').offsetHSL(0, 0, k);
      for (const v of t) { P.push(...v); C.push(c.r, c.g, c.b); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); scene.add(new T.Mesh(g, vmat()));
  const sea = new T.Mesh(new T.PlaneGeometry(60000, 60000), new T.MeshLambertMaterial({ color: '#2f9fdb' })); sea.rotation.x = -Math.PI / 2; scene.add(sea);
}
const d = new T.Object3D();
function scatter(geo, n, place, mat = vmat()) { const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false; for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); d.scale.setScalar(1); place(d, i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } scene.add(im); return im; }
const land = (lo, hi, isl) => { for (let k = 0; k < 400; k++) { const i = isl || pick(ISLES), a = rnd(6.28), r = Math.sqrt(Math.random()) * i.r, x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r, h = H(x, z); if (h > lo && h < hi && !portAt(x, z, 75, 260)) return [x, h, z]; } return [0, -99, 0]; };
scatter(build([[cyl(.8, 1.1, 5, 6), '#8a5a3a', [0, 2, 0]], [ico(4.4), '#3f9a52', [0, 8, 0]], [ico(3), '#55b562', [2, 11, 1]]]), 420, o => { o.position.set(...land(6, 60)); o.scale.setScalar(rnd(.8, 1.7)); });
scatter(build([[cyl(.7, 1, 3, 6), '#7a5038', [0, 1, 0]], [cone(4.5, 7), '#2d7f5c', [0, 5, 0]], [cone(3.300, 6), '#398f69', [0, 9, 0]]]), 260, o => { o.position.set(...land(8, 90, ISLES[pick([2, 2, 0, 1])])); o.scale.setScalar(rnd(.8, 1.6)); });
for (const [w, r] of [['#fff3dc', '#d9604c'], ['#dbeeff', '#4a6fb3'], ['#ffe0ea', '#8a5bb0']]) scatter(build([[box(9, 7, 11), w, [0, 3, 0]], [cyl(.1, 8.300, 5, 4), r, [0, 9, 0], [0, .785, 0]], [box(2, 4, .3), '#7a4a35', [0, 1.500, 5.600]]]), 26, o => { const p = PORTS[pick([0, 0, 1, 2])], s = pick([-1, 1]), [x, z] = world(p, s * rnd(95, 190), rnd(-260, 260)); o.position.set(x, H(x, z), z); o.rotation.y = rnd(6); });
scatter(ico(1, 1), 330, (o, i) => { const k = Math.floor(i / 6), a = k * 2.4, r = 350 + k * 47; o.position.set(Math.cos(a) * r + rnd(-34, 34), 235 + (k * 37 % 110) + rnd(-7, 7), Math.sin(a) * r + rnd(-26, 26)); o.scale.set(rnd(22, 44), rnd(12, 20), rnd(20, 34)); }, new T.MeshLambertMaterial({ color: '#fff', emissive: '#93a9bd' }));
scatter(box(1, .1, 1), 500, o => { let x, z; do { x = rnd(-3000, 3000); z = rnd(-3000, 3000); } while (H(x, z) > -8); o.position.set(x, .3, z); o.scale.set(rnd(10, 34), 1, 1.600); }, new T.MeshBasicMaterial({ color: '#bfe6fa' }));
scatter(build([[box(7, 4, 22), '#d9483f', [0, 1.5, 0]], [box(5, 4, 8), '#fff', [0, 5, 3]], [cyl(1, 1, 5), '#ffc93c', [0, 9, 4]]]), 12, (o, i) => { let x, z; do { x = rnd(-2300, 2300); z = rnd(-2300, 2300); } while (H(x, z) > -13); o.position.set(x, 0, z); o.rotation.y = rnd(6); });
const balloons = scatter(build([[ball(14, 14), '#ff5a5f', [0, 26, 0], [0, 0, 0], [1, 1.150, 1]], [cyl(14.300, 14.300, 5, 14), '#ffc93c', [0, 26, 0]], [cyl(4, 11, 7, 10), '#ff5a5f', [0, 13, 0], [Math.PI, 0, 0]], [box(5, 4, 5), '#a86b3c', [0, 4, 0]]]), 7, (o, i) => { const a = i * .9 + .4; o.position.set(Math.cos(a) * 800, 120 + i * 13, Math.sin(a) * 800); });
for (const p of PORTS) { // airports
  const g = [[box(RW, .3, RL), '#5a6075', [0, 0, 0]], [box(RW + 3, .2, RL + 3), '#ffffff', [0, 0, 0]], [box(90, .22, 70), '#767d92', [58, 0, 60]]];
  for (let z = -RL / 2 + 60; z < RL / 2 - 50; z += 26) g.push([box(1.1, .34, 13), '#fff', [0, .02, z]]);
  for (const s of [-1, 1]) for (let x = -12; x <= 12; x += 4) g.push([box(2, .34, 22), '#fff', [x, .02, s * (RL / 2 - 18)]]);
  for (let z = -RL / 2; z <= RL / 2; z += 46) for (const s of [-1, 1]) g.push([ball(.9, 6), '#ffe066', [s * (RW / 2 + 3), .7, z]]);
  g.push([box(14, 34, 14), '#fff3dc', [85, 17, 20]], [box(20, 8, 20), '#8fd0f5', [85, 38, 20]], [box(23, 2, 23), '#d9483f', [85, 43, 20]], [cyl(17, 17, 46, 16), '#e9edf5', [96, 0, 80], [Math.PI / 2, 0, 0]], [box(28, 14, .5), '#4a6fb3', [96, 7, 56.900]]);
  const m = new T.Mesh(build(g), vmat()); m.position.set(p.x, FLAT + .15, p.z); m.rotation.y = p.a; scene.add(m);
}

{ const v = ISLES[3], m = new T.Mesh(lairGeo, vmat()); m.position.set(v.x, H(v.x, v.z) - .5, v.z - 14); scene.add(m); } // something is hidden in the volcano...
const ship = { x: 0, z: -2550, a: .5, v: 0, g: new T.Group() }, SX = 0, SZ = -2550; ship.g.rotation.order = 'YXZ'; ship.g.add(new T.Mesh(carrierGeo(), vmat())); { const w = new T.Mesh(new T.PlaneGeometry(70, 190), new T.MeshBasicMaterial({ color: '#dff3fb', transparent: true, opacity: .4, depthWrite: false })); w.rotation.x = -Math.PI / 2; w.position.set(0, .5, 215); ship.g.add(w); ship.wake = w; } scene.add(ship.g);
const toShip = (x, z) => { const c = Math.cos(ship.a), q = Math.sin(ship.a), dx = x - ship.x, dz = z - ship.z; return [dx * c - dz * q, dx * q + dz * c]; }, fromShip = (a, b) => { const c = Math.cos(ship.a), q = Math.sin(ship.a); return [ship.x + a * c + b * q, ship.z - a * q + b * c]; };
const onHull = (a, b) => b < 148 && b > -150 && a < (b < -90 ? 20 - (-90 - b) * .18 : 20) && a > (b > -55 && b < 30 ? -31 : b >= 30 ? Math.max(-31 + (b - 30) * .17, -20) : -20 + Math.max(0, -90 - b) * .18), slot = (a, b) => fromShip(...fromStrip(a, b)); // slot: a point on (or behind) the landing strip

/* ---------- planes (nose points to -Z) ---------- */
const PLANES = {
  Propeller: { top: 60, stall: 23, ceil: 650, ft: 14000, col: '#ff4d4d', g: c => [[cyl(1.05, 1.15, 4, 12), c, [0, 0, -1], [Math.PI / 2, 0, 0]], [cyl(1.1, .35, 4.5, 12), c, [0, .1, 3.2], [Math.PI / 2, 0, 0]], [cyl(.7, 1.05, .7, 12), '#ffc93c', [0, 0, -3.3], [Math.PI / 2, 0, 0]], [ball(.95, 12), '#bfe9ff', [0, .85, -.2], [0, 0, 0], [.9, .9, 1.7]], [box(12, .22, 1.9), '#fff', [0, .45, -.6]], [box(2, .24, 1.92), c, [5, .45, -.6]], [box(2, .24, 1.92), c, [-5, .45, -.6]], [box(4.4, .18, 1.2), '#fff', [0, .4, 5]], [box(.2, 1.9, 1.4), '#ffc93c', [0, 1.3, 5.1], [-.25, 0, 0]]] },
  Jet: { top: 92, stall: 27, ceil: 700, kt: 5, up: 1.060, ft: 39000, col: '#2f80ed', g: c => [[cyl(1.1, 1.1, 7, 14), '#fff', [0, 0, 0], [Math.PI / 2, 0, 0]], [cyl(.1, 1.1, 2, 14), '#fff', [0, 0, -4.500], [-Math.PI / 2, 0, 0]], [cyl(1.1, .3, 3, 14), c, [0, .15, 5], [Math.PI / 2, 0, 0]], [box(2.24, .3, 7), c, [0, -.1, 0]], [box(1.5, .5, .7), '#26304a', [0, .55, -3.900], [.5, 0, 0]], [box(6, .2, 2), '#dfe7f5', [3.200, -.3, .9], [0, -.45, 0]], [box(6, .2, 2), '#dfe7f5', [-3.200, -.3, .9], [0, .45, 0]], [cyl(.55, .5, 2, 10), '#8b93aa', [2.700, -.9, .3], [Math.PI / 2, 0, 0]], [cyl(.55, .5, 2, 10), '#8b93aa', [-2.700, -.9, .3], [Math.PI / 2, 0, 0]], [box(4.600, .16, 1.200), '#dfe7f5', [0, .4, 5.700]], [box(.2, 2.400, 1.600), c, [0, 1.600, 5.600], [-.35, 0, 0]]] },
  ...JETS,
};
const known = () => Object.keys(PLANES).filter(n => !PLANES[n].secret || store.get('sky.secret', false));
const plane = new T.Group(); plane.rotation.order = 'YXZ'; scene.add(plane);
let model, prop, gearM, flapM, type = store.get('sky.plane', 'Propeller'); if (!known().includes(type)) type = 'Propeller'; let wings = [], flames = [], hookM;
function buildPlane() {
  plane.clear(); const P = PLANES[type]; model = new T.Mesh(build(P.g(P.col)), vmat()); plane.add(model);
  prop = new T.Mesh(build([[box(4.4, .34, .1), '#3a4157']]), vmat()); prop.position.z = -3.7; prop.visible = type === 'Propeller'; plane.add(prop);
  const leg = (x, z) => [[cyl(.1, .1, 1.3, 6), '#8b93aa', [x, -.65, z]], [cyl(.42, .42, .32, 12), '#2c3040', [x, -1.2, z], [0, 0, Math.PI / 2]]];
  gearM = new T.Mesh(build([...leg(0, -2.6), ...leg(1.3, .8), ...leg(-1.3, .8)]), vmat()); gearM.position.y = -.7; plane.add(gearM);
  flapM = new T.Mesh(build([[box(2.200, .14, 1), '#ffc93c', [2.500, 0, .5]], [box(2.200, .14, 1), '#ffc93c', [-2.500, 0, .5]]]), vmat()); flapM.position.set(0, type === 'Jet' ? -.3 : .45, type === 'Jet' ? 1.600 : .3); if (!P.jet) plane.add(flapM);
  wings = P.swing ? [-1, 1].map(q => { const w = new T.Mesh(swingWing(P.wing, q), vmat()); w.position.set(q * 1.700, .18, .4); plane.add(w); return w; }) : []; const fm = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85 }); flames = (P.burn || []).map(b => { const f = new T.Mesh(flameGeo, fm); f.position.set(...b); plane.add(f); return f; });
  hookM = new T.Mesh(build([[box(.14, .14, 2.600), '#ffcf3a', [0, 0, 1.300]], [box(.6, .2, .2), '#20242f', [0, 0, 2.600]]]), vmat()); hookM.position.set(0, -.6, P.jet ? 3.600 : 2.800); plane.add(hookM); syncSys();
}
const blob = new T.Mesh(new T.CircleGeometry(4.500, 20), new T.MeshBasicMaterial({ color: '#0a1a20', transparent: true, opacity: .35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
const ringG = new T.TorusGeometry(17, 1.7, 8, 30), ringOn = new T.MeshBasicMaterial({ color: '#ffd23f' }), ringOff = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 }); let rings = [];

/* ---------- flying ---------- */
const S = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, thr: 0, gear: true, gearT: 1, flaps: false, flapT: 0, ground: true, belly: false, wait: 0, landed: 0, hook: false, hookT: 0, hovT: 0, deck: false, cat: 0, trap: 0, fuel: 1, dry: false, fill: false, truck: 0 };
let smoke = 0; const SMOKE = [[], ['#e01b2d'], ['#ffffff'], ['#2456d6'], ['#e01b2d', '#ffffff', '#2456d6']];
let mode = 'menu', goal = 1, clock = 0, view = 0, yoke = { x: 0, y: 0 }, flip = store.get('sky.flip', false), hintT = 0, hints = {}, demo = 0;
let stamps = store.get('sky.stamps', []), real = store.get('sky.real', true), broke = null; const fl = new Flight(), chase = new Chase(); R.localClippingEnabled = true;
const HELP = [['throttle', 'Push the THROTTLE all the way up!'], ['pull', () => flip ? 'Fast enough! Push the yoke UP to take off' : 'Fast enough! Pull the yoke DOWN to take off'], ['gearup', 'You’re flying! Tap GEAR to tuck the wheels in']];
function hint(k) { if (hints[k]) return; hints[k] = 1; const t = HELP.find(h => h[0] === k)[1]; toast(typeof t === 'function' ? t() : t, 3800); }
const cruise = () => clamp(PLANES[type].stall * 1.600 / (PLANES[type].top * .88), 0, 1), fresh0 = { hook: false, hookT: 0, hovT: 0, deck: false, cat: 0, trap: 0, spot: false };
function onCat() { const [x, z] = fromShip(...CAT); Object.assign(S, fresh0, { x, z, y: DECK + 2.300, yaw: ship.a, pitch: 0, roll: 0, v: 0, thr: 0, gear: true, gearT: 1, flaps: false, ground: true, deck: true, cat: 1, belly: false, wait: 0, landed: 0 }); snap = true; syncUI(); }
function onRunway(p, back = 45) { const [x, z] = world(p, 0, RL / 2 - back); Object.assign(S, fresh0, { x, z, y: FLAT + 2.3, yaw: p.a, pitch: 0, roll: 0, v: 0, thr: 0, gear: true, gearT: 1, flaps: false, ground: true, belly: false, wait: 0, landed: 0 }); }
function approach(p) { const [x, z] = world(p, 0, RL / 2 + 1050); Object.assign(S, fresh0, { x, z, y: 135, yaw: p.a, pitch: 0, roll: 0, v: PLANES[type].stall * 1.750, thr: cruise(), gear: false, gearT: 0, flaps: false, ground: false, belly: false, wait: 0, landed: 0 }); }
function clearRings() { rings.forEach(r => scene.remove(r)); rings = []; }
function addRing(x, y, z, yaw, r = 1) { const m = new T.Mesh(ringG, ringOff); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(r); scene.add(m); rings.push(m); }
function start(m) {
  startTilt('sky'); mend();
  mode = m; clearRings(); clock = 0; hints = {}; goal = 0; buildPlane(); snap = true; Object.assign(ship, { x: SX, z: SZ, a: .5, v: m === 'carrier' || m === 'launch' ? 6 : 0 });
  if (m === 'free') { onRunway(PORTS[0]); goal = [1, 2, 0].find(i => !stamps.includes(i)) ?? 1; hint('throttle'); }
  if (m === 'rings') { onRunway(PORTS[0]); const [K, big] = real ? { 'Red Arrow': [1.4, 1.300], 'F-14': [1.8, 1.5], 'F-35': [1.9, 1.600], Jet: [2.1, 1.600], 'F-117': [2, 1.500], 'SR-71': [4.300, 3] }[type] || [1, 1] : type === 'SR-71' ? [2.500, 2] : [1, 1]; const at = []; let x = 0, z = -290 - 330 * K, yaw = 0, y = 55; for (let i = 0; i < 10; i++) { at.push([x, Math.max(y, H(x, z) + 30 + 15 * big), z, yaw]); yaw += [.3, .5, .6, .6, .5, .5, -.3, .5, .6, .4][i]; x -= Math.sin(yaw) * 330 * K; z -= Math.cos(yaw) * 330 * K; y = 60 + [20, 45, 60, 45, 20, 30, 55, 70, 45, 30][i]; } at.forEach((b, i) => { const a = at[i - 1]; if (a) for (let u = .1; u < 1; u += .1) { const h = H(lerp(a[0], b[0], u), lerp(a[2], b[2], u)) + 45; a[1] = Math.max(a[1], h); b[1] = Math.max(b[1], h); } }); for (const [a, b, c, w] of at) addRing(a, b, c, w, big); hint('throttle'); }
  if (m === 'land') { approach(PORTS[0]); for (let i = 0; i < 6; i++) { const lz = RL / 2 + 860 - i * 160; const [x, z] = world(PORTS[0], 0, lz); addRing(x, FLAT + 10 + (lz - RL / 2 + 90) * .115, z, 0, .9); } toast('Follow the rings down. Put your wheels out!', 4000); }
  if (m === 'carrier') { const [x, z] = slot(0, 1250); Object.assign(S, fresh0, { x, z, y: 150, yaw: ship.a + STRIP, pitch: 0, roll: 0, v: PLANES[type].stall * 1.750, thr: cruise(), gear: false, gearT: 0, flaps: false, ground: false, belly: false, wait: 0, landed: 0 }); for (let i = 0; i < 6; i++) addRing(0, 0, 0, 0, i > 4 ? .7 : .9); moveRings(); toast('GEAR down, HOOK down, and follow the rings to the ship', 4500); }
  if (m === 'launch') { onCat(); goal = 99; toast('Push the throttle to the top and hold on tight!', 4000); }
  syncUI();
}
const RINGZ = [1080, 890, 700, 510, 330, 185]; // glide rings travel with the ship
function moveRings() { if (mode !== 'carrier') return; rings.forEach((r, i) => { const [x, z] = slot(0, RINGZ[i]); r.position.set(x, DECK + 3 + (RINGZ[i] - 45) * .105, z); r.rotation.y = ship.a + STRIP; }); }
function menu() {
  mode = 'menu'; mend(); $('.veil')?.remove(); buildPlane(); clearRings();
  const ps = el('div', { class: 'planes' }, ...known().map(n => el('button', { 'aria-pressed': String(n === type), onclick: e => { type = n; store.set('sky.plane', n); buildPlane(); snd.tap(); ps.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); tell(); } }, n))), nt = el('p', { style: 'margin:8px 0 0;font-size:16px' }), tell = () => { const P = PLANES[type], lo = mach(P, topAt(P, 0), 0), hi = mach(P, topAt(P, P.ceil || 420), P.ceil || 420), rec = store.get('sky.mach', {})[type]; nt.replaceChildren(real ? FLY[type].note : 'Gentle and forgiving. No loops, no breaking.', ...(P.kt && real ? [el('br'), `Top speed: Mach ${hi.toFixed(1)} up high, ${lo.toFixed(1)} down low.${rec > .3 ? ` Your best: ${rec.toFixed(2)}.` : ''}`] : [])); }, how = el('div', { class: 'tiltrow' }), dh = () => { how.replaceChildren(...[[true, 'Real flying'], [false, 'Easy flying']].map(([v, l]) => el('button', { 'aria-pressed': String(real === v), onclick: () => { real = v; store.set('sky.real', v); snd.tap(); dh(); tell(); } }, l))); }; dh(); tell();
  const f = el('input', { type: 'checkbox' }); f.checked = flip; f.onchange = () => { flip = f.checked; store.set('sky.flip', flip); };
  modal({ title: 'Sky Pilot', body: el('div', {}, el('div', { class: 'tiltrow' }, el('button', { 'aria-pressed': 'true' }, 'Toybox'), el('button', { 'aria-pressed': 'false', onclick: () => { snd.tap(); store.set('sky.look', 'sim'); location.reload(); } }, 'Sim')), ps, nt, how, el('label', { class: 'flip' }, f, 'Push up to climb'), tiltChoice('sky', 'Use the yoke', 'Tip left and right to turn. Raise the far edge to climb') ?? ''), buttons: [['Fly to the islands', () => start('free')], ['Star rings', () => start('rings'), 'alt'], ['Landing practice', () => start('land'), 'alt'], ['Land on the ship', () => start('carrier'), 'alt'], ['Catapult launch', () => start('launch'), 'alt']] });
}
/* ---------- pull too hard for too long and... ---------- */
const chute = new T.Group(); chute.add(new T.Mesh(build([[new T.SphereGeometry(4.500, 16, 8, 0, 6.284, 0, 1.450), '#ff8a1f', [0, 9, 0]], [new T.SphereGeometry(4.520, 4, 8, 0, .8, 0, 1.450), '#ffffff', [0, 9, 0]], [new T.SphereGeometry(4.520, 4, 8, 3.140, .8, 0, 1.450), '#ffffff', [0, 9, 0]], ...[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([a, b]) => [cyl(.04, .04, 9.500, 4), '#e8ecf2', [a / 2, 5, b / 2], [b * .11, 0, -a * .11]]), [box(.8, 1.200, .5), '#4f6b3c', [0, .4, 0]], [ball(.42, 10), '#ffffff', [0, 1.350, 0]], [box(.26, .7, .28), '#33405f', [-.22, -.5, 0]], [box(.26, .7, .28), '#33405f', [.22, -.5, 0]]]), vmat({ side: T.DoubleSide }))); chute.visible = false; scene.add(chute);
const cutA = new T.Plane(), cutB = new T.Plane(), vA = new T.Vector3(), vB = new T.Vector3(); let shard = null;
function mend() { clearSmoke(); noTanker(); M = best = 0; if (shard) scene.remove(shard); shard = broke = null; chute.visible = false; plane.visible = true; fl.reset(); snap = true; if (model) { model.material.clippingPlanes = []; buildPlane(); } }
function snapWing() {
  fl.n = 1; const sd = Math.random() < .5 ? -1 : 1; broke = { t: 0, sd, vy: Math.sin(S.pitch) * S.v, out: false, spin: 0 }; noise(.5, { f: 2500, to: 200, vol: .8 }); snd.bump(); navigator.vibrate?.([80, 40, 160]); toast('CRACK! There goes a wing!', 1500);
  if (wings.length) { const w = wings[sd < 0 ? 0 : 1]; shard = new T.Mesh(w.geometry, vmat()); plane.remove(w); } else { shard = new T.Mesh(model.geometry, vmat({ clippingPlanes: [cutB], side: T.DoubleSide })); model.material.clippingPlanes = [cutA]; model.material.side = T.DoubleSide; }
  shard.position.copy(plane.position); shard.quaternion.copy(plane.quaternion); shard.userData = { vx: -Math.sin(S.yaw) * S.v * .7 + rnd(-9, 9), vz: -Math.cos(S.yaw) * S.v * .7 + rnd(-9, 9), vy: broke.vy * .5 + 12 }; scene.add(shard);
}
function falling(dt) { // one-winged tumble, then out comes the parachute
  const b = broke; b.t += dt; b.spin = Math.min(6, b.spin + dt * 5); b.vy -= 13 * dt; S.v = Math.max(18, S.v - dt * 12); fl.q.multiply(new T.Quaternion().setFromAxisAngle(vA.set(0, 0, 1), -b.sd * b.spin * dt)); fl.q.multiply(new T.Quaternion().setFromAxisAngle(vA.set(1, 0, 0), -.25 * dt)); fl.out(S); if (!b.gone) { S.x -= Math.sin(S.yaw) * S.v * .8 * dt; S.z -= Math.cos(S.yaw) * S.v * .8 * dt; S.y += b.vy * dt; }
  if (shard) { const q = shard.userData; q.vy -= 8 * dt; shard.position.x += q.vx * dt; shard.position.y += Math.max(-22, q.vy) * dt; shard.position.z += q.vz * dt; shard.rotation.x += dt * 5; shard.rotation.z += dt * 3; q.vx *= 1 - dt * .6; q.vz *= 1 - dt * .6; }
  const g = Math.max(H(S.x, S.z), 0); if (!b.gone && S.y < g + 1) { b.gone = 1; plane.visible = false; g > 1 ? snd.bump() : snd.splash(); }
  if (!b.out && (b.t > 1.300 || S.y < g + 25)) { b.out = true; b.c = { x: S.x, y: S.y + 6, z: S.z, vy: 26 }; chute.visible = true; snap = true; toast('EJECT! EJECT!', 1300); noise(.6, { f: 400, to: 1800, vol: .5 }); }
  if (b.out) { const c = b.c; c.vy = lerp(c.vy, -7, dt * 1.600); c.y += c.vy * dt; c.x += dt * 3; const cg = Math.max(H(c.x, c.z), 0); if (c.y < cg + 1) c.y = cg + 1; chute.position.set(c.x, c.y, c.z); chute.rotation.z = Math.sin(b.t * 2) * .16; chute.scale.setScalar(clamp((b.t - 1.200) * 2, .1, 1));
    if (b.t > 6.500) { const first = !store.get('sky.snapped', false); store.set('sky.snapped', true); const lim = FLY[type].lim, m = mode; mode = 'end'; if (first) { confetti(); snd.win(); } modal({ title: first ? 'You found the secret wing snap!' : 'Too many G!', text: `Wings can only take so much, and the ${type === 'Jet' ? 'airliner’s' : type + '’s'} limit is ${lim} G. Ease off when it creaks. At least the parachute works!`, buttons: [['New plane, please', () => start(m === 'end' ? 'free' : m)], ['Choose a flight', menu, 'alt']] }); } }
}
function oops(title, sound) {
  S.wait = 2.2; S.v = 0; sound(); toast(title, 2100); navigator.vibrate?.(80);
}
function respawn() { fl.live = false; noTanker(); if (mode === 'carrier') return start('carrier'); if (mode === 'launch') return start('launch'); if (mode === 'land') return start('land'); if (mode === 'rings') { const i = goal; if (!i) return onRunway(PORTS[0]); const r = rings[i - 1]; Object.assign(S, fresh0, { x: r.position.x, y: r.position.y + 5, z: r.position.z, yaw: r.rotation.y, pitch: 0, roll: 0, v: 45, thr: .8, gear: false, ground: false, belly: false, wait: 0 }); return syncUI(); } onRunway(PORTS[0]); syncUI(); }
function touchDeck(vy, a, b) { // a, b: where on the ship
  const [sx, sz] = inStrip(a, b), hov = S.hovT > .7;
  if (S.gearT < .8) return oops('Clang! Put your GEAR down first', snd.bump); if (vy < (hov ? -9 : -16) || Math.abs(S.roll) > .8) return oops('Boing! Too hard. Come in more gently', snd.bump);
  S.ground = S.deck = true; S.pitch = 0; S.cat = 0; noise(.3, { f: 1500, vol: .4 }); if (hov) { S.v = 0; S.landed = 3; S.how = 'Straight down. Hover landing!'; return; }
  const line = Math.cos(S.yaw - ship.a - STRIP) > .8 && Math.abs(sx) < 15, n = WIRES.findIndex(w => w < sz + 1); if (S.hookT > .7 && line && n >= 0 && sz < 98) { S.trap = n + 1; S.wireZ = WIRES[n]; S.landed = n === 1 || n === 2 ? 3 : 2; S.how = `You caught wire number ${n + 1}.${n === 2 ? ' That’s the perfect one!' : ''}`; }
  else { toast(S.hookT < .7 ? 'No HOOK! Full power, go round again!' : 'Missed the wires! Full power, go round!', 2600); tone(700, .5, { type: 'square', to: 900, vol: .1 }); }
}
function onShip() { // stopped on deck
  const st = S.landed; S.landed = 0; S.trap = 0; snd.win(); if (st === 3) confetti();
  if (mode === 'free') { toast(`Welcome aboard! ${S.how}`, 2600); return setTimeout(() => { if (mode === 'free' && S.deck && S.v < 2) { onCat(); toast('You’re on the catapult. Throttle up to launch!', 3500); } }, 2600); }
  mode = 'end'; store.set('sky.ship', Math.max(st, store.get('sky.ship', 0))); modal({ title: st === 3 ? 'Perfect trap!' : 'You’re aboard!', stars: st, text: S.how, buttons: [['Catapult launch!', () => start('launch')], ['Land again', () => start('carrier'), 'alt'], ['Fly to the islands', () => start('free'), 'quiet']] });
}
function secret() { store.set('sky.secret', true); snd.win(); confetti(220); modal({ title: 'You found the secret base!', text: 'Hidden inside the volcano is the SR-71 Blackbird, the fastest jet ever. It flies to the edge of space, and now it’s yours.', buttons: [['Fly it now!', () => { type = 'SR-71'; store.set('sky.plane', type); start('free'); }], ['Keep flying', null, 'alt']] }); }
function touchdown(vy) {
  if (S.hovT > .7 && H(S.x, S.z) > 1.500) { if (S.gearT < .8) return oops('Bump! Put your GEAR down first', snd.bump); if (vy < -9) return oops('Boing! Too fast. Gently does it', snd.bump); S.ground = true; S.pitch = 0; S.v = 0; S.spot = !portAt(S.x, S.z, 40, 60); S.port = portAt(S.x, S.z, 40, 60); noise(.3, { f: 700, vol: .4 }); if (S.port) { S.landed = 3; } else { toast('Hover landing! You can park anywhere', 2500); snd.coin(); } return; }
  const p = portAt(S.x, S.z, 40, 60), rw = portAt(S.x, S.z, 2, 5);
  if (H(S.x, S.z) < 1.5) return oops('SPLASH! Let’s dry off and try again', snd.splash);
  if (!p) return oops('Bump! Planes like runways best', snd.bump);
  if (vy < -11 || Math.abs(S.roll) > .75) return oops('Boing! Too hard. Come down more gently', snd.bump);
  S.ground = true; S.pitch = 0; S.belly = S.gearT < .8; S.port = p; S.landed = S.belly ? 1 : vy > (PLANES[type].jet ? -8 : -5.500) && Math.abs(S.roll) < .3 && rw ? 3 : 2;
  if (S.belly) { noise(1, { f: 900, to: 300, vol: .5 }); toast('Scraaape! You forgot your wheels!', 2800); } else { noise(.25, { f: 1800, vol: .3 }); toast('Touchdown! Throttle all the way down to brake', 3000); }
}
function parked() {
  const st = S.landed, i = PORTS.indexOf(S.port); S.landed = 0; snd.win(); if (st === 3) confetti();
  if (mode === 'land') { mode = 'end'; const b = Math.max(st, store.get('sky.land', 0)); store.set('sky.land', b); return modal({ title: ['', 'You’re down!', 'Good landing!', 'Perfect landing!'][st], stars: st, text: st === 1 ? 'Tap GEAR next time so your wheels come out.' : st === 2 ? 'Come down slower and stay level for 3 stars.' : 'Smooth as butter, captain.', buttons: [['Land again', () => start('land')], ['Fly to the islands', () => start('free'), 'alt']] }); }
  if (S.belly) { S.belly = false; S.gear = true; S.y += 1.300; syncUI(); }
  if (mode === 'free') {
    const fresh = !stamps.includes(i); if (fresh) { stamps.push(i); store.set('sky.stamps', stamps); }
    goal = PORTS.findIndex((_, k) => !stamps.includes(k)); const all = goal < 0; if (all) { goal = (i + 1) % 3; } else if (goal === i) goal = (i + 1) % 3;
    if (all && fresh) { confetti(200); return modal({ title: 'All three airports!', stars: 3, text: 'You’ve collected every stamp. You’re a real captain now.', buttons: [['Keep flying']] }); }
    toast(`Welcome to ${S.port.name}! ${'★'.repeat(st)}  Next stop: ${PORTS[goal].name}`, 4500);
  }
}
let creak = 0;
function settle(vy, P, dt) { // everything that can happen after moving: ground, ship, secrets, edge of the map
    S.y = Math.min(S.y + vy * dt, P.ceil || 420);
    { const [a, b] = toShip(S.x, S.z); if (S.y < 60 && onHull(a, b)) { if (S.y < deckY - 1.500) { oops('CLONK! Too low. Stay above the deck', snd.bump); return true; } if (a > 11.500 && b < 36 && b > 8 && S.y < DECK + 30) { oops('Mind the tower!', snd.bump); return true; } if (S.y < deckY + 2.300) { S.y = deckY + 2.300; touchDeck(vy, a, b); return true; } } }
    { const q = ISLES[3]; if (!store.get('sky.secret', false) && Math.hypot(S.x - q.x, S.z - q.z) < 100 && S.y < H(q.x, q.z) + 125 && mode === 'free') { secret(); return true; } }
    const gh = Math.max(portAt(S.x, S.z, 60, 70) ? FLAT : H(S.x, S.z), 0); if (S.y < gh + (S.gearT > .8 ? 2.3 : 1.1)) { S.y = gh + 1.2; touchdown(vy); }
    if (Math.hypot(S.x, S.z) > (P.big ? 6300 : P.jet ? 4300 : 3300)) { const want = Math.atan2(S.x, S.z), df = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)); { const k = clamp(df, -1, 1) * dt * 1.6; S.yaw += k; if (fl.live) fl.turn(k); } if (!hintT) { toast('Turning back to the islands…'); hintT = 5; } }
    return false;
}
function step(dt) {
  clock += dt; if (S.wait > 0) { S.wait -= dt; S.y = Math.max(S.y - dt * 2, 1); if (S.wait <= 0) respawn(); return; }
  if (broke) return falling(dt);
  if (S.ground) fl.live = false; if (fuelStep(dt)) { hintT = Math.max(0, hintT - dt); return; }
  const P = PLANES[type]; let ix = yoke.x, iy = yoke.y * (flip ? -1 : 1); if (tilt.on && !yoke.x && !yoke.y) { ix = tilt.x; iy = tilt.y; }
  if (keys.arrowleft) ix = -1; if (keys.arrowright) ix = 1; if (keys.arrowup) iy = flip ? 1 : -1; if (keys.arrowdown) iy = flip ? -1 : 1;
  if (keys.w || keys.s) { S.thr = clamp(S.thr + (keys.w ? 1 : -1) * dt * .8, 0, 1); syncUI(); }
  const mv = (a, t, r) => a + clamp(t - a, -r * dt, r * dt); S.gearT = mv(S.gearT, S.gear ? 1 : 0, .8); S.flapT = mv(S.flapT, S.flaps ? 1 : 0, 1);
  const stall = P.stall * (1 - .28 * S.flapT * (P.hover ? 0 : 1)) * (1 - S.hovT), A = P.acc || 1; S.hookT = mv(S.hookT, S.hook ? 1 : 0, 1.500); S.hovT = mv(S.hovT, P.hover && S.flaps ? 1 : 0, .55);
  { const q = ship.v * dt; ship.x -= Math.sin(ship.a) * q; ship.z -= Math.cos(ship.a) * q; if (S.deck) { S.x -= Math.sin(ship.a) * q; S.z -= Math.cos(ship.a) * q; } moveRings(); }
  if (S.ground && S.hovT > .8 && S.thr > .56) { S.ground = S.deck = S.spot = false; S.cat = 0; S.landed = 0; S.y += 1.6; snd.whoosh(); }
  if (S.ground && S.deck) { // rolling about on the ship
    if (S.cat === 1 && S.thr > .9 && !(S.hovT > .1)) { S.cat = 2; noise(1.600, { f: 300, to: 1500, vol: .6 }); toast('LAUNCH!', 1000); navigator.vibrate?.(120); }
    if (S.trap) { S.v = Math.max(0, S.v - (S.v > 8 ? 42 : 16) * dt); S.thr = Math.max(0, S.thr - dt); syncUI(); } else if (S.cat === 2) S.v += 46 * dt; else if (S.cat === 1) S.v = 0; else S.v = mv(S.v, S.thr * P.top, S.v > S.thr * P.top ? (S.thr < .08 ? 9 : 4) : 9 * A);
    if (!S.cat) S.yaw -= ix * dt * .4 * clamp(S.v / 9, 0, 1); S.roll = lerp(S.roll, 0, dt * 6); S.pitch = 0; S.x -= Math.sin(S.yaw) * S.v * dt; S.z -= Math.cos(S.yaw) * S.v * dt; S.y = deckY + 2.300; const [a, b] = toShip(S.x, S.z);
    if (!onHull(a, b)) { const c = S.cat === 2; S.ground = S.deck = false; S.cat = 0; S.landed = S.trap = 0; if (c) { S.pitch = .22; S.v = Math.max(S.v, P.stall * 1.900); setTimeout(() => mode !== 'menu' && !S.ground && toast(mode === 'launch' ? 'Wheels up! Fly round and land back on the ship' : 'Wheels up! Tap GEAR', 3500), 1300); } else if (S.v > stall) S.pitch = .1; }
    else if (a > 11 && b < 36 && b > 8 && S.v > 2) return oops('Mind the tower!', snd.bump); if (S.landed && S.v < .8) onShip(); hintT = Math.max(0, hintT - dt); return;
  }
  if (S.ground && S.spot) { S.v = 0; S.y = H(S.x, S.z) + 2.300; return; }
  if (S.ground) {
    const target = S.belly ? 0 : S.thr * P.top * (1 - .15 * S.flapT), acc = S.belly ? 16 : S.v > target ? (S.thr < .08 ? 15 : 5) : 9 * A; S.v = mv(S.v, target, acc);
    S.yaw -= ix * dt * .75 * clamp(S.v / 9, 0, 1) * (S.v > 25 ? .5 : 1); S.roll = lerp(S.roll, 0, dt * 6);
    const can = S.v > stall && !S.belly; S.pitch = lerp(S.pitch, can && iy > .1 ? iy * .32 : 0, 1 - Math.exp(-dt * 4)); if (S.v > stall + 3 && !S.landed) hint('pull');
    S.x -= Math.sin(S.yaw) * S.v * dt; S.z -= Math.cos(S.yaw) * S.v * dt;
    if (can && S.pitch > .07) { S.ground = false; S.landed = 0; snd.whoosh(); setTimeout(() => mode !== 'menu' && !S.ground && hint('gearup'), 2600); }
    else { S.y = FLAT + (S.belly ? 1.1 : 2.3); if (!portAt(S.x, S.z, 62, 75)) { if (S.v > 18) return oops('Whoops, off the end! Back to the runway', snd.bump); const [lx, lz] = local(portAt(S.x, S.z, 140, 160) || PORTS[0], S.x, S.z); S.x -= -Math.sin(S.yaw) * S.v * dt * 2; S.z -= -Math.cos(S.yaw) * S.v * dt * 2; S.v = 0; S.yaw += dt * 1.500; } }
    if (S.landed && S.v < 1.2) parked();
  } else if (real && S.hovT < .02) {
    const F = FLY[type]; fl.step(S, { ...P, top: topAt(P, S.y) }, F, ix, iy, stall, dt); if (fl.fast > .01 && !hintT) { toast('Too fast for this height! Slow down or climb', 1700); hintT = 5; } const vy = Math.sin(S.pitch) * S.v, f = Math.cos(S.pitch) * S.v; S.x -= Math.sin(S.yaw) * f * dt; S.z -= Math.cos(S.yaw) * f * dt; if (S.y > (P.ceil || 420) - 30 && vy > 0) fl.q.multiply(new T.Quaternion().setFromAxisAngle(vA.set(1, 0, 0), -Math.min(.5, S.pitch) * dt * 2 * Math.sign(Math.cos(S.roll))));
    if (fl.event === 'snap') return snapWing(); if (fl.event === 'loop') { toast('LOOP THE LOOP!', 1500); snd.win(); } if (fl.event === 'roll') { toast(pick(['Barrel roll!', 'Woo, roll!', 'Round we go!']), 1100); snd.sparkle(); }
    if (fl.stress > .12 && (creak -= dt) < 0) { creak = .32; tone(rnd(70, 130), .24, { type: 'sawtooth', to: rnd(50, 70), vol: .22 }); if (fl.stress > .35 && !hints.creak) { hints.creak = 1; toast('Creeeak! Too many G. Ease off!', 1600); } } if (fl.stress < .05) hints.creak = 0;
    if (F.fbw && iy > .96 && fl.n > F.pull * .93 && !hints.fbw) { hints.fbw = 1; toast(type === 'F-35' ? '9 G! The computer is protecting the wings' : 'The computer won’t let it pull any harder', 2200); }
    if (fl.stall && S.v < stall * 1.100 && !hintT && !(S.wait > 0) && S.y > 25) { toast('STALL! Nose down, power up', 1600); hintT = 4; tone(620, .5, { type: 'square', vol: .06 }); } if (settle(vy, P, dt)) return;
  } else {
    fl.live = false; S.roll = lerp(S.roll, ix * .95, 1 - Math.exp(-dt * 2.6)); S.pitch = lerp(S.pitch, (iy > 0 ? iy * .5 : iy * .55) * (1 - S.hovT * .55), 1 - Math.exp(-dt * 2.2)); if (S.hovT > 0) { S.yaw -= ix * dt * .75 * S.hovT; S.roll *= 1 - Math.min(1, dt * 2.500 * S.hovT); } S.yaw -= Math.sin(S.roll) * dt * .85;
    const fast = Math.max(12, S.dry ? stall * 1.300 - Math.sin(S.pitch) * 24 : S.thr * P.top * (1 - .12 * S.gearT) * (1 - .15 * S.flapT) - Math.sin(S.pitch) * 24), target = lerp(fast, iy < 0 ? -iy * 24 : 0, S.hovT); S.v = mv(S.v, target, S.v > target ? Math.max(9, 7 * A * .8) : 7 * A);
    const slow = Math.max(0, stall * 1.12 - S.v), vy = lerp(Math.sin(S.pitch) * S.v - slow * 1.1 - (S.dry ? 5 : 0), (S.thr - .5) * 17, S.hovT); if (slow > 4) S.pitch = lerp(S.pitch, -.2, dt * 1.500);
    const f = Math.cos(S.pitch) * S.v; S.x -= Math.sin(S.yaw) * f * dt; S.z -= Math.cos(S.yaw) * f * dt; if (settle(vy, P, dt)) return;
  }
  hintT = Math.max(0, hintT - dt);
  if (rings.length && goal < rings.length) { const r = rings[goal].position; if (Math.hypot(S.x - r.x, S.y - r.y, S.z - r.z) < 21 * Math.max(1, rings[goal].scale.x)) { scene.remove(rings[goal]); goal++; snd.coin(); snd.sparkle(); if (mode === 'rings' && goal === rings.length) { mode = 'end'; const rk = 'sky.rings.' + type, b = store.get(rk, 9999), t = Math.round(clock); if (t < b) store.set(rk, t); snd.win(); confetti(); modal({ title: 'All 10 rings!', stars: 3, text: `${t} seconds. ${t < b ? 'Your fastest yet!' : `Your fastest is ${b}.`}`, buttons: [['Go again', () => start('rings')], ['Fly to the islands', () => start('free'), 'alt']] }); } } else if (mode === 'carrier') { const [, sz] = inStrip(...toShip(S.x, S.z)); if (sz < RINGZ[goal] - 15) goal++; } else if (mode === 'land') { const [, a] = local(PORTS[0], S.x, S.z), [, b] = local(PORTS[0], r.x, r.z); if (a < b - 15) goal++; } }
}

/* ---------- cockpit controls ---------- */
const thr = el('div', { id: 'thr', role: 'slider', 'aria-label': 'Throttle', 'aria-valuemin': 0, 'aria-valuemax': 100, html: '<span>FAST</span><div class="slot"><i></i></div><div class="knob"></div><span>STOP</span>' });
const yk = el('div', { id: 'yoke', 'aria-label': 'Yoke, drag to steer', html: `<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round"><path d="M50 60v36" stroke="#8b93aa" stroke-width="9"/><path d="M14 24v26q0 16 16 16h40q16 0 16-16V24" stroke="#10172c" stroke-width="15"/><path d="M14 24v26q0 16 16 16h40q16 0 16-16V24" stroke="#3b4666" stroke-width="8"/></g><rect x="35" y="54" width="30" height="22" rx="7" fill="#ffc93c"/><circle cx="14" cy="25" r="5" fill="#ff5a5f"/><circle cx="86" cy="25" r="5" fill="#ff5a5f"/></svg>` });
const lamps = '<span class="lamps"><i></i><i></i><i></i></span>', gb = el('button', { html: 'GEAR' + lamps, onclick: gear }), fb = el('button', { html: '', onclick: flaps }), sb = el('button', { class: 'smk', onclick: smokeOn }), hb = el('button', { html: 'HOOK' + '<span class="lamps"><i></i></span>', onclick: hook });
function smokeOn() { smoke = (smoke + 1) % SMOKE.length; noise(.4, { f: 900, to: 2200, vol: .15 }); syncSys(); }
function hook() { S.hook = !S.hook; tone(S.hook ? 260 : 330, .3, { type: 'square', to: S.hook ? 330 : 260, vol: .07 }); syncUI(); }
function syncSys() { fb.innerHTML = (PLANES[type].hover ? 'HOVER' : 'FLAPS') + lamps.replace('<i></i>', ''); sb.hidden = !PLANES[type].smoke; if (sb.hidden) smoke = 0; sb.innerHTML = 'SMOKE<span class="lamps">' + (SMOKE[smoke].length ? SMOKE[smoke] : ['#c9c4b5']).map(c => `<i style="background:${c}"></i>`).join('') + '</span>'; hb.hidden = !(PLANES[type].jet && !PLANES[type].smoke || mode === 'carrier' || mode === 'launch'); }
document.body.append(thr, yk, el('div', { class: 'sys' }, sb, hb, fb, gb));
const dials = el('div', { class: 'dials', html: '<div class="dial"><small>Speed</small><b></b></div><div class="dial"><small>Height</small><b></b></div><div class="dial fu"><small>Fuel</small><b></b><i><u></u></i></div><div class="dial g"><small>G force</small><b></b></div>' }), goalE = el('div', { class: 'goal', html: '<svg viewBox="0 0 40 40"><path d="M20 3 33 34 20 26 7 34z" fill="#ffd23f" stroke="#26304a" stroke-width="3" stroke-linejoin="round"/></svg><span></span>' }); document.body.append(dials, goalE);
bar(gap(), el('button', { class: 'chip lvl', 'aria-label': 'Make how I am holding it now level', onclick: () => { setLevel(); snd.tap(); toast('Level!', 900); } }, 'Level'), iconBtn('camera', 'Change view', () => { view = (view + 1) % 3; }), iconBtn('grid', 'Choose a flight', menu));
function gear() { if (S.ground && !S.belly) { snd.no(); return toast('Wheels stay down on the ground!'); } S.gear = !S.gear; tone(S.gear ? 130 : 190, 1.1, { type: 'sawtooth', to: S.gear ? 190 : 130, vol: .08 }); syncUI(); }
function flaps() { S.flaps = !S.flaps; if (PLANES[type].hover && S.flaps && !S.ground) { toast('Hover mode! Throttle goes up and down. Push the yoke up to move', 3800); S.thr = .5; } tone(200, .7, { type: 'sawtooth', to: 240, vol: .06 }); syncUI(); }
function syncUI() { const k = $('.knob', thr), s = $('.slot', thr); const h = s.clientHeight; k.style.bottom = 30 + h * S.thr + 'px'; s.firstChild.style.height = S.thr * 100 + '%'; thr.setAttribute('aria-valuenow', Math.round(S.thr * 100)); gb.setAttribute('aria-pressed', String(S.gear)); fb.setAttribute('aria-pressed', String(S.flaps)); hb.setAttribute('aria-pressed', String(S.hook)); }
const setT = e => { const r = $('.slot', thr).getBoundingClientRect(); S.thr = clamp((r.bottom - e.clientY) / r.height, 0, 1); if (S.thr > .95) S.thr = 1; if (S.thr < .06) S.thr = 0; syncUI(); };
thr.onpointerdown = e => { thr.setPointerCapture(e.pointerId); setT(e); }; thr.onpointermove = e => thr.hasPointerCapture(e.pointerId) && setT(e);
function yokeOn(n, floating) { let id = null, ox, oy; n.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; n.setPointerCapture(id); const r = yk.getBoundingClientRect(); ox = floating ? e.clientX : r.left + r.width / 2; oy = floating ? e.clientY : r.top + r.height / 2; mv(e); }); const mv = e => { if (e.pointerId !== id) return; yoke.x = clamp((e.clientX - ox) / 62, -1, 1); yoke.y = clamp((e.clientY - oy) / 62, -1, 1); }; n.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) n.addEventListener(t, e => { if (e.pointerId === id) { id = null; yoke.x = yoke.y = 0; } }); }
yokeOn(yk, false); yokeOn(cv, true);
const keys = {}; addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k.startsWith('arrow')) e.preventDefault(); if (!e.repeat && mode !== 'menu') { if (k === 'g') gear(); if (k === 'f') flaps(); if (k === 'h' && !hb.hidden) hook(); if (k === 'x' && !sb.hidden) smokeOn(); if (k === 'c') view = (view + 1) % 3; } keys[k] = 1; }); addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

let eng; function engine(on, dt) { const a = audio._a; if (!a) return; eng ||= new Engine(a.ac, a.master); const P = PLANES[type]; eng.set(type, { on, thr: S.cat === 2 ? 1 : S.thr, v: S.v / P.top, burn: P.burn && S.hovT < .3 ? S.cat === 2 ? 1 : clamp((S.thr - .82) / .18, 0, 1) : 0, inside: view === 2, fast: M > 1, g: fl.live ? fl.n : 1 }, dt); }
/* ---------- fuel: a truck on the ground, or a tanker in the air ---------- */
const TANK = { Propeller: 420, Jet: 480, 'Red Arrow': 270, 'F-14': 300, 'F-35': 300, 'F-117': 330, 'SR-71': 300 }, act = el('button', { id: 'act', class: 'btn', hidden: true, onclick: () => S.ground ? fill() : callTanker() }); document.body.append(act);
const usesFuel = () => mode === 'free' || mode === 'launch', wheel = (x, z) => [cyl(.5, .5, .4, 12), '#20242f', [x, .5, z], [0, 0, Math.PI / 2]];
const truck = new T.Mesh(build([[box(2.200, 1.900, 1.800), '#ffcf3a', [0, 1.500, -2.900]], [box(2.100, .8, 1.200), '#9ed8f5', [0, 2, -3.250]], [cyl(1.150, 1.150, 4.600, 16), '#f4f6fb', [0, 1.900, .5], [Math.PI / 2, 0, 0]], [cyl(1.170, 1.170, .4, 16), '#35b872', [0, 1.900, .5], [Math.PI / 2, 0, 0]], [box(2, .4, 6.800), '#3b4354', [0, .75, -.4]], ...[-2.700, 1, 2.200].flatMap(z => [wheel(-1, z), wheel(1, z)]), [box(5, .22, .22), '#20242f', [-3.200, 1.100, .5], [0, 0, .12]], [cyl(.4, .45, 1.300, 8), '#ff8a1f', [-3.800, .7, 2]], [ball(.34, 8), '#e8b48c', [-3.800, 1.650, 2]], [ball(.36, 8), '#ffcf3a', [-3.800, 1.780, 2], [0, 0, 0], [1, .6, 1]]]), vmat()); truck.visible = false; truck.rotation.order = 'YXZ'; scene.add(truck);
const low = f => { toast(f, 3200); tone(880, .15, { type: 'square', vol: .08 }); tone(880, .15, { type: 'square', vol: .08, at: .25 }); };
function fill() { if (S.v > 1.500) return; S.fill = true; S.truck = 0; snd.tap(); toast('Fuel truck coming!', 1500); noise(.6, { f: 180, vol: .3 }); }
let tk = null; const tankM = new T.Group(), tail = new T.Group(); tankM.rotation.order = 'YXZ';
{ const m = new T.Mesh(build(PLANES.Jet.g('#6f86a5')), vmat()); m.scale.setScalar(2.600); tankM.add(m, tail); tail.add(new T.Mesh(build([[cyl(.12, .12, 26, 6), '#20242f', [0, -3.500, 12.500], [Math.PI / 2 + .27, 0, 0]], [cone(1.500, 1.800, 12), '#ffffff', [0, -7, 25.500], [-Math.PI / 2, 0, 0]], [new T.TorusGeometry(1.500, .22, 8, 18), '#ff8a1f', [0, -7, 26.400]], ...[-1, 1].map(q => [ball(.4, 8), q < 0 ? '#ff4b4b' : '#6dff8d', [q * 15.500, -1, 6]])]), vmat())); const glow = new T.Mesh(new T.TorusGeometry(5.500, .45, 8, 28), new T.MeshBasicMaterial({ color: '#6dff8d', transparent: true, opacity: .8 })); glow.position.set(0, -7, 28); tail.add(glow); tail.userData.glow = glow; }
tankM.visible = false; scene.add(tankM); const SLOT = [0, -7.300, 34]; // where the receiving plane sits, behind and below
function noTanker() { tk = null; tankM.visible = false; S.fill = false; truck.visible = false; S.fuel = 1; S.dry = false; }
function callTanker() {
  if (tk || S.fuel > .97) return toast(tk ? 'The tanker is already here' : 'You’re full up already!', 1800); const P = PLANES[type], out = Math.hypot(S.x, S.z) > 1900 && -Math.sin(S.yaw) * S.x - Math.cos(S.yaw) * S.z > 0, yaw = out ? Math.atan2(S.x, S.z) : S.yaw;
  tk = { yaw, v: P.stall * 1.750, y: Math.max(345, Math.min(S.y, (P.ceil || 420) - 60)), t: 0, hold: 0, bank: 0 }; tk.x = S.x - Math.sin(yaw) * 330; tk.z = S.z - Math.cos(yaw) * 330; tankM.visible = true; snd.coin(); toast('Tanker on its way! Follow the arrow and fly up to the basket', 4200);
}
function slotAt() { const c = Math.cos(tk.yaw), q = Math.sin(tk.yaw); return [tk.x + SLOT[2] * q, tk.y + SLOT[1], tk.z + SLOT[2] * c]; }
function fuelStep(dt) { // returns true while the tanker has hold of the plane
  const P = PLANES[type]; if (!usesFuel()) { S.fuel = 1; S.dry = false; return false; } const was = S.fuel;
  if (!S.fill && !tk?.hold && !(S.wait > 0)) S.fuel = Math.max(0, S.fuel - dt * (S.ground && S.thr < .05 ? .04 : .12 + .88 * S.thr) * (P.burn && S.thr > .82 && S.hovT < .3 ? 2.200 : 1) * (real ? 1 : .6) / TANK[type]);
  if (was > .25 && S.fuel <= .25) low('Fuel is low! Land, or call the tanker'); if (was > .1 && S.fuel <= .1) low('Nearly empty! Refuel now'); if (was > 0 && S.fuel <= 0) low('OUT OF FUEL! Glide down gently'); S.dry = S.fuel <= 0; if (S.dry && S.thr) { S.thr = 0; syncUI(); }
  if (S.fill) { S.truck = Math.min(1, S.truck + dt * .9); if (S.thr > .12 || !S.ground) { S.fill = false; toast('Fuel truck moving away', 1200); } else if (S.truck >= 1) { S.fuel = Math.min(1, S.fuel + dt / 6); if ((glug -= dt) < 0) { glug = .22; tone(150 + S.fuel * 260, .12, { to: 100 + S.fuel * 260, vol: .16 }); } if (S.fuel >= 1) { S.fill = false; snd.win(); toast('Full tank! Ready to go', 2000); } } }
  if (!tk) return false; tk.t += dt; const R0 = Math.hypot(tk.x, tk.z); let turn = 0; if (R0 > 1900) { const w = Math.atan2(tk.x, tk.z), df = Math.atan2(Math.sin(w - tk.yaw), Math.cos(w - tk.yaw)); turn = clamp(df, -1, 1) * .075; } tk.yaw += turn * dt; tk.bank = lerp(tk.bank, turn * 3, dt); tk.x -= Math.sin(tk.yaw) * tk.v * dt; tk.z -= Math.cos(tk.yaw) * tk.v * dt; if (tk.leave) { tk.y += dt * 16; tk.v += dt * 9; if ((tk.leave += dt) > 9) { tk = null; tankM.visible = false; } return false; }
  if (S.ground || S.hovT > .1) return false; const [sx, sy, sz] = slotAt(), dx = sx - S.x, dy = sy - S.y, dz = sz - S.z, c = Math.cos(tk.yaw), q = Math.sin(tk.yaw), side = dx * c - dz * q, ahead = -dx * q - dz * c, off = Math.cos(S.yaw - tk.yaw), ux = tilt.on && !yoke.x ? tilt.x : yoke.x, uy = tilt.on && !yoke.y ? tilt.y : yoke.y * (flip ? -1 : 1);
  if (tk.hold) { // plugged in: the plane follows the tanker, wobbling a little with the yoke
    tk.hold += dt; tk.ox = lerp(tk.ox, ux * 4 + Math.sin(tk.t * 1.300) * .5, dt * 2); tk.oy = lerp(tk.oy, uy * 3 + Math.sin(tk.t * 1.700) * .4, dt * 2); const k = 1 - Math.exp(-dt * 5); S.x = lerp(S.x + -q * tk.v * dt, sx + c * tk.ox, k); S.z = lerp(S.z - c * tk.v * dt, sz - q * tk.ox, k); S.y = lerp(S.y, sy + tk.oy, k); S.yaw += Math.atan2(Math.sin(tk.yaw - S.yaw), Math.cos(tk.yaw - S.yaw)) * k; S.pitch = lerp(S.pitch, 0, k); S.roll = lerp(S.roll, tk.ox * .04 - tk.bank, k); S.v = lerp(S.v, tk.v, k); fl.live = false;
    S.fuel = Math.min(1, S.fuel + dt / 9); if ((glug -= dt) < 0) { glug = .22; tone(150 + S.fuel * 260, .12, { to: 100 + S.fuel * 260, vol: .14 }); } tk.pull = Math.max(Math.abs(ux), Math.abs(uy)) > .92 ? (tk.pull || 0) + dt : 0;
    if (S.fuel >= 1 || tk.pull > 1.100) { const full = S.fuel >= 1; tk.hold = 0; tk.leave = full ? .01 : 0; tk.rest = tk.t + 3; S.thr = clamp(tk.v / P.top * 1.050, .2, .8); S.pitch = -.06; syncUI(); if (full) { snd.win(); confetti(70); toast('Full tank! Thank you, tanker!', 2600); store.set('sky.tanked', true); } else { snd.no(); toast('Unplugged! Line up and try again', 2200); } return false; } return true;
  }
  if (off > .8 && ahead > -14 && ahead < 190 && Math.abs(side) < 60 && Math.abs(dy) < 60) { // close behind: match the tanker's speed and steer gently towards the basket
    if (!hints.near) { hints.near = 1; toast('Autopilot is matching speed. Steer into the green ring', 2800); } const goV = Math.min(P.top * .98, tk.v + clamp(ahead * .32, -9, 24)); S.v = lerp(S.v, goV, 1 - Math.exp(-dt * 2.200)); if (!S.dry) { S.thr = lerp(S.thr, clamp(goV / P.top, .1, .8), 1 - Math.exp(-dt * 3)); syncUI(); } const k = 1 - Math.exp(-dt * (real ? .5 : .9)) , e = 1 - Math.min(1, Math.hypot(ux, uy)); S.x += c * side * k * e; S.z -= q * side * k * e; S.y += dy * k * e;
    if (Math.hypot(dx, dy, dz) < (real ? 9 : 15) && !(tk.rest > tk.t)) { tk.hold = .01; tk.ox = -side; tk.oy = -dy; tk.pull = 0; snd.coin(); navigator.vibrate?.(60); toast('CLUNK! Plugged in. Hold it steady...', 2600); }
  }
  if (Math.hypot(dx, dz) > 2300) { tk = null; tankM.visible = false; toast('The tanker went home. Call again if you need it', 2400); } return false;
} let glug = 0;
function fuelDraw(t) {
  if (tk) { tankM.position.set(tk.x, tk.y, tk.z); tankM.rotation.set(tk.leave ? .14 : 0, tk.yaw, tk.bank); const g = tail.userData.glow; g.visible = !tk.hold && !tk.leave; g.scale.setScalar(1 + Math.sin(t * 5) * .1); tail.position.y = tk.hold ? tk.oy * .6 : Math.sin(t * 1.500) * .4; }
  truck.visible = !!(S.fill && S.ground); if (truck.visible) { const c = Math.cos(S.yaw), q = Math.sin(S.yaw), a = 8, b = -15 - (1 - Math.min(1, S.truck)) * 40; truck.position.set(S.x + a * c + b * q, S.y - 2.200, S.z - a * q + b * c); truck.rotation.y = S.yaw + 2.600; }
  const on = usesFuel() && !broke && !(S.wait > 0) && !$('.veil'), gr = on && S.ground && S.v < 1.200 && S.fuel < .97 && !S.fill, air = on && !S.ground && !tk && S.fuel < .6 && S.hovT < .1; act.hidden = !(gr || air); if (gr || air) { const l = gr ? 'REFUEL' : 'CALL TANKER'; if (act.textContent !== l) act.textContent = l; act.classList.toggle('alt', S.fuel > .25); }
}
/* ---------- display smoke: puffs are left behind in the sky and slowly spread ---------- */
const PUFFS = 3000, LIFE = 45, GAP = 4, puffM = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshLambertMaterial({ color: '#fff', emissive: '#555', transparent: true, opacity: .82 }), PUFFS), born = new T.InstancedBufferAttribute(new Float32Array(PUFFS).fill(-999), 1), uNow = { value: 0 }, pc = new T.Color(), pm = new T.Matrix4(), pm2 = new T.Vector3(), lastP = new T.Vector3(); puffM.geometry.setAttribute('born', born); puffM.frustumCulled = false; puffM.count = 0; scene.add(puffM);
puffM.material.onBeforeCompile = q => { q.uniforms.uNow = uNow; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float born;uniform float uNow;').replace('#include <begin_vertex>', `#include <begin_vertex>
  float age=uNow-born;vec3 at=vec3(instanceMatrix[3]);transformed*=age>${LIFE}.?0.:(.6+sqrt(max(age,0.))*.9)*min(1.,(${LIFE}.-age)/12.)*clamp((distance(at,cameraPosition)-7.)/14.,0.,1.);transformed.x+=age*.4;`); }; // each puff grows, drifts and fades by itself on the graphics chip
let puffI = 0, trail = 0, lastPuff = -999; function clearSmoke() { puffI = 0; puffM.count = 0; lastPuff = -999; }
function smokeStep(dt) {
  uNow.value += dt; plane.updateMatrixWorld(); vA.set(0, .2, 6.200).applyMatrix4(plane.matrixWorld); const on = smoke && mode !== 'menu' && !broke && !(S.wait > 0) && !$('.veil'), cols = SMOKE[smoke], d = lastP.distanceTo(vA); puffM.visible = uNow.value - lastPuff < LIFE;
  if (on && d < 60) { trail += d; const n = Math.floor(trail / GAP); for (let i = 0; i < n; i++) { const u = (i + 1) / n; cols.forEach((c, j) => { vB.set((j - (cols.length - 1) / 2) * 2.300, .2, 6.200).applyMatrix4(plane.matrixWorld).sub(vA).add(pm2.copy(lastP).lerp(vA, u)); pm.makeTranslation(vB.x + rnd(-.3, .3), vB.y + rnd(-.3, .3), vB.z + rnd(-.3, .3)); puffM.setMatrixAt(puffI, pm); puffM.setColorAt(puffI, pc.set(c)); born.setX(puffI, uNow.value); puffM.instanceMatrix.addUpdateRange(puffI * 16, 16); puffM.instanceColor.addUpdateRange(puffI * 3, 3); born.addUpdateRange(puffI, 1); puffI = (puffI + 1) % PUFFS; puffM.count = Math.max(puffM.count, puffI || PUFFS); }); } if (n) { puffM.instanceMatrix.needsUpdate = puffM.instanceColor.needsUpdate = born.needsUpdate = true; lastPuff = uNow.value; } trail -= n * GAP; } else trail = 0; lastP.copy(vA);
}
/* ---------- the sound barrier ---------- */
const cloudM = new T.Mesh(new T.CylinderGeometry(1.300, 5.200, 3.400, 28, 1, true), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); cloudM.rotation.x = -Math.PI / 2; let M = 0, puffT = 0, best = 0;
function sonic(dt) {
  const P = PLANES[type]; if (cloudM.parent !== plane) plane.add(cloudM); if (mode === 'menu' || S.ground || broke || !P.kt) { M = 0; cloudM.visible = false; return; } const was = M; M = mach(P, S.v, S.y);
  if (was > .5 && was < 1 && M >= 1) { puffT = 1; toast(hints.m1 ? 'Supersonic!' : 'BOOM! You broke the sound barrier!', 2000); hints.m1 = 1; const a = audio._a; if (a) boom(a.ac, a.master); navigator.vibrate?.([60, 60, 90]); } if (was < 1 && was > 0 && M < 1) for (const k of ['m2', 'm3']) if (hints[k]) hints[k] = 0;
  for (const n of [2, 3]) if (was < n && M >= n && !hints['m' + n]) { hints['m' + n] = 1; toast(n === 2 ? 'Mach 2! Twice the speed of sound' : 'Mach 3! Faster than a rifle bullet', 2200); snd.sparkle(); }
  puffT = Math.max(0, puffT - dt * .8); const near = clamp(1 - Math.abs(M - .985) / .035, 0, 1) * .3, o = Math.max(near, puffT * .55); cloudM.visible = o > .01 && view !== 2; cloudM.material.opacity = o; cloudM.position.set(0, .2, .5 + puffT); const z = 1 + (1 - puffT) * (puffT > 0 ? .5 : 0); cloudM.scale.set(z, 1, z);
  if (M > best + .02) { best = M; const m = store.get('sky.mach', {}); if (M > (m[type] || 0)) { m[type] = Math.round(M * 100) / 100; store.set('sky.mach', m); } }
}
addEventListener('pointerdown', () => { audio._a = audio(); }); addEventListener('keydown', () => { audio._a = audio(); });

const look = new T.Vector3(), want = new T.Vector3(), off = new T.Vector3(), up = new T.Vector3(); const qA = new T.Quaternion(); let hud = 0, snap = true, deckY = DECK; const skyA = new T.Color(SKY), skyB = new T.Color('#060a1c'), stars = new T.InstancedMesh(new T.SphereGeometry(7, 5, 4), new T.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true }), 260); { for (let i = 0; i < 260; i++) { const a = rnd(6.283), e = Math.asin(rnd(.02, 1)); d.position.set(Math.cos(a) * Math.cos(e) * 6000, Math.sin(e) * 6000, Math.sin(a) * Math.cos(e) * 6000); d.rotation.set(0, 0, 0); d.scale.setScalar(rnd(.5, 1.500)); d.updateMatrix(); stars.setMatrixAt(i, d.matrix); } stars.frustumCulled = false; scene.add(stars); }
function draw(dt, t) {
  if (S.ground && !broke) fl.live = false;
  deckY = DECK + Math.sin(t * .6) * .5; ship.g.position.set(ship.x, deckY - DECK, ship.z); ship.g.rotation.set(Math.sin(t * .5) * .003, ship.a, Math.sin(t * .4) * .006); ship.wake.visible = ship.v > 0;
  { const h = mode === 'menu' ? 0 : clamp((S.y - 600) / 1500, 0, 1); scene.background.copy(skyA).lerp(skyB, h); scene.fog.color.copy(scene.background).lerp(skyA, h * .35); scene.fog.near = 900 + h * 2500; scene.fog.far = 3300 + h * 6500; stars.visible = h > .3; stars.material.opacity = clamp((h - .3) * 2, 0, 1); }
  if (mode === 'menu') { demo += dt * .12; S.x = Math.cos(demo) * 620; S.z = Math.sin(demo) * 620; S.y = 130; S.yaw = -demo + Math.PI; S.roll = .25; S.roll *= -1; S.pitch = 0; S.gearT = 0; S.thr = .8; }
  plane.position.set(S.x, S.y, S.z); if (fl.live || broke) plane.quaternion.copy(fl.q).multiply(qA.setFromAxisAngle(vB.set(1, 0, 0), broke ? 0 : fl.alpha)); else plane.rotation.set(S.pitch, S.yaw, -S.roll); if (broke && !wings.length) { plane.updateMatrixWorld(); cutA.setFromNormalAndCoplanarPoint(vA.set(-broke.sd, 0, 0).applyQuaternion(plane.quaternion), vB.set(broke.sd * 1.500, 0, 0).applyMatrix4(plane.matrixWorld)); if (shard) { shard.updateMatrixWorld(); cutB.setFromNormalAndCoplanarPoint(vA.set(broke.sd, 0, 0).applyQuaternion(shard.quaternion), vB.set(broke.sd * 1.500, 0, 0).applyMatrix4(shard.matrixWorld)); } } prop.rotation.z += dt * (6 + S.thr * 34 + S.v * .2); gearM.scale.y = Math.max(.02, S.gearT); gearM.visible = S.gearT > .04; flapM.rotation.x = S.flapT * .7;
  { const sw = clamp((S.v - 48) / 42, 0, 1) * .85; wings.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (.22 + sw)); const hot = S.hovT < .3 && !broke && !(S.wait > 0) ? S.cat === 2 ? 1 : clamp((S.thr - .82) / .18, 0, 1) : 0; flames.forEach(f => { f.visible = hot > .02; f.scale.set(1, 1, hot * (1 + Math.sin(t * 50) * .15) * (PLANES[type].big ? 1.900 : 1)); }); hookM.rotation.x = S.hookT * .62; hookM.visible = S.hookT > .03; }
  sonic(dt, t); smokeStep(dt); fuelDraw(t);
  if (S.wait > 0) plane.rotation.z += Math.sin(t * 30) * .1;
  const gh = Math.max(onHull(...toShip(S.x, S.z)) && S.y > DECK - 2 ? deckY - .2 : portAt(S.x, S.z, 60, 70) ? FLAT + .4 : H(S.x, S.z), .4); blob.position.set(S.x, gh + .4, S.z); blob.scale.setScalar(clamp(.8 - (S.y - gh) / 300, .3, 1)); blob.material.opacity = clamp(.4 - (S.y - gh) / 500, .06, .4);
  const m = mode === 'menu' ? 0 : view, cockpit = m === 2; model.visible = !cockpit; if (cockpit) { gearM.visible = flapM.visible = hookM.visible = false; [...wings, ...flames].forEach(w => w.visible = false); } else wings.forEach(w => w.visible = true); if (cockpit); else flapM.visible = true;
  if (cockpit) { off.set(0, 1.7, PLANES[type].jet ? -3 : -1).applyEuler(plane.rotation).add(plane.position); cam.position.copy(off); cam.rotation.order = 'YXZ'; cam.quaternion.copy(plane.quaternion); }
  else if (broke?.out) { const c = broke.c; want.set(c.x + Math.sin(t * .3) * 26, c.y + 7, c.z + Math.cos(t * .3) * 26); if (snap) cam.position.copy(want); else cam.position.lerp(want, 1 - Math.exp(-dt * 3)); snap = false; cam.up.set(0, 1, 0); cam.lookAt(c.x, c.y + 4, c.z); }
  else if (fl.live || broke) { const D = m === 1 ? 42 : PLANES[type].big ? 27 : 21, p = cam.aspect < 1; if (snap) chase.snap(fl); else if (!broke) chase.step(fl, dt); want.copy(plane.position).addScaledVector(chase.f, -D).addScaledVector(chase.up, m === 1 ? 13 : 6); want.y = Math.max(want.y, Math.max(H(want.x, want.z), 0) + 3); if (snap) cam.position.copy(want); else cam.position.lerp(want, 1 - Math.exp(-dt * 16)); snap = false; look.copy(plane.position).addScaledVector(chase.f, 14).addScaledVector(chase.up, p ? -3 : 1); cam.up.copy(chase.up); cam.lookAt(look); if (fl.stress > .1 || fl.stall) cam.position.y += Math.sin(t * 60) * (.06 + fl.stress * .25); }
  else { const D = m === 1 ? 42 : PLANES[type].big ? 27 : 21; off.set(0, m === 1 ? 14 : 6.5, D).applyAxisAngle(up.set(0, 1, 0), S.yaw); want.copy(plane.position).add(off); want.y -= Math.sin(S.pitch) * D * .55; want.y = Math.max(want.y, Math.max(H(want.x, want.z), 0) + 3); if (snap || cam.position.distanceTo(want) > 150) cam.position.copy(want); else cam.position.lerp(want, 1 - Math.exp(-dt * (PLANES[type].jet ? 9 : 6))); snap = false; look.set(-Math.sin(S.yaw) * 14, 2 + Math.sin(S.pitch) * 12 - (cam.aspect < 1 ? 5 : 1.500), -Math.cos(S.yaw) * 14).add(plane.position); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(-S.roll * .16); }
  rings.forEach((r, i) => { r.material = i === goal ? ringOn : ringOff; r.rotation.z += dt; });
  R.render(scene, cam); engine(mode !== 'menu' && mode !== 'end' && !(S.wait > 0) && !broke, dt);
  const show = mode !== 'menu'; for (const n of [dials, goalE, thr, yk, $('.sys')]) n.hidden = !show;
  const jx = keys.arrowleft ? -1 : keys.arrowright ? 1 : yoke.x || tilt.x, jy = keys.arrowup ? -1 : keys.arrowdown ? 1 : yoke.y || tilt.y * (flip ? -1 : 1); yk.firstChild.style.transform = `translateY(${jy * 20}px) rotate(${jx * 48}deg) scale(${1 + jy * .1})`;
  if (show && (hud -= dt) < 0) {
    hud = .1; const [a, b, fd, gd] = dials.children; { fd.hidden = !usesFuel(); fd.children[1].textContent = Math.ceil(S.fuel * 100) + '%'; fd.lastChild.firstChild.style.width = S.fuel * 100 + '%'; fd.className = 'dial fu ' + (S.fuel < .1 ? 'low' : S.fuel < .25 ? 'hot' : ''); }
    { gd.hidden = !real; const n = fl.live ? fl.n : 1, F = FLY[type]; gd.lastChild.textContent = n.toFixed(1) + ' G'; gd.className = 'dial g ' + (n > F.lim * 1.040 ? 'low' : n > F.lim * .8 ? 'hot' : ''); } const st = PLANES[type].stall * (1 - .28 * S.flapT * (PLANES[type].hover ? 0 : 1)) * (1 - S.hovT), alt = Math.max(0, S.y - gh - 1.500); { const P = PLANES[type]; a.lastChild.textContent = Math.round(S.v * (P.kt || 2)) + ' kt'; a.firstChild.textContent = P.kt ? `Mach ${mach(P, S.v, S.y).toFixed(2)}` : 'Speed'; b.lastChild.textContent = (Math.round(alt * lerp(3.300, (P.ft || 1386) / (P.ceil || 420), high(P, alt)) / 10) * 10).toLocaleString('en-GB'); } b.lastChild.textContent += ' ft'; if (PLANES[type].big && S.y > 2300 && !hints.space) { hints.space = 1; toast('The edge of space! Look at the stars', 3500); snd.sparkle(); }
    { const [a, b2] = toShip(S.x, S.z), [sx, sz] = inStrip(a, b2), near = !S.ground && sz > 60 && sz < 1300 && Math.abs(sx) < 60 + sz * .3 && Math.cos(S.yaw - ship.a - STRIP) > .6 && S.y < 320 && mode !== 'end'; ballE.hidden = !near; if (near) { const e = clamp((S.y - (DECK + 3 + (sz - 45) * .105)) / (6 + sz * .05), -1, 1); ballE.firstChild.style.top = 50 - e * 38 + '%'; ballE.className = e < -.55 ? 'low' : Math.abs(e) < .3 ? 'ok' : ''; } hb.classList.toggle('warn', near && sz < 900 && !S.hook && !S.hovT); }
    a.className = 'dial ' + (S.ground ? (S.v > st ? 'ok' : '') : S.v < st * 1.12 ? 'low' : 'ok'); if (!S.ground && S.v < st * 1.03 && !hintT && !(S.wait > 0) && alt > 8 && S.thr < .5 && !S.hovT) { toast('Too slow! More throttle!'); hintT = 5; }
    gb.classList.toggle('warn', !S.gear && !S.ground && alt < 60 && (!!portAt(S.x, S.z, 100, 700) || !ballE.hidden || S.hovT > .5) && S.pitch < .05 || !S.gear && !ballE.hidden); gb.classList.toggle('move', S.gearT > 0 && S.gearT < 1);
    const r = rings[goal], tg = r ? r.position : tk && !tk.leave && !S.ground ? { x: tk.hold ? tk.x : slotAt()[0], z: tk.hold ? tk.z : slotAt()[2], name: tk.hold ? 'Filling up' : `Tanker, ${S.y < tk.y - 30 ? 'climb' : S.y > tk.y + 20 ? 'go down' : 'same height'}` } : mode === 'rings' ? null : mode === 'carrier' || mode === 'launch' ? { ...ship, name: 'Ship' } : PORTS[mode === 'free' ? goal : 0]; goalE.hidden = !tg || mode === 'end'; if (tg) { const w = Math.atan2(S.x - tg.x, S.z - tg.z) - S.yaw; goalE.firstChild.style.transform = `rotate(${-w}rad)`; goalE.lastChild.textContent = r ? `Ring ${goal + 1} of ${rings.length}` : tg.name; }
  }
}
const ballE = el('div', { id: 'ball', hidden: true, html: '<i></i><b></b>' }); document.body.append(ballE);
buildPlane(); menu(); loop((dt, t) => { if (!['menu', 'end'].includes(mode) && !$('.veil')) step(dt); draw(dt, t); });
window.__s = { fl, get broke() { return broke; }, set real(v) { real = v; }, ship, slot, toShip, RINGZ, PLANES, set type(v) { type = v; buildPlane(); }, S, start, step, yoke, get M() { return M; }, get tk() { return tk; }, callTanker, fill, slotAt, get mode() { return mode; }, get rings() { return rings; }, get goal() { return goal; }, H };
