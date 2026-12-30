import { $, el, bar, gap, iconBtn, modal, snd, shuffle, confetti, store, toast, noise } from '../shared/ui.js';
const C = ['#ff4b5c', '#3a8dff', '#ffd02e', '#35c46a', '#b45cff', '#ff8a2a', '#3fe0e0', '#ff8ed0', '#a5673a', '#d8dcea'], CAP = 4;
let level = store.get('sort.level', 1), tubes, first, undo, sel = -1, busy = false, extra;
const rack = el('div', { id: 'rack' }), chip = el('div', { class: 'chip' }), more = el('button', { class: 'btn alt', id: 'more', onclick: addTube }, 'Extra tube');
const top = t => t[t.length - 1], done = t => t.length === CAP && t.every(c => c === t[0]), run = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === top(t)) n++; return n; };
const can = (a, b) => a !== b && a.length && b.length < CAP && (!b.length || top(a) === top(b));
function solvable(start) { // quick depth-first check so no level is ever impossible
  const seen = new Set(), st = [start]; let n = 0; while (st.length && n++ < 6000) { const s = st.pop(), k = s.map(t => t.join('')).sort().join('|'); if (seen.has(k)) continue; seen.add(k); if (s.every(t => !t.length || done(t))) return true; for (let i = 0; i < s.length; i++) { if (done(s[i])) continue; for (let j = 0; j < s.length; j++) if (can(s[i], s[j]) && !(run(s[i]) === s[i].length && !s[j].length)) { const c = s.map(t => [...t]), m = Math.min(run(c[i]), CAP - c[j].length); for (let q = 0; q < m; q++) c[j].push(c[i].pop()); st.push(c); } } } return false;
}
function load() {
  const cols = Math.min(10, level < 3 ? 2 + level - 1 : level < 6 ? 4 : level < 10 ? 5 : level < 16 ? 6 : level < 24 ? 7 : level < 34 ? 8 : level < 46 ? 9 : 10), empty = 2; let t = 0;
  do { const all = shuffle(Array.from({ length: cols * CAP }, (_, i) => i / CAP | 0)); tubes = Array.from({ length: cols }, (_, i) => all.slice(i * CAP, i * CAP + CAP)); for (let i = 0; i < empty; i++) tubes.push([]); } while ((tubes.some(done) || !solvable(tubes)) && t++ < 200);
  first = JSON.stringify(tubes); reset();
}
function reset() { tubes = JSON.parse(first); undo = []; sel = -1; extra = false; more.hidden = level < 4; busy = false; chip.textContent = 'Level ' + level; layout(); draw(); }
function layout() { const n = tubes.length, W = innerWidth, H = innerHeight - 190; let best = [0, 1]; for (let rows = 1; rows <= 3; rows++) { const per = Math.ceil(n / rows), w = Math.min(74, (W - 24) / (per * 1.42), H / (rows * 4.4)); if (w > best[0]) best = [w, per]; } rack.style.setProperty('--w', Math.floor(best[0]) + 'px'); rack.style.setProperty('--n', best[1]); rack.style.setProperty('--g', Math.floor(best[0] * .6) + 'px'); } addEventListener('resize', () => tubes && layout());
function draw() { rack.replaceChildren(...tubes.map((t, i) => el('button', { class: `tube ${i === sel ? 'up' : ''} ${done(t) ? 'done' : ''}`, 'aria-label': `Tube ${i + 1}, ${t.length} of 4 full`, onpointerdown: () => tap(i), onclick: e => { if (e.detail === 0) tap(i); } }, el('span', { class: 'g' }, ...t.map(c => el('i', { style: 'background:' + C[c] })))))); }
function tap(i) {
  if (busy) return; if (sel < 0) { if (!tubes[i].length || done(tubes[i])) return; sel = i; snd.pop(2); return rack.children[i].classList.add('up'); }
  const from = sel; sel = -1; rack.children[from].classList.remove('up'); if (from === i) return snd.drop(); if (!can(tubes[from], tubes[i])) { snd.no(); rack.children[i].classList.remove('no'); void rack.children[i].offsetWidth; rack.children[i].classList.add('no'); if (tubes[i].length === CAP) return; return; }
  pour(from, i);
}
function pour(a, b) {
  busy = true; undo.push(JSON.stringify(tubes)); const A = tubes[a], B = tubes[b], n = Math.min(run(A), CAP - B.length), c = top(A), ea = rack.children[a], eb = rack.children[b], ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect(), dir = ra.left <= rb.left && rb.left > 60 ? 1 : -1; const right = dir > 0 || rb.right > innerWidth - 60, s = right ? 1 : -1;
  ea.classList.add('pour'); ea.style.transform = `translate(${rb.left - ra.left - s * ra.width * 1.950}px,${rb.top - ra.top - ra.height * .52}px) rotate(${s * 68}deg)`;
  setTimeout(() => { noise(.35, { f: 500, to: 1300, vol: .18 }); const ga = ea.firstChild, gb = eb.firstChild; for (let k = 0; k < n; k++) { A.pop(); B.push(c); const q = el('i', { style: `background:${C[c]};height:0` }); gb.append(q); ga.children[ga.children.length - 1 - k].style.height = 0; } void gb.offsetWidth; for (let k = 0; k < n; k++) gb.children[gb.children.length - 1 - k].style.height = '23%'; }, 300);
  setTimeout(() => { ea.style.transform = ''; }, 650);
  setTimeout(() => { busy = false; draw(); if (done(B)) { snd.coin(); snd.sparkle(); navigator.vibrate?.(30); } if (tubes.every(t => !t.length || done(t))) win(); else if (!tubes.some((x, i) => !done(x) && tubes.some((y, j) => i !== j && can(x, y)))) toast('Stuck? Try undo' + (more.hidden ? '' : ' or an extra tube'), 2600); }, 900);
}
function win() { busy = true; level++; store.set('sort.level', level); setTimeout(() => { snd.win(); confetti(); modal({ title: 'All sorted!', stars: 3, text: `On to level ${level}.`, buttons: [['Next level', load]] }); }, 350); }
function addTube() { if (busy) return; snd.pop(5); undo = []; tubes.push([]); more.hidden = true; layout(); draw(); }
document.body.append(rack, more); bar(chip, gap(), iconBtn('undo', 'Undo', () => { if (busy || !undo.length) return; tubes = JSON.parse(undo.pop()); sel = -1; draw(); }), iconBtn('restart', 'Start this level again', reset));
load(); if (level === 1) toast('Tap a tube, then tap where to pour it', 4500);
window.__o = { get tubes() { return tubes; }, set level(v) { level = v; load(); }, can, done, run, solvable };
