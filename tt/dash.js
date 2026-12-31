// The gearbox, and the dial that shows it: revs, gear, speed, fuel and tyres.
import { el, clamp, lerp } from '../shared/ui.js';
/* max: last number on the dial, red: where the red bit starts (thousands of revs a minute), g: top speed of each gear as a share of the bike's top speed */
const SIX = [.36, .52, .67, .8, .91, 1.04];
export const ENG = {
  Superbike: { max: 15, red: 14, g: SIX }, Supersport: { max: 16, red: 15, g: SIX }, Classic: { max: 9, red: 8, g: [.42, .62, .82, 1.04], old: 1 },
  Electric: { max: 12, red: 11, g: [1.05], ev: 1 }, Sidecar: { max: 16, red: 14.5, g: SIX },
};
/* rev is 0 to 1, where 1 is the red line. The gearbox changes itself. */
export class Engine {
  constructor(k) { this.k = ENG[k]; this.gear = 1; this.rev = 0; this.cut = 0; this.t = 0; this.shifts = 0; }
  step(dt, v, top, thr, fly) {
    const g = this.k.g, f = v / top, idle = this.k.ev ? 0 : .13; this.t += dt; this.cut = Math.max(0, this.cut - dt); let want;
    if (v < 1.5) { // standing still: free to rev it up
      this.gear = 1; want = thr ? .82 + Math.sin(this.t * 26) * .07 : idle + (this.k.ev ? 0 : Math.sin(this.t * 9) * .012); this.still = true;
    } else {
      this.still = false; let r = f / g[this.gear - 1];
      if (r > .97 && thr && this.gear < g.length && !fly) { this.gear++; this.cut = .12; this.shifts++; r = f / g[this.gear - 1]; }
      else while (this.gear > 1 && f / g[this.gear - 2] < (thr ? .78 : .9)) { this.gear--; this.cut = -.12; r = f / g[this.gear - 1]; }
      want = Math.max(r, idle, thr && this.gear === 1 && !this.k.ev ? .5 : 0) + (fly && thr ? .12 : 0);
    }
    this.rev = lerp(this.rev, clamp(want, 0, 1.03), 1 - Math.exp(-dt * (this.still ? 7 : 20))); return this;
  }
}
const A0 = -125, SW = 250, D = Math.PI / 180, at = (a, r) => `${(100 + Math.sin(a * D) * r).toFixed(1)} ${(100 - Math.cos(a * D) * r).toFixed(1)}`, arc = (a, b, r) => `M${at(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(b, r)}`;
const PUMP = '<path d="M3 15V3.500A1.500 1.500 0 0 1 4.500 2h5A1.500 1.500 0 0 1 11 3.500V15M2 15h10M5 5h4v3H5zM11 7h1.500v5a1.200 1.200 0 0 0 2.500 0V6l-2-2"/>', BOLT = '<path d="M9.500 1 3.500 9H8l-1.500 6L13 7H8.500z"/>', TYRE = '<circle cx="8" cy="8" r="6.500"/><circle cx="8" cy="8" r="2.500"/>';
export function dial() {
  const box = el('div', { id: 'dial', role: 'img', 'aria-label': 'Rev counter' }); let k, n = {}, len = 1, last = {}, max = 1;
  const set = (key, a, v) => { const id = key + a; if (last[id] !== v) { last[id] = v; a ? n[key].setAttribute(a, v) : n[key].textContent = v; } };
  return {
    box,
    use(bike) {
      k = ENG[bike]; last = {}; max = k.max; const old = k.old, face = old ? '#fbf3dc' : '#1a2136', ink = old ? '#26304a' : '#ffffff', st = max > 10 ? 2 : 1, an = q => A0 + q / max * SW; let ticks = '';
      for (let q = 0; q <= max; q += .5) { const big = q % st === 0, a = an(q); if (q % 1 && max > 10) continue; ticks += `<path d="M${at(a, 85)}L${at(a, big ? 73 : 79)}" stroke="${q >= k.red ? '#ff4b3e' : ink}" stroke-width="${big ? 3.5 : 2}"/>`; if (big) ticks += `<text x="${at(a, 62).split(' ')[0]}" y="${+at(a, 62).split(' ')[1] + 5}" font-size="15" fill="${q >= k.red ? '#ff4b3e' : ink}">${q}</text>`; }
      const side = (x, id, ic) => `<rect x="${x}" y="46" width="17" height="84" rx="7" fill="#1a2136" stroke="#fffaf0" stroke-width="3"/><g clip-path="url(#c${id})"><rect data-n="${id}" x="${x}" y="46" width="17" height="84" fill="#35c26f"/></g><clipPath id="c${id}"><rect x="${x + 3}" y="49" width="11" height="78" rx="4"/></clipPath><g data-n="${id}i" transform="translate(${x - 1.500} 136) scale(1.250)" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round" class="ic">${ic}</g>`;
      box.innerHTML = `<svg viewBox="-32 -4 264 196" text-anchor="middle"><circle cx="100" cy="100" r="92" fill="${face}" fill-opacity="${old ? .95 : .86}" stroke="#fffaf0" stroke-width="5" data-n="ring"/>
        <path d="${arc(an(k.red), an(max), 81)}" fill="none" stroke="#ff4b3e" stroke-width="8"/><path data-n="run" d="${arc(A0, A0 + SW, 90)}" fill="none" stroke="${k.ev ? '#8dff7a' : '#ffb02e'}" stroke-width="5"/>${ticks}
        ${Array.from({ length: 7 }, (_, i) => `<circle data-n="l${i}" cx="${70 + i * 10}" cy="${73.500 - Math.sin((i + .5) / 7 * Math.PI) * 5}" r="3.800" fill="#3a4258"/>`).join('')}
        <g data-n="nd"><path d="M96.500 58 100 14 103.500 58z" fill="#ff5a3c" stroke="${old ? '#8c2418' : '#fff'}" stroke-width="1.500" stroke-linejoin="round"/></g>
        <text data-n="v" x="100" y="116" font-size="47" fill="${ink}">0</text><text x="100" y="131" font-size="13" fill="${ink}">mph</text>
        <rect x="83" y="139" width="34" height="38" rx="9" fill="${k.ev ? '#1d7a45' : '#ffcf2a'}"/><text data-n="g" x="100" y="169" font-size="31" fill="${k.ev ? '#fff' : '#26304a'}">N</text><text x="62" y="164" font-size="10.500" fill="${ink}">×1000</text><text x="137" y="164" font-size="10.500" fill="${ink}">rpm</text>
        ${side(-28, 'fu', k.ev ? BOLT : PUMP)}${side(211, 'ty', TYRE)}</svg>`;
      n = {}; for (const e of box.querySelectorAll('[data-n]')) n[e.dataset.n] = e; len = n.run.getTotalLength();
    },
    /* every frame: just the needle. slow: the numbers too */
    draw(e, v, slow, fuel, tread, low) {
      if (!k) return; const q = clamp(e.rev * k.red / max, 0, 1), f = +(q * SW).toFixed(1); set('nd', 'transform', `rotate(${(A0 + f).toFixed(1)} 100 100)`); set('run', 'stroke-dasharray', `${(q * len).toFixed(1)} 999`); n.run.style.visibility = q < .01 ? 'hidden' : '';
      const lit = e.rev > .985 ? 7 : clamp(Math.floor((e.rev - .72) / .035), 0, 7), hot = e.rev > .955 && !e.still; for (let i = 0; i < 7; i++) set('l' + i, 'fill', i < lit ? i < 3 ? '#35d07a' : i < 5 ? '#ffd23f' : '#ff4b3e' : '#3a4258'); set('ring', 'stroke', hot ? '#ff4b3e' : '#fffaf0');
      if (!slow) return; set('v', '', String(Math.round(v * 2.237))); set('g', '', e.still ? 'N' : k.ev ? 'D' : String(e.gear));
      for (const [id, x, bad] of [['fu', fuel, low], ['ty', tread, tread < .3]]) { set(id, 'y', (46 + 84 * (1 - clamp(x, 0, 1) * .93 - .035)).toFixed(1)); set(id, 'fill', bad ? '#ff4b3e' : x < .5 ? '#ffc93c' : '#35c26f'); set(id + 'i', 'stroke', bad ? '#ff6b5e' : '#fff'); }
    },
  };
}
/* ---------- the pit stop panel: hold to fill, pick tyres, then go ---------- */
const RING = c => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13.500" fill="#8b93a5" stroke="#20242f" stroke-width="10"/><circle cx="20" cy="20" r="14.500" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="20" r="3" fill="#20242f"/></svg>`;
export function stopPanel({ bands, fuel, tyre, tap, go }) {
  /* pointerdown, not click, so one thumb can hold the fuel while the other taps the tyres */
  const press = (b, f) => { b.onpointerdown = e => { e.preventDefault(); f(); }; b.onclick = e => { if (!e.detail) f(); }; return b; };
  const lvl = el('i'), mark = el('u'), fb = el('button', { class: 'hold' }, 'Hold to fill'), ft = el('b', {}, 'Fuel'), tread = el('i'), tt = el('b', {}, 'Tyres'), row = el('div', { class: 'ty' }, ...Object.entries(bands).map(([k, c]) => press(el('button', { html: `${RING(c)}<span>${k}</span>` }), () => tyre(k)))), prog = el('i'), tb = press(el('button', { class: 'tapb', hidden: true }, prog, el('span', {}, 'Tap fast!')), tap), gb = press(el('button', { class: 'gob' }, 'GO!'), go);
  const fc = el('div', { class: 'pc' }, ft, el('div', { class: 'tank' }, lvl, mark), fb), tc = el('div', { class: 'pc' }, tt, el('div', { class: 'tank' }, tread), row, tb), box = el('div', { id: 'stop', hidden: true }, fc, tc, gb), clockEl = el('div', { id: 'ptime', hidden: true });
  fb.onpointerdown = e => { e.preventDefault(); fb.setPointerCapture(e.pointerId); fuel(true); }; fb.onpointerup = fb.onpointercancel = () => fuel(false); fb.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fuel(true); } }; fb.onkeyup = fb.onblur = () => fuel(false);
  return {
    box, clock: clockEl, nudge() { fc.animate([0, -9, 9, -7, 7, 0].map(x => ({ transform: `translateX(${x}px)` })), 380); },
    draw(q, S, ev) {
      ft.textContent = ev ? 'Battery' : 'Fuel'; lvl.style.width = S.fuel * 100 + '%'; const ok = S.fuel >= q.need; lvl.style.background = ok ? '#35c26f' : '#ff8a1f'; mark.style.left = q.need * 100 + '%'; const full = S.fuel >= 1; fb.textContent = full ? 'Full!' : q.pour ? ev ? 'Charging…' : 'Filling…' : ok ? 'Top it up' : ev ? 'Hold to charge' : 'Hold to fill'; fb.disabled = full; fb.classList.toggle('on', !!q.pour); fb.classList.toggle('ask', !ok && !q.pour);
      const busy = q.p > 0 && q.p < 1, fit = 1 - Math.min(1, S.wear); tread.style.width = Math.max(4, fit * 100) + '%'; tread.style.background = fit < .3 ? '#ff4b3e' : fit < .55 ? '#ffc93c' : '#35c26f'; row.hidden = q.p > 0; tb.hidden = !(q.p > 0); tb.disabled = !busy; prog.style.width = q.p * 100 + '%'; tb.lastChild.textContent = busy ? 'Tap fast!' : 'New tyres on!'; [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(bands)[i] === S.ty)));
      gb.disabled = busy; gb.textContent = busy ? 'Wait…' : 'GO!'; gb.classList.toggle('ask', ok && !busy && !q.pour); clockEl.textContent = q.T.toFixed(1);
    },
  };
}
