import * as T from 'three';
import { build, box, cyl, ball, cone, ico } from '../shared/geo.js';
import { tilt, startTilt, tiltChoice } from '../shared/tilt.js';
import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, clamp, lerp, loop, confetti, store, toast } from '../shared/ui.js';

const HALF = 104, PITCH = 26, ROAD = 8, MAXH = 5, W = '#ffffff';
const cv = el('canvas', { id: 'view' }); document.body.append(cv);
const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(); scene.background = new T.Color('#9fdcf0'); scene.fog = new T.Fog('#9fdcf0', 90, 260);
const cam = new T.PerspectiveCamera(48, 1, .5, 500);
scene.add(new T.HemisphereLight('#ffffff', '#9ac58d', 2.1));
const sun = new T.DirectionalLight('#fff3d6', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
const size = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 62 : 48; cam.updateProjectionMatrix(); };
addEventListener('resize', size); size();

/* Ground is cut away wherever a hole is, so things really drop through it. */
const holesU = { value: Array.from({ length: MAXH }, () => new T.Vector3(0, 0, 0)) };
function cut(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.uH = holesU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform vec3 uH[${MAXH}];`).replace('#include <clipping_planes_fragment>', `for(int i=0;i<${MAXH};i++){if(distance(vW.xz,uH[i].xy)<uH[i].z)discard;}`);
  }; return mat;
}
const vmat = () => new T.MeshLambertMaterial({ vertexColors: true });
const tmat = () => { const m = vmat(); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(min(color.r,min(color.g,color.b))<.99)vColor.rgb=color.rgb;\n#endif'); }; return m; }; // only pure-white parts take the tint
{ // ground, roads and pavements
  const g = [], n = 4;
  const flat = (w, d, col, x, y, z) => g.push([new T.PlaneGeometry(w, d), col, [x, y, z], [-Math.PI / 2, 0, 0]]);
  flat(HALF * 2 + 90, HALF * 2 + 90, '#7fcf86', 0, -.06, 0);
  flat(HALF * 2 + ROAD, HALF * 2 + ROAD, '#6d7488', 0, -.03, 0);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x = (i + .5) * PITCH, z = (j + .5) * PITCH;
    flat(PITCH - ROAD + 2, PITCH - ROAD + 2, '#e8dfcf', x, 0, z);
    flat(PITCH - ROAD - .6, PITCH - ROAD - .6, (i + j) % 2 ? '#9adf8f' : '#8ed987', x, .02, z);
  }
  for (let i = -n; i <= n; i++) for (let k = -HALF + 7; k < HALF; k += 5.2) if (Math.abs((k + HALF * 9) % PITCH - PITCH / 2) < 8) { flat(.35, 2.4, '#fff6cf', i * PITCH, 0, k); flat(2.4, .35, '#fff6cf', k, 0, i * PITCH); }
  const m = new T.Mesh(build(g), cut(vmat())); m.receiveShadow = true; scene.add(m);
}

/* ---------- things to eat: r = hole radius needed, p = points ---------- */
const wheels = (l, w, r = .38) => [[-l, -w], [l, -w], [-l, w], [l, w]].map(([x, z]) => [cyl(r, r, .3, 10), '#2c3040', [x, r, z], [Math.PI / 2, 0, 0]]);
const windows = (w, h, d, rows, cols, col = '#bfe6ff') => { const o = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * (w / cols), y = (r + .6) * (h / rows); o.push([box(w / cols * .55, h / rows * .5, .1), col, [x, y, d / 2]], [box(w / cols * .55, h / rows * .5, .1), col, [x, y, -d / 2]], [box(.1, h / rows * .5, d / cols * .55), col, [w / 2, y, x * d / w]], [box(.1, h / rows * .5, d / cols * .55), col, [-w / 2, y, x * d / w]]); } return o; };
const KIND = {
  cone: { r: .5, p: 1, g: [[cone(.32, .8, 10), '#ff7a2f', [0, .45, 0]], [cyl(.19, .24, .18, 10), W, [0, .45, 0]], [box(.75, .08, .75), '#ff7a2f', [0, .04, 0]]] },
  flower: { r: .45, p: 1, tint: ['#ff6fa8', '#ffd23f', '#b07cff', '#ff5a5f'], g: [[cyl(.05, .05, .6, 5), '#3f9a4d', [0, .3, 0]], [ball(.24, 7), W, [0, .7, 0]], [ball(.12, 5), '#ffe27a', [0, .85, .06]]] },
  person: { r: .6, p: 1, tint: ['#ff5a5f', '#2f80ed', '#ffc93c', '#b05cff', '#22a565', '#ff8a3c'], g: [[cyl(.12, .12, .5, 6), '#37415f', [-.14, .25, 0]], [cyl(.12, .12, .5, 6), '#37415f', [.14, .25, 0]], [cyl(.24, .32, .75, 9), W, [0, .85, 0]], [ball(.27, 10), '#e0a67c', [0, 1.5, 0]], [ball(.28, 9), '#5a3a28', [0, 1.6, -.06], [0, 0, 0], [1, .8, 1]]] },
  bush: { r: .95, p: 2, g: [[ico(.65), '#4fae58', [0, .5, 0]], [ico(.45), '#5fc065', [.5, .4, .1]], [ico(.45), '#46a251', [-.5, .4, -.1]]] },
  bench: { r: 1.15, p: 3, g: [[box(1.9, .12, .6), '#c98246', [0, .5, 0]], [box(1.9, .5, .1), '#c98246', [0, .9, -.3]], [box(.12, .5, .5), '#4b5266', [-.75, .25, 0]], [box(.12, .5, .5), '#4b5266', [.75, .25, 0]]] },
  lamp: { r: 1, p: 3, g: [[cyl(.08, .13, 4, 7), '#4b5266', [0, 2, 0]], [ball(.36, 9), '#fff0a8', [0, 4.1, 0]], [cyl(.25, .25, .2, 8), '#4b5266', [0, .1, 0]]] },
  tree: { r: 1.45, p: 4, g: [[cyl(.2, .3, 1.6, 7), '#9a6540', [0, .8, 0]], [ico(1.25), '#4db35a', [0, 2.6, 0]], [ico(.85), '#63c56a', [.6, 3.3, .2]], [ico(.8), '#43a350', [-.6, 2.9, -.2]]] },
  pine: { r: 1.4, p: 4, g: [[cyl(.2, .28, 1, 7), '#8a5a3a', [0, .5, 0]], [cone(1.3, 1.9), '#2f8f62', [0, 1.8, 0]], [cone(1, 1.6), '#379b6a', [0, 2.9, 0]], [cone(.65, 1.3), '#43ab77', [0, 3.9, 0]]] },
  car: { r: 1.95, p: 7, tint: ['#ff5a5f', '#2f80ed', '#ffc93c', '#f4f4f4', '#22c08a', '#b07cff'], g: [[box(3.4, .7, 1.6), W, [0, .72, 0]], [box(1.8, .65, 1.4), '#cfeeff', [-.15, 1.35, 0]], [box(1.7, .12, 1.45), W, [-.15, 1.72, 0]], [box(.1, .22, 1.2), '#fff3b0', [1.72, .8, 0]], [box(.1, .22, 1.2), '#ff6b6b', [-1.72, .8, 0]], ...wheels(1.05, .78)] },
  van: { r: 2.5, p: 12, tint: ['#ff9ec4', '#9be3d0', '#fff1c2'], g: [[box(4.2, 1.9, 1.9), W, [0, 1.4, 0]], [box(.9, .7, 1.95), '#bfe6ff', [1.5, 1.75, 0]], [box(1.6, .7, 1.96), '#5b6484', [-.6, 1.75, 0]], [cone(.45, .9, 9), '#e2a45c', [-.6, 2.75, 0], [Math.PI, 0, 0]], [ball(.5, 9), '#fff', [-.6, 3.3, 0]], ...wheels(1.35, .9, .42)] },
  bus: { r: 3.4, p: 22, g: [[box(7, 2.4, 2.2), '#ffb52e', [0, 1.75, 0]], [box(6, .8, 2.26), '#bfe6ff', [-.2, 2.1, 0]], [box(.1, 1, 1.8), '#bfe6ff', [3.5, 2.1, 0]], [box(7.02, .18, 2.27), '#37415f', [0, 1.2, 0]], ...wheels(2.3, 1.05, .5)] },
  house: { r: 3.7, p: 30, tint: ['#ffd9c2', '#fff0c4', '#d3ecff', '#ffd3e2', '#ddf5d3'], g: [[box(5, 3.2, 4.4), W, [0, 1.6, 0]], [cyl(.1, 4, 2.2, 4), '#d9604c', [0, 4.3, 0], [0, Math.PI / 4, 0], [1, 1, .9]], [box(1, 1.8, .1), '#7a4a35', [0, .9, 2.22]], [box(1, 1, .1), '#8fd0f5', [-1.6, 1.8, 2.22]], [box(1, 1, .1), '#8fd0f5', [1.6, 1.8, 2.22]], [box(.1, 1, 1.4), '#8fd0f5', [2.52, 1.8, 0]], [box(.1, 1, 1.4), '#8fd0f5', [-2.52, 1.8, 0]], [box(.6, 1.6, .6), '#b34d3d', [1.3, 4.7, -.6]]] },
  shop: { r: 4.5, p: 45, tint: ['#ffb3a7', '#b9d8ff', '#ffe08a', '#c9f0cf'], g: [[box(6.4, 4.4, 5), W, [0, 2.2, 0]], [box(6.8, .4, 5.4), '#57607c', [0, 4.5, 0]], [box(5.4, 1.7, .1), '#8fd0f5', [0, 1.3, 2.52]], ...[-2, -1, 0, 1, 2].map(i => [box(1.1, .15, 1.3), i % 2 ? W : '#ff5a5f', [i * 1.1, 2.6, 3], [.4, 0, 0]]), [box(3.6, .9, .2), '#ffc93c', [0, 3.6, 2.6]]] },
  tower: { r: 5.4, p: 80, tint: ['#8fb7e8', '#f2b48a', '#b9a4e8', '#8ed0c0'], g: [[box(7, 14, 7), W, [0, 7, 0]], ...windows(7, 14, 7, 6, 4, '#fff3c4'), [box(7.5, .5, 7.5), '#57607c', [0, 14.2, 0]], [box(2, 1.4, 2), '#7b849f', [1, 15, 1]], [cyl(.08, .08, 3, 5), '#ff5a5f', [-1.6, 16, -1]]] },
};
const CAP = { cone: 60, flower: 150, person: 90, bush: 90, bench: 40, lamp: 100, tree: 110, pine: 60, car: 80, van: 12, bus: 10, house: 60, shop: 24, tower: 24 };
const dummy = new T.Object3D(), tint = new T.Color(); let objs = [];
for (const k in KIND) { const K = KIND[k]; K.im = new T.InstancedMesh(build(K.g), tmat(), CAP[k]); K.im.castShadow = K.im.receiveShadow = true; K.im.frustumCulled = false; K.im.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(K.im); }
function put(o) { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(o.tx, o.a, o.tz); dummy.scale.setScalar(o.gone ? 0 : o.s); dummy.updateMatrix(); KIND[o.k].im.setMatrixAt(o.i, dummy.matrix); KIND[o.k].im.instanceMatrix.needsUpdate = true; }
function add(k, x, z, a = 0, extra) { const K = KIND[k]; if (K.n >= CAP[k]) return; const o = { k, i: K.n++, x, z, y: 0, a, tx: 0, tz: 0, s: 1, vy: 0, ...extra }; objs.push(o); if (K.tint) { K.im.setColorAt(o.i, tint.set(pick(K.tint))); K.im.instanceColor.needsUpdate = true; } put(o); return o; }
function city() {
  objs = []; for (const k in KIND) KIND[k].n = 0;
  for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) {
    const cx = (i + .5) * PITCH, cz = (j + .5) * PITCH, d = Math.max(Math.abs(i + .5), Math.abs(j + .5)), A = (dx, dz, k, a, e) => add(k, cx + dx, cz + dz, a, e);
    const t = d < 1 ? 'park' : d < 2 ? pick(['tower', 'tower', 'shop']) : pick(['homes', 'homes', 'park', 'shop', 'tower']);
    if (t === 'park') { for (let n = 0; n < 3; n++) A(rnd(-7, 7), rnd(-7, 7), pick(['tree', 'pine'])); for (let n = 0; n < 5; n++) A(rnd(-7, 7), rnd(-7, 7), 'flower'); A(-4, 7, 'bench', 0); A(4, -7, 'bench', Math.PI); for (let n = 0; n < 3; n++) A(rnd(-7, 7), rnd(-7, 7), 'person', rnd(6)); A(rnd(-6, 6), rnd(-6, 6), 'bush'); }
    if (t === 'homes') { A(-4.4, -4, 'house', 0); A(4.4, 4, 'house', Math.PI); A(4.8, -5, 'tree'); A(-5, 5, 'pine'); A(-2, 6, 'bush'); A(2, -6.5, 'bush'); for (let n = 0; n < 3; n++) A(rnd(-7, 7), pick([-.5, .5, 1]), 'flower'); }
    if (t === 'shop') { A(0, -3, 'shop', 0); A(-5, 4.5, 'car', 0); A(5, 4.5, 'car', 0); A(0, 5, pick(['van', 'bench']), 0); A(-6, -6, 'tree'); A(6, -6, 'bush'); A(1.5, 2.5, 'person', 1); }
    if (t === 'tower') { A(0, 0, 'tower', 0); for (const s of [-1, 1]) { A(s * 6.5, 6.5, 'bush'); A(s * 6.5, -6.500, 'tree'); A(s * 3, 6, 'person', rnd(6)); } }
    A(-9.2, -9.2, 'lamp'); if (Math.random() < .5) A(9.2, 9.2, 'lamp');
    if (Math.random() < .8) { const s = pick([-1, 1]); A(s * 9.3, rnd(-6, 6), 'person', rnd(6), { walk: pick([-1, 1]) * rnd(.7, 1.400), c0: cz }); }
    if (Math.random() < .5) for (let n = 0; n < 3; n++) A(-11 + 0, -3 + n * 1.5, 'cone');
  }
  for (let i = -4; i <= 4; i++) for (const ax of [0, 1]) for (const s of [-1, 1]) { // traffic keeps to its own lane
    if (Math.random() < .25) continue; const lane = i * PITCH + s * 2 * (ax ? 1 : -1), at = rnd(-HALF, HALF), sp = s * rnd(3, 6), k = Math.random() < .16 ? 'bus' : 'car';
    ax ? add(k, lane, at, s > 0 ? -Math.PI / 2 : Math.PI / 2, { vz: sp }) : add(k, at, lane, s > 0 ? 0 : Math.PI, { vx: sp });
  }
  for (const k in KIND) { for (let i = KIND[k].n; i < CAP[k]; i++) KIND[k].im.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); KIND[k].im.instanceMatrix.needsUpdate = true; }
}

/* ---------- holes ---------- */
const SKINS = ['#ff5a5f', '#ffc93c', '#2f80ed', '#b05cff', '#22c08a', '#ff8fc7'], BOTS = ['Gobbles', 'Munchy', 'Nom Nom', 'Sir Slurp'];
const pit = new T.CylinderGeometry(1, .92, 1, 48, 1, true), rimG = new T.RingGeometry(.97, 1.09, 56);
{ const c = [], p = pit.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) > 0 ? .55 : .05; c.push(v, v, v); } pit.setAttribute('color', new T.Float32BufferAttribute(c, 3)); }
let holes = [], me, mode = 'race', left = 120, state = 'menu', skin = store.get('hole.skin', 0), chain = 0, chainT = 0;
const radius = p => 1.05 + .2 * Math.sqrt(p);
function mk(name, col, x, z, bot) {
  const h = { name, col, x, z, pts: 0, r: 1.05, bot, vx: 0, vz: 0, dead: 0, think: 0, tag: el('div', { class: 'tag' }, name) };
  h.g = new T.Group(); h.wall = new T.Mesh(pit, new T.MeshBasicMaterial({ vertexColors: true, color: col, side: T.BackSide })); h.wall.position.y = -.5 * 7; h.wall.scale.set(1, 7, 1);
  h.floor = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: '#0b0d18' })); h.floor.rotation.x = -Math.PI / 2; h.floor.position.y = -6.9;
  h.rim = new T.Mesh(rimG, new T.MeshBasicMaterial({ color: col })); h.rim.rotation.x = -Math.PI / 2; h.rim.position.y = .05;
  h.g.add(h.wall, h.floor, h.rim); scene.add(h.g); document.body.append(h.tag); return h;
}
const B = bar(el('div', { class: 'chip', id: 'time' }), gap(), iconBtn('restart', 'Start again', menu));
const board = el('ul', { class: 'board' }), grow = el('div', { class: 'grow', html: '<i></i>' }); document.body.append(board, grow);
function start(m) {
  startTilt('hole');
  mode = m; holes.forEach(h => { scene.remove(h.g); h.tag.remove(); }); city();
  holes = [me = mk('You', SKINS[skin], 0, 0, false)];
  if (m === 'race') { const cs = SKINS.filter((_, i) => i !== skin); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z], i) => holes.push(mk(BOTS[i], cs[i], x * PITCH * 2, z * PITCH * 2, true))); }
  board.hidden = m !== 'race'; $('#time').hidden = grow.hidden = false; left = 120; state = 'play'; chain = 0; stick = null; joy.hidden = true;
  toast(`${tilt.on ? 'Tip' : 'Drag'} to move. Eat small things first!`, 2600);
}
function menu() {
  state = 'menu'; $('.veil')?.remove();
  const sw = el('div', { class: 'sw' }); SKINS.forEach((c, i) => sw.append(el('button', { style: `background:${c}`, 'aria-label': 'Hole colour ' + (i + 1), 'aria-pressed': String(i === skin), onclick: e => { skin = i; store.set('hole.skin', i); snd.tap(); [...sw.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } })));
  modal({ title: 'Hungry Hole', text: 'Swallow the town! The more you eat, the bigger you get.', body: el('div', {}, sw, tiltChoice('hole', 'Drag to move', 'Hold it nearly flat and tip it to roll the hole about') ?? ''), buttons: [['Race the others', () => start('race')], ['Eat it all, no clock', () => start('free'), 'alt']] });
}
function finish() {
  state = 'end'; if (mode === 'race') {
    const rank = [...holes].sort((a, b) => b.pts - a.pts).indexOf(me) + 1, best = store.get('hole.best', 0); if (me.pts > best) store.set('hole.best', me.pts);
    if (rank < 3) { snd.win(); confetti(); }
    modal({ title: rank === 1 ? 'You ate the most!' : `You came ${['', '1st', '2nd', '3rd', '4th', '5th'][rank]}`, stars: rank === 1 ? 3 : rank < 4 ? 2 : 1, text: `${me.pts} points. ${me.pts > best ? 'That’s your best ever!' : 'Your best is ' + best + '.'}`, buttons: [['Play again', () => start('race')], ['Eat it all, no clock', () => start('free'), 'alt']] });
  } else { snd.win(); confetti(); modal({ title: 'The whole town is gone!', stars: 3, text: 'Burp. You ate every last thing.', buttons: [['New town', () => start('free')], ['Race the others', () => start('race'), 'alt']] }); }
}

/* ---------- controls ---------- */
let stick = null; const keys = {}, joy = el('div', { id: 'joy', html: '<i></i>', hidden: true }); document.body.append(joy);
cv.addEventListener('pointerdown', e => { if (stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(e.pointerId); joy.hidden = false; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.firstChild.style.transform = ''; });
cv.addEventListener('pointermove', e => { if (stick?.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), m = 48; if (l > m) { dx *= m / l; dy *= m / l; } stick.dx = dx / m; stick.dy = dy / m; joy.firstChild.style.transform = `translate(${dx}px,${dy}px)`; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (stick?.id === e.pointerId) { stick = null; joy.hidden = true; } });
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; if (e.key.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

function botThink(h) {
  let best = null, bs = 0;
  for (const o of holes) if (o !== h && !o.dead) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (o.r > h.r * 1.15 && d < o.r + 9) { h.tx = h.x + (h.x - o.x) * 3; h.tz = h.z + (h.z - o.z) * 3; return; } if (h.r > o.r * 1.2 && d < 14 && o !== me) { h.tx = o.x; h.tz = o.z; return; } }
  for (const o of objs) { if (o.fall || o.gone) continue; const K = KIND[o.k]; if (K.r > h.r) continue; const s = K.p / (4 + Math.hypot(o.x - h.x, o.z - h.z)) * rnd(.6, 1); if (s > bs) { bs = s; best = o; } }
  if (best) { h.tx = best.x; h.tz = best.z; } else { h.tx = rnd(-HALF, HALF); h.tz = rnd(-HALF, HALF); }
}
function eat(h, o) {
  h.pts += KIND[o.k].p; if (h !== me) return;
  chain = chainT > 0 ? chain + 1 : 0; chainT = .8; snd.gulp(clamp(KIND[o.k].r / 1.500, .5, 3)); if (KIND[o.k].r > 3) navigator.vibrate?.(30);
  const n = el('div', { class: 'plus' }, '+' + KIND[o.k].p); n.style.marginLeft = rnd(-50, 30) + 'px'; document.body.append(n); setTimeout(() => n.remove(), 800);
}
function step(dt) {
  if (mode === 'race' && (left -= dt) <= 0) { left = 0; finish(); } chainT -= dt;
  for (const h of holes) {
    if (h.dead) { h.dead -= dt; if (h.dead <= 0) { h.dead = 0; h.x = pick([-3, -1, 1, 3]) * PITCH; h.z = pick([-3, -1, 1, 3]) * PITCH; h.r = .1; } continue; }
    let ix = 0, iz = 0;
    if (h.bot) { h.think -= dt; if (h.think <= 0 || Math.hypot(h.tx - h.x, h.tz - h.z) < .4) { h.think = rnd(.7, 1.6); botThink(h); } const dx = h.tx - h.x, dz = h.tz - h.z, l = Math.hypot(dx, dz) || 1; ix = dx / l * .62; iz = dz / l * .62; }
    else { if (stick) { ix = stick.dx; iz = stick.dy; } else if (tilt.on) { ix = tilt.x * 1.3; iz = tilt.y * 1.3; } ix += (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0); iz += (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0); const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } }
    const sp = 9 + h.r * 1.1, k = 1 - Math.exp(-dt * 9); h.vx = lerp(h.vx, ix * sp, k); h.vz = lerp(h.vz, iz * sp, k);
    h.x = clamp(h.x + h.vx * dt, -HALF - 3, HALF + 3); h.z = clamp(h.z + h.vz * dt, -HALF - 3, HALF + 3);
    h.r = lerp(h.r, radius(h.pts), 1 - Math.exp(-dt * 5));
  }
  for (const a of holes) for (const b of holes) if (a !== b && !a.dead && !b.dead && a.r > b.r * 1.15 && Math.hypot(a.x - b.x, a.z - b.z) < a.r - b.r * .3) {
    a.pts += Math.min(60, 10 + b.pts * .2 | 0); b.dead = 1.6; b.pts = Math.floor(b.pts * .75);
    if (b === me) { snd.no(); toast(`${a.name} got you! Back in a moment…`); stick = null; joy.hidden = true; } else if (a === me) { snd.win(); toast(`You swallowed ${b.name}!`); }
  }
  let remain = 0;
  for (const o of objs) {
    if (o.gone) continue; const K = KIND[o.k]; remain++;
    if (o.fall) {
      const h = o.fall; o.vy -= 30 * dt; o.y += o.vy * dt; o.tx += o.wx * dt; o.tz += o.wz * dt; const k = 1 - Math.exp(-dt * 7); o.x = lerp(o.x, h.x, k); o.z = lerp(o.z, h.z, k); if (o.y < -2) o.s = Math.max(.02, o.s - dt * 1.6);
      if (o.y < -9 - K.r * 1.6 || o.s < .05) o.gone = true; put(o); continue;
    }
    if (o.vx || o.vz) { o.x += (o.vx || 0) * dt; o.z += (o.vz || 0) * dt; if (Math.abs(o.x) > HALF + 4) o.x *= -1; if (Math.abs(o.z) > HALF + 4) o.z *= -1; put(o); }
    if (o.walk) { o.z += o.walk * dt; if (Math.abs(o.z - o.c0) > 9) { o.walk *= -1; o.z = clamp(o.z, o.c0 - 9, o.c0 + 9); } o.a = o.walk > 0 ? 0 : Math.PI; o.y = Math.abs(Math.sin(performance.now() / 110 + o.i)) * .12; put(o); }
    for (const h of holes) { if (h.dead || h.r < K.r) continue; const dx = o.x - h.x, dz = o.z - h.z, lim = Math.max(h.r * .45, h.r - K.r * .45); if (dx * dx + dz * dz < lim * lim) { o.fall = h; o.vy = 0; const l = Math.hypot(dx, dz) || 1; o.wx = -dz / l * -1.2; o.wz = dx / l * 1.200; eat(h, o); break; } }
  }
  if (mode === 'free' && !remain) finish();
}
const NEED = [...new Set(Object.values(KIND).map(k => k.r))].sort((a, b) => a - b), v = new T.Vector3(); let hud = 0, camR = 1.05;
function draw(dt) {
  holes.forEach((h, i) => { const r = h.dead ? 0 : h.r; h.g.visible = r > .05; h.g.position.set(h.x, 0, h.z); h.g.scale.set(r, 1, r); holesU.value[i].set(h.x, h.z, r); });
  for (let i = holes.length; i < MAXH; i++) holesU.value[i].set(0, 0, 0);
  const f = me && state !== 'menu' ? me : { x: Math.sin(performance.now() / 9000) * 30, z: 20, r: 4 }; camR = lerp(camR, f.r, 1 - Math.exp(-dt * 2));
  const d = 13 + camR * 5.2; cam.position.set(f.x, d * 1.05, f.z + d * .72); cam.lookAt(f.x, 0, f.z - d * .03);
  const s = d * 1.6; sun.position.set(f.x + 30, 70, f.z + 18); sun.target.position.set(f.x, 0, f.z); const sc = sun.shadow.camera; if (Math.abs(sc.right - s) > .5) { sc.left = sc.bottom = -s; sc.right = sc.top = s; sc.far = 180; sc.updateProjectionMatrix(); }
  R.render(scene, cam);
  for (const h of holes) { v.set(h.x, 0, h.z - h.r * 1.25).project(cam); const on = state === 'play' && !h.dead && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; h.tag.style.display = on ? '' : 'none'; if (on) h.tag.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
  if ((hud -= dt) < 0 && me) {
    hud = .15; $('#time').textContent = mode === 'race' ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : `${objs.filter(o => !o.fall && !o.gone).length} left`;
    const nx = NEED.find(n => n > radius(me.pts)), pv = [1.05, ...NEED].filter(n => n <= radius(me.pts)).pop(); grow.firstChild.style.width = nx ? clamp((radius(me.pts) - pv) / (nx - pv) * 100, 0, 100) + '%' : '100%';
    if (mode === 'race') board.replaceChildren(...[...holes].sort((a, b) => b.pts - a.pts).map(h => { const l = el('li', { class: h === me ? 'me' : '' }, el('i', { style: 'background:' + h.col }), h.name, el('b', {}, String(h.pts))); return l; }));
  }
}
board.hidden = grow.hidden = $('#time').hidden = true; city(); menu();
loop(dt => { if (state === 'play') step(dt); draw(dt); });
window.__t = { start, get me() { return me; }, get objs() { return objs; }, get holes() { return holes; }, step, set left(v) { left = v; } };
