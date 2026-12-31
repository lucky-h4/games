// Animal Salon: the game itself. Tools, steps, the makeup remover, the camera and the photographs. The drawings live in the files next door.
import { $, el, bar, gap, iconBtn, icon, modal, snd, rnd, pick, clamp, confetti, toast, savePng, store, loop, lerp } from '../shared/ui.js';
import { sprite, want, pump, solid, pending } from '../world/sprites.js';
import { C as Ci, E as El, P as Pa, L as Li, INK, dk, lt } from '../world/draw.js';
import { SPECIES, NAMES, drawings, EYE } from './animals.js';
import { Rig, canvas, raster, lipPath, lidPath, LASHES, iris, drawEye, tuft } from './rig.js';
import { SLOTS, COLS, HAIRCOL, GEMS } from './wear.js';
import { TOOL, TAB, BIT, PATTERNS } from './tools.js';
import { shell, pillar, PROPS, FRAMES, frame, KS, PITCH, TOPY, FRONT, NST } from './room.js';
import { hiss, say, voice, music } from './noises.js';

/* ---------- what there is to do ---------- */
const NAME = { pick: 'Tweezers', soap: 'Sponge', shower: 'Shower', towel: 'Towel', dryer: 'Dryer', brush: 'Brush', trim: 'Trim', cream: 'Face mask', cucumber: 'Cucumber', teeth: 'Teeth', polish: 'Nails', wipe: 'Wipe', dye: 'Fur dye', pattern: 'Patterns', hair: 'Hair', lids: 'Eyelids', lens: 'Eyes', lash: 'Lashes', cheeks: 'Cheeks', lips: 'Lips', paint: 'Paint', glitter: 'Glitter', gems: 'Stickers', hat: 'Hats', glasses: 'Glasses', neck: 'Necks', clothes: 'Clothes', feet: 'Shoes', hold: 'Hold', back: 'Wings' };
const CH = [['bath', 'Bath', ['pick', 'soap', 'shower', 'towel', 'dryer', 'brush', 'trim']], ['spa', 'Spa', ['cream', 'cucumber', 'wipe', 'teeth', 'polish']], ['fur', 'Fur', ['dye', 'pattern', 'hair', 'wipe']], ['makeup', 'Makeup', ['wipe', 'lids', 'lens', 'lash', 'cheeks', 'lips', 'paint', 'glitter', 'gems']], ['dress', 'Dress', ['hat', 'glasses', 'neck', 'clothes', 'feet', 'hold', 'back']], ['photo', 'Photo', []]];
const FIRST = { bath: 'pick', spa: 'cream', fur: 'dye', makeup: 'lids', dress: 'clothes', photo: 'pose' };
const VIEW = { cream: 'face', cucumber: 'eyes', teeth: 'mouth', lids: 'eyes', lens: 'eyes', lash: 'eyes', cheeks: 'face', lips: 'mouth', polish: 'paws', wipe: '', paint: 'body', glitter: 'body', gems: 'body', glasses: 'face', hat: 'body' };
const BOXES = { body: [0, -590, 740, 1310], face: [0, -775, 566, 570], eyes: [0, -800, 500, 400], mouth: [0, -690, 400, 380], paws: [0, -160, 560, 460], photo: [0, -570, 800, 1300] };
const HINT = { pick: 'Pull out all the prickly bits', soap: 'Rub on lots of bubbles', shower: 'Rinse the bubbles away', towel: 'Pat the fur dry', dryer: 'Blow the fur dry', brush: 'Brush out the tangles', trim: 'Buzz off the wild fluffy bits', cucumber: 'Put a slice on each eye', teeth: 'Brush every tooth', polish: '' };
const SW = {
  cream: ['#8fd18a', '#ffb3cf', '#8a5a3c', '#ffd15c', '#9fdcf5'], polish: ['#ee2f55', '#ff8fc0', '#ff9742', '#ffcf45', '#45b97a', '#3f95dc', '#8f6bdc', '#26263c', '#ffffff'], dye: ['#ff8fc0', '#b58cff', '#6fc6ff', '#6fdcae', '#ffd84f', '#ff9a4a', '#ff5a5f', '#ffffff', '#4a4458', '#8a5a3a'], pattern: ['#ff5f93', '#8f6bdc', '#3f95dc', '#45b97a', '#ffcf45', '#ff9742', '#ee4b45', '#ffffff', '#3a3348'], hair: HAIRCOL,
  lids: ['#b05cff', '#ff6fb1', '#35b7ff', '#1fc7a4', '#ffb020', '#ff5a5f', '#5a4bff', '#c9a26a', '#3a3348'], lens: ['#5a3a22', '#2f7fe0', '#22a565', '#9b5cf0', '#f08a24', '#e0559a', 'rainbow', 'galaxy', 'cat', 'heart', 'star'], cheeks: ['#ff7fa5', '#ff8f6f', '#ff6fd0', '#ffa9c0', '#e8674f', '#b58cff'], lips: ['#e0245e', '#ff6fa3', '#b3123f', '#ff7a45', '#a646d9', '#5b2a86', '#2f80ed', '#e0a800', '#26263c'],
  paint: ['#ff3b4e', '#ff8a1f', '#ffd21f', '#2fc25b', '#22a7f0', '#5b4bff', '#ff62c0', '#ffffff', '#26263c', '#8a5a3a'], glitter: ['#ffd23f', '#ff8fe0', '#8fe3ff', '#ffffff', 'rainbow'],
};
const BODYHIDE = ['clothes', 'feet', 'neck', 'hold', 'glasses', 'back'], HIDES = { dye: BODYHIDE, pattern: BODYHIDE, paint: BODYHIDE, glitter: BODYHIDE, wipe: BODYHIDE, polish: ['feet', 'hold'], cream: ['glasses', 'hat'], cucumber: ['glasses'], teeth: ['glasses'], lids: ['glasses'], lens: ['glasses'], lash: ['glasses'], cheeks: ['glasses'], lips: ['glasses'] };
const START = { hat: '#8f6bdc', glasses: '#ff5f93', neck: '#ee4b45', clothes: '#3f95dc', feet: '#ffcf45', hold: '#ff5f93', back: '#b58cff' };
const POSES = {
  wave: { say: 'Wave', armR: 2, tilt: .1, mouth: 'happy' }, cheer: { say: 'Hooray', armR: 2, armL: 2, lift: 46, mouth: 'happy', shut: 'happy' }, cool: { say: 'Cool', armR: 1, armL: 1, tilt: -.1, lean: .03, mouth: 'smile', wink: 1 },
  kiss: { say: 'Kiss', armL: 1.9, tilt: .13, mouth: 'kiss', wink: -1 }, silly: { say: 'Silly', armR: 1.75, armL: .85, lean: .07, tilt: -.14, mouth: 'tongue' }, shy: { say: 'Shy', armR: .14, armL: .14, nod: 14, tilt: .15, mouth: 'smile', shut: 'happy' },
};

/* ---------- page ---------- */
const cv = el('canvas', { id: 'stage', 'aria-label': 'The animal in the salon' }), g = cv.getContext('2d'), wrap = el('div', { id: 'wrap' }, cv), tabs = el('div', { class: 'tabs' }), kit = el('div', { class: 'kit' }), opts = el('div', { class: 'opts' });
document.body.append(wrap, el('div', { id: 'tools' }, opts, kit, tabs));
const svg = (h, b = '-150 -262 330 330') => `<svg viewBox="${b}" aria-hidden="true">${h}</svg>`;
let W = 1, HT = 1, dpr = 1; const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = wrap.getBoundingClientRect(); W = Math.max(50, r.width); HT = Math.max(50, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(HT * dpr); }; new ResizeObserver(size).observe(wrap); size();

/* ---------- the state of play ---------- */
let rig = null, st = fresh(), ch = 'bath', tool = 'pick', view = 'body', pinch = null, undo = [], step = null, max = {}, before = null, busy = false, act = null, face = null, told = {}, T = 0, stains = [], glit = [], from = null;
const col = {}; for (const k in SW) col[k] = SW[k][0]; col.gems = 'star'; col.patternKind = 'spots'; const wcol = { ...START, hair: HAIRCOL[4] };
const ps = {}, wig = {}, parts = [], cam = { x: 0, y: -590, k: .4 }, ptr = { x: 0, y: 0, wx: 0, wy: 0, on: false, sp: 0 };
let flash = 0, wall = store.get('salon.wall', []), wallIm = [];
const hang = () => { wallIm = wall.map(u => { const i = new Image(); i.src = u; return i; }); }; hang();
function fresh() { return { eye: null, lash: '', gloss: false, nails: [], cucumber: [0, 0], gems: [], wear: {} }; }
const here = () => CH.findIndex(c => c[0] === ch), sx = i => i * PITCH * KS;
const DIRT = () => rig.count('grime')[0] / Math.max(1, max.grime || 1), muddy = () => rig && rig.parts.head && max.grime && DIRT() > .06, foamy = () => rig.count('foam')[0] > 6;

/* ---------- a new customer ---------- */
async function arrive(name) {
  busy = true; const r = new Rig(name), k = clamp(viewK('face') * dpr * 1.2, 1.2, matchMedia('(pointer:coarse)').matches ? 2 : 2.2); setCh('bath', true); r.x = sx(0) - 1100; await r.load(k); r.splat(r.S.mess); r.total = r.bits.length;
  r.tangles = []; for (const [id, n] of [['head', 3], ['body', 3], ['armL', 1], ['armR', 1]]) for (let i = 0, t = 0; i < n && t < 40; t++) { const q = pick(r.parts[id].pts); if (!q || id === 'head' && (Math.abs(Math.abs(q.x) - EYE.x) < 100 && Math.abs(q.y - EYE.y) < 104 || Math.abs(q.x) < 110 && q.y > -760) || r.tangles.some(o => o.p === id && Math.hypot(o.x - q.x, o.y - q.y) < 100)) continue; r.tangles.push({ p: id, x: q.x, y: q.y, hp: 1, r: rnd(6) }); i++; } r.knots = r.tangles.length; r.tufts = []; r.wild = 0;
  r.teeth = Array.from({ length: 6 }, () => rnd(.55, 1)); const old = rig; rig = r; st = fresh(); undo = []; step = null; old?.free(); stains = []; glit = []; parts.length = 0; max = { grime: r.count('grime')[0], foam: 1, wet: 1 }; told = {}; tool = 'pick'; view = 'body'; walkTo(0); ui(); busy = false; voice(r.S.voice);
  setTimeout(() => { if (rig === r) before = shoot(null, 264, 420, 0); }, 1700);
}
const walkTo = i => { from = { x: rig.x, to: sx(i), t: 0, d: clamp(Math.abs(sx(i) - rig.x) / 1500, .5, 1.7) }; };
function setCh(c, quiet) {
  if (c === ch && !quiet) return; ch = c; tool = FIRST[c]; view = VIEW[tool] || (c === 'photo' ? 'photo' : 'body'); if (rig && !quiet) { if (c !== 'bath') { rig.clear('wet'); } walkTo(here()); say.swish(); if (c === 'photo') act = null; } ui();
}
function setTool(t) { const h = hidden(); tool = t; const v = VIEW[t]; if (v) view = v; else if (v === undefined) view = 'body'; else if (['eyes', 'mouth'].includes(view)) view = 'face'; else if (view === 'paws' || view === 'photo') view = 'body'; if (t === 'teeth') express('wide', 0, 0); if (rig && hidden() !== h && Object.keys(st.wear).some(k => HIDES[t]?.includes(k) && st.wear[k])) { puff(rig.x, -330, 12, 'spark'); if (!told.wear) { told.wear = 1; toast('Clothes are safe in the wardrobe'); } } ui(); }
const hidden = () => ch === 'bath' ? 'all' : (HIDES[tool] || []).join();
const shows = s => ch === 'bath' ? s === 'hair' : !(HIDES[tool] || []).includes(s);

/* ---------- the tray of tools ---------- */
const swatch = c => c === 'rainbow' ? 'conic-gradient(#ff5a5f,#ffb52e,#ffe14d,#3fc77a,#3aa6f0,#a46bff,#ff5a5f)' : c === 'galaxy' ? 'radial-gradient(#17101a 28%,#ff7ad9 32%,#6a4be0 60%,#22206b)' : c;
const thing = (label, art, on, fn, c = '') => el('button', { class: 'thing ' + c, 'aria-label': label, 'aria-pressed': String(!!on), html: art, onclick: fn }), dots = (list, now, fn) => list.map(c => el('button', { class: 'dot', style: `background:${swatch(c)}`, 'aria-label': 'Colour ' + c, 'aria-pressed': String(now === c), onclick: () => { snd.tap(); fn(c); } })), row = (...k) => el('div', { class: 'line' }, ...k);
const thumbs = {}; function thumb(slot, k) { const c = slot === 'hair' ? '#8f6bdc' : START[slot], a = SLOTS[slot][k](c), arm = '<g transform="translate(122 -492) rotate(-20)">' + a.arm + '</g>'; return thumbs[slot + k] ||= fit(slot + k, ['behind', 'body', 'head', 'arm'].filter(p => a[p] && !(slot === 'back' && p === 'body')).map(p => slot === 'clothes' && p === 'arm' ? arm + `<g transform="scale(-1 1)">${arm}</g>` : a[p]).join('')); }
const eyePic = (c, lash) => { const k = 'eye' + c + lash; if (!thumbs[k]) { const q = canvas(120, 120), x = q.getContext('2d'); x.scale(.62, .62); x.translate(-1, 890); if (lash) drawEye(x, 1, 1, { x: 0, y: 0 }, { lash, eye: '#8f6bdc' }, '#8f6bdc'); else iris(x, 98, -793, 78, c); thumbs[k] = q.toDataURL(); } return `<img src="${thumbs[k]}" alt="">`; };
function ui() {
  tabs.replaceChildren(...CH.map(([id, l]) => el('button', { 'aria-pressed': String(ch === id), 'data-t': id, html: svg(TAB[id](), '-100 -112 200 200') + `<span>${l}</span>`, onclick: () => { snd.tap(); if (rig) setCh(id); } })));
  const c = CH[here()]; kit.hidden = !c[2].length; kit.replaceChildren(...c[2].map(t => el('button', { 'aria-pressed': String(tool === t), 'data-t': t, html: (SLOTS[t] && t !== 'hair' ? thumb(t, { hat: 'crown', glasses: 'hearts', neck: 'bowtie', clothes: 'tee', feet: 'trainers', hold: 'wand', back: 'butterfly' }[t]) : fit(t + (col[t] || ''), TOOL[t](col[t] && col[t][0] === '#' ? col[t] : t === 'lens' ? '#9b5cf0' : undefined))) + `<span>${NAME[t]}</span>`, onclick: () => { snd.tap(); setTool(t); } }))); kit.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); options(); nudge();
}
const fitted = {}, rule = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); rule.setAttribute('style', 'position:absolute;left:-9999px;width:9px;height:9px;visibility:hidden'); rule.setAttribute('aria-hidden', 'true'); document.body.append(rule);
function fit(key, h) { if (!fitted[key]) { rule.innerHTML = `<g>${h}</g>`; const b = rule.firstChild.getBBox(), m = 12, s = Math.max(b.width, b.height) * .02 + m; fitted[key] = svg(h, [b.x - s, b.y - s, b.width + 2 * s, b.height + 2 * s].map(v => v.toFixed(0)).join(' ')); rule.innerHTML = ''; } return fitted[key]; }
function options() {
  opts.replaceChildren(); const t = tool; if (!rig) return opts.append(el('p', {}, 'Who needs a makeover?'));
  if (ch === 'photo') { const q = ps['5drop'] ||= {}; return opts.append(row(...Object.entries(POSES).map(([k, p]) => el('button', { class: 'say', 'aria-pressed': String(act?.pose === k), onclick: () => { act = { pose: k, t: 0 }; voice(rig.S.voice); if (k === 'kiss') puff(rig.x, -700, 8, 'heart'); options(); } }, p.say))), row(el('button', { class: 'btn snap', html: icon('camera') + 'Take the photos', onclick: session }), el('button', { class: 'btn alt', onclick: () => { q.c = ((q.c || 0) + 1) % 4; say.swish(); } }, 'New backdrop'))); }
  if (SLOTS[t]) { const on = st.wear[t]; return opts.append(row(...Object.keys(SLOTS[t]).map(k => thing(k, thumb(t, k), on?.[0] === k, () => { remember(); st.wear[t] = on?.[0] === k ? null : [k, wcol[t]]; snd.pop(3); if (st.wear[t]) { puff(rig.x, SPOT[t] || -400, 10, 'spark'); react(); } options(); }))), row(...dots(t === 'hair' ? HAIRCOL : COLS, wcol[t], c => { wcol[t] = c; if (st.wear[t]) { remember(); st.wear[t] = [st.wear[t][0], c]; } options(); }))); }
  if (t === 'gems') return opts.append(row(...Object.keys(GEMS).map((k, i) => thing(k, svg(GEMS[k](COLS[i % 7]), '-56 -56 112 112'), col.gems === k, () => { col.gems = k; snd.tap(); options(); }))));
  if (t === 'wipe') return opts.append(row(el('button', { class: 'btn alt', onclick: () => { stains = []; say.swish(); snd.pop(2); } }, 'Fresh wipe'), el('button', { class: 'btn quiet', onclick: allOff }, 'Take it all off')));
  if (t === 'lash') return opts.append(row(thing('No lashes', '<b>✕</b>', !st.lash, () => { remember(); st.lash = ''; options(); }), ...LASHES.map(k => thing(k + ' lashes', eyePic('', k), st.lash === k, () => { remember(); col.lash = k; st.lash = k; snd.sparkle(); options(); }))));
  if (t === 'lens') return opts.append(row(...SW.lens.map(c => thing('Eyes ' + c, eyePic(c, ''), (st.eye || rig.S.eye) === c, () => { remember(); st.eye = c; col.lens = c; snd.sparkle(); blink(); options(); }))));
  if (t === 'pattern') return opts.append(row(...Object.keys(PATTERNS).map(k => thing(k, svg(PATTERNS[k](col.pattern), '0 0 100 100'), col.patternKind === k, () => { col.patternKind = k; snd.tap(); options(); }))), row(...dots(SW.pattern, col.pattern, c => { col.pattern = c; ui(); })));
  if (HINT[t]) { const p = el('i'); opts.append(el('div', { class: 'job' }, el('p', {}, t === 'teeth' && rig.S.beak ? 'Polish that beak' : HINT[t]), el('div', { class: 'prog' }, p))); p.style.width = done(t) * 100 + '%'; return; }
  if (SW[t]) opts.append(row(...dots(SW[t], col[t], c => { col[t] = c; ui(); })));
}
const SPOT = { hat: -1010, glasses: -770, neck: -470, clothes: -360, feet: -60, hold: -260, back: -420, hair: -980 };
/* which button should wobble to say "me next" */
function next() { if (!rig?.tangles) return null; if (rig.bits.length) return 'pick'; if (DIRT() > .06) return 'soap'; if (foamy()) return 'shower'; if (rig.count('wet')[0] > 8) return 'dryer'; if (rig.tangles.length) return 'brush'; if (rig.tufts.length) return 'trim'; return null; }
const poof = () => { rig.place(); rig.tufts = rig.fluff(); rig.wild = rig.tufts.length; rig.poof = T; say.poof(); };
function nudge() { const n = next(), a = ch === 'bath' && n; for (const b of kit.children) b.classList.toggle('next', b.dataset.t === a && tool !== a); for (const b of tabs.children) b.classList.toggle('next', rig && (n ? b.dataset.t === 'bath' && ch !== 'bath' && n !== 'brush' && n !== 'trim' : ch === 'bath' && b.dataset.t === 'spa')); }
function done(t) {
  if (!rig) return 0; if (t === 'pick') return 1 - rig.bits.length / Math.max(1, rig.total); if (t === 'soap') return 1 - DIRT(); if (t === 'shower') return max.foam > 6 ? 1 - rig.count('foam')[0] / max.foam : 0; if (t === 'towel' || t === 'dryer') return max.wet > 6 ? 1 - rig.count('wet')[0] / max.wet : 0;
  if (t === 'brush') return 1 - rig.tangles.length / Math.max(1, rig.knots); if (t === 'trim') return rig.wild ? 1 - rig.tufts.length / rig.wild : rig.neat ? 1 : 0; if (t === 'cucumber') return (st.cucumber[0] + st.cucumber[1]) / 2; if (t === 'teeth') return 1 - rig.teeth.reduce((a, b) => a + b, 0) / 6; return 0;
}
const gauge = () => { const i = $('.prog i', opts); if (i) i.style.width = clamp(done(tool), 0, 1) * 100 + '%'; };

/* ---------- finishing a job ---------- */
let jobT = 0; const finished = new Set();
function check() { // called while rubbing
  gauge(); const t = tool; if (busy || jobT) return; const d = done(t);
  if (t === 'pick' && !rig.bits.length && rig.total) return good('Ouch-free! Now for bubbles.', 'soap', () => { rig.total = 0; });
  if (t === 'soap' && max.grime && d > .95) return good('So many bubbles!', 'shower', () => { rig.clear('grime'); max.grime = 0; });
  if (t === 'shower' && max.foam > 6 && d > .95) return good('All rinsed!', 'dryer', () => { rig.clear('foam'); max.foam = 1; act = { do: 'shake', t: 0, d: 1.3 }; });
  if ((t === 'dryer' || t === 'towel') && max.wet > 6 && d > .94) return good('Poof! So fluffy!', rig.tangles.length ? 'brush' : 'trim', () => { rig.clear('wet'); max.wet = 1; if (!rig.wild) poof(); act = { do: 'fluff', t: 0, d: .8 }; });
  if (t === 'brush' && !rig.tangles.length && rig.knots) return good('No more tangles!', 'trim', () => { rig.knots = 0; if (!rig.wild) poof(); });
  if (t === 'trim' && rig.wild && !rig.tufts.length) return good('Squeaky clean and super neat!', null, () => { rig.wild = 0; rig.neat = 1; confetti(70); act = { do: 'cheer', t: 0, d: 1.5 }; });
  if (t === 'teeth' && d > .97 && !finished.has(rig)) return good('Sparkling!', null, () => { finished.add(rig); rig.teeth.fill(0); say.ting(); puff(rig.x, -680, 10, 'spark'); });
  if (t === 'cream') { const [a, b] = rig.count('cream', 'head'); if (b && a / b > .74 && !told.cream) return good('Now the cucumbers!', 'cucumber', () => { told.cream = 1; }); }
}
function good(msg, to, fn) { fn(); const r = rig; say.chime(); toast(msg, 1700); for (let i = 0; i < 16; i++) puff(rig.x + rnd(-240, 240), rnd(-1000, -80), 1, 'spark'); face = { m: 'happy', e: 'happy', t: 1.3 }; gauge(); jobT = setTimeout(() => { jobT = 0; if (rig !== r) return; if (to && ch === (to === 'cucumber' ? 'spa' : 'bath')) setTool(to); else ui(); }, 900); }

/* ---------- undo ---------- */
function remember() { undo.push({ st: JSON.stringify(st), parts: {}, glit: glit.slice() }); if (undo.length > 8) undo.shift(); step = undo[undo.length - 1]; }
function keep(p) { if (!step || step.parts[p.id]) return; const c = canvas(p.paint.c.width, p.paint.c.height); c.getContext('2d').drawImage(p.paint.c, 0, 0); step.parts[p.id] = { c, on: p.paint.on, f: p.pts.map(q => q.paint) }; }
function goBack() { const u = undo.pop(); step = null; if (!u) return snd.no(); st = JSON.parse(u.st); glit = u.glit; for (const id in u.parts) { const p = rig.parts[id], v = u.parts[id]; p.paint.g.clearRect(0, 0, p.paint.c.width, p.paint.c.height); p.paint.g.drawImage(v.c, 0, 0); p.paint.on = v.on; p.pts.forEach((q, i) => { q.paint = v.f[i]; }); rig.touch(p); } say.swish(); ui(); }

/* ---------- using the tools ---------- */
const seen = (x, y, r) => { const s = new Map(); for (let i = 0; i < 9; i++) { const a = i * .785, q = i === 8 ? 0 : r * .8, h = rig.at(x + Math.cos(a) * q, y + Math.sin(a) * q); if (h) s.set(h.p, 1); } return rig.near(x, y, r).filter(t => s.has(t.p)); };
const probe = canvas(4, 4), pg = probe.getContext('2d', { willReadFrequently: true });
function colourAt(l, p, x, y) { pg.clearRect(0, 0, 4, 4); pg.drawImage(l.c, (x - p.b[0]) * l.z - 10, (y - p.b[1]) * l.z - 10, 20, 20, 0, 0, 4, 4); const d = pg.getImageData(0, 0, 4, 4).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < 64; i += 4) if (d[i + 3] > 60) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } return n > 3 ? `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})` : null; }
const soft = (q, x, y, r, c, a) => { const f = q.createRadialGradient(x, y, 0, x, y, r), h = Math.round(a * 255).toString(16).padStart(2, '0'); f.addColorStop(0, c + h); f.addColorStop(.5, c + Math.round(a * 170).toString(16).padStart(2, '0')); f.addColorStop(1, c + '00'); q.fillStyle = f; q.fillRect(x - r, y - r, r * 2, r * 2); };
const lids = lidPath, creamPath = (() => { const p = new Path2D(); p.rect(-400, -1300, 800, 900); for (const s of [-1, 1]) { p.moveTo(s * EYE.x + 70, EYE.y); p.ellipse(s * EYE.x, EYE.y, 70, 74, 0, 0, 6.2832); } return p; })();
const tiles = {}; function tile(k, c) { const id = k + c; if (tiles[id]) return tiles[id].c; tiles[id] = { c: null }; raster(PATTERNS[k](c), [0, 0, 100, 100], 2).then(v => { tiles[id].c = v; }); return null; }
const nailSpots = () => { const o = []; for (const [id, k, n] of [['body', 'body', 0], ['armL', 'arm', 6], ['armR', 'arm', 9]]) rig.nailsAt[k].forEach((q, i) => { const w = rig.parts[id].m.transformPoint({ x: q[0], y: q[1] }); o.push({ i: n + i, x: w.x, y: w.y }); }); return o; };
const PAINTS = ['cream', 'dye', 'pattern', 'lids', 'cheeks', 'lips', 'paint', 'glitter', 'gems', 'polish', 'lash'], NOISE = { soap: 'scrub', shower: 'shower', towel: 'towel', dryer: 'dryer', brush: 'brush', trim: 'clip', wipe: 'wipe', dye: 'spray', teeth: 'teeth', cream: 'soft', pattern: 'towel', cheeks: 'soft', lids: 'soft', lips: 'soft', paint: 'soft' };
let dabs = 0; const around = l => { const f = (k, s) => Math[s > 0 ? 'max' : 'min'](...l.map(o => o[k] + s * (o[2] + 4))); return [f(0, -1), f(1, -1), f(0, 1), f(1, 1)]; };
function dab(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), t = tool, R = { soap: 66, shower: 96, towel: 84, dryer: 100, brush: 70, trim: 60, wipe: 60, dye: 62, pattern: 66, cream: 38, cheeks: 56, lids: 36, glitter: 40, lips: 18, paint: 13 }[t] || 30, n = Math.max(1, Math.ceil(d / ({ paint: 60, lips: 60, cream: 60, shower: 60, soap: 34, pattern: 40, wipe: 30 }[t] || R * .4))); dabs++;
  for (let i = 1; i <= n; i++) {
    const x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n), px = lerp(ax, bx, (i - 1) / n), py = lerp(ay, by, (i - 1) / n);
    if (t === 'soap') {
      let k = 0; for (const q of rig.near(x, y, R)) { rig.rub(q.p, 'grime', q.x, q.y, q.r * 1.1, .5); rig.flag(q.p, 'grime', q.x, q.y, q.r * .95, 0); }
      const by = new Map(); for (let j = 0; j < 6; j++) { const a = rnd(6.28), s = Math.sqrt(Math.random()) * R, h = rig.at(x + Math.cos(a) * s, y + Math.sin(a) * s); if (!h) continue; k++; const o = [h.x, h.y, rnd(9, 25) / (h.p.k === 'head' ? 1.2 : 1)]; by.has(h.p) ? by.get(h.p).push(o) : by.set(h.p, [o]); rig.flag(h.p, 'foam', h.x, h.y, o[2] + 12, 1); }
      for (const [p, l] of by) rig.put(p, 'foam', around(l), q => { for (const [bx, by, r] of l) { q.fillStyle = '#fff'; q.strokeStyle = '#a9d6ee'; q.lineWidth = 3.5; q.beginPath(); q.arc(bx, by, r, 0, 7); q.fill(); q.stroke(); q.fillStyle = '#cdeefb'; q.beginPath(); q.arc(bx + r * .3, by + r * .3, r * .4, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(bx - r * .1, by, r * .48, 0, 7); q.fill(); } }, { free: true });
      if (k && dabs % 5 === 0) { puff(x, y, 1, 'bubble'); say.bubble(); } max.foam = Math.max(max.foam, rig.count('foam')[0]);
    } else if (t === 'shower') {
      const yy = y + 80; for (const q of rig.near(x, yy, R)) { rig.rub(q.p, 'foam', q.x, q.y, q.r, .55); rig.flag(q.p, 'foam', q.x, q.y, q.r * .9, 0); if (max.grime) rig.rub(q.p, 'grime', q.x, q.y, q.r, .05); rig.put(q.p, 'wet', [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r], c => { soft(c, q.x, q.y, q.r, '#2f86e0', .3); if (dabs % 4 === 0) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(q.x + rnd(-60, 60), q.y + rnd(-60, 60), 4, 8, 0, 0, 7); c.fill(); } }); rig.flag(q.p, 'wet', q.x, q.y, q.r * .8, 1); } max.wet = Math.max(max.wet, rig.count('wet')[0]);
    } else if (t === 'towel' || t === 'dryer') { for (const q of rig.near(x, y, R)) { rig.rub(q.p, 'wet', q.x, q.y, q.r * 1.1, t === 'towel' ? .5 : .28); rig.flag(q.p, 'wet', q.x, q.y, q.r * .85, 0); } }
    else if (t === 'brush') { for (const k of rig.tangles) { const w = rig.parts[k.p].m.transformPoint(k); if (Math.hypot(w.x - x, w.y - y) < 86) { k.hp -= d / n / 420; if (dabs % 6 === 0) puff(w.x, w.y, 1, 'fur'); } } const l = rig.tangles.length; rig.tangles = rig.tangles.filter(k => { if (k.hp > 0) return true; const w = rig.parts[k.p].m.transformPoint(k); puff(w.x, w.y, 6, 'spark'); return false; }); if (rig.tangles.length < l) { snd.sparkle(); face = { m: 'happy', e: 'happy', t: .9 }; } }
    else if (t === 'trim') { const l = rig.tufts.length; rig.tufts = rig.tufts.filter(k => { const w = rig.parts[k.p].m.transformPoint({ x: k.x + Math.cos(k.a) * 26, y: k.y + Math.sin(k.a) * 26 }); if (Math.hypot(w.x - x, w.y - y) > 74) return true; parts.push({ k: 'tuft', c: k.c, x: w.x, y: w.y, vx: rnd(-120, 120), vy: rnd(-260, -60), g: 1100, t: 0, d: 1.1, r: k.a, vr: rnd(-6, 6) }); return false; }); if (rig.tufts.length < l) { say.snip(); face = { m: 'happy', t: .5 }; } }
    else if (t === 'wipe') wipe(x, y, R);
    else if (t === 'cream') { const h = rig.parts.head, a = h.inv.transformPoint({ x: px, y: py }), b = h.inv.transformPoint({ x, y }), c = col.cream, r = R, bx = [Math.min(a.x, b.x) - r - 6, Math.min(a.y, b.y) - r - 6, Math.max(a.x, b.x) + r + 6, Math.max(a.y, b.y) + r + 6], line = (q, w, k, o) => { q.lineCap = 'round'; q.strokeStyle = k; q.lineWidth = w; q.beginPath(); q.moveTo(a.x, a.y + o); q.lineTo(b.x + .1, b.y + o); q.stroke(); }; rig.put(h, 'cream', bx, q => { line(q, r * 1.86, c, 0); line(q, r * .34, lt(c, .3), -r * .34); line(q, r * .2, dk(c, .1), r * .42); }, { clip: [creamPath, 'evenodd'] }); rig.put(h, 'cream', bx, q => line(q, r * 2.2, dk(c, .22), 0), { clip: [creamPath, 'evenodd'], op: 'destination-over' }); rig.flag(h, 'cream', b.x, b.y, r * 1.3, 1); }
    else if (t === 'teeth') { const h = rig.parts.head.inv.transformPoint({ x, y }), m = rig.S.mouth || [0, -652, 46]; if (Math.abs(h.x - m[0]) < m[2] * 1.5 && Math.abs(h.y - m[1] - 20) < 80) { const w = m[2] * 1.15; rig.teeth = rig.teeth.map((v, k) => Math.abs(m[0] - w + (k + .5) * w / 3 - h.x) < w * .36 ? Math.max(0, v - d / n / 330) : v); if (dabs % 3 === 0) puff(x, y, 1, 'bubble', .5); } }
    else if (t === 'polish') { const q = nailSpots().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (q && Math.hypot(q.x - x, q.y - y) < 46 && st.nails[q.i] !== col.polish) { st.nails[q.i] = col.polish; puff(q.x, q.y, 4, 'spark'); snd.pop(6); if (nailSpots().every(v => st.nails[v.i])) { face = { m: 'happy', e: 'happy', t: 1.2 }; snd.sparkle(); } } }
    else if (t === 'dye' || t === 'cheeks') for (const q of seen(x, y, R)) { if (t === 'cheeks' && q.p.id !== 'head') continue; keep(q.p); rig.put(q.p, 'paint', [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r], c => soft(c, q.x, q.y, q.r, col[t], t === 'dye' ? .3 : .14)); rig.flag(q.p, 'paint', q.x, q.y, q.r * .8, 1); }
    else if (t === 'pattern') { const im = tile(col.patternKind, col.pattern); if (im) for (const q of seen(x, y, R)) { keep(q.p); const f = q.p.k === 'head' ? .5 : .6; rig.put(q.p, 'paint', [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r], c => { const pt = c.createPattern(im, 'repeat'); pt.setTransform(new DOMMatrix().scale(f * 1.15)); c.fillStyle = pt; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); }); rig.flag(q.p, 'paint', q.x, q.y, q.r * .9, 1); } }
    else if (t === 'lids' || t === 'lips') { const h = rig.parts.head, b = h.inv.transformPoint({ x, y }), a = h.inv.transformPoint({ x: px, y: py }), r = R; keep(h); rig.put(h, 'paint', [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r], c => { if (t === 'lids') soft(c, b.x, b.y, r, col.lids, .34); else { c.strokeStyle = col.lips; c.lineCap = 'round'; c.lineWidth = r * 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + .1, b.y); c.stroke(); } }, { clip: [t === 'lids' ? lids : lipPath(rig.S)], alpha: t === 'lips' ? .9 : 1 }); rig.flag(h, 'paint', b.x, b.y, 28, 1); if (t === 'lips' && Math.abs(b.y - (rig.S.beak ? -690 : -640)) < 60 && Math.abs(b.x) < 130) st.gloss = true; }
    else if (t === 'paint') { for (const q of seen(x, y, R + 4)) { keep(q.p); const a = q.p.inv.transformPoint({ x: px, y: py }), r = q.r; rig.put(q.p, 'paint', [Math.min(a.x, q.x) - r, Math.min(a.y, q.y) - r, Math.max(a.x, q.x) + r, Math.max(a.y, q.y) + r], c => { c.strokeStyle = col.paint; c.lineCap = 'round'; c.lineWidth = r * 1.6; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(q.x + .1, q.y); c.stroke(); }); rig.flag(q.p, 'paint', q.x, q.y, 24, 1); } }
    else if (t === 'glitter') { const by = new Map(); for (let j = 0; j < 5; j++) { const h = rig.at(x + rnd(-R, R), y + rnd(-R, R)); if (!h) continue; const o = [h.x, h.y, rnd(3, 8) * 1.5, col.glitter === 'rainbow' ? `hsl(${rnd(360) | 0} 95% 65%)` : pick([col.glitter, col.glitter, '#fff'])]; by.has(h.p) ? by.get(h.p).push(o) : by.set(h.p, [o]); rig.flag(h.p, 'paint', h.x, h.y, 20, 1); if (glit.length < 260 && !j) glit.push({ p: h.p.id, x: h.x, y: h.y, o: rnd(6) }); }
      for (const [p, l] of by) { keep(p); rig.put(p, 'paint', around(l), q => { for (const [cx, cy, r, c] of l) { q.fillStyle = c; q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .785, s = i % 2 ? r * .27 : r; q.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } q.fill(); } }); } if (dabs % 4 === 0) { puff(x, y, 1, 'spark'); if (dabs % 8 === 0) snd.sparkle(); } }
    else if (t === 'lash') { const h = rig.parts.head.inv.transformPoint({ x, y }); if (Math.hypot(Math.abs(h.x) - EYE.x, h.y - EYE.y) < 90 && !st.lash) { st.lash = col.lash || LASHES[0]; snd.sparkle(); options(); } }
  }
  if (dabs % 5 === 0) check();
}
/* the makeup remover: takes everything off, and the cloth shows what it picked up */
function wipe(x, y, R) {
  let was = false; for (const q of rig.near(x, y, R)) {
    const p = q.p, b = p.pts.find(v => (v.paint || v.cream) && (v.x - q.x) ** 2 + (v.y - q.y) ** 2 < q.r * q.r); if (b) { was = true; if (dabs % 2 === 0) { const c = p.cream?.on && colourAt(p.cream, p, b.x, b.y) || colourAt(p.paint, p, b.x, b.y); if (c) { stains.push({ x: rnd(-62, 66), y: rnd(-88, -6), r: rnd(9, 20), a: rnd(3), c }); if (stains.length > 46) stains.shift(); } } }
    keep(p); rig.rub(p, 'paint', q.x, q.y, q.r * 1.12, .62); rig.flag(p, 'paint', q.x, q.y, q.r * .92, 0); if (p.cream) { rig.rub(p, 'cream', q.x, q.y, q.r * 1.12, .62); rig.flag(p, 'cream', q.x, q.y, q.r * .92, 0); }
    glit = glit.filter(v => v.p !== p.id || Math.hypot(v.x - q.x, v.y - q.y) > q.r); st.gems = st.gems.filter(m => { if (m.p !== p.id || Math.hypot(m.x - q.x, m.y - q.y) > q.r) return true; was = true; parts.push({ k: 'sticker', gem: m, x, y, vx: rnd(-260, 260), vy: rnd(-520, -260), g: 1500, t: 0, d: 1.2, r: rnd(6), vr: rnd(-6, 6) }); say.pluck(); return false; });
    if (p.id === 'head') { for (const s of [-1, 1]) if (Math.hypot(q.x - s * EYE.x, q.y - EYE.y) < 52) { const i = s < 0 ? 0 : 1; if (st.cucumber[i]) { st.cucumber[i] = 0; say.pluck(); } if (st.lash && dabs > 6) { st.lash = ''; was = true; } } if (st.gloss && Math.hypot(q.x, q.y - (rig.S.beak ? -690 : -640)) < 44) st.gloss = false; }
  }
  for (const n of nailSpots()) if (st.nails[n.i] && Math.hypot(n.x - x, n.y - y) < R * .8) { st.nails[n.i] = null; was = true; }
  if (was) { max.wipe = 1; if (dabs % 7 === 0) puff(x, y, 1, 'bubble', .5); }
  if (max.wipe && dabs % 6 === 0 && !rig.count('paint')[0] && !rig.count('cream')[0] && !st.gems.length && !st.nails.some(Boolean)) { max.wipe = 0; for (const p of rig.all()) keep(p); rig.clear('paint'); rig.clear('cream', [rig.parts.head]); st.gloss = false; st.lash = ''; glit = []; good('All clean! Ready for a new look.', null, () => { }); }
}
function allOff() {
  if (!rig) return; remember(); for (const p of rig.all()) keep(p); const some = rig.count('paint')[0] || rig.count('cream')[0] || st.gems.length || st.nails.some(Boolean) || st.lash; if (!some) { undo.pop(); return toast('Nothing to wipe off yet!'); }
  for (const c of [col.lids, col.lips, col.cheeks, col.paint]) for (let i = 0; i < 4; i++) stains.push({ x: rnd(-62, 66), y: rnd(-88, -6), r: rnd(9, 20), a: rnd(3), c }); act = { do: 'wiped', t: 0, d: .8 }; ptr.auto = { t: 0 }; say.swish(); rig.clear('paint'); rig.clear('cream', [rig.parts.head]); st.gems = []; st.nails = []; st.lash = ''; st.gloss = false; st.cucumber = [0, 0]; glit = []; max.wipe = 0; for (let i = 0; i < 18; i++) puff(rig.x + rnd(-240, 240), rnd(-1000, -80), 1, i % 2 ? 'spark' : 'bubble'); face = { m: 'happy', e: 'happy', t: 1.2 }; toast('All clean! Ready for a new look.');
}
let grab = null;
function press(x, y) { // the first touch: single taps, stickers and picking things out
  const h = rig.at(x, y); dabs = 0;
  if (PAINTS.includes(tool) && h && (muddy() || foamy())) { snd.no(); toast(muddy() ? 'Wash the mud off first!' : 'Rinse the bubbles off first!'); nudge(); return false; }
  if (tool === 'pick') { let b = null, m = 90; for (const q of rig.bits) { const w = rig.parts[q.p].m.transformPoint(q), d = Math.hypot(w.x - x, w.y - y); if (d < m) { m = d; b = q; } } if (b) { grab = { bit: b, x, y }; say.squeak(); } else if (h) tickle(); return !!b; }
  if (tool === 'gems') { if (!h) return false; const o = [...st.gems].reverse().find(m => m.p === h.p.id && Math.hypot(m.x - h.x, m.y - h.y) < 44 * m.s); remember(); if (o) { const i = step ? st.gems.indexOf(o) : 0; grab = { gem: st.gems[i], moved: false }; } else { const m = { p: h.p.id, x: h.x, y: h.y, k: col.gems, c: pick(COLS.slice(0, 7)), r: rnd(-.35, .35), s: 1, b: T }; st.gems.push(m); grab = { gem: m, moved: true }; snd.pop(4); puff(x, y, 5, 'spark'); } return true; }
  if (tool === 'cucumber') { const q = rig.parts.head.inv.transformPoint({ x, y }), i = q.x < 0 ? 0 : 1; if (Math.hypot(Math.abs(q.x) - EYE.x, q.y - EYE.y) < 100) { if (st.cucumber[i]) { st.cucumber[i] = 0; say.crunch(); face = { m: 'happy', t: 1.1 }; puff(x, y, 5, 'crumb'); toast('Crunch! Yum!', 1100); } else { st.cucumber[i] = 1; snd.pop(1); if (st.cucumber[0] && st.cucumber[1]) { voice(rig.S.voice, .1); toast('Ahhh, so relaxing…', 1800); say.chime(); } } gauge(); } return false; }
  if (tool === 'lens') { const q = rig.parts.head.inv.transformPoint({ x, y }); if (Math.hypot(Math.abs(q.x) - EYE.x, q.y - EYE.y) < 80) { remember(); const i = SW.lens.indexOf(st.eye || col.lens); st.eye = SW.lens[(i + 1) % SW.lens.length]; snd.sparkle(); blink(); options(); } else if (h) tickle(); return false; }
  if (SLOTS[tool] || ch === 'photo') { if (h) tickle(); return false; }
  if (['dye', 'pattern', 'lids', 'cheeks', 'lips', 'paint', 'glitter', 'polish', 'lash', 'wipe'].includes(tool)) remember(); return true;
}
const tickle = () => { voice(rig.S.voice); if (ch !== 'photo') act = { do: 'giggle', t: 0, d: .9 }; face = { m: 'happy', e: 'happy', t: 1 }; puff(rig.x, -820, 4, 'heart'); }, react = () => { voice(rig.S.voice, .1); act = { do: 'jump', t: 0, d: .55 }; face = { m: 'happy', t: .9 }; }, express = (m, e, t) => { face = t ? { m, e, t } : null; }, blink = () => { rig.blinkAt = T; };

/* ---------- fingers ---------- */
const fingers = new Map(), toW = (x, y) => [(x - W / 2) / cam.k + cam.x, (y - topPad() - (HT - topPad()) / 2) / cam.k + cam.y], topPad = () => 58;
const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  const [x, y] = xy(e); fingers.set(e.pointerId, [x, y]); try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } if (!rig || busy) return;
  if (fingers.size === 2) { lift(true); const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: cam.k, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, x: cam.x, y: cam.y }; view = 'free'; return; } if (fingers.size > 2) return;
  const [wx, wy] = toW(x, y); Object.assign(ptr, { x, y, wx, wy, on: true, id: e.pointerId, sx: x, sy: y, moved: 0, sp: 0, auto: null, hit: !!rig.at(wx, wy) }); if (from) { ptr.work = false; return; } ptr.work = press(wx, wy); if (ptr.work && !grab) { dab(wx, wy, wx, wy); }
});
cv.addEventListener('pointermove', e => {
  const [x, y] = xy(e); if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]); if (!rig) return;
  if (pinch && fingers.size >= 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, k = clamp(pinch.k * d / pinch.d, viewK('body') * .8, viewK('body') * 4.5); cam.k = k; cam.x = clamp(pinch.x + (pinch.mx - W / 2) / pinch.k - (mx - W / 2) / k, rig.x - 420, rig.x + 420); const c = topPad() + (HT - topPad()) / 2; cam.y = clamp(pinch.y + (pinch.my - c) / pinch.k - (my - c) / k, -1150, -60); return; }
  if (!ptr.on || e.pointerId !== ptr.id) { if (!ptr.on && e.pointerType === 'mouse') Object.assign(ptr, { x, y, wx: toW(x, y)[0], wy: toW(x, y)[1], hover: T }); return; }
  const [wx, wy] = toW(x, y), ox = ptr.wx, oy = ptr.wy; ptr.moved = Math.max(ptr.moved, Math.hypot(x - ptr.sx, y - ptr.sy)); ptr.sp += Math.hypot(x - ptr.x, y - ptr.y); Object.assign(ptr, { x, y, wx, wy }); if (rig.at(wx, wy)) ptr.hit = true;
  if (grab?.bit) { const w = rig.parts[grab.bit.p].m.transformPoint(grab.bit); grab.x = wx; grab.y = wy; if (Math.hypot(wx - w.x, wy - w.y) > 95) pluck(); return; }
  if (grab?.gem) { if (ptr.moved > 8) grab.moved = true; if (grab.moved) { const h = rig.at(wx, wy); if (h) { grab.gem.p = h.p.id; grab.gem.x = h.x; grab.gem.y = h.y; } } return; }
  if (ptr.work) dab(ox, oy, wx, wy);
});
function pluck() { const b = grab.bit; rig.bits.splice(rig.bits.indexOf(b), 1); parts.push({ k: 'bit', bit: b.k, x: grab.x, y: grab.y, vx: rnd(-200, 200), vy: -420, g: 1700, t: 0, d: 1.4, r: b.r, vr: rnd(-7, 7) }); grab = null; ptr.work = false; say.pluck(); snd.pop(5); puff(ptr.wx, ptr.wy, 5, 'spark'); face = { m: 'ooh', t: .5 }; act = { do: 'hop', t: 0, d: .35 }; nudge(); check(); }
function lift(cancel) { if (!ptr.on) return; ptr.on = false; if (grab?.bit && !cancel && ptr.moved < 12) pluck(); if (grab?.gem && !grab.moved) { grab.gem.s = grab.gem.s > 1.4 ? .75 : grab.gem.s + .35; grab.gem.b = T; snd.pop(3); } grab = null; if (step && !cancel && !Object.keys(step.parts).length && step.st === JSON.stringify(st)) undo.splice(undo.indexOf(step), 1); step = null; if (rig && !cancel) { if (!ptr.hit && ptr.moved < 12) poke(ptr.wx, ptr.wy); check(); nudge(); } }
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { fingers.delete(e.pointerId); if (pinch) { if (!fingers.size) pinch = null; return; } if (e.pointerId === ptr.id) lift(t === 'pointercancel'); });
cv.addEventListener('wheel', e => { e.preventDefault(); if (!rig) return; const [x, y] = xy(e), [a, b] = toW(x, y); view = 'free'; cam.k = clamp(cam.k * Math.exp(-e.deltaY * .0015), viewK('body') * .8, viewK('body') * 4.5); const [c, d] = toW(x, y); cam.x = clamp(cam.x + a - c, rig.x - 420, rig.x + 420); cam.y = clamp(cam.y + b - d, -1150, -60); }, { passive: false });

/* ---------- things in the room ---------- */
const propSprite = (i, p) => { const s = ps[i + p.id] || {}; const q = sprite(`p/${i}${p.id}/${JSON.stringify(s)}`, () => p.make(s)); return q; };
function poke(x, y) {
  const i = clamp(Math.round(x / (PITCH * KS)), 0, NST - 1);
  for (const n of [i, i - 1, i + 1]) for (const p of [...(PROPS[n] || [])].reverse()) {
    const s = propSprite(n, p), lx = ((x - sx(n)) / KS - p.x) / p.s, ly = (y / KS - p.y) / p.s; if (!solid(s, lx, ly)) continue; const id = n + p.id, q = ps[id] ||= {}, t = p.tap; if (t.tog) q[t.tog] = !q[t.tog]; if (t.cyc) q[t.cyc] = ((q[t.cyc] || 0) + 1) % t.n; if (p.lamp) { q.off = !q.off; say.click(); } wig[id] = T; if (t.say === 'radio') { say.click(); } else (say[t.say] || (t.fxs === 'leaf' ? say.rustle : say.pop))(); const k = { bubble: 'bubble', sparkle: 'spark', leaf: 'leaf', heart: 'heart', drop: 'drop' }[t.fxs]; if (k) puff(sx(n) + p.x * KS, p.y * KS - 150, 9, k); return true;
  } return false;
}
function puff(x, y, n, k, s = 1) { for (let i = 0; i < n && parts.length < 240; i++) { const o = { x: x + rnd(-26, 26), y: y + rnd(-26, 26), k, t: 0, r: rnd(6), vr: rnd(-3, 3), s: s * rnd(.7, 1.3) }; if (k === 'bubble') Object.assign(o, { vx: rnd(-50, 50), vy: rnd(-170, -70), g: 0, d: rnd(.9, 1.7) }); else if (k === 'spark') Object.assign(o, { vx: rnd(-90, 90), vy: rnd(-120, 40), g: 0, d: rnd(.5, .9), c: pick(['#fff', '#ffe27a', '#ffd0ec', '#c9f2ff']) }); else if (k === 'heart') Object.assign(o, { vx: rnd(-90, 90), vy: rnd(-260, -120), g: 0, d: rnd(.9, 1.4), c: pick(['#ff5f93', '#ff8fb8', '#ee4b45']) }); else if (k === 'drop') Object.assign(o, { vx: rnd(-260, 260), vy: rnd(-420, 0), g: 1700, d: .8 }); else if (k === 'fur') Object.assign(o, { vx: rnd(-120, 120), vy: rnd(-160, -20), g: 260, d: 1, c: rig.S.fur }); else Object.assign(o, { vx: rnd(-160, 160), vy: rnd(-300, -80), g: 800, d: .9, c: k === 'leaf' ? '#66c06a' : '#9fd47a' }); parts.push(o); } }

/* ---------- moving ---------- */
const boxOf = v => { if (v !== 'body' && BOXES[v]) return BOXES[v]; const t = rig ? st.wear.hat && shows('hat') ? 1290 : st.wear.hair ? 1200 : rig.S.tall || 1080 : 1200; return [0, 70 - t / 2, 740, t + 140]; };
const viewK = v => { const b = boxOf(v); return Math.min(W / b[2], (HT - topPad()) / b[3]); };
function animate(dt) {
  T += dt; const o = rig.pose, S = rig.S, e = rig.eyes; let m = max.grime && DIRT() > .06 || rig.bits.length ? 'sad' : 'smile', shut = 0, kind = 'rest', wink = 0; const dancing = ps['2radio']?.on;
  const to = { armL: .34 + Math.sin(T * 1.7) * .03, armR: .34 - Math.sin(T * 1.7 + .5) * .03, tilt: Math.sin(T * .8) * .025, lift: 0, lean: 0, nod: Math.sin(T * 2) * 2.5, squash: Math.sin(T * 2) * .006 }; let quick = 9;
  if (from) { from.t += dt / from.d; const u = clamp(from.t, 0, 1), s = u * u * (3 - 2 * u); rig.x = lerp(from.x, from.to, s); const w = T * 13; to.lean = Math.sin(w) * .06; to.lift = Math.abs(Math.sin(w)) * 20; to.armL = .5 + Math.sin(w) * .3; to.armR = .5 - Math.sin(w) * .3; quick = 30; if (u >= 1) { from = null; act = { do: 'jump', t: 0, d: .4 }; } }
  else if (dancing) { const w = T * 7.5; to.lean = Math.sin(w) * .07; to.lift = Math.abs(Math.sin(w)) * 22; to.armL = 1.3 + Math.sin(w) * .8; to.armR = 1.3 - Math.sin(w) * .8; to.tilt = -Math.sin(w) * .08; m = 'happy'; quick = 24; }
  if (act) { act.t += dt; const u = act.d ? act.t / act.d : 0, k = act.do;
    if (act.pose) { const p = POSES[act.pose]; Object.assign(to, { armL: p.armL ?? .34, armR: p.armR ?? .34, tilt: p.tilt || 0, lift: p.lift || 0, lean: p.lean || 0, nod: p.nod || 0 }); if (act.pose === 'wave') to.armR += Math.sin(T * 9) * .16; if (act.pose === 'cheer') to.lift *= Math.abs(Math.sin(T * 5)); m = p.mouth; if (p.shut) { shut = 1; kind = p.shut; } wink = p.wink || 0; quick = 14; }
    else if (k === 'shake') { to.lean = Math.sin(T * 48) * .11; to.tilt = Math.sin(T * 48 + 1) * .16; quick = 60; shut = 1; kind = 'tight'; if (Math.random() < .8) puff(rig.x + rnd(-200, 200), rnd(-1000, -200), 2, 'drop'); }
    else if (k === 'fluff') { to.squash = Math.sin(u * 3.14) * -.07; to.armL = to.armR = .34 + Math.sin(u * 3.14) * .5; quick = 30; } else if (k === 'giggle') { to.lean = Math.sin(T * 22) * .035; to.lift = Math.abs(Math.sin(T * 14)) * 14; to.armL = to.armR = .7; quick = 30; } else if (k === 'jump' || k === 'hop') { to.lift = Math.sin(clamp(u, 0, 1) * 3.14) * (k === 'hop' ? 16 : 46); to.armL = to.armR = .34 + Math.sin(clamp(u, 0, 1) * 3.14) * .8; quick = 40; } else if (k === 'cheer') { to.armL = to.armR = 2; to.lift = Math.abs(Math.sin(T * 7)) * 36; quick = 18; } else if (k === 'wiped') { to.tilt = Math.sin(u * 12) * .07; shut = 1; kind = 'tight'; }
    if (act.d && act.t > act.d) act = null; }
  if (face) { m = face.m || m; if (face.e) { shut = 1; kind = face.e; } face.t -= dt; if (face.t <= 0) face = null; }
  if (tool === 'teeth' && ch === 'spa' && !face) m = 'wide'; if (tool === 'lips' && ch === 'makeup' && !face && m !== 'happy') m = 'smile';
  const hx = rig.x, hy = -770, busyHead = ptr.on && ptr.work && Math.hypot(ptr.wx - hx, ptr.wy - hy - (tool === 'shower' ? -80 : 0)) < 330; let lx = Math.sin(T * .43) * .5, ly = Math.sin(T * .31) * .3;
  if (ptr.on || T - (ptr.hover || -9) < 1.5) { lx = clamp((ptr.wx - hx) / 260, -1, 1); ly = clamp((ptr.wy - hy) / 260, -1, 1); }
  if (busyHead) { if (tool === 'soap' || tool === 'shower') { shut = 1; kind = 'tight'; } else if (['towel', 'dryer', 'brush', 'trim'].includes(tool)) { shut = 1; kind = 'happy'; if (!face) m = 'smile'; } else if (tool === 'lids' || tool === 'wipe' || tool === 'cream') { const h = rig.parts.head.inv.transformPoint({ x: ptr.wx, y: ptr.wy }); if (Math.abs(h.y - EYE.y) < 130) { if (tool === 'wipe') { shut = 1; kind = 'tight'; } else { shut = tool === 'lids' ? 0 : 1; if (tool === 'lids') wink = h.x < 0 ? -1 : 1; } } } if (tool === 'dryer') { to.tilt += Math.sin(T * 30) * .015; to.squash = Math.sin(T * 34) * .008; } }
  if (T > (rig.nextBlink || 0)) { rig.blinkAt = T; rig.nextBlink = T + rnd(2, 5.5); } const bl = T - (rig.blinkAt ?? -1); e.kind = shut || wink ? kind : 'rest'; e.wink = wink; const target = shut ? 0 : bl < .13 ? 0 : 1; e.open += (target - e.open) * Math.min(1, dt * 26); if (Math.abs(target - e.open) < .02) e.open = target; e.x += (lx - e.x) * Math.min(1, dt * 8); e.y += (ly - e.y) * Math.min(1, dt * 8); rig.mouth = m;
  to.tilt += e.x * .03; for (const k in to) o[k] += (to[k] - o[k]) * Math.min(1, dt * quick); o.tail = Math.sin(T * (m === 'happy' ? 11 : S.wag * 2.6)) * (m === 'sad' ? .04 : m === 'happy' ? .2 : .1);
  if (view !== 'free' && !pinch) { const b = boxOf(view), k = viewK(view), f = Math.min(1, dt * 5.5); cam.k = Math.exp(lerp(Math.log(cam.k), Math.log(k), f)); cam.x += (rig.x + b[0] - cam.x) * f; cam.y += (b[1] - cam.y) * f; } else if (from) cam.x += (rig.x - cam.x) * Math.min(1, dt * 5.5);
  if (tool === 'shower' && ptr.on && ptr.work) { for (let i = 0; i < 3; i++) if (parts.length < 220) parts.push({ k: 'rain', x: ptr.wx + rnd(-52, 52), y: ptr.wy + rnd(0, 20), vx: rnd(-16, 16), vy: rnd(620, 800), g: 700, t: 0, d: rnd(.18, .34) }); if (Math.random() < .3) puff(ptr.wx, ptr.wy + 130, 1, 'drop', .7); dab(ptr.wx, ptr.wy, ptr.wx, ptr.wy); }
  if (tool === 'dryer' && ptr.on && ptr.work) { if (Math.random() < .4) parts.push({ k: 'wind', x: ptr.wx + rnd(-10, 10), y: ptr.wy + rnd(-40, 40), vx: rnd(-420, -260), vy: rnd(-40, 40), g: 0, t: 0, d: .4 }); dab(ptr.wx, ptr.wy, ptr.wx, ptr.wy); } if (tool === 'dye' && ptr.on && ptr.work && ptr.sp < 1) dab(ptr.wx, ptr.wy, ptr.wx, ptr.wy);
  if (rig.count && Math.random() < dt * 3 && ch === 'bath' && max.wet > 6) { const p = pick(rig.all()), q = pick(p.pts); if (q?.wet) { const w = p.m.transformPoint(q); parts.push({ k: 'drip', x: w.x, y: w.y, vx: 0, vy: 40, g: 900, t: 0, d: .7 }); } }
  const n = NOISE[tool], still = ['shower', 'dryer', 'dye', 'trim'].includes(tool); hiss(ptr.on && ptr.work && n && (ptr.hit || still) ? n : '', still ? 1 : clamp(ptr.sp / Math.max(1, dt * 900), 0, 1)); ptr.sp *= Math.pow(.002, dt); music(dancing, T);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r = (p.r || 0) + (p.vr || 0) * dt; if (p.t > p.d) parts.splice(i, 1); }
}

/* ---------- drawing ---------- */
const arts = {}; const wearArt = (slot, k, c) => arts[slot + k + c] ||= SLOTS[slot][k](c);
function stamp(q, key, make, z, still = true) { const s = sprite(key, make); if (!s.fat) { s.fat = 1; s.b = [s.b[0] - 9, s.b[1] - 9, s.b[2] + 18, s.b[3] + 18]; } want(s, z, still); if (s.c) q.drawImage(s.c, s.b[0], s.b[1], s.b[2], s.b[3]); return s; }
const clothes = (z, all) => ({
  draw(q, slot, k) {
    const one = (s, p) => { const w = st.wear[s]; if (!w || !all && !shows(s)) return; const a = wearArt(s, w[0], w[1]); if (a[p]) stamp(q, `w/${s}${w[0]}${w[1]}${p}`, () => a[p], z); };
    if (slot === 'back') { one('back', 'behind'); one('clothes', 'behind'); } else if (slot === 'clothes' && k === 'body') { one('clothes', 'body'); one('back', 'body'); } else one(slot, k);
  },
  before(q, id) { if (!rig.tufts?.length) return; const u = clamp((T - rig.poof) * 4, 0, 1), k = u < 1 ? u * (1 + Math.sin(u * 3.14) * .5) : 1; for (const f of rig.tufts) if (f.p === id) { q.save(); q.translate(f.x, f.y); q.rotate(f.a + Math.sin(T * 2.2 + f.o) * .07); tuft(q, f.c, k * f.l); q.restore(); } },
  after(q, id) {
    if (rig.tangles && ch === 'bath') for (const t of rig.tangles) if (t.p === id) { q.save(); q.translate(t.x, t.y); q.rotate(t.r); const s = .5 + t.hp * .5; q.scale(s, s); q.lineCap = 'round'; for (const [w, c] of [[17, INK], [9, dk(rig.S.fur, .28)]]) { q.lineWidth = w; q.strokeStyle = c; q.beginPath(); q.moveTo(-32, 8); q.bezierCurveTo(-34, -30, 10, -34, 6, -4); q.bezierCurveTo(2, 22, -26, 10, -10, -8); q.bezierCurveTo(6, -26, 40, -14, 30, 14); q.stroke(); } q.restore(); }
    for (const m of st.gems) if (m.p === id) { const u = clamp((T - m.b) * 5, 0, 1), s = m.s * (u < 1 ? .4 + u * .6 + Math.sin(u * 3.14) * .3 : 1); q.save(); q.translate(m.x, m.y); q.rotate(m.r); q.scale(s, s); stamp(q, `g/${m.k}${m.c}`, () => GEMS[m.k](m.c), z * m.s); q.restore(); }
    for (const b of rig.bits) if (b.p === id && b !== grab?.bit) { q.save(); q.translate(b.x, b.y); q.rotate(b.r); stamp(q, 'b/' + b.k, BIT[b.k], z); q.restore(); }
    q.fillStyle = '#fff'; for (const v of glit) if (v.p === id) { const a = Math.sin(T * 3 + v.o); if (a > .72) { const r = (a - .72) * 44; q.beginPath(); q.moveTo(v.x, v.y - r); q.quadraticCurveTo(v.x, v.y, v.x + r, v.y); q.quadraticCurveTo(v.x, v.y, v.x, v.y + r); q.quadraticCurveTo(v.x, v.y, v.x - r, v.y); q.quadraticCurveTo(v.x, v.y, v.x, v.y - r); q.fill(); } }
  },
});
/* paints the room and the animal; cx, cy is the middle of the view and k the pixels per unit */
function scene(q, w, h, cx, cy, k, all) {
  const z = k * KS, x0 = cx - w / 2 / k, x1 = cx + w / 2 / k; q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#c98f63'; q.fillRect(0, 0, w, h); q.setTransform(k, 0, 0, k, w / 2 - cx * k, h / 2 - cy * k); const base = q.getTransform(), H = PITCH / 2; let list = []; for (let i = 0; i < NST; i++) if (sx(i) + H * KS + 90 > x0 && sx(i) - H * KS - 90 < x1) list.push(i);
  const step = (i, fn) => { q.setTransform(base); q.translate(sx(i), 0); q.scale(KS, KS); fn(); };
  const box = SHELL, calm = !pinch && !from, far = Math.min(z, roomZ()); for (const i of list) step(i, () => { const s = sprite('shell' + i, () => shell(i), box); want(s, Math.min(far, 1.5), calm || !s.c); if (s.c) q.drawImage(s.c, box[0] - .4, box[1], box[2] + .8, box[3]); });
  if (x0 < sx(0) - H * KS) { q.setTransform(base); q.fillStyle = '#8fd6d8'; q.fillRect(x0, TOPY * KS, sx(0) - H * KS - x0 + 1, 3200); } if (x1 > sx(NST - 1) + H * KS) { q.setTransform(base); q.fillStyle = '#7f6bd0'; q.fillRect(sx(NST - 1) + H * KS - 1, TOPY * KS, x1, 3200); }
  const props = fg => { for (const i of list) step(i, () => { for (const p of PROPS[i]) { if (!!p.fg !== fg) continue; q.save(); q.translate(p.x, p.y); const w = T - (wig[i + p.id] ?? -9); if (w < .6) q.rotate(Math.sin(w * 26) * .05 * (1 - w / .6)); q.scale(p.s, p.s); const s = propSprite(i, p); if (!s.fat) { s.fat = 1; s.b = [s.b[0] - 3, s.b[1] - 3, s.b[2] + 6, s.b[3] + 6]; } want(s, far * p.s, calm || !s.c); if (s.c) q.drawImage(s.c, ...s.b); q.restore(); } if (!fg && i === 5) FRAMES.forEach(([x, y, r], n) => { if (!wallIm[n]?.complete || !wallIm[n].naturalWidth) return; q.save(); q.translate(x, y); q.rotate(r / 57.3); stamp(q, 'frame' + n, () => frame(['#ff8fb8', '#ffcb47', '#3fc1bd', '#ff9742'][n]), z); q.drawImage(wallIm[n], -36, -45, 72, 90); q.restore(); }); if (!fg && i < NST - 1) { q.translate(PITCH / 2, 0); stamp(q, 'pillar' + i, () => pillar(i), Math.min(far, 1.5)); } }); };
  props(false); q.setTransform(base); if (rig) { q.fillStyle = '#2a103030'; q.beginPath(); q.ellipse(rig.x, 6, 210 - rig.pose.lift, 34 - rig.pose.lift * .2, 0, 0, 7); q.fill(); rig.draw(q, { eye: st.eye, lash: st.lash, nails: st.nails, lipGloss: st.gloss, cucumber: ch === 'photo' || ch === 'dress' ? null : st.cucumber, lipHint: tool === 'lips' && ch === 'makeup' && !st.gloss && !all }, clothes(k, all)); } props(true); q.setTransform(base);
}
// Furniture keeps the sharpness of the full view when you zoom in on the animal, and rooms you have not reached yet get drawn in quiet moments.
const SHELL = [-PITCH / 2, TOPY, PITCH, FRONT - TOPY], roomZ = () => viewK('body') * dpr * KS; let warmed = 0;
function warm() { if (!rig || from || ptr.on || pending()) return; const n = here(), list = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map(d => n + d).filter(i => i >= 0 && i < NST).flatMap(i => [null, ...PROPS[i]].map(p => [i, p])); const [i, p] = list[warmed++ % list.length]; if (p) want(propSprite(i, p), roomZ() * p.s, true); else want(sprite('shell' + i, () => shell(i), SHELL), Math.min(roomZ(), 1.5), true); }
const star4 = (q, r) => { q.beginPath(); q.moveTo(0, -r); q.quadraticCurveTo(0, 0, r, 0); q.quadraticCurveTo(0, 0, 0, r); q.quadraticCurveTo(0, 0, -r, 0); q.quadraticCurveTo(0, 0, 0, -r); q.fill(); };
function effects() {
  for (const p of parts) { const u = p.t / p.d, a = u < .7 ? 1 : (1 - u) / .3, s = p.s || 1; g.save(); g.translate(p.x, p.y); g.globalAlpha = clamp(a, 0, 1);
    if (p.k === 'bubble') { const r = 18 * s; g.fillStyle = '#e4f7ffaa'; g.strokeStyle = '#8fd0ee'; g.lineWidth = 4; g.beginPath(); g.arc(Math.sin(p.t * 5 + p.r) * 12, 0, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.sin(p.t * 5 + p.r) * 12 - r * .35, -r * .35, r * .25, 0, 7); g.fill(); }
    else if (p.k === 'spark') { g.rotate(p.r); g.fillStyle = INK; star4(g, 30 * s * Math.sin(u * 3.14)); g.fillStyle = p.c; star4(g, 22 * s * Math.sin(u * 3.14)); } else if (p.k === 'heart') { g.scale(s * .5, s * .5); stamp(g, 'g/heart' + p.c, () => GEMS.heart(p.c), 1); }
    else if (p.k === 'drop' || p.k === 'drip') { g.fillStyle = '#8fd8f8'; g.strokeStyle = '#3f95c4'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -13 * s); g.quadraticCurveTo(11 * s, 4, 0, 9 * s); g.quadraticCurveTo(-11 * s, 4, 0, -13 * s); g.fill(); g.stroke(); } else if (p.k === 'rain') { g.strokeStyle = '#a5e2fb'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(p.vx * .03, 34); g.stroke(); }
    else if (p.k === 'wind') { g.strokeStyle = '#ffffffdd'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 0); g.quadraticCurveTo(10, -14, -30, 0); g.stroke(); } else if (p.k === 'fur') { g.rotate(p.r); g.strokeStyle = dk(p.c, .25); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(0, -16, 14, 0); g.stroke(); }
    else if (p.k === 'tuft') { g.rotate(p.r); g.scale(.8, .8); tuft(g, p.c); }
    else if (p.k === 'bit') { g.rotate(p.r); stamp(g, 'b/' + p.bit, BIT[p.bit], 1); } else if (p.k === 'sticker') { g.rotate(p.r); stamp(g, `g/${p.gem.k}${p.gem.c}`, () => GEMS[p.gem.k](p.gem.c), 1); } else { g.rotate(p.r); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, 13 * s, 7 * s, 0, 0, 7); g.fill(); }
    g.restore(); }
  if (grab?.bit) { const b = grab.bit, w = rig.parts[b.p].m.transformPoint(b); g.strokeStyle = '#21161d66'; g.lineWidth = 5; g.setLineDash([10, 12]); g.beginPath(); g.moveTo(w.x, w.y); g.lineTo(grab.x, grab.y); g.stroke(); g.setLineDash([]); const f = .55; g.save(); g.translate(lerp(w.x, grab.x, f), lerp(w.y, grab.y, f)); g.rotate(b.r + Math.sin(T * 30) * .06); stamp(g, 'b/' + b.k, BIT[b.k], 1); g.restore(); }
}
function handTool(dt) { // the tool you are holding, or resting in the corner ready to be picked up
  if (SLOTS[tool] || ch === 'photo' || !rig) return; const s = clamp(Math.min(W, HT) / 620, .55, 1.05) * (tool === 'wipe' ? .68 : .82), rest = [W - 74, HT - 26]; let x = ptr.x, y = ptr.y, r = 0; if (ptr.auto) { ptr.auto.t += dt; const u = ptr.auto.t / .8; const c = [(rig.x - cam.x) * cam.k + W / 2]; x = c[0] + Math.sin(u * 16) * W * .16; y = HT * (.2 + u * .7); if (u > 1) ptr.auto = null; }
  const show = ptr.on && !pinch || ptr.auto || T - (ptr.hover || -9) < 4 && ptr.y > 60; ptr.hx = show ? x : lerp(ptr.hx ?? rest[0], rest[0], Math.min(1, dt * 9)); ptr.hy = show ? y : lerp(ptr.hy ?? rest[1], rest[1], Math.min(1, dt * 9)); if (!show) r = Math.sin(T * 2.4) * .05; else if (ptr.on && ptr.work) r = Math.sin(T * 24) * .05 * clamp(ptr.sp / 12, 0, 1);
  const c = col[tool], k = typeof c === 'string' && c[0] === '#' || c === 'rainbow' ? c : tool === 'lens' ? '#9b5cf0' : undefined; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(ptr.hx, ptr.hy); g.rotate(r); g.scale(s, s); stamp(g, `t/${tool}${k || ''}`, () => TOOL[tool](k), s * dpr);
  if (tool === 'wipe') for (const q of stains) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = .55; g.fillStyle = q.c; g.beginPath(); g.ellipse(0, 0, q.r, q.r * .55, 0, 0, 7); g.fill(); g.restore(); }
}
loop(dt => {
  if (rig?.parts.head) animate(dt); warm(); pump(5); const p = topPad(), cy = cam.y - p / 2 / cam.k; scene(g, cv.width, cv.height, cam.x, cy, cam.k * dpr, false); if (rig?.parts.head) { effects(); handTool(dt); } g.setTransform(1, 0, 0, 1, 0, 0); if (flash > 0) { flash -= dt * 2.6; g.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1)})`; g.fillRect(0, 0, cv.width, cv.height); }
});

/* ---------- photographs ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
function shoot(pose, w, h, i) { const c = canvas(w, h), keepX = rig.x, t = ch; const q = c.getContext('2d'); rig.x = sx(i); scene(q, w, h, sx(i), -585, Math.min(w / 850, h / 1300), i === 5); rig.x = keepX; ch = t; return c; }
async function session() {
  if (busy || !rig) return; if (muddy() || foamy()) { snd.no(); toast('Time for a bath first!'); return setCh('bath'); } busy = true; const r = rig, shots = [], names = [act?.pose || 'wave', ...Object.keys(POSES).filter(k => k !== (act?.pose || 'wave')).sort(() => Math.random() - .5)].slice(0, 3); while (from) await wait(60);
  for (const [i, k] of names.entries()) { act = { pose: k, t: 0 }; options(); toast(['3', '2', '1'][i] + '…', 500); snd.tap(); await wait(850); if (rig !== r) { busy = false; return; } shots.push(shoot(k, 480, 760, 5)); say.shutter(); flash = 1; if (k === 'kiss') puff(rig.x, -700, 8, 'heart'); await wait(480); }
  busy = false; snd.win(); confetti(); const small = canvas(144, 180), s = small.getContext('2d'); s.drawImage(shots[0], 0, 80, 480, 600, 0, 0, 144, 180); wall = [small.toDataURL('image/jpeg', .8), ...wall].slice(0, 4); store.set('salon.wall', wall); hang();
  const c = el('canvas', { class: 'photo' }); c.width = 1560; c.height = 1080; const q = c.getContext('2d'); q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 1560, 1080); q.fillStyle = pick(['#ffb3cf', '#9fdcf5', '#ffe08a', '#cdb7ee']); q.beginPath(); q.roundRect(22, 22, 1516, 1036, 40); q.fill();
  shots.forEach((im, i) => { q.save(); q.translate(278 + i * 502, 420); q.rotate((i - 1) * .02); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(-242, -376, 484, 762, 22); q.fill(); q.drawImage(im, -226, -360, 452, 716); q.restore(); });
  q.fillStyle = '#26304a'; q.font = '800 96px Grandstander, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`${r.name}’s makeover`, before ? 880 : 780, 934); if (before) { q.save(); q.translate(196, 930); q.rotate(-.07); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(-92, -132, 184, 252, 14); q.fill(); q.drawImage(before, 0, 0, before.width, before.height, -80, -120, 160, 196); q.fillStyle = '#26304a'; q.font = '700 32px Grandstander, sans-serif'; q.fillText('Before', 0, 98); q.restore(); }
  modal({ title: `${r.name} looks fabulous!`, body: c, buttons: [['Save the picture', () => savePng(c, r.name.toLowerCase() + '-makeover.png')], ['Next customer', menu, 'alt'], ['Keep going', null, 'quiet']] });
}

/* ---------- choosing an animal ---------- */
const mug = n => { const S = SPECIES[n], eye = x => El(x, EYE.y, EYE.a, EYE.b, '#fff', `stroke="${INK}" stroke-width="8"`) + Ci(x * .96, EYE.y + 4, 40, S.eye) + Ci(x * .96, EYE.y + 4, 25, '#17101a') + Ci(x * .96 - 14, EYE.y - 13, 12, '#fff'); return svg(drawings(n, 'head').base + S.top() + eye(98) + eye(-98) + Li(S.beak ? 'M-50-694Q0-652 50-694' : S.mouth ? 'M-108-654Q0-616 108-654' : 'M-46-652Q-23-626 0-652Q23-626 46-652', INK, 7), '-340 -1160 680 640'); };
function menu() { const q = el('div', { class: 'pets' }); let shut = null; NAMES.forEach(n => q.append(el('button', { html: mug(n) + `<span>${n}</span>`, 'aria-pressed': String(rig?.name === n), onclick: () => { snd.pop(); shut(); arrive(n); } }))); shut = modal({ title: 'Who needs a makeover?', body: q, buttons: rig ? [['Stay with ' + rig.name, null, 'quiet']] : [] }); }
bar(iconBtn('grid', 'Choose an animal', menu), gap(), iconBtn('undo', 'Undo', () => rig && goBack()), iconBtn('zoom', 'Zoom in or out', () => { view = view === 'body' || view === 'photo' ? 'face' : ch === 'photo' ? 'photo' : 'body'; }));
ui(); menu();
window.__a = { get rig() { return rig; }, get st() { return st; }, get tool() { return tool; }, get ch() { return ch; }, get view() { return view; }, get from() { return from; }, get busy() { return busy || !!jobT; }, cam, ptr, get max() { return max; }, parts, col, stains: () => stains, arrive, setCh, setTool, done, next, screen: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + (x - cam.x) * cam.k + W / 2, r.top + (y - cam.y) * cam.k + topPad() + (HT - topPad()) / 2]; } };
