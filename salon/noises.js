// Soft, close-up sounds for the tools: one looping hiss that each tool shapes in its own way, plus little one-offs.
import { audio, tone, noise, rnd } from '../shared/ui.js';
const KIND = { shower: [2600, .5, .3, 0], dryer: [700, .7, .34, 0], spray: [5200, .8, .2, 0], scrub: [1500, 1.2, .3, 9], towel: [900, .9, .3, 7], brush: [3300, 1.4, .22, 11], wipe: [1900, 2.2, .3, 6], teeth: [4200, 2, .22, 16], soft: [2600, 1.2, .1, 5], clip: [420, 3.5, .5, 52] };
let src, bp, vol, lfo, amt, now = '', want = 0;
function build() {
  const a = audio(); if (!a) return false; const { ac, master } = a; if (src) return true; const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .4 + w * .6; d[i] = l; }
  src = ac.createBufferSource(); src.buffer = b; src.loop = true; bp = ac.createBiquadFilter(); bp.type = 'bandpass'; const trem = ac.createGain(); trem.gain.value = 1; lfo = ac.createOscillator(); amt = ac.createGain(); amt.gain.value = 0; lfo.connect(amt).connect(trem.gain); vol = ac.createGain(); vol.gain.value = 0; src.connect(bp).connect(trem).connect(vol).connect(master); src.start(); lfo.start(); return true;
}
export function hiss(kind, level) { // call every frame: a kind and how hard you are rubbing (0 is quiet)
  if (!kind || level <= 0) { if (want && vol) { want = 0; const { ac } = audio(); vol.gain.setTargetAtTime(0, ac.currentTime, .09); } return; }
  if (!build()) return; const [f, q, v, w] = KIND[kind], { ac } = audio(), t = ac.currentTime; if (now !== kind) { now = kind; bp.frequency.setTargetAtTime(f, t, .03); bp.Q.value = q; lfo.frequency.value = w || 1; amt.gain.value = w ? .6 : .08; } want = level; vol.gain.setTargetAtTime(v * Math.min(1, level), t, .05);
}
export const say = {
  click: () => tone(900, .05, { type: 'square', vol: .06 }), pop: () => tone(420, .1, { to: 950, vol: .25 }), duck: () => { tone(1300, .09, { to: 800, type: 'triangle', vol: .25 }); tone(900, .1, { to: 1400, type: 'triangle', vol: .22, at: .1 }); }, chime: () => [1047, 1319, 1568].forEach((f, i) => tone(f, .7, { at: i * .12, vol: .1 })),
  whirr: () => noise(.7, { f: 500, to: 900, vol: .25 }), squeak: () => tone(1500, .12, { to: 2100, vol: .08 }), water: () => noise(.7, { f: 2200, to: 1400, vol: .22 }), pump: () => { noise(.1, { f: 900, vol: .2 }); noise(.16, { f: 500, vol: .22, at: .14 }); }, kiss: () => { tone(700, .07, { to: 1500, vol: .16 }); noise(.05, { f: 3500, vol: .2, at: .05 }); },
  spray: () => noise(.25, { f: 5200, vol: .2 }), door: () => { tone(180, .16, { to: 260, type: 'triangle', vol: .14 }); noise(.08, { f: 500, vol: .2, at: .12 }); }, swish: () => noise(.28, { f: 900, to: 2400, vol: .16 }), shutter: () => { noise(.04, { f: 4500, vol: .4 }); noise(.05, { f: 2600, vol: .35, at: .07 }); }, rustle: () => noise(.22, { f: 3600, vol: .12 }), blub: () => [0, .1, .19].forEach((at, i) => tone(300 + i * 90, .09, { to: 620 + i * 90, vol: .14, at })),
  snip: () => { noise(.05, { f: rnd(2600, 3600), vol: .22 }); tone(rnd(700, 900), .05, { to: 300, vol: .06 }); }, poof: () => { noise(.3, { f: 700, to: 2600, vol: .35 }); tone(260, .22, { to: 900, vol: .18 }); },
  crunch: () => [0, .09, .19].forEach(at => noise(.06, { f: rnd(1600, 2600), vol: .3, at })), pluck: () => { tone(300, .06, { to: 1200, vol: .22 }); noise(.05, { f: 2800, vol: .2 }); }, ting: () => [2093, 3136].forEach((f, i) => tone(f, .5, { at: i * .07, vol: .1 })), bubble: () => tone(rnd(500, 900), .07, { to: rnd(1000, 1700), vol: .06 }),
};
export const voice = ([a, b, c], v = .16) => { tone(a, .14, { to: b, type: 'triangle', vol: v }); tone(b, .2, { to: c, type: 'triangle', vol: v * .9, at: .13 }); };
const TUNE = [523, 0, 659, 784, 0, 659, 880, 784, 0, 659, 587, 0, 698, 587, 523, 0], BASS = [131, 0, 196, 0, 175, 0, 196, 0]; let beat = 0, next = 0;
export function music(on, t) { if (!on) { next = 0; return; } if (!next) next = t; if (t < next) return; next = t + .21; const n = TUNE[beat % 16], b = BASS[beat % 8]; if (n) tone(n, .18, { type: 'triangle', vol: .09 }); if (b) tone(b, .22, { type: 'triangle', vol: .16 }); if (beat % 2) noise(.03, { f: 6000, vol: .05 }); beat++; }
