import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, shuffle, confetti, store, clamp } from '../shared/ui.js';
const T = {
  Animals: ['🦁', 'LION 🦁,TIGER 🐯,MONKEY 🐵,ZEBRA 🦓,RABBIT 🐰,HORSE 🐴,PANDA 🐼,GIRAFFE 🦒,ELEPHANT 🐘,FOX 🦊,BEAR 🐻,FROG 🐸,COW 🐮,DUCK 🦆,OWL 🦉,KOALA 🐨'],
  Space: ['🚀', 'ROCKET 🚀,MOON 🌙,STAR ⭐,PLANET 🪐,EARTH 🌍,ALIEN 👽,COMET ☄️,SUN ☀️,GALAXY 🌌,ROBOT 🤖,ORBIT 🛰️,SATURN 🪐,MARS 🔴,ASTRONAUT 🧑‍🚀,TELESCOPE 🔭'],
  Food: ['🍕', 'PIZZA 🍕,APPLE 🍎,BANANA 🍌,CHEESE 🧀,BREAD 🍞,CAKE 🍰,CARROT 🥕,EGG 🥚,PASTA 🍝,GRAPES 🍇,LEMON 🍋,COOKIE 🍪,PANCAKE 🥞,HONEY 🍯,PEAR 🍐,MELON 🍈'],
  Vehicles: ['🚂', 'CAR 🚗,BUS 🚌,TRAIN 🚂,PLANE ✈️,BOAT ⛵,TRACTOR 🚜,LORRY 🚚,BIKE 🚲,ROCKET 🚀,TAXI 🚕,SCOOTER 🛴,AMBULANCE 🚑,TRAM 🚊,HELICOPTER 🚁,VAN 🚐'],
  Ocean: ['🐙', 'SHARK 🦈,WHALE 🐳,CRAB 🦀,FISH 🐟,OCTOPUS 🐙,DOLPHIN 🐬,SHELL 🐚,WAVE 🌊,TURTLE 🐢,BOAT ⛵,SEAL 🦭,LOBSTER 🦞,ANCHOR ⚓,SQUID 🦑,CORAL 🪸'],
  Sport: ['⚽', 'FOOTBALL ⚽,TENNIS 🎾,RUGBY 🏉,SWIM 🏊,GOLF ⛳,SKI ⛷️,HOCKEY 🏑,CRICKET 🏏,MEDAL 🏅,TROPHY 🏆,BOXING 🥊,SKATE ⛸️,SURF 🏄,ARCHERY 🏹,GOAL 🥅'],
  Garden: ['🌻', 'TREE 🌳,FLOWER 🌸,BEE 🐝,SNAIL 🐌,WORM 🪱,LEAF 🍃,ROSE 🌹,TULIP 🌷,ANT 🐜,LADYBIRD 🐞,SPIDER 🕷️,BIRD 🐦,HEDGEHOG 🦔,BUTTERFLY 🦋,CACTUS 🌵'],
  Weather: ['⛈️', 'SUNNY ☀️,RAIN 🌧️,SNOW ❄️,WIND 💨,STORM ⛈️,CLOUD ☁️,RAINBOW 🌈,THUNDER ⚡,FOG 🌫️,UMBRELLA ☂️,TORNADO 🌪️,ICE 🧊,SNOWMAN ⛄,HOT 🥵,COLD 🥶'],
  Party: ['🎉', 'BALLOON 🎈,CAKE 🎂,PRESENT 🎁,CANDLE 🕯️,MUSIC 🎵,DANCE 💃,CROWN 👑,GAMES 🎲,MAGIC 🪄,CLOWN 🤡,SWEETS 🍬,FRIENDS 👫,PINATA 🪅,TEDDY 🧸,KITE 🪁'],
};
const LV = { Easy: { n: 7, w: 5, max: 6, d: [[1, 0], [0, 1]] }, Medium: { n: 9, w: 8, max: 8, d: [[1, 0], [0, 1], [1, 1]] }, Hard: { n: 12, w: 12, max: 10, d: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1]] } };
const PILL = ['#ffc93c', '#ff9ec4', '#8fd9ff', '#a8e28c', '#ffb27a', '#cbb0ff', '#7fe3cf'];
let lv = store.get('words.lv', 'Easy'), theme = 'Animals', n, cells, words, found, drag = null; if (!LV[lv]) lv = 'Easy';
const grid = el('div', { id: 'grid' }), list = el('ul', { id: 'list' }), mid = el('div', { id: 'mid' }, grid); document.body.append(el('div', { class: 'top' }), mid, list);
const NS = 'http://www.w3.org/2000/svg';
function make(t) {
  theme = t; const L = LV[lv]; n = L.n; const pool = T[t][1].split(',').map(s => s.split(' ')).filter(([w]) => w.length <= L.max && w.length <= n);
  for (let go = 0; ; go++) {
    cells = Array(n * n).fill(''); words = []; const all = shuffle([...pool]).slice(0, L.w).sort((a, b) => b[0].length - a[0].length);
    for (const [w, e] of all) { for (let k = 0; k < 200; k++) { const [dx, dy] = pick(L.d), x = rnd(n) | 0, y = rnd(n) | 0, ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1); if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue; const ix = [...w].map((_, i) => (y + dy * i) * n + x + dx * i); if (!ix.every((c, i) => !cells[c] || cells[c] === w[i])) continue; ix.forEach((c, i) => cells[c] = w[i]); words.push({ w, e, ix }); break; } }
    // Filler skips the letters most likely to spell something rude by accident.
    cells = cells.map(c => c || pick([...'BDEGHLMNOPRTVWYJQZX'])); if (words.length >= Math.min(L.w, all.length) || go > 40) break;
  }
  found = 0; words = shuffle(words); grid.style.gridTemplateColumns = `repeat(${n},1fr)`; grid.replaceChildren(document.createElementNS(NS, 'svg'), ...cells.map(c => el('b', {}, c))); $('svg', grid).setAttribute('viewBox', `0 0 ${n} ${n}`); $('svg', grid).style.cssText = 'inset:2.5%;width:95%;height:95%';
  list.replaceChildren(...words.map((o, i) => (o.li = el('li', { style: `--c:${PILL[i % 7]}` }, el('span', {}, o.e), el('em', {}, o.w))))); fit();
}
function fit() { grid.style.setProperty('--s', Math.min(mid.clientHeight - 20, mid.clientWidth - 12, 640) + 'px'); requestAnimationFrame(() => { grid.style.fontSize = grid.clientWidth / n * .56 + 'px'; }); } addEventListener('resize', fit);
function pill(a, b, c) { const l = document.createElementNS(NS, 'line'); const set = (x, y) => { l.setAttribute('x1', a % n + .5); l.setAttribute('y1', (a / n | 0) + .5); l.setAttribute('x2', x + .501); l.setAttribute('y2', y + .5); }; set(b % n, b / n | 0); l.setAttribute('stroke', c); l.setAttribute('stroke-width', .78); l.setAttribute('stroke-linecap', 'round'); $('svg', grid).append(l); return { l, set }; }
const at = e => { const r = $('svg', grid).getBoundingClientRect(); return [(e.clientX - r.left) / r.width * n - .5, (e.clientY - r.top) / r.height * n - .5]; };
grid.addEventListener('pointerdown', e => { if (drag) return; const [x, y] = at(e).map(v => clamp(Math.round(v), 0, n - 1)); drag = { id: e.pointerId, x, y, ex: x, ey: y, p: pill(y * n + x, y * n + x, PILL[found % 7]) }; grid.setPointerCapture(e.pointerId); snd.tap(); });
grid.addEventListener('pointermove', e => { // snap to the nearest of 8 directions
  if (drag?.id !== e.pointerId) return; const [fx, fy] = at(e), dx = fx - drag.x, dy = fy - drag.y; let len = 0, ux = 0, uy = 0; if (Math.hypot(dx, dy) > .5) { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4; ux = Math.round(Math.cos(a)); uy = Math.round(Math.sin(a)); len = Math.round((dx * ux + dy * uy) / (ux * ux + uy * uy)); while (len > 0 && (drag.x + ux * len < 0 || drag.x + ux * len >= n || drag.y + uy * len < 0 || drag.y + uy * len >= n)) len--; }
  const ex = drag.x + ux * len, ey = drag.y + uy * len; if (ex !== drag.ex || ey !== drag.ey) { drag.ex = ex; drag.ey = ey; drag.p.set(ex, ey); snd.pop(len); }
});
for (const t of ['pointerup', 'pointercancel']) grid.addEventListener(t, e => {
  if (drag?.id !== e.pointerId) return; const a = drag.y * n + drag.x, b = drag.ey * n + drag.ex, d = drag, hit = words.find(o => !o.got && ((o.ix[0] === a && o.ix.at(-1) === b) || (o.ix[0] === b && o.ix.at(-1) === a))); drag = null; if (!hit) { d.p.l.remove(); return; }
  hit.got = 1; found++; d.p.l.setAttribute('stroke', PILL[words.indexOf(hit) % 7]); hit.li.classList.add('got'); snd.coin();
  if (found === words.length) { const c = store.get('words.done', 0) + 1; store.set('words.done', c); setTimeout(() => { snd.win(); confetti(); modal({ title: 'You found them all!', stars: 3, text: c === 1 ? 'That’s your first puzzle done.' : `That’s ${c} puzzles finished.`, buttons: [['Another one', () => make(theme)], ['Change theme', menu, 'alt']] }); }, 500); }
});
function hint() { const o = words.find(o => !o.got); if (!o) return; const b = grid.children[o.ix[0] + 1]; b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); o.li.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 500); snd.sparkle(); }
function menu() { $('.veil')?.remove(); let close; const l = el('div', { class: 'lv' }, ...Object.keys(LV).map(k => el('button', { 'aria-pressed': String(k === lv), onclick: e => { lv = k; store.set('words.lv', k); snd.tap(); [...l.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, k))); const g = el('div', { class: 'themes' }, ...Object.keys(T).map(t => el('button', { html: `<b>${T[t][0]}</b>${t}`, onclick: () => { snd.pop(); close(); make(t); } }))); close = modal({ title: 'Word Search', body: el('div', {}, l, g) }); }
bar(iconBtn('grid', 'Themes and levels', menu), gap(), iconBtn('hint', 'Give me a hint', hint)); make('Animals'); menu();
window.__w = { get words() { return words; }, get n() { return n; } };
