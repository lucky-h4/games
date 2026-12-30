// Optional tilt steering. tilt.x: -1..1, right side down is +. tilt.y: -1..1, far edge raised is +. Both are 0 when off.
import { el, store, toast, snd, clamp } from './ui.js';
export const tilt = { on: false, x: 0, y: 0 };
export const canTilt = 'DeviceOrientationEvent' in window && navigator.maxTouchPoints > 0;
const D = Math.PI / 180, FULL = 26 * D, DEAD = 2 * D, want = g => canTilt && store.get('tilt.' + g, false), soft = a => Math.sign(a) * clamp((Math.abs(a) - DEAD) / (FULL - DEAD), 0, 1);
let level = null, seen = false, lock = null, game = '';
function read(e) {
  if (e.beta === null || e.gamma === null) return; seen = true;
  // Which way is down, first as the device sees it, then turned to match how the screen is being held.
  const b = e.beta * D, g = e.gamma * D, dx = Math.cos(b) * Math.sin(g), dy = -Math.sin(b), dz = -Math.cos(b) * Math.cos(g), a = (screen.orientation?.angle ?? window.orientation ?? 0) * D;
  const sx = dx * Math.cos(a) - dy * Math.sin(a), sy = dx * Math.sin(a) + dy * Math.cos(a), pitch = Math.atan2(-sy, -dz); if (level === null) level = pitch;
  tilt.x = soft(Math.asin(clamp(sx, -1, 1))); tilt.y = soft(Math.atan2(Math.sin(pitch - level), Math.cos(pitch - level)));
}
export const setLevel = () => { level = null; }; // however it is being held right now becomes "flat"
async function awake() { try { if (tilt.on && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } } // nobody is touching the screen, so stop it going to sleep
document.addEventListener('visibilitychange', awake); addEventListener('orientationchange', setLevel);
function stop() { removeEventListener('deviceorientation', read); Object.assign(tilt, { on: false, x: 0, y: 0 }); document.body.classList.remove('tilting'); lock?.release().catch(() => {}); lock = null; screen.orientation?.unlock?.(); }
/* call from the tap that starts a game: iPads only allow the permission question straight after a tap */
export async function startTilt(g = game) {
  game = g; if (!want(g)) return stop(); setLevel(); if (tilt.on) return;
  const fail = m => { stop(); toast(m, 3500); };
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return fail('Tilting isn’t allowed yet, so use the touch controls'); } catch { return fail('Tilting didn’t start, so use the touch controls'); }
  seen = false; tilt.on = true; document.body.classList.add('tilting'); addEventListener('deviceorientation', read); awake(); screen.orientation?.lock?.(screen.orientation.type).catch(() => {});
  setTimeout(() => { if (tilt.on && !seen) fail('This device can’t feel tilting, so use the touch controls'); }, 1500);
}
/* a pair of buttons for a start menu, or nothing on devices without tilt */
export function tiltChoice(g, touch, tip) {
  if (!canTilt) return null; const row = el('div', { class: 'tiltrow' }), draw = () => row.replaceChildren(...[[false, touch], [true, 'Tilt the tablet']].map(([v, l]) => el('button', { 'aria-pressed': String(want(g) === v), onclick: () => { store.set('tilt.' + g, v); snd.tap(); if (v) toast(tip, 3500); draw(); } }, l))); draw(); return row;
}
