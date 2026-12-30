// "Real flying": a small energy-and-G flight model. Orientation is a quaternion, so rolls and loops just work.
// Lift can be no more than the wing gives at this speed (v/stall)², and pulling G costs speed, as it does for real.
import * as T from 'three';
import { clamp, lerp, rnd } from '../shared/ui.js';
const G = 7.5; // game gravity, in units/s²
/* lim: structural G limit. pull: what full stick asks for. fbw: a flight computer keeps it inside the limit.
   weak: how much quicker it gives up past the limit. roll: rad/s. push: thrust. bank / nose: how far the plane lets itself be tipped, where it has such protection */
export const FLY = {
  Propeller: { lim: 3.800, weak: 2, pull: 5.600, neg: -1.800, roll: 1.700, push: .72, note: 'Light and nimble. Loops if you dive for speed first, but don’t yank it. 3.8 G.' },
  Jet: { lim: 2.500, pull: 3.900, neg: -1, roll: .7, push: .85, bank: 1.170, nose: .55, note: 'An airliner. Smooth and steady, please! 2.5 G.' },
  'Red Arrow': { lim: 8, pull: 9.600, neg: -4, roll: 4.200, push: 1.250, note: 'The display jet. Rolls like a corkscrew. Tap SMOKE and draw in the sky! 8 G.' },
  'F-14': { lim: 7.500, pull: 9.600, neg: -3, roll: 2.700, push: 1.550, note: 'Swing wings, big loops, and nothing to stop you overdoing it. 7.5 G.' },
  'F-35': { lim: 9, pull: 9, neg: -3, roll: 3.600, push: 1.650, fbw: 1, note: 'The best at tight turns. Its computer protects the wings. 9 G.' },
  'F-117': { lim: 6, pull: 5, neg: -1.500, roll: 1.700, push: .95, fbw: 1, bank: 1.450, nose: .8, note: 'Sneaky, not sporty. No loops: its computer says no.' },
  'SR-71': { lim: 3, pull: 4.200, neg: -1, roll: 1, push: 1.500, bank: 1.400, note: 'Unbelievably fast, but it turns like an ocean liner. 3 G.' },
};
const f = new T.Vector3(), u = new T.Vector3(), r = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), X = new T.Vector3(1, 0, 0), Yv = new T.Vector3(0, 1, 0), Zv = new T.Vector3(0, 0, 1);
export class Flight {
  constructor() { this.q = new T.Quaternion(); this.live = false; this.reset(); }
  reset() { this.live = false; this.n = 1; this.p = 0; this.stress = 0; this.fast = 0; this.loop = 0; this.spin = 0; this.alpha = .04; this.stall = false; this.event = ''; }
  take(S) { this.q.setFromEuler(e.set(S.pitch, S.yaw, -S.roll, 'YXZ')); this.live = true; this.n = 1; this.p = 0; this.loop = this.spin = 0; }
  axes() { f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q); }
  step(S, P, F, ix, iy, stall, dt) {
    if (!this.live) this.take(S); this.axes(); const v = Math.max(S.v, 8), aero = (v / stall) ** 2, bank = Math.atan2(-r.y, u.y), nose = Math.asin(clamp(f.y, -1, 1)); this.event = '';
    // hands off, the plane trims itself to hold its path, adding the extra lift a banked turn needs
    const w = clamp((u.y - .25) / .3, 0, 1), trim = lerp(u.y, 1 / Math.max(u.y, .5), w); let y = iy; if (F.nose) { if (nose > F.nose && y > 0) y = 0; if (nose < -F.nose && y < 0) y = 0; }
    let ask = y >= 0 ? trim + Math.pow(y, 1.300) * Math.max(0, F.pull - trim) : trim + -y * (F.neg - trim); if (F.nose && Math.abs(nose) > F.nose + .04) ask += nose > 0 ? -.6 : .8; const got = clamp(ask, -aero * .6, aero); this.stall = v < stall * 1.030 || (y > .5 && ask > aero * 1.060); this.n = lerp(this.n, got, 1 - Math.exp(-dt * 5));
    const quick = clamp(v / (stall * 1.900), .3, 1); let ro = ix * F.roll * quick; if (F.bank) { if (bank > F.bank && ro > 0 || bank < -F.bank && ro < 0) ro = 0; if (Math.abs(bank) > F.bank + .03) ro = -Math.sign(bank) * .5; } if (!ix && Math.abs(bank) < .16 && Math.abs(nose) < .9) ro -= bank * 1.800; if (v < stall * .97) ro += Math.sin(S.x * .05 + S.z * .03) * 1.100; this.p = lerp(this.p, ro, 1 - Math.exp(-dt * 7));
    const wx = (this.n - u.y) * G / v, wy = r.y * G / v; // pitch rate from lift, and the turn that gravity gives a banked plane
    q.setFromAxisAngle(Zv, -this.p * dt); this.q.multiply(q); q.setFromAxisAngle(X, clamp(wx, -1.300, 1.500) * dt); this.q.multiply(q); q.setFromAxisAngle(Yv, wy * dt); this.q.multiply(q).normalize(); this.axes();
    const push = 8 * F.push, drag = v / P.top * (1 + .16 * S.gearT + .2 * S.flapT); let a = push * (S.thr - drag * (S.dry ? .22 : 1)) - G * f.y - 1.150 * this.n * this.n * (stall / v) ** 2; if (S.thr < .03 && !S.dry) a -= 3; S.v = clamp(S.v + a * dt, 8, P.top * 1.450);
    const over = Math.max(0, Math.abs(this.n) / (this.n < 0 ? Math.abs(F.neg) * 1.050 : F.lim) - 1.040), fast = this.fast = Math.max(0, S.v / (P.top * (P.vne || 1.250)) - 1); this.stress = F.fbw ? 0 : clamp(this.stress + (over > 0 || fast > 0 ? Math.min(.38 * (F.weak || 1), (over * 1.100 + fast * 3 + .06) * (F.weak || 1)) : -.35) * dt, 0, 1); if (this.stress >= 1) this.event = 'snap';
    this.loop = Math.abs(wx) > .12 && Math.abs(this.p) < 1.200 ? this.loop + wx * dt : this.loop * Math.exp(-dt * 2); this.spin = Math.abs(this.p) > .55 ? this.spin + this.p * dt : 0; if (Math.abs(this.loop) > 6.100) { this.event = 'loop'; this.loop = 0; } if (Math.abs(this.spin) > 6.150) { this.event = 'roll'; this.spin = 0; }
    this.alpha = lerp(this.alpha, clamp(.02 + .2 * this.n / aero, -.12, .26), 1 - Math.exp(-dt * 6)); this.out(S);
  }
  out(S) { e.setFromQuaternion(this.q, 'YXZ'); S.pitch = e.x; S.yaw = e.y; S.roll = -e.z; }
  turn(a) { this.q.premultiply(q.setFromAxisAngle(Yv, a)); }
}
/* chase camera whose idea of "up" is carried round with the plane, so it never flips at the top of a loop */
export class Chase {
  constructor() { this.up = new T.Vector3(0, 1, 0); this.f = new T.Vector3(0, 0, -1); }
  snap(fl) { fl.axes(); this.f.copy(f); this.up.set(0, 1, 0); }
  step(fl, dt) { fl.axes(); this.f.lerp(f, 1 - Math.exp(-dt * 5)).normalize(); const flat = 1 - this.f.y ** 2; this.up.addScaledVector(Yv, dt * 1.500 * flat * flat).addScaledVector(u, dt * (Math.abs(fl.p) < .5 ? .5 : .05)); this.up.addScaledVector(this.f, -this.up.dot(this.f)); if (this.up.lengthSq() < .01) this.up.copy(u); this.up.normalize(); }
}
/* thin air up high means less drag, so jets go faster there. Sound is slower in the cold, too. */
export const high = (P, y) => clamp(y / (P.ceil || 420), 0, 1);
export const topAt = (P, y) => P.top * lerp(P.low || 1, P.up || 1, high(P, y));
export const mach = (P, v, y) => v * (P.kt || 2) / 661 * (1 + .15 * high(P, y));
