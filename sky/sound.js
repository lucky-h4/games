// Engine sounds, all synthesised. A jet is four layers: turbine whine, exhaust roar, afterburner rumble and rushing air.
import { clamp, lerp } from '../shared/ui.js';
/* whine: turbine pitch (Hz), deep: size of the roar, soft: quietness */
const VOICE = { 'Red Arrow': { whine: 1600, deep: .85, soft: .9 }, Jet: { whine: 1500, deep: .8, soft: .75 }, 'F-14': { whine: 1150, deep: 1.150, soft: 1 }, 'F-35': { whine: 1350, deep: 1.250, soft: 1 }, 'F-117': { whine: 1700, deep: .6, soft: .55 }, 'SR-71': { whine: 900, deep: 1.350, soft: 1 } };
export class Engine {
  constructor(ac, out) {
    this.ac = ac; this.rpm = 0; const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 3; } for (let i = 0, k = ac.sampleRate / 10 | 0; i < k; i++) { const q = i / k; d[d.length - k + i] = d[d.length - k + i] * (1 - q) + d[i] * q; }
    const G = (v = 0) => { const g = ac.createGain(); g.gain.value = v; return g; }, F = (t, f, q = .7) => { const x = ac.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; return x; }, O = (t, f) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = f; o.start(); return o; }, N = r => { const s = ac.createBufferSource(); s.buffer = n; s.loop = true; s.playbackRate.value = r; s.start(0, r); return s; };
    this.cab = F('lowpass', 9000, .3); this.vol = G(0); this.cab.connect(this.vol).connect(out);
    // turbine: slightly detuned tones that sing up and down as the engine spools
    this.w1 = O('sawtooth', 400); this.w2 = O('sine', 800); this.w3 = O('sine', 1200); this.wf = F('bandpass', 1500, 1.400); this.wg = G(); const h = G(.35), h2 = G(.25); this.w1.connect(h).connect(this.wf); this.w2.connect(this.wf); this.w3.connect(h2).connect(this.wf); this.wf.connect(this.wg).connect(this.cab);
    this.roar = N(1); this.rf = F('lowpass', 400, .8); this.rg = G(); this.roar.connect(this.rf).connect(this.rg).connect(this.cab);
    // afterburner: deep noise pushed through a soft clipper so it crackles, with a slow uneven throb
    this.burn = N(.45); this.bf = F('lowpass', 260, 1.200); const c = new Float32Array(257); for (let i = 0; i < 257; i++) { const q = i / 128 - 1; c[i] = Math.tanh(q * 5); } const sh = ac.createWaveShaper(); sh.curve = c; this.bg = G(); const th = G(.8), lfo = O('sine', 7.300), la = G(.2); lfo.connect(la).connect(th.gain); this.burn.connect(this.bf).connect(sh).connect(th).connect(this.bg).connect(this.cab);
    this.air = N(1.600); this.af = F('bandpass', 1200, .5); this.ag = G(); this.air.connect(this.af).connect(this.ag).connect(this.cab);
    this.p1 = O('sawtooth', 50); this.p2 = O('square', 75); this.pf = F('lowpass', 500); this.pg = G(); this.p1.connect(this.pf); this.p2.connect(this.pf); this.pf.connect(this.pg).connect(this.cab);
  }
  /* thr 0-1, v speed as a share of the plane's best, burn 0-1, inside: cockpit view, fast: past Mach 1, g: G load */
  set(type, { on, thr, v, burn, inside, fast, g }, dt) {
    const t = this.ac.currentTime, to = (p, x, k = .08) => p.setTargetAtTime(x, t, k), J = VOICE[type]; this.rpm = lerp(this.rpm, on ? .3 + thr * .7 : 0, 1 - Math.exp(-dt * (thr > this.rpm ? 1.300 : 1))); const r = this.rpm;
    to(this.vol.gain, on ? .5 : 0, .15); to(this.cab.frequency, inside ? (fast ? 700 : 1500) : 9000, .2);
    if (!J) { const f = 42 + thr * 45 + v * 18; to(this.p1.frequency, f); to(this.p2.frequency, f * 1.510); to(this.pf.frequency, 220 + thr * 520); to(this.pg.gain, .1 + thr * .14); for (const q of [this.wg, this.rg, this.bg]) to(q.gain, 0); to(this.ag.gain, clamp(v, 0, 1.200) ** 2 * .09); return; }
    const f = J.whine * (.35 + r * .75); to(this.pg.gain, 0); to(this.w1.frequency, f * .5); to(this.w2.frequency, f * 1.003); to(this.w3.frequency, f * 1.497); to(this.wf.frequency, f * 1.050); to(this.wg.gain, (.05 + r * .05) * J.soft * (inside ? .8 : fast ? .35 : 1));
    to(this.rf.frequency, 180 + r * r * 900 * J.deep); to(this.rg.gain, (.1 + r * r * .5) * J.soft); to(this.bf.frequency, 170 + burn * 160); to(this.bg.gain, burn * .2 * J.deep); to(this.af.frequency, 700 + v * 1700); to(this.ag.gain, clamp(v, 0, 1.300) ** 2 * .2 + Math.max(0, g - 2) * .025);
  }
}
/* the double thump of a sonic boom */
export function boom(ac, out) { const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const at of [0, .13]) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), h = ac.createGain(); s.buffer = n; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t + at); f.frequency.exponentialRampToValueAtTime(60, t + at + .7); g.gain.setValueAtTime(.9, t + at); g.gain.exponentialRampToValueAtTime(.001, t + at + .9); s.connect(f).connect(g).connect(out); s.start(t + at); s.stop(t + at + .95); o.frequency.setValueAtTime(95, t + at); o.frequency.exponentialRampToValueAtTime(28, t + at + .5); h.gain.setValueAtTime(.7, t + at); h.gain.exponentialRampToValueAtTime(.001, t + at + .6); o.connect(h).connect(out); o.start(t + at); o.stop(t + at + .65); } }
