// Turns the SVG drawings into pictures once, then the game just stamps those down every frame. That keeps it quick on a tablet.
import { GLOW } from './draw.js';
const NS = 'http://www.w3.org/2000/svg', cache = new Map(), waiting = new Set(), ready = []; let font = '', tick = 0, used = 0, flying = 0; const LIMIT = 46e6;
const host = document.createElementNS(NS, 'svg'); host.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden'); host.setAttribute('aria-hidden', 'true');
// pictures can't see the page's font, so it travels inside any drawing that has words on it
export const fonts = fetch('../shared/grandstander.woff2').then(r => r.arrayBuffer()).then(b => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); font = `<style>@font-face{font-family:Grandstander;font-weight:100 900;src:url(data:font/woff2;base64,${btoa(s)}) format("woff2")}</style>`; }).catch(() => { });
export function sprite(key, make, box) {
  let s = cache.get(key); if (!s) { s = { key, svg: make(), b: box, z: 0, c: null, m: null }; if (!box) { if (!host.isConnected) document.body.append(host); host.innerHTML = `<g>${s.svg}</g>`; const b = s.svg ? host.firstChild.getBBox() : { x: 0, y: 0, width: 0, height: 0 }; s.b = [b.x - 6, b.y - 6, b.width + 12, b.height + 12]; host.innerHTML = ''; } cache.set(key, s); } s.t = tick; return s;
}
const STEP = [.35, .5, .72, 1, 1.4, 1.9, 2.6];
export function want(s, z, still) { // ask for a picture sharp enough to be shown at scale z
  if (s.b[2] < 14 && s.b[3] < 14 && !s.svg) return; const q = STEP.find(v => v >= z * .84) || 2.6, big = Math.max(s.b[2], s.b[3]), g = Math.min(q, 3800 / big); if (s.z >= g * .99 || s.busy >= g || s.z && !still) return; s.busy = g; waiting.add(s);
}
function start(s) {
  const z = s.busy, [x, y, w, h] = s.b, W = Math.max(1, Math.ceil(w * z)), H = Math.max(1, Math.ceil(h * z)), svg = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="${x} ${y} ${w} ${h}">${/#gl-/.test(s.svg) ? GLOW : ''}${/<text/.test(s.svg) ? font : ''}${s.svg}</svg>`, u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image(); flying++;
  im.onload = () => ready.push([s, im, u, W, H, z]); im.onerror = () => { flying--; URL.revokeObjectURL(u); s.busy = 0; s.z = 9; console.warn('drawing failed', s.key); }; im.src = u;
}
export function pump(ms) {
  tick++; const t0 = performance.now(); while (ready.length && performance.now() - t0 < ms) { const [s, im, u, W, H, z] = ready.shift(), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H); URL.revokeObjectURL(u); flying--; if (s.c) used -= s.c.width * s.c.height; used += W * H; s.c = c; s.z = z; s.busy = 0; s.m = null; }
  for (const s of waiting) { if (flying > 7) break; waiting.delete(s); start(s); }
  if (used > LIMIT && tick % 30 === 0) { const old = [...cache.values()].filter(s => s.c && !s.busy && s.t < tick - 90).sort((a, b) => a.t - b.t); for (const s of old) { if (used < LIMIT * .8) break; used -= s.c.width * s.c.height; s.c.width = 0; cache.delete(s.key); } }
}
export const pending = () => waiting.size + flying;
export function solid(s, x, y) { // is there anything drawn at this point?
  if (!s.c) return false; const [bx, by, w, h] = s.b, u = (x - bx) / w, v = (y - by) / h; if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
  if (!s.m) { const k = 72 / Math.max(w, h), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s.c, 0, 0, W, H); s.m = { W, H, d: g.getImageData(0, 0, W, H).data }; }
  return s.m.d[((v * s.m.H | 0) * s.m.W + (u * s.m.W | 0)) * 4 + 3] > 90;
}
export const stats = () => ({ n: cache.size, mp: (used / 1e6).toFixed(1), wait: pending() });
