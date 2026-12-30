import { $, el, bar, gap, iconBtn, icon, modal, snd, rnd, pick, clamp, store, toast, loop, tone, noise } from '../shared/ui.js';
import { SCENES } from './scenes.js'; import { person, SKIN, HC, OC, HAIR, FIT, FACE } from './people.js';
const FOOD = [...'🍎🍌🍓🍉🍇🥕🌽🍕🍔🌭🍟🥪🧀🥚🍩🍪🧁🍰🍦🍭🍿🥤🧃🥛'], TOYS = [...'🧸⚽🏀🎈🪁🚗🚂🚁🤖🦖🎸🥁🎺🪀🎨📚🛹🚲🔭🪄🎁💎📷'], HATS = ['👑', '🎩', '👒', '🧢', '🎓', '⛑️', '🕶️', '🎀', '🪖'], PETS = ['🐶', '🐱', '🐰', '🐹', '🐢', '🦆', '🐸', '🐥', '🦄', '🐴', '🐷', '🦋', '👽'], HOME = [...'🪴🌻💐🛒🧹🎒🔑📱🕯🧺☂🛏'].slice(0, 10);
const EAT = new Set([...FOOD, '🍨', '🍧', '🍹', '🍍', '🥭', '🥥']), WEAR = new Set(HATS), BIG = { '🚲': 120, '🏄': 150, '🐴': 130, '🦄': 130, '🛸': 120, '🐶': 90, '🔭': 110, '🎈': 90, '🎸': 90, '🛒': 120, '👽': 100, '🤖': 90, '🛹': 80, '🐷': 90 }, SMALL = { '🍓': 40, '🍪': 44, '🐚': 44, '🐥': 50, '🦋': 50, '💎': 44, '🔑': 40, '🕶️': 62 };
const sizeOf = e => BIG[e] || SMALL[e] || (WEAR.has(e) ? 74 : 60);
const CAST = [['short', 1, 4, 'tee', 0, 0, 'grin'], ['long', 2, 1, 'dress', 1, 6, 'smile'], ['curly', 0, 0, 'dungarees', 3, 4, 'smile'], ['bun', 3, 0, 'stripes', 4, 3, 'glasses'], ['spiky', 4, 0, 'hero', 2, 0, 'freckles'], ['plaits', 1, 2, 'dungarees', 0, 5, 'freckles'], ['pony', 5, 3, 'tee', 2, 1, 'grin'], ['none', 0, 1, 'robe', 3, 7, 'moustache']].map(([hair, hc, , fit, skin, oc, face]) => ({ hair, hc: HC[hc], fit, skin: SKIN[skin], oc: OC[oc], face }));
let nid = 1, S = store.get('world.v1');
const item = (e, scene, x, y) => ({ id: nid++, e, scene, x, y });
if (!S?.ents) { S = { scene: 'Home', flags: {}, cam: {}, ents: [] }; for (const n in SCENES) for (const [e, x, y] of SCENES[n].start) if (x > 0) S.ents.push(item(e, n, x, y)); CAST.forEach((look, i) => S.ents.push({ id: nid++, look, scene: ['Home', 'Home', 'Shops', 'Park', 'Park', 'Beach', 'Home', 'Moon'][i], x: [660, 1120, 640, 1060, 420, 1360, 2100, 620][i], y: 780 + i % 3 * 24 })); }
nid = Math.max(0, ...S.ents.map(e => e.id)) + 1; if (!SCENES[S.scene]) S.scene = 'Home'; S.ents.forEach(e => { delete e.vy; });
let sv; const save = () => { clearTimeout(sv); sv = setTimeout(() => store.set('world.v1', S), 400); }; addEventListener('pagehide', () => { if (S) store.set('world.v1', S); });
const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.id = 's'; svg.innerHTML = '<g id="cam"><g id="art"></g><g id="props"></g><g id="ents"></g><g id="fx"></g></g>'; document.body.append(svg);
const G = id => $('#' + id, svg), sc = () => SCENES[S.scene], fl = () => S.flags; let k = 1, cam = 0, cv = 0, drag = null, pan = null; const falling = new Set();
const byId = id => S.ents.find(e => e.id === +id), here = () => S.ents.filter(e => e.scene === S.scene && !e.by), held = c => S.ents.filter(e => e.by === c.id);
const SLOT = { l: [-54, -70], r: [54, -70], h: [0, -196] };
const itemSvg = e => { const z = sizeOf(e.e); return `<text font-size="${z}" text-anchor="middle" y="${-z * .1}">${e.e}</text><rect x="${-z * .6}" y="${-z * 1.05}" width="${z * 1.2}" height="${z * 1.1}" fill="#0000"/>`; };
function inner(e) {
  if (!e.look) return itemSvg(e); const sleep = e.pose === 'bed', sit = e.pose === 'seat', off = sit ? 30 : 0;
  const hs = held(e).map(h => { const [x, y] = SLOT[h.slot], z = sizeOf(h.e), dy = h.slot === 'h' ? (h.e === '🕶️' ? 60 : h.e === '🎀' ? 0 : 8) : z * .4; return `<g data-id="${h.id}" transform="translate(${x} ${y + off + dy}) ${h.slot === 'h' ? 'scale(1.25)' : ''}">${itemSvg(h)}</g>`; }).join('');
  return `<g transform="${sleep ? 'rotate(-90) translate(6 115)' : ''}"><g class="bod">${person(e.look, { sit, sleep, mouth: e.mouth })}${hs}</g></g><rect x="${sleep ? -230 : -56}" y="${sleep ? -100 : -222 + off}" width="${sleep ? 230 : 112}" height="${sleep ? 100 : 222 - off}" fill="#0000" style="pointer-events:none"/>${sleep ? '<text x="-10" y="-90" font-size="44">💤</text>' : ''}`;
}
const node = e => svg.querySelector(`#ents>[data-id="${e.id}"]`);
function place(e) { node(e)?.setAttribute('transform', `translate(${e.x} ${e.y})`); }
function drawEnt(e) { if (e.by) return drawEnt(byId(e.by)); let n = node(e); if (!n) { n = document.createElementNS(NS, 'g'); n.dataset.id = e.id; G('ents').append(n); } n.innerHTML = inner(e); place(e); }
const z = e => e.pose ? e.y + 60 : e.y; function order() { const p = G('ents'); here().sort((a, b) => z(a) - z(b)).forEach(e => { const n = node(e); if (n && !(drag && drag.e === e)) p.append(n); }); if (drag) { const n = node(drag.e); n && p.append(n); } }
function drawArt() { G('art').innerHTML = sc().art(fl()); }
function drawProps() { G('props').innerHTML = sc().props.map(p => `<g data-prop="${p.id}" transform="translate(${p.at})">${p.draw(fl())}</g>`).join(''); }
function go(n) { S.cam[S.scene] = cam; S.scene = n; falling.clear(); cam = S.cam[n] ?? 0; cv = 0; drawArt(); drawProps(); G('ents').replaceChildren(); G('fx').replaceChildren(); here().forEach(drawEnt); order(); size(); save(); }
function size() { k = innerHeight / 900; const vw = innerWidth / k; if (vw > sc().w) k = innerWidth / sc().w; svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`); setCam(cam); } addEventListener('resize', size);
function setCam(c) { cam = clamp(c, 0, Math.max(0, sc().w - innerWidth / k)); G('cam').setAttribute('transform', `translate(0 ${innerHeight - 900 * k}) scale(${k}) translate(${-cam} 0)`); }
const pt = e => [e.clientX / k + cam, (e.clientY - (innerHeight - 900 * k)) / k];
function fx(x, y, t, n = 5, s = 40) { for (let i = 0; i < n; i++) { const g = document.createElementNS(NS, 'text'); g.textContent = t; g.setAttribute('font-size', s); g.setAttribute('text-anchor', 'middle'); g.setAttribute('x', x); g.setAttribute('y', y); G('fx').append(g); g.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${rnd(-110, 110)}px,${rnd(-170, -60)}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => g.remove(); } }
function bounce(e) { const n = e.look ? $('.bod', node(e)) : node(e)?.firstChild; n?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-34px) rotate(4deg)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-14px) rotate(-3deg)' }, { transform: 'translateY(0)' }], 520); }
const VOICE = { '🐶': [420, 260, 2], '🐱': [700, 480, 1], '🦆': [360, 240, 3], '🐸': [160, 110, 2], '🐥': [1500, 1900, 3], '🦄': [600, 1100, 1], '🐴': [500, 260, 1], '🐷': [180, 240, 2], '👽': [300, 1200, 2], '🤖': [220, 880, 3] };
function poke(e) { bounce(e); if (e.look) { const p = 380 + e.id % 7 * 60; if (e.pose === 'bed') return tone(110, .7, { to: 80, vol: .25 }); tone(p, .12, { type: 'triangle', to: p * 1.4 }); tone(p * 1.2, .18, { type: 'triangle', to: p * 1.7, at: .13 }); fx(e.x, e.y - 230, pick(['💬', '❤️', '😄', '🎵']), 1, 48); return; } const v = VOICE[e.e]; if (v) for (let i = 0; i < v[2]; i++) tone(v[0], .13, { type: 'sawtooth', to: v[1], at: i * .16, vol: .14 }); else if ('🎸🥁🎺'.includes(e.e)) [0, 4, 7, 12].forEach((s, i) => tone(e.e === '🥁' ? 120 : 262 * 2 ** (s / 12), .18, { type: e.e === '🎺' ? 'sawtooth' : 'triangle', at: i * .14, vol: .18 })); else snd.pop(e.id % 8); }

/* ---------- picking up and putting down ---------- */
function settle(e) {
  const d = e.look ? 0 : 4; let ty = null, pose = null;
  if (e.look) for (const [a, b, y, t] of sc().surf) if ((t === 'seat' || t === 'bed') && e.x > a - 30 && e.x < b + 30 && e.y > y - 150 && e.y < y + 110) { pose = t; ty = t === 'bed' ? y : y + 30; e.x = t === 'bed' ? b : clamp(e.x, a + 26, b - 26); e.y = Math.min(e.y, ty); break; }
  if (ty === null) { ty = e.y >= 690 ? Math.min(e.y, 885) : 800; if (e.y < 690) for (const [a, b, y, t] of sc().surf) if (e.x > a - 8 && e.x < b + 8 && y >= e.y - 34 && y < ty) ty = y + (t ? 20 : 0); } e.pose = pose; e.ty = ty + (ty < 690 && !pose ? d : 0);
  if (e.y >= e.ty - 1) { e.y = e.ty; snd.drop(); } else { e.vy = 0; falling.add(e); } drawEnt(e); order(); save();
}
function give(e, c, slot) { e.by = c.id; e.slot = slot; node(e)?.remove(); drawEnt(c); bounce(c); snd.pop(slot === 'h' ? 8 : 3); save(); }
function eat(e, c) { const at = [c.x, c.y - 140]; S.ents.splice(S.ents.indexOf(e), 1); node(e)?.remove(); let n = 0; (function chew() { c.mouth = n % 2 ? null : 'open'; if (n === 5) c.mouth = 'yum'; if (n > 7) c.mouth = null; if (c.scene === S.scene && !c.by) drawEnt(c); if (n < 5 && n % 2 === 0) { noise(.09, { f: 900, vol: .3 }); fx(at[0], at[1], e.e, 1, 22); } if (n === 5) { snd.coin(); fx(c.x, c.y - 220, '❤️', 3, 36); } if (n++ < 8) setTimeout(chew, 170); else save(); })(); }
function drop(e) {
  if (!e.look) for (const c of here().filter(c => c.look && c.pose !== 'bed').sort((a, b) => b.y - a.y)) {
    const off = c.pose === 'seat' ? 30 : 0, near = (x, y, r) => Math.hypot(e.x - c.x - x, e.y - 26 - c.y - y - off) < r, has = held(c).map(h => h.slot);
    if (WEAR.has(e.e) && near(0, -190, 84)) { held(c).filter(h => h.slot === 'h').forEach(h => { delete h.by; h.x = c.x + 80; h.y = c.y - 100; settle(h); }); return give(e, c, 'h'); }
    if (EAT.has(e.e) && near(0, -145, 58)) return eat(e, c);
    for (const s of ['l', 'r']) if (!has.includes(s) && near(SLOT[s][0], SLOT[s][1], 58)) return give(e, c, s);
  }
  settle(e);
}
svg.addEventListener('pointerdown', ev => {
  closeDrawer(); if (drag || pan) return; svg.setPointerCapture(ev.pointerId); const [x, y] = pt(ev), t = ev.target, id = t.closest?.('[data-id]')?.dataset.id, pr = t.closest?.('[data-prop]')?.dataset.prop;
  if (id) { const e = byId(id); if (!e) return; drag = { e, pid: ev.pointerId, sx: ev.clientX, sy: ev.clientY, moved: false }; if (e.by) { const c = byId(e.by), s = SLOT[e.slot]; drag.ox = c.x + s[0] - x; drag.oy = c.y + s[1] + 24 - y; } else { drag.ox = e.x - x; drag.oy = e.y - y; } return; }
  pan = { pid: ev.pointerId, x: ev.clientX, c: cam, prop: pr, moved: false, l: ev.clientX, t: performance.now() }; cv = 0;
});
svg.addEventListener('pointermove', ev => {
  if (drag?.pid === ev.pointerId) {
    const e = drag.e; if (!drag.moved) { if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 7) return; drag.moved = true; falling.delete(e); if (e.by) { const c = byId(e.by); delete e.by; delete e.slot; drawEnt(c); } if (e.pose) { drag.oy = Math.max(drag.oy, 60); e.pose = null; drag.ox = clamp(drag.ox, -40, 40); } drawEnt(e); order(); node(e).classList.add('drag'); snd.pop(1); bagMode(true); }
    drag.cx = ev.clientX; const [x, y] = pt(ev); e.x = clamp(x + drag.ox, 20, sc().w - 20); e.y = y + drag.oy; place(e); $('#bag').classList.toggle('hot', overBag(ev)); return;
  }
  if (pan?.pid === ev.pointerId) { if (Math.abs(ev.clientX - pan.x) > 7) pan.moved = true; const n = performance.now(); if (n > pan.t) cv = cv * .5 + (pan.l - ev.clientX) / k / (n - pan.t) * 1000 * .5; pan.l = ev.clientX; pan.t = n; if (pan.moved) setCam(pan.c - (ev.clientX - pan.x) / k); }
});
function up(ev) {
  if (drag?.pid === ev.pointerId) { const { e, moved } = drag; drag = null; bagMode(false); if (!moved) return poke(e); node(e)?.classList.remove('drag'); if (overBag(ev)) { putAway(e); return; } return drop(e); }
  if (pan?.pid === ev.pointerId) { const p = pan; pan = null; if (performance.now() - p.t > 80) cv = 0; if (!p.moved) { cv = 0; if (p.prop) useProp(p.prop); } }
}
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
const overBag = ev => { const r = $('#bag').getBoundingClientRect(); return ev.clientX > r.left - 10 && ev.clientX < r.right + 10 && ev.clientY > r.top - 6; };
function putAway(e) { snd.gulp(1.2); node(e)?.remove(); if (e.look) { held(e).forEach(h => S.ents.splice(S.ents.indexOf(h), 1)); e.scene = null; e.pose = null; } else S.ents.splice(S.ents.indexOf(e), 1); save(); }
function spawn(e, x, y) { if (S.ents.length > 110) { snd.no(); return toast('It’s full! Drag some things to Put away.'); } const o = item(e, S.scene, x, y); S.ents.push(o); settle(o); return o; }
const SAY = { ding: () => { tone(1320, .5, { vol: .25 }); tone(1760, .6, { at: .1, vol: .2 }); }, rustle: () => noise(.3, { f: 3000, vol: .2 }), whirr: () => tone(160, .5, { type: 'sawtooth', to: 320, vol: .1 }), click: snd.tap, flush: () => noise(1, { f: 1400, to: 300, vol: .3 }), sand: () => noise(.3, { f: 700, vol: .3 }), rocket: () => noise(1.4, { f: 300, to: 900, vol: .5 }), tune: () => [0, 4, 7, 9, 7, 4, 0, 12].forEach((s, i) => tone(330 * 2 ** (s / 12), .2, { type: 'triangle', at: i * .17, vol: .2 })) };
function useProp(id) {
  const p = sc().props.find(p => p.id === id), f = fl(), [x, y] = p.at; if (p.tap === 'night') { f.night = !f.night; f.night ? tone(500, .6, { to: 200 }) : snd.sparkle(); drawArt(); }
  else if (p.tap === 'spawn') { SAY[p.say]?.(); spawn(pick(p.food), x + p.drop[0] + rnd(-30, 30), y + p.drop[1]); }
  else if (p.tap === 'oven') { f.oven = !f.oven; if (f.oven) SAY.whirr(); else { SAY.ding(); spawn(pick(['🍪', '🧁', '🍕', '🥧']), x + rnd(-30, 20), y - 4); } }
  else if (p.tap === 'fridge') { f.fridge = !f.fridge; snd.tap(); const inF = S.ents.filter(e => e.scene === 'Home' && e.fr && !e.by && Math.abs(e.x - 820) < 50 && e.y < 690); inF.forEach(e => { S.ents.splice(S.ents.indexOf(e), 1); node(e)?.remove(); }); if (f.fridge) [400, 500, 600].forEach((yy, i) => [798, 844].forEach(xx => { const o = item(pick(['🍎', '🧀', '🥛', '🥕', '🍓', '🥚', '🍉', '🥪', '🧃', '🍰']), 'Home', xx, yy + 2); o.fr = 1; S.ents.push(o); drawEnt(o); })); order(); }
  else { p.tap(f); (SAY[p.snd] || snd.tap)(); if (id === 'castle' && f.castle === 3) { snd.win(); fx(x, y - 160, '⭐', 5); } }
  drawProps(); save();
}

/* ---------- the toy box ---------- */
const bag = el('button', { id: 'bag', onclick: () => drawer ? closeDrawer() : openDrawer() }); let drawer = null, tab = 'People', TAB = { People: 0, Food: FOOD, Toys: TOYS, Hats: HATS, Pets: PETS, Things: HOME };
function bagMode(away) { bag.className = away ? 'away' : ''; bag.innerHTML = away ? 'Put away here' : icon('bag') + 'Toy box'; }
function closeDrawer() { drawer?.remove(); drawer = null; }
const mid = () => cam + innerWidth / k / 2 + rnd(-110, 110);
function openDrawer() {
  drawer?.remove(); snd.tap(); const things = el('div', { class: 'things' }), tabs = el('div', { class: 'tabs' }, ...Object.keys(TAB).map(t => el('button', { 'aria-pressed': String(t === tab), onclick: () => { tab = t; openDrawer(); } }, t)), el('button', { class: 'x', onclick: () => { snd.tap(); closeDrawer(); } }, 'Close'));
  if (tab === 'People') { things.append(el('div', {}, el('button', { class: 'p', 'aria-label': 'Make someone new', onclick: () => { closeDrawer(); maker(null); } }, '➕')));
    S.ents.filter(e => e.look).forEach((e, i) => things.append(el('div', {}, el('button', { class: 'p', 'aria-label': 'Bring person ' + (i + 1) + ' here', html: `<svg viewBox="-80 -262 160 270">${person(e.look)}</svg>`, onclick: () => { closeDrawer(); if (e.scene !== S.scene) node(e)?.remove(); falling.delete(e); e.scene = S.scene; held(e).forEach(h => h.scene = S.scene); e.x = mid(); e.y = 300; e.pose = null; e.vy = 0; e.ty = rnd(760, 850); drawEnt(e); order(); falling.add(e); snd.whoosh(); save(); } }), el('button', { class: 'ed', onclick: () => { closeDrawer(); maker(e); } }, 'Change')))); }
  else TAB[tab].forEach(t => things.append(el('button', { 'aria-label': 'Add ' + t, onclick: () => { const o = spawn(t, mid(), 250); if (o) snd.whoosh(); } }, t)));
  drawer = el('div', { id: 'draw' }, tabs, things); document.body.append(drawer);
}
function maker(e) {
  const l = e ? { ...e.look } : { hair: pick(HAIR), hc: pick(HC), fit: pick(FIT), skin: pick(SKIN.slice(0, 5)), oc: pick(OC), face: pick(FACE) }, box = el('div', { class: 'maker' }), pv = document.createElementNS(NS, 'svg'); pv.setAttribute('viewBox', '-90 -268 180 290'); const f = el('div', { class: 'f' }), dr = () => pv.innerHTML = person(l);
  const next = (t, key, arr) => el('button', { class: 'w', onclick: () => { l[key] = arr[(arr.indexOf(l[key]) + 1) % arr.length]; snd.pop(4); dr(); } }, t), sw = (key, arr) => el('div', {}, ...arr.map(c => el('button', { style: 'background:' + c, 'aria-label': key + ' ' + c, onclick: () => { l[key] = c; snd.tap(); dr(); } })));
  f.append(sw('skin', SKIN), el('div', {}, next('Hair ↻', 'hair', HAIR), next('Face ↻', 'face', FACE)), sw('hc', HC), el('div', {}, next('Clothes ↻', 'fit', FIT)), sw('oc', OC)); box.append(pv, f); dr();
  modal({ title: e ? 'New look' : 'Make a person', body: box, buttons: [['Done', () => { if (e) { e.look = l; if (e.scene === S.scene) { drawEnt(e); bounce(e); order(); } } else { if (S.ents.filter(q => q.look).length >= 16) return toast('That’s a full house already!'); const n = { id: nid++, look: l, scene: S.scene, x: mid(), y: 300, vy: 0, ty: 800 }; S.ents.push(n); drawEnt(n); falling.add(n); } snd.sparkle(); save(); }]] });
}
function places() { closeDrawer(); let close; const g = el('div', { class: 'places' }, ...Object.keys(SCENES).map(n => el('button', { 'aria-pressed': String(n === S.scene), html: `<b>${SCENES[n].icon}</b>${n}`, onclick: () => { close(); snd.whoosh(); go(n); } }))); close = modal({ title: 'Where to?', body: g }); }
bagMode(false); document.body.append(bag); bar(iconBtn('map', 'Go somewhere else', places), gap(), iconBtn('restart', 'Tidy up', () => modal({ title: 'Start the world again?', text: 'Everyone and everything goes back to where it began.', buttons: [['Keep my world', null], ['Start again', () => { S = null; try { localStorage.removeItem('games.world.v1'); } catch {} clearTimeout(sv); location.reload(); }, 'quiet']] })));
cam = S.cam[S.scene] ?? 260; S.cam[S.scene] = cam; go(S.scene); if (!store.get('world.hi')) { store.set('world.hi', 1); toast('Drag people and things. Tap to use them. Slide to look around.', 5000); }
loop(dt => {
  for (const e of [...falling]) { e.vy += (sc().low ? 500 : 2400) * dt; e.y += e.vy * dt; if (e.y >= e.ty) { e.y = e.ty; if (e.vy > 260) { e.vy *= -.32; snd.drop(); } else { falling.delete(e); delete e.vy; order(); save(); } } place(e); }
  if (drag?.moved && drag.cx !== undefined) { const m = 56, v = drag.cx < m ? -1 : drag.cx > innerWidth - m ? 1 : 0; if (v) { const c = cam; setCam(cam + v * 620 * dt); drag.e.x += cam - c; place(drag.e); } } else if (!pan && Math.abs(cv) > 10) { setCam(cam + cv * dt); cv *= Math.exp(-dt * 4); }
});
window.__l = { get S() { return S; }, go, setCam: c => setCam(c), useProp, get k() { return k; }, get cam() { return cam; } };
