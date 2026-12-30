import { $, el, bar, gap, iconBtn, modal, snd, rnd, pick, clamp, confetti, toast, savePng, noise } from '../shared/ui.js';
const W = 600, HH = 660, L = '#3a2a33';
const HEAD = 'M300 172C420 172 508 250 512 350C516 470 420 548 300 548C180 548 84 470 88 350C92 250 180 172 300 172Z';
const mirror = p => `<g>${p}</g><g transform="matrix(-1 0 0 1 600 0)">${p}</g>`;
const EARS = {
  cat: ['M112 300C96 200 104 120 130 92C170 104 230 150 256 190Z', 'M136 236C128 190 132 150 146 130C172 142 200 166 216 188Z'],
  long: ['M168 226C116 150 110 30 160 18C214 12 240 110 246 196Z', 'M180 200C148 140 144 62 168 52C196 52 212 120 216 186Z'],
  round: ['M96 250C40 210 60 100 140 104C190 108 214 150 216 190Z', 'M112 226C84 196 98 136 144 138C172 142 186 166 186 188Z'],
  floppy: ['M190 190C110 130 34 190 40 320C44 390 92 400 116 350C130 310 160 240 210 214Z', 'M170 206C110 170 64 220 66 312C70 352 88 350 100 324C116 280 140 236 180 218Z'],
};
const mane = c => { let s = ''; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; s += `<circle cx="${300 + Math.cos(a) * 208}" cy="${358 + Math.sin(a) * 194}" r="62" fill="${i % 2 ? c : '#e07f2b'}"/>`; } return s; };
const PETS = {
  Kitten: { ear: 'cat', fur: '#ffb765', in: '#ffd9c9', muz: '#fff2e0', nose: '#ef7f8c', marks: '<path d="M300 172v62M262 178l10 50M338 178l-10 50" stroke="#e58a35" stroke-width="17" stroke-linecap="round" fill="none"/><path d="M92 370h46M96 412h40M508 370h-46M504 412h-40" stroke="#e58a35" stroke-width="14" stroke-linecap="round"/>', whisk: 1 },
  Bunny: { ear: 'long', fur: '#f3ecf7', in: '#ffc0d3', muz: '#ffffff', nose: '#ff8fab', marks: '', whisk: 1, teeth: 1 },
  Panda: { ear: 'round', earFur: '#3b3f52', fur: '#ffffff', in: '#565b73', muz: '#f4f4f8', nose: '#3b3f52', marks: mirror('<ellipse cx="208" cy="342" rx="74" ry="86" transform="rotate(24 208 342)" fill="#3b3f52"/>') },
  Puppy: { ear: 'floppy', earFur: '#9a6640', fur: '#e9c79c', in: '#7f5030', muz: '#fff6e8', nose: '#4a3230', marks: '<ellipse cx="392" cy="318" rx="84" ry="92" fill="#b98253"/>' },
  Lion: { ear: 'round', fur: '#ffcf6b', in: '#f0a04c', muz: '#fff3d6', nose: '#8a4b36', marks: '', back: mane('#c9641f'), whisk: 1 },
  Unicorn: { ear: 'cat', fur: '#fdf5ff', in: '#ffc6e6', muz: '#ffe6f3', nose: '#e79ac4', marks: '', front: '<path d="M300 20l34 156q-34 16-68 0z" fill="#ffd45c" stroke="#d99a0b" stroke-width="5" stroke-linejoin="round"/><path d="m284 100 34-14M276 140l50-18" stroke="#d99a0b" stroke-width="6" stroke-linecap="round"/><path d="M226 184C180 180 130 220 128 290C160 270 176 250 190 262C200 230 232 232 246 214C262 236 300 226 302 176Z" fill="#b18cff"/><path d="M300 176C330 170 372 178 392 210C360 206 344 226 322 222C306 220 300 200 300 176Z" fill="#ff8fc7"/>' },
};
const LID = 'M136 336C146 232 278 232 288 336C262 292 162 292 136 336Z', LIDR = 'M464 336C454 232 322 232 312 336C338 292 438 292 464 336Z';
const LIPS = 'M246 470C262 448 286 446 300 458C314 446 338 448 354 470C336 508 264 508 246 470Z';
const EYES = ['#5a3a22', '#2f7fe0', '#22a565', '#9b5cf0', '#f08a24', '#e0559a'];
const svg = (inner, a = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HH}" ${a}>${inner}</svg>`;
const backArt = p => `${p.back || ''}${mirror(`<path d="${EARS[p.ear][0]}" fill="${p.earFur || p.fur}"/><path d="${EARS[p.ear][1]}" fill="${p.in}"/>`)}<path d="${HEAD}" fill="${p.fur}"/><clipPath id="hc"><path d="${HEAD}"/></clipPath><g clip-path="url(#hc)">${p.marks}<path d="M88 420C130 540 470 540 512 420V560H88Z" fill="#00000010"/></g><ellipse cx="300" cy="448" rx="104" ry="74" fill="${p.muz}"/><path d="${LIPS}" fill="#eab0a6"/>`;
const eye = (cx, col, lash) => `<circle cx="${cx}" cy="342" r="49" fill="#fff" stroke="${L}" stroke-width="6"/><circle cx="${cx}" cy="345" r="36" fill="${col}"/><circle cx="${cx}" cy="345" r="20" fill="#17101a"/><circle cx="${cx - 13}" cy="328" r="12" fill="#fff"/><circle cx="${cx + 14}" cy="360" r="6" fill="#ffffffcc"/>${lash ? [-1, -.5, 0].map((k, i) => { const s = cx < 300 ? 1 : -1, a = (-2.75 + i * .33), x = cx + s * Math.cos(a) * 50, y = 342 + Math.sin(a) * 50; return `<path d="M${x} ${y}q${s * -8} ${-12} ${s * -26 + s * i * 6} ${-20 - i * 6}" stroke="${L}" stroke-width="8" stroke-linecap="round" fill="none"/>`; }).join('') : ''}`;
const frontArt = (p, s) => `${eye(212, s.eye, s.lash)}${eye(388, s.eye, s.lash)}<path d="${LIPS}" fill="none" stroke="#7a3f45" stroke-width="4"/><path d="M250 470Q300 484 350 470" fill="none" stroke="#7a3f45" stroke-width="4.500" stroke-linecap="round"/>${p.teeth ? '<path d="M284 478h32v20q-16 6-32 0zM300 478v22" fill="#fff" stroke="#7a3f45" stroke-width="3"/>' : ''}<path d="M300 456v-22" stroke="${L}" stroke-width="5"/><path d="M270 406Q300 394 330 406Q328 436 300 440Q272 436 270 406Z" fill="${p.nose}"/><ellipse cx="288" cy="411" rx="9" ry="5" fill="#ffffff99"/>${p.whisk ? mirror(`<path d="M182 440L96 424M182 458L90 462M186 476L104 500" stroke="${L}66" stroke-width="4" stroke-linecap="round"/>`) : ''}${p.front || ''}`;

const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">${[0, 1, 2, 3, 4].map(i => `<circle cx="${Math.cos(i * 1.257) * r}" cy="${Math.sin(i * 1.257) * r}" r="${r * .75}" fill="${c}"/>`).join('')}<circle r="${r * .6}" fill="#ffd23f"/></g>`;
const DRESS = {
  bow: ['head', '<g transform="translate(420 190) rotate(22)"><path d="M0 0C-40-52-98-44-92 0C-98 44-40 52 0 0ZM0 0C40-52 98-44 92 0C98 44 40 52 0 0Z" fill="#ff4f86" stroke="#c42a5e" stroke-width="6"/><circle r="21" fill="#ff7ba6" stroke="#c42a5e" stroke-width="6"/></g>'],
  crown: ['head', '<path d="M182 206L160 84L232 138L300 60L368 138L440 84L418 206Q300 172 182 206Z" fill="#ffc93c" stroke="#d1900a" stroke-width="7" stroke-linejoin="round"/><circle cx="300" cy="150" r="17" fill="#ff4f86"/><circle cx="226" cy="168" r="12" fill="#3fb6ff"/><circle cx="374" cy="168" r="12" fill="#3fb6ff"/><g fill="#fff"><circle cx="160" cy="84" r="11"/><circle cx="300" cy="60" r="11"/><circle cx="440" cy="84" r="11"/></g>'],
  party: ['head', '<path d="M300 14L398 196Q300 164 202 196Z" fill="#3fb6ff" stroke="#1e7fc0" stroke-width="6" stroke-linejoin="round"/><g fill="#ffd23f"><circle cx="300" cy="90" r="12"/><circle cx="262" cy="150" r="12"/><circle cx="334" cy="150" r="12"/></g><circle cx="300" cy="18" r="24" fill="#ff4f86"/>'],
  flowers: ['head', flower(150, 222, 21, '#ff8fc7') + flower(206, 184, 23, '#fff') + flower(270, 168, 24, '#b18cff') + flower(334, 168, 24, '#ff7b6b') + flower(396, 184, 23, '#fff') + flower(452, 222, 21, '#ff8fc7')],
  wizard: ['head', '<path d="M318 4Q370 30 356 60L426 194Q300 160 174 194Z" fill="#6a3fc4"/><path d="M116 214Q300 130 484 214Q300 252 116 214Z" fill="#54309f"/><g fill="#ffd23f"><path d="m290 90 7 16 17 1-13 11 4 17-15-9-15 9 4-17-13-11 17-1z"/><circle cx="350" cy="150" r="9"/><circle cx="246" cy="158" r="7"/></g>'],
  shades: ['face', '<path d="M140 316H284Q290 400 212 402Q134 400 140 316ZM316 316H460Q466 400 388 402Q310 400 316 316Z" fill="#26263cdd" stroke="#ff4f86" stroke-width="10"/><path d="M284 334q16-12 32 0" stroke="#ff4f86" stroke-width="10" fill="none"/><path d="M160 336l30 0M336 336l30 0" stroke="#fff9" stroke-width="9" stroke-linecap="round"/>'],
  hearts: ['face', mirror('<path d="M212 412C90 340 150 254 212 304C274 254 334 340 212 412Z" fill="#ff4f8655" stroke="#e0245e" stroke-width="10" stroke-linejoin="round"/>')],
  bowtie: ['neck', '<g transform="translate(300 582)"><path d="M0 0L-92-42V42ZM0 0L92-42V42Z" fill="#2f80ed" stroke="#1b57ab" stroke-width="7" stroke-linejoin="round"/><g fill="#fff"><circle cx="-62" r="8"/><circle cx="62" r="8"/></g><circle r="22" fill="#5ba0ff" stroke="#1b57ab" stroke-width="7"/></g>'],
  pearls: ['neck', [...Array(13)].map((_, i) => { const a = Math.PI * (.12 + i * .0633); return `<circle cx="${300 - Math.cos(a) * 205}" cy="${440 + Math.sin(a) * 162}" r="17" fill="${i === 6 ? '#ff8fc7' : '#fff'}" stroke="#cbb9d6" stroke-width="4"/>`; }).join('')],
  scarf: ['neck', '<path d="M112 520Q300 640 488 520L500 572Q300 684 100 572Z" fill="#22b07d"/><path d="M380 590l60-20 24 88-64 2z" fill="#1a9267"/><path d="M160 566l12 40M230 594l6 42M310 602v44M396 588l-6 40" stroke="#fff" stroke-width="11"/>'],
};
const GEMS = {
  star: c => `<path d="m0-26 8 17 19 2-14 13 4 19L0 16l-17 9 4-19-14-13 19-2z" fill="${c}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`,
  heart: c => `<path d="M0 22C-46-6-20-36 0-14C20-36 46-6 0 22Z" fill="${c}" stroke="#fff" stroke-width="4"/>`,
  gem: c => `<path d="M-24-8-12-22H12L24-8 0 24z" fill="${c}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M-22-8H22M-8-8 0 20 8-8" stroke="#fff9" stroke-width="3" fill="none"/>`,
  flower: c => flower(0, 0, 13, c),
  fly: c => `<path d="M0 0C-30-40-46-6-24 2C-44 14-18 34 0 4C18 34 44 14 24 2C46-6 30-40 0 0Z" fill="${c}" stroke="#fff" stroke-width="4"/><path d="M0-14V18" stroke="${L}" stroke-width="5" stroke-linecap="round"/>`,
};
const SW = {
  shadow: ['#b05cff', '#ff6fb1', '#35b7ff', '#1fc7a4', '#ffb020', '#ff5a5f', '#7a5cff', '#c9a26a'], lips: ['#e0245e', '#ff6fa3', '#b3123f', '#ff7a45', '#a646d9', '#5b2a86', '#2f80ed', '#d9a400'],
  cheeks: ['#ff7fa5', '#ff9b7a', '#ff6fd0', '#ffb3c6', '#e8674f', '#b58cff'], paint: ['#ff3b4e', '#ff8a1f', '#ffd21f', '#2fc25b', '#22a7f0', '#5b4bff', '#ff62c0', '#ffffff', '#26263c', '#8a5a3a'],
  glitter: ['#ffd23f', '#ff8fe0', '#8fe3ff', '#ffffff', 'rainbow'], gems: ['star', 'heart', 'gem', 'flower', 'fly'], eyes: EYES,
};
const TABS = [['wash', '🧽', 'Wash'], ['shadow', '🎨', 'Eyelids'], ['eyes', '👁️', 'Eyes'], ['cheeks', '🌸', 'Cheeks'], ['lips', '💄', 'Lips'], ['paint', '🖌️', 'Paint'], ['glitter', '✨', 'Glitter'], ['gems', '💎', 'Gems'], ['dress', '👑', 'Dress']];
const GC = ['#ff4f86', '#ffc93c', '#3fb6ff', '#b05cff', '#22c08a'];

const stage = el('div', { id: 'stage' }), wrap = el('div', { id: 'wrap' }, stage), mk = (t, id) => { const n = el(t, { id }); if (t === 'canvas') { n.width = W; n.height = HH; } stage.append(n); return n; };
const back = mk('div', 'back'), paint = mk('canvas', 'paint'), front = mk('div', 'front'), mud = mk('canvas', 'mud'), deco = mk('div', 'deco');
const tabs = el('div', { class: 'tabs' }), opts = el('div', { class: 'opts' }); document.body.append(wrap, el('div', { id: 'tools' }, opts, tabs));
const px = paint.getContext('2d'), mx = mud.getContext('2d', { willReadFrequently: true });
const fit = () => stage.classList.toggle('fit', wrap.clientWidth / (wrap.clientHeight - 70) < W / HH); addEventListener('resize', fit); fit();
let pet, name, s, tool = 'wash', col = {}, undo = [], face;
for (const k in SW) col[k] = SW[k][0];
const paths = () => { const p = new Path2D(HEAD), e = new Path2D(EARS[pet.ear][0]); p.addPath(e); p.addPath(e, new DOMMatrix([-1, 0, 0, 1, 600, 0])); face = p; };
const lids = new Path2D(LID + LIDR), lips = new Path2D(LIPS);
function redraw() { front.innerHTML = svg(frontArt(pet, s)); deco.innerHTML = svg(['neck', 'face', 'head'].map(k => s.wear[k] ? DRESS[s.wear[k]][1] : '').join('') + s.gems.map((g, i) => `<g class="st" data-i="${i}" transform="translate(${g.x} ${g.y}) rotate(${g.r}) scale(1.25)">${GEMS[g.k](g.c)}</g>`).join('')); }
function snap() { const c = el('canvas'); c.width = W; c.height = HH; c.getContext('2d').drawImage(paint, 0, 0); undo.push({ c, s: JSON.stringify(s) }); if (undo.length > 15) undo.shift(); }
function choose(n) {
  name = n; pet = PETS[n]; s = { eye: EYES[n === 'Bunny' ? 1 : n === 'Unicorn' ? 3 : 0], lash: false, wear: {}, gems: [] }; undo = []; paths(); back.innerHTML = svg(backArt(pet)); px.clearRect(0, 0, W, HH); redraw();
  mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, W, HH); mx.save(); mx.clip(face);
  for (let i = 0; i < 15; i++) { const x = rnd(110, 490), y = rnd(200, 530), r = rnd(24, 52); mx.fillStyle = pick(['#7a5230', '#8c6239', '#6b4526']); mx.beginPath(); for (let a = 0; a <= 6.3; a += .5) mx.lineTo(x + Math.cos(a) * r * rnd(.75, 1.15), y + Math.sin(a) * r * rnd(.7, 1.1)); mx.fill(); for (let k = 0; k < 4; k++) { mx.beginPath(); mx.arc(x + rnd(-r, r) * 1.500, y + rnd(-r, r) * 1.500, rnd(4, 9), 0, 7); mx.fill(); } } mx.restore();
  mudMax = mudLeft(); setTool('wash');
}
let mudMax = 1; const mudLeft = () => { const d = mx.getImageData(0, 0, W, HH).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 41) if (d[i] > 40) n++; return n; };
function setTool(t) { tool = t; [...tabs.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t))); options(); }
function options() {
  opts.replaceChildren(); if (tool === 'wash') return opts.append(el('p', {}, mudMax ? 'Rub the mud off with the sponge!' : 'Squeaky clean!'));
  if (tool === 'dress') return Object.keys(DRESS).forEach(k => { const [slot, art] = DRESS[k], b = el('button', { class: 'thing', 'aria-label': k, 'aria-pressed': String(s.wear[slot] === k), html: `<svg viewBox="${slot === 'neck' ? '90 440 420 230' : slot === 'face' ? '110 230 380 210' : '100 -10 420 270'}">${art}</svg>`, onclick: () => { snap(); s.wear[slot] = s.wear[slot] === k ? null : k; snd.pop(3); redraw(); options(); } }); opts.append(b); });
  if (tool === 'gems') return SW.gems.forEach(k => opts.append(el('button', { class: 'thing', 'aria-label': k, 'aria-pressed': String(col.gems === k), html: `<svg viewBox="-32 -32 64 64">${GEMS[k](GC[SW.gems.indexOf(k)])}</svg>`, onclick: () => { col.gems = k; snd.tap(); options(); } })));
  SW[tool].forEach(c => opts.append(el('button', { style: `background:${c === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : c}`, 'aria-label': 'Colour ' + c, 'aria-pressed': String((tool === 'eyes' ? s.eye : col[tool]) === c), onclick: () => { col[tool] = c; snd.tap(); if (tool === 'eyes') { snap(); s.eye = c; redraw(); snd.sparkle(); } options(); } })));
  if (tool === 'eyes') opts.append(el('button', { class: 'thing', 'aria-label': 'Eyelashes', 'aria-pressed': String(s.lash), html: `<svg viewBox="120 250 190 150">${eye(212, s.eye, true)}</svg>`, onclick: () => { snap(); s.lash = !s.lash; redraw(); options(); snd.sparkle(); } }));
}
TABS.forEach(([t, e, l]) => tabs.append(el('button', { 'data-t': t, html: `<b>${e}</b>${l}`, onclick: () => { snd.tap(); setTool(t); } })));

let on = null, last, grab, n = 0;
const at = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * HH]; };
function dab(a, b) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), st = Math.max(1, Math.ceil(d / 9));
  if (tool === 'wash') { mx.globalCompositeOperation = 'destination-out'; mx.lineWidth = 76; mx.lineCap = 'round'; mx.beginPath(); mx.moveTo(...a); mx.lineTo(b[0] + .1, b[1]); mx.stroke(); if (++n % 2 === 0 && stage.childElementCount < 50) { const z = rnd(16, 46), q = el('i', { class: 'bub', style: `width:${z}px;height:${z}px;left:${b[0] / W * 100 + rnd(-6, 6)}%;top:${b[1] / HH * 100 + rnd(-6, 3)}%` }); stage.append(q); setTimeout(() => q.remove(), 1000); } if (n % 6 === 0) noise(.12, { f: rnd(1500, 3000), vol: .06 }); if (n % 12 === 0) checkMud(); return; }
  px.save(); px.clip(tool === 'shadow' ? lids : tool === 'lips' ? lips : face); px.lineCap = 'round'; const c = col[tool];
  if (tool === 'paint' || tool === 'lips') { px.strokeStyle = c; px.lineWidth = tool === 'lips' ? 30 : 24; px.globalAlpha = tool === 'lips' ? .75 : 1; px.beginPath(); px.moveTo(...a); px.lineTo(b[0] + .1, b[1]); px.stroke(); }
  else if (tool === 'glitter') for (let i = 0; i < 7; i++) { const r = rnd(1.5, 5), x = b[0] + rnd(-34, 34), y = b[1] + rnd(-34, 34); px.fillStyle = c === 'rainbow' ? `hsl(${rnd(360)} 95% 65%)` : pick([c, c, '#fff']); px.beginPath(); px.moveTo(x, y - r * 1.8); px.lineTo(x + r * .6, y); px.lineTo(x, y + r * 1.8); px.lineTo(x - r * .6, y); px.fill(); px.fillRect(x - r * 1.200, y - .7, r * 2.4, 1.4); }
  else for (let i = 0; i < st; i++) { const x = a[0] + (b[0] - a[0]) * i / st, y = a[1] + (b[1] - a[1]) * i / st, R = tool === 'cheeks' ? 48 : 34, g = px.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, c + (tool === 'cheeks' ? '26' : '48')); g.addColorStop(1, c + '00'); px.fillStyle = g; px.fillRect(x - R, y - R, R * 2, R * 2); }
  px.restore(); if (++n % 9 === 0) tool === 'glitter' ? snd.sparkle() : noise(.07, { f: 3500, vol: .03 });
}
function checkMud() { if (mudMax && mudLeft() < mudMax * .08) { mx.clearRect(0, 0, W, HH); mudMax = 0; snd.win(); confetti(50); toast('Squeaky clean! Now for the makeup.'); if (tool === 'wash') { on = null; setTool('shadow'); } } }
stage.addEventListener('pointerdown', e => {
  if (on !== null) return; on = e.pointerId; stage.setPointerCapture(on); const p = last = at(e);
  if (tool === 'gems') { snap(); const h = e.target.closest?.('.st'); if (h) grab = s.gems[+h.dataset.i]; else { grab = { k: col.gems, x: p[0], y: p[1], r: rnd(-20, 20), c: pick(GC) }; s.gems.push(grab); snd.pop(4); redraw(); } return; }
  if (tool === 'dress' || tool === 'eyes') { on = null; return; } if (tool !== 'wash') { if (mudMax && tool) { on = null; snd.no(); toast('Wash the mud off first!'); return setTool('wash'); } snap(); } n = 0; dab(p, p);
});
stage.addEventListener('pointermove', e => { if (e.pointerId !== on) return; const p = at(e); if (grab) { grab.x = clamp(p[0], 20, 580); grab.y = clamp(p[1], 20, 640); redraw(); } else dab(last, p); last = p; });
for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => { if (e.pointerId === on) { on = null; grab = null; if (tool === 'wash') checkMud(); } });
async function photo() {
  if (mudMax) { snd.no(); return toast('Wash the mud off first!'); }
  const c = el('canvas', { class: 'photo' }); c.width = 720; c.height = 780; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 720, 780); x.fillStyle = pick(['#ffd3df', '#cdeffd', '#fff0b8', '#dcd2ff']); x.fillRect(24, 24, 672, 732); x.fillStyle = '#ffffff88'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(rnd(40, 680), rnd(40, 740), rnd(3, 12), 0, 7); x.fill(); }
  const lay = async h => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(h.replace('<svg ', `<svg width="${W}" height="${HH}" `)); await im.decode(); x.drawImage(im, 60, 70, W, HH); };
  await lay(svg(backArt(pet))); x.drawImage(paint, 60, 70); await lay(svg(frontArt(pet, s))); await lay(deco.innerHTML);
  noise(.08, { f: 4000, vol: .4 }); snd.win(); confetti(); modal({ title: `${name} looks fabulous!`, body: c, buttons: [['Save the picture', () => savePng(c, name.toLowerCase() + '-makeover.png')], ['Next customer', pets, 'alt'], ['Keep going', null, 'quiet']] });
}
function pets() { const g = el('div', { class: 'pets' }); let close; Object.entries(PETS).forEach(([n, p]) => g.append(el('button', { html: svg(backArt(p).replaceAll('hc', 'h' + n) + frontArt(p, { eye: EYES[0] })) + n, onclick: () => { snd.pop(); close(); choose(n); } }))); close = modal({ title: 'Who’s next?', body: g }); }
bar(iconBtn('grid', 'Choose an animal', pets), gap(), iconBtn('undo', 'Undo', () => { const u = undo.pop(); if (!u) return; px.clearRect(0, 0, W, HH); px.drawImage(u.c, 0, 0); s = JSON.parse(u.s); redraw(); options(); }), iconBtn('camera', 'Take a photo', photo));
choose('Kitten'); pets();
