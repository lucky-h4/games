import * as T from 'three';
import { build, box, cyl, ball, cone, ico } from '../shared/geo.js';
import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, clamp, lerp, loop, confetti, store, toast, audio, noise, tone } from '../shared/ui.js';

const cv = el('canvas', { id: 'view' }); document.body.append(cv);
const R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(), SKY = '#8fd0f5'; scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 900, 3300);
const cam = new T.PerspectiveCamera(60, 1, .5, 5000);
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
  const sea = new T.Mesh(new T.PlaneGeometry(14000, 14000), new T.MeshLambertMaterial({ color: '#2f9fdb' })); sea.rotation.x = -Math.PI / 2; scene.add(sea);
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

/* ---------- planes (nose points to -Z) ---------- */
const PLANES = {
  Propeller: { top: 60, stall: 23, col: '#ff4d4d', g: c => [[cyl(1.05, 1.15, 4, 12), c, [0, 0, -1], [Math.PI / 2, 0, 0]], [cyl(1.1, .35, 4.5, 12), c, [0, .1, 3.2], [Math.PI / 2, 0, 0]], [cyl(.7, 1.05, .7, 12), '#ffc93c', [0, 0, -3.3], [Math.PI / 2, 0, 0]], [ball(.95, 12), '#bfe9ff', [0, .85, -.2], [0, 0, 0], [.9, .9, 1.7]], [box(12, .22, 1.9), '#fff', [0, .45, -.6]], [box(2, .24, 1.92), c, [5, .45, -.6]], [box(2, .24, 1.92), c, [-5, .45, -.6]], [box(4.4, .18, 1.2), '#fff', [0, .4, 5]], [box(.2, 1.9, 1.4), '#ffc93c', [0, 1.3, 5.1], [-.25, 0, 0]]] },
  Jet: { top: 92, stall: 27, col: '#2f80ed', g: c => [[cyl(1.1, 1.1, 7, 14), '#fff', [0, 0, 0], [Math.PI / 2, 0, 0]], [cyl(.1, 1.1, 2, 14), '#fff', [0, 0, -4.500], [-Math.PI / 2, 0, 0]], [cyl(1.1, .3, 3, 14), c, [0, .15, 5], [Math.PI / 2, 0, 0]], [box(2.24, .3, 7), c, [0, -.1, 0]], [box(1.5, .5, .7), '#26304a', [0, .55, -3.900], [.5, 0, 0]], [box(6, .2, 2), '#dfe7f5', [3.200, -.3, .9], [0, -.45, 0]], [box(6, .2, 2), '#dfe7f5', [-3.200, -.3, .9], [0, .45, 0]], [cyl(.55, .5, 2, 10), '#8b93aa', [2.700, -.9, .3], [Math.PI / 2, 0, 0]], [cyl(.55, .5, 2, 10), '#8b93aa', [-2.700, -.9, .3], [Math.PI / 2, 0, 0]], [box(4.600, .16, 1.200), '#dfe7f5', [0, .4, 5.700]], [box(.2, 2.400, 1.600), c, [0, 1.600, 5.600], [-.35, 0, 0]]] },
};
const plane = new T.Group(); plane.rotation.order = 'YXZ'; scene.add(plane);
let model, prop, gearM, flapM, type = store.get('sky.plane', 'Propeller'); if (!PLANES[type]) type = 'Propeller';
function buildPlane() {
  plane.clear(); const P = PLANES[type]; model = new T.Mesh(build(P.g(P.col)), vmat()); plane.add(model);
  prop = new T.Mesh(build([[box(4.4, .34, .1), '#3a4157']]), vmat()); prop.position.z = -3.7; prop.visible = type === 'Propeller'; plane.add(prop);
  const leg = (x, z) => [[cyl(.1, .1, 1.3, 6), '#8b93aa', [x, -.65, z]], [cyl(.42, .42, .32, 12), '#2c3040', [x, -1.2, z], [0, 0, Math.PI / 2]]];
  gearM = new T.Mesh(build([...leg(0, -2.6), ...leg(1.3, .8), ...leg(-1.3, .8)]), vmat()); gearM.position.y = -.7; plane.add(gearM);
  flapM = new T.Mesh(build([[box(2.200, .14, 1), '#ffc93c', [2.500, 0, .5]], [box(2.200, .14, 1), '#ffc93c', [-2.500, 0, .5]]]), vmat()); flapM.position.set(0, type === 'Jet' ? -.3 : .45, type === 'Jet' ? 1.600 : .3); plane.add(flapM);
}
const blob = new T.Mesh(new T.CircleGeometry(4.500, 20), new T.MeshBasicMaterial({ color: '#0a1a20', transparent: true, opacity: .35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
const ringG = new T.TorusGeometry(17, 1.7, 8, 30), ringOn = new T.MeshBasicMaterial({ color: '#ffd23f' }), ringOff = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 }); let rings = [];

/* ---------- flying ---------- */
const S = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, thr: 0, gear: true, gearT: 1, flaps: false, flapT: 0, ground: true, belly: false, wait: 0, landed: 0 };
let mode = 'menu', goal = 1, clock = 0, view = 0, yoke = { x: 0, y: 0 }, flip = store.get('sky.flip', false), hintT = 0, hints = {}, demo = 0;
let stamps = store.get('sky.stamps', []);
const HELP = [['throttle', 'Push the THROTTLE all the way up!'], ['pull', () => flip ? 'Fast enough! Push the yoke UP to take off' : 'Fast enough! Pull the yoke DOWN to take off'], ['gearup', 'You’re flying! Tap GEAR to tuck the wheels in']];
function hint(k) { if (hints[k]) return; hints[k] = 1; const t = HELP.find(h => h[0] === k)[1]; toast(typeof t === 'function' ? t() : t, 3800); }
function onRunway(p, back = 45) { const [x, z] = world(p, 0, RL / 2 - back); Object.assign(S, { x, z, y: FLAT + 2.3, yaw: p.a, pitch: 0, roll: 0, v: 0, thr: 0, gear: true, gearT: 1, flaps: false, ground: true, belly: false, wait: 0, landed: 0 }); }
function approach(p) { const [x, z] = world(p, 0, RL / 2 + 1050); Object.assign(S, { x, z, y: 135, yaw: p.a, pitch: 0, roll: 0, v: 42, thr: .55, gear: false, gearT: 0, flaps: false, ground: false, belly: false, wait: 0, landed: 0 }); }
function clearRings() { rings.forEach(r => scene.remove(r)); rings = []; }
function addRing(x, y, z, yaw, r = 1) { const m = new T.Mesh(ringG, ringOff); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(r); scene.add(m); rings.push(m); }
function start(m) {
  mode = m; clearRings(); clock = 0; hints = {}; goal = 0; buildPlane();
  if (m === 'free') { onRunway(PORTS[0]); goal = [1, 2, 0].find(i => !stamps.includes(i)) ?? 1; hint('throttle'); }
  if (m === 'rings') { onRunway(PORTS[0]); let x = 0, z = -620, yaw = 0, y = 55; for (let i = 0; i < 10; i++) { addRing(x, Math.max(y, H(x, z) + 45), z, yaw); yaw += [.3, .5, .6, .6, .5, .5, -.3, .5, .6, .4][i]; x -= Math.sin(yaw) * 330; z -= Math.cos(yaw) * 330; y = 60 + [20, 45, 60, 45, 20, 30, 55, 70, 45, 30][i]; } hint('throttle'); }
  if (m === 'land') { approach(PORTS[0]); for (let i = 0; i < 6; i++) { const lz = RL / 2 + 860 - i * 160; const [x, z] = world(PORTS[0], 0, lz); addRing(x, FLAT + 10 + (lz - RL / 2 + 90) * .115, z, 0, .9); } toast('Follow the rings down. Put your wheels out!', 4000); }
  syncUI();
}
function menu() {
  mode = 'menu'; $('.veil')?.remove(); buildPlane(); clearRings();
  const ps = el('div', { class: 'planes' }, ...Object.keys(PLANES).map(n => el('button', { 'aria-pressed': String(n === type), onclick: e => { type = n; store.set('sky.plane', n); buildPlane(); snd.tap(); [...ps.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, n)));
  const f = el('input', { type: 'checkbox' }); f.checked = flip; f.onchange = () => { flip = f.checked; store.set('sky.flip', flip); };
  modal({ title: 'Sky Pilot', body: el('div', {}, ps, el('label', { class: 'flip' }, f, 'Push up to climb')), buttons: [['Fly to the islands', () => start('free')], ['Star rings', () => start('rings'), 'alt'], ['Landing practice', () => start('land'), 'alt']] });
}
function oops(title, sound) {
  S.wait = 2.2; S.v = 0; sound(); toast(title, 2100); navigator.vibrate?.(80);
}
function respawn() { if (mode === 'land') return start('land'); if (mode === 'rings') { const i = goal; if (!i) return onRunway(PORTS[0]); const r = rings[i - 1]; Object.assign(S, { x: r.position.x, y: r.position.y + 5, z: r.position.z, yaw: r.rotation.y, pitch: 0, roll: 0, v: 45, thr: .8, gear: false, ground: false, belly: false, wait: 0 }); return syncUI(); } onRunway(PORTS[0]); syncUI(); }
function touchdown(vy) {
  const p = portAt(S.x, S.z, 40, 60), rw = portAt(S.x, S.z, 2, 5);
  if (H(S.x, S.z) < 1.5) return oops('SPLASH! Let’s dry off and try again', snd.splash);
  if (!p) return oops('Bump! Planes like runways best', snd.bump);
  if (vy < -11 || Math.abs(S.roll) > .75) return oops('Boing! Too hard. Come down more gently', snd.bump);
  S.ground = true; S.pitch = 0; S.belly = S.gearT < .8; S.port = p; S.landed = S.belly ? 1 : vy > -5.500 && Math.abs(S.roll) < .3 && rw ? 3 : 2;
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
function step(dt) {
  clock += dt; if (S.wait > 0) { S.wait -= dt; S.y = Math.max(S.y - dt * 2, 1); if (S.wait <= 0) respawn(); return; }
  const P = PLANES[type]; let ix = yoke.x, iy = yoke.y * (flip ? -1 : 1);
  if (keys.arrowleft) ix = -1; if (keys.arrowright) ix = 1; if (keys.arrowup) iy = flip ? 1 : -1; if (keys.arrowdown) iy = flip ? -1 : 1;
  if (keys.w || keys.s) { S.thr = clamp(S.thr + (keys.w ? 1 : -1) * dt * .8, 0, 1); syncUI(); }
  const mv = (a, t, r) => a + clamp(t - a, -r * dt, r * dt); S.gearT = mv(S.gearT, S.gear ? 1 : 0, .8); S.flapT = mv(S.flapT, S.flaps ? 1 : 0, 1);
  const stall = P.stall * (1 - .28 * S.flapT);
  if (S.ground) {
    const target = S.belly ? 0 : S.thr * P.top * (1 - .15 * S.flapT), acc = S.belly ? 16 : S.v > target ? (S.thr < .08 ? 15 : 5) : 9; S.v = mv(S.v, target, acc);
    S.yaw -= ix * dt * .75 * clamp(S.v / 9, 0, 1) * (S.v > 25 ? .5 : 1); S.roll = lerp(S.roll, 0, dt * 6);
    const can = S.v > stall && !S.belly; S.pitch = lerp(S.pitch, can && iy > .1 ? iy * .32 : 0, 1 - Math.exp(-dt * 4)); if (S.v > stall + 3 && !S.landed) hint('pull');
    S.x -= Math.sin(S.yaw) * S.v * dt; S.z -= Math.cos(S.yaw) * S.v * dt;
    if (can && S.pitch > .07) { S.ground = false; S.landed = 0; snd.whoosh(); setTimeout(() => mode !== 'menu' && !S.ground && hint('gearup'), 2600); }
    else { S.y = FLAT + (S.belly ? 1.1 : 2.3); if (!portAt(S.x, S.z, 62, 75)) { if (S.v > 18) return oops('Whoops, off the end! Back to the runway', snd.bump); const [lx, lz] = local(portAt(S.x, S.z, 140, 160) || PORTS[0], S.x, S.z); S.x -= -Math.sin(S.yaw) * S.v * dt * 2; S.z -= -Math.cos(S.yaw) * S.v * dt * 2; S.v = 0; S.yaw += dt * 1.500; } }
    if (S.landed && S.v < 1.2) parked();
  } else {
    S.roll = lerp(S.roll, ix * .95, 1 - Math.exp(-dt * 2.6)); S.pitch = lerp(S.pitch, iy > 0 ? iy * .5 : iy * .55, 1 - Math.exp(-dt * 2.2)); S.yaw -= Math.sin(S.roll) * dt * .85;
    const target = Math.max(12, S.thr * P.top * (1 - .12 * S.gearT) * (1 - .15 * S.flapT) - Math.sin(S.pitch) * 24); S.v = mv(S.v, target, 7);
    const slow = Math.max(0, stall * 1.12 - S.v), vy = Math.sin(S.pitch) * S.v - slow * 1.1; if (slow > 4) S.pitch = lerp(S.pitch, -.2, dt * 1.500);
    const f = Math.cos(S.pitch) * S.v; S.x -= Math.sin(S.yaw) * f * dt; S.z -= Math.cos(S.yaw) * f * dt; S.y = Math.min(S.y + vy * dt, 420);
    const gh = Math.max(portAt(S.x, S.z, 60, 70) ? FLAT : H(S.x, S.z), 0); if (S.y < gh + (S.gearT > .8 ? 2.3 : 1.1)) { S.y = gh + 1.2; touchdown(vy); }
    if (Math.hypot(S.x, S.z) > 3300) { const want = Math.atan2(S.x, S.z), df = Math.atan2(Math.sin(want - S.yaw), Math.cos(want - S.yaw)); S.yaw += clamp(df, -1, 1) * dt * 1.6; if (!hintT) { toast('Turning back to the islands…'); hintT = 5; } }
  }
  hintT = Math.max(0, hintT - dt);
  if (rings.length && goal < rings.length) { const r = rings[goal].position; if (Math.hypot(S.x - r.x, S.y - r.y, S.z - r.z) < 21) { scene.remove(rings[goal]); goal++; snd.coin(); snd.sparkle(); if (mode === 'rings' && goal === rings.length) { mode = 'end'; const b = store.get('sky.rings', 9999), t = Math.round(clock); if (t < b) store.set('sky.rings', t); snd.win(); confetti(); modal({ title: 'All 10 rings!', stars: 3, text: `${t} seconds. ${t < b ? 'Your fastest yet!' : `Your fastest is ${b}.`}`, buttons: [['Go again', () => start('rings')], ['Fly to the islands', () => start('free'), 'alt']] }); } } else if (mode === 'land') { const [, a] = local(PORTS[0], S.x, S.z), [, b] = local(PORTS[0], r.x, r.z); if (a < b - 15) goal++; } }
}

/* ---------- cockpit controls ---------- */
const thr = el('div', { id: 'thr', role: 'slider', 'aria-label': 'Throttle', 'aria-valuemin': 0, 'aria-valuemax': 100, html: '<span>FAST</span><div class="slot"><i></i></div><div class="knob"></div><span>STOP</span>' });
const yk = el('div', { id: 'yoke', 'aria-label': 'Yoke, drag to steer', html: `<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round"><path d="M50 60v36" stroke="#8b93aa" stroke-width="9"/><path d="M14 24v26q0 16 16 16h40q16 0 16-16V24" stroke="#10172c" stroke-width="15"/><path d="M14 24v26q0 16 16 16h40q16 0 16-16V24" stroke="#3b4666" stroke-width="8"/></g><rect x="35" y="54" width="30" height="22" rx="7" fill="#ffc93c"/><circle cx="14" cy="25" r="5" fill="#ff5a5f"/><circle cx="86" cy="25" r="5" fill="#ff5a5f"/></svg>` });
const lamps = '<span class="lamps"><i></i><i></i><i></i></span>', gb = el('button', { html: 'GEAR' + lamps, onclick: gear }), fb = el('button', { html: 'FLAPS' + lamps.replace('<i></i>', ''), onclick: flaps });
document.body.append(thr, yk, el('div', { class: 'sys' }, fb, gb));
const dials = el('div', { class: 'dials', html: '<div class="dial"><small>Speed</small><b></b></div><div class="dial"><small>Height</small><b></b></div>' }), goalE = el('div', { class: 'goal', html: '<svg viewBox="0 0 40 40"><path d="M20 3 33 34 20 26 7 34z" fill="#ffd23f" stroke="#26304a" stroke-width="3" stroke-linejoin="round"/></svg><span></span>' }); document.body.append(dials, goalE);
bar(gap(), iconBtn('camera', 'Change view', () => { view = (view + 1) % 3; }), iconBtn('grid', 'Choose a flight', menu));
function gear() { if (S.ground && !S.belly) { snd.no(); return toast('Wheels stay down on the ground!'); } S.gear = !S.gear; tone(S.gear ? 130 : 190, 1.1, { type: 'sawtooth', to: S.gear ? 190 : 130, vol: .08 }); syncUI(); }
function flaps() { S.flaps = !S.flaps; tone(200, .7, { type: 'sawtooth', to: 240, vol: .06 }); syncUI(); }
function syncUI() { const k = $('.knob', thr), s = $('.slot', thr); const h = s.clientHeight; k.style.bottom = 30 + h * S.thr + 'px'; s.firstChild.style.height = S.thr * 100 + '%'; thr.setAttribute('aria-valuenow', Math.round(S.thr * 100)); gb.setAttribute('aria-pressed', String(S.gear)); fb.setAttribute('aria-pressed', String(S.flaps)); }
const setT = e => { const r = $('.slot', thr).getBoundingClientRect(); S.thr = clamp((r.bottom - e.clientY) / r.height, 0, 1); if (S.thr > .95) S.thr = 1; if (S.thr < .06) S.thr = 0; syncUI(); };
thr.onpointerdown = e => { thr.setPointerCapture(e.pointerId); setT(e); }; thr.onpointermove = e => thr.hasPointerCapture(e.pointerId) && setT(e);
function yokeOn(n, floating) { let id = null, ox, oy; n.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; n.setPointerCapture(id); const r = yk.getBoundingClientRect(); ox = floating ? e.clientX : r.left + r.width / 2; oy = floating ? e.clientY : r.top + r.height / 2; mv(e); }); const mv = e => { if (e.pointerId !== id) return; yoke.x = clamp((e.clientX - ox) / 62, -1, 1); yoke.y = clamp((e.clientY - oy) / 62, -1, 1); }; n.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) n.addEventListener(t, e => { if (e.pointerId === id) { id = null; yoke.x = yoke.y = 0; } }); }
yokeOn(yk, false); yokeOn(cv, true);
const keys = {}; addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k.startsWith('arrow')) e.preventDefault(); if (!e.repeat && mode !== 'menu') { if (k === 'g') gear(); if (k === 'f') flaps(); if (k === 'c') view = (view + 1) % 3; } keys[k] = 1; }); addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

let eng; function engine(on) { const a = audio._a; if (!a) return; if (!eng) { const o = a.ac.createOscillator(), o2 = a.ac.createOscillator(), f = a.ac.createBiquadFilter(), g = a.ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(a.master); o.start(); o2.start(); eng = { o, o2, f, g }; } const b = (type === 'Jet' ? 90 : 42) + S.thr * 45 + S.v * .3, t = a.ac.currentTime; eng.o.frequency.setTargetAtTime(b, t, .1); eng.o2.frequency.setTargetAtTime(b * 1.51, t, .1); eng.f.frequency.setTargetAtTime(220 + S.thr * 520, t, .1); eng.g.gain.setTargetAtTime(on ? .05 + S.thr * .07 : 0, t, .15); }
addEventListener('pointerdown', () => { audio._a = audio(); }); addEventListener('keydown', () => { audio._a = audio(); });

const look = new T.Vector3(), want = new T.Vector3(), off = new T.Vector3(), up = new T.Vector3(); let hud = 0, snap = true;
function draw(dt, t) {
  if (mode === 'menu') { demo += dt * .12; S.x = Math.cos(demo) * 620; S.z = Math.sin(demo) * 620; S.y = 130; S.yaw = -demo + Math.PI; S.roll = .25; S.roll *= -1; S.pitch = 0; S.gearT = 0; S.thr = .8; }
  plane.position.set(S.x, S.y, S.z); plane.rotation.set(S.pitch, S.yaw, -S.roll); prop.rotation.z += dt * (6 + S.thr * 34 + S.v * .2); gearM.scale.y = Math.max(.02, S.gearT); gearM.visible = S.gearT > .04; flapM.rotation.x = S.flapT * .7;
  if (S.wait > 0) plane.rotation.z += Math.sin(t * 30) * .1;
  const gh = Math.max(portAt(S.x, S.z, 60, 70) ? FLAT + .4 : H(S.x, S.z), .4); blob.position.set(S.x, gh + .4, S.z); blob.scale.setScalar(clamp(.8 - (S.y - gh) / 300, .3, 1)); blob.material.opacity = clamp(.4 - (S.y - gh) / 500, .06, .4);
  const m = mode === 'menu' ? 0 : view, cockpit = m === 2; model.visible = !cockpit; if (cockpit) gearM.visible = flapM.visible = false; else flapM.visible = true;
  if (cockpit) { off.set(0, 1.7, -1).applyEuler(plane.rotation).add(plane.position); cam.position.copy(off); cam.rotation.order = 'YXZ'; cam.rotation.copy(plane.rotation); }
  else { const D = m === 1 ? 42 : 21; off.set(0, m === 1 ? 14 : 6.5, D).applyAxisAngle(up.set(0, 1, 0), S.yaw); want.copy(plane.position).add(off); want.y -= Math.sin(S.pitch) * D * .55; want.y = Math.max(want.y, Math.max(H(want.x, want.z), 0) + 3); if (snap || cam.position.distanceTo(want) > 150) cam.position.copy(want); else cam.position.lerp(want, 1 - Math.exp(-dt * 6)); snap = false; look.set(-Math.sin(S.yaw) * 14, 2 + Math.sin(S.pitch) * 12 - (cam.aspect < 1 ? 5 : 1.500), -Math.cos(S.yaw) * 14).add(plane.position); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(-S.roll * .16); }
  rings.forEach((r, i) => { r.material = i === goal ? ringOn : ringOff; r.rotation.z += dt; });
  R.render(scene, cam); engine(mode !== 'menu' && mode !== 'end' && !(S.wait > 0));
  const show = mode !== 'menu'; for (const n of [dials, goalE, thr, yk, $('.sys')]) n.hidden = !show;
  const jx = keys.arrowleft ? -1 : keys.arrowright ? 1 : yoke.x, jy = keys.arrowup ? -1 : keys.arrowdown ? 1 : yoke.y; yk.firstChild.style.transform = `translateY(${jy * 20}px) rotate(${jx * 48}deg) scale(${1 + jy * .1})`;
  if (show && (hud -= dt) < 0) {
    hud = .1; const [a, b] = dials.children, st = PLANES[type].stall * (1 - .28 * S.flapT), alt = Math.max(0, S.y - gh - 1.500); a.lastChild.textContent = Math.round(S.v * 2) + ' kt'; b.lastChild.textContent = Math.round(alt * 3.300 / 10) * 10 + ' ft';
    a.className = 'dial ' + (S.ground ? (S.v > st ? 'ok' : '') : S.v < st * 1.12 ? 'low' : 'ok'); if (!S.ground && S.v < st * 1.03 && !hintT && !(S.wait > 0) && alt > 8 && S.thr < .5) { toast('Too slow! More throttle!'); hintT = 5; }
    gb.classList.toggle('warn', !S.gear && !S.ground && alt < 60 && !!portAt(S.x, S.z, 100, 700) && S.pitch < .05); gb.classList.toggle('move', S.gearT > 0 && S.gearT < 1);
    const r = rings[goal], tg = r ? r.position : mode === 'rings' ? null : PORTS[mode === 'free' ? goal : 0]; goalE.hidden = !tg || mode === 'end'; if (tg) { const w = Math.atan2(S.x - tg.x, S.z - tg.z) - S.yaw; goalE.firstChild.style.transform = `rotate(${-w}rad)`; goalE.lastChild.textContent = r ? `Ring ${goal + 1} of ${rings.length}` : tg.name; }
  }
}
buildPlane(); menu(); loop((dt, t) => { if (!['menu', 'end'].includes(mode) && !$('.veil')) step(dt); draw(dt, t); });
window.__s = { S, start, step, yoke, get mode() { return mode; }, get rings() { return rings; }, get goal() { return goal; }, H };
