// Sim mode physics, in real units: metres, seconds, kilograms and newtons.
// Speed comes from the actual push and pull on the aeroplane: engine thrust, air drag, the drag of making lift, and gravity along the flight path.
// So a dive builds speed until drag balances weight, thick low air slows you, thin high air lets you go fast, and the sound barrier takes some pushing through.
import { Vector3, Quaternion, Euler } from '../shared/three.module.min.js';
const G = 9.80665, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const KT = 1.94384, FT = 3.28084;
/* the standard atmosphere: air density and the speed of sound at a height in metres */
export function air(h) {
  h = clamp(h, 0, 30000); let T, p; if (h < 11000) { T = 288.15 - .0065 * h; p = 101325 * (T / 288.15) ** 5.2559; } else if (h < 20000) { T = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); } else { T = 216.65 + .001 * (h - 20000); p = 5474.9 * (T / 216.65) ** -34.163; }
  const rho = p / (287.05 * T); return { rho, s: rho / 1.225, a: Math.sqrt(1.4 * 287.05 * T) };
}
/* m: mass, S: wing area, dry / wet: thrust without and with afterburner, hp: propeller power in watts, cd: clean drag, k: drag from lift,
   cl / clf: most lift clean and with flaps, md / rise: where the sound barrier starts to bite and how hard, lapse / ram: how thrust changes with height and speed,
   lim: G limit, pull: G asked for by full stick, roll: rad/s, vne: never-exceed indicated speed (m/s), mmo: never-exceed Mach */
export const CRAFT = {
  Propeller: { m: 1100, S: 16.2, hp: 125000, stat: 3300, cd: .031, k: .056, cl: 1.45, clf: 2.05, md: .6, rise: 6, lapse: 1.05, lim: 3.8, neg: -1.6, pull: 5.4, roll: 1.35, vne: 84, mmo: .4, weak: 1.7, len: 8.4, rot: 29, app: 34, fuel: 420, ceil: 5200, note: 'A four-seat light aircraft. 125 knots flat out, and red-lined at 163, so mind your speed in a dive.' },
  Jet: { m: 60000, S: 125, dry: 236000, cd: .021, k: .044, cl: 1.45, clf: 2.5, md: .8, rise: 6.5, lapse: .72, ram: -.28, lim: 2.5, neg: -1, pull: 3.4, roll: .42, vne: 180, mmo: .87, len: 38, rot: 70, app: 74, fuel: 540, ceil: 12800, bank: 1.05, nose: .42, note: '60 tonnes of airliner. Everything happens slowly, so plan ahead. Cruises at Mach 0.8.' },
  'Red Arrow': { m: 5000, S: 16.7, dry: 25500, cd: .0215, k: .075, cl: 1.4, clf: 2, md: .8, rise: 3.6, lapse: .78, ram: -.1, lim: 8, neg: -4, pull: 9.4, roll: 4.1, vne: 298, mmo: 1.22, len: 11.9, rot: 62, app: 63, fuel: 300, ceil: 14600, note: 'The display jet. Subsonic in level flight, but it can go supersonic in a steep dive.' },
  'F-14': { m: 25500, S: 78, dry: 132000, wet: 236000, cd: .0195, k: .11, cl: 1.5, clf: 2.25, md: .86, rise: 1.75, lapse: .74, ram: .42, lim: 7.5, neg: -3, pull: 9.2, roll: 2.7, vne: 400, mmo: 2.4, len: 19.1, rot: 66, app: 66, fuel: 330, ceil: 16500, note: 'Swing wings that sweep back by themselves. Mach 2.3 up high with the afterburners lit.' },
  'F-35': { m: 19500, S: 52, dry: 125000, wet: 191000, cd: .0225, k: .115, cl: 1.6, clf: 1.9, md: .88, rise: 1.75, lapse: .75, ram: .21, lim: 9, neg: -3, pull: 9, roll: 3.4, vne: 360, mmo: 1.65, fbw: 1, len: 15.6, rot: 68, app: 69, fuel: 330, ceil: 15200, note: 'Its computers keep you safe at any G. HOVER lands straight down. Mach 1.6.' },
  'F-117': { m: 20500, S: 85, dry: 96000, cd: .0185, k: .155, cl: 1, clf: 1.15, md: .86, rise: 5, lapse: .74, ram: -.16, lim: 6, neg: -1.5, pull: 5, roll: 1.5, vne: 300, mmo: .94, fbw: 1, len: 20, rot: 80, app: 80, fuel: 360, ceil: 13700, bank: 1.4, nose: .75, note: 'The stealth jet. Slippery and steady, never supersonic. It lands fast.' },
  'SR-71': { m: 48000, S: 185, dry: 195000, wet: 292000, cd: .0135, k: .2, cl: .95, clf: .95, md: .88, rise: 1.7, lapse: .64, ram: .36, lim: 3, neg: -1, pull: 4, roll: .9, vne: 245, mmo: 3.35, len: 32.7, rot: 92, app: 88, fuel: 420, ceil: 26500, bank: 1.2, note: 'Climb above 70,000 feet for Mach 3. Down low the thick air holds it back.' },
};
/* drag jumps near the speed of sound, then eases */
export const wave = (P, M) => 1 + P.rise * (M < P.md ? 0 : M < 1.06 ? sm((M - P.md) / (1.06 - P.md)) : 1 / (1 + .55 * (M - 1.06) ** 1.15));
export function thrust(P, thr, A, v) {
  const M = v / A.a; if (P.hp) return Math.min(P.stat, .82 * P.hp / Math.max(v, 1)) * A.s ** P.lapse * thr; const mil = P.wet ? clamp(thr / .85, 0, 1) : thr, ab = P.wet ? clamp((thr - .85) / .15, 0, 1) : 0, ram = P.ram > 0 ? 1 + P.ram * Math.min(M, 3.2) ** 1.45 : 1 + P.ram * Math.min(M, 1);
  return (P.dry * (.05 + .95 * mil) * (P.ram > 0 ? 1 + P.ram * .35 * Math.min(M, 1.4) : ram) + (ab ? (P.wet * ram - P.dry * (1 + P.ram * .35 * Math.min(M, 1.4))) * ab : 0)) * A.s ** P.lapse;
}
export const stallAt = (P, h, flap = 0) => Math.sqrt(2 * P.m * G / (air(h).rho * P.S * lerp(P.cl, P.clf, flap)));
/* indicated airspeed: what the needle shows. It is the push of the air on the plane, so it reads low in thin air */
export const ias = (v, h) => v * Math.sqrt(air(h).s);
const f = new Vector3(), u = new Vector3(), r = new Vector3(), q = new Quaternion(), e = new Euler(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export class Body {
  constructor() { this.q = new Quaternion(); this.v = 0; this.reset(); }
  reset() { this.n = 1; this.p = 0; this.alpha = .03; this.stress = 0; this.over = -1; this.loop = this.spin = 0; this.event = ''; this.stall = false; this.M = 0; this.ias = 0; this.vy = 0; this.acc = 0; }
  aim(yaw, pitch = 0, roll = 0) { this.q.setFromEuler(e.set(pitch, yaw, -roll, 'YXZ')); this.axes(); }
  axes() { f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q); }
  get fwd() { return f; } get up() { return u; } get right() { return r; }
  angles() { e.setFromQuaternion(this.q, 'YXZ'); return { pitch: e.x, yaw: e.y, roll: -e.z }; }
  drag(P, A, v, n, S) { const qS = .5 * A.rho * v * v * P.S, cl = n * P.m * G / Math.max(qS, 1); return qS * (P.cd * wave(P, v / A.a) * (P.swing && v / A.a < .6 ? 1.05 : 1) + .018 * S.gearT + (P.hp ? .03 : .045) * S.flapT + .055 * (S.brakeT || 0) + P.k * Math.min(cl, 2.2) ** 2 * (1 - (S.vl || 0))); }
  /* ix, iy: stick, -1 to 1 (iy up is pull). S: { y, thr, gearT, flapT, brakeT, dry } */
  step(P, S, ix, iy, dt) {
    this.event = ''; this.axes(); const A = air(S.y), v = Math.max(this.v, 5), M = this.M = v / A.a, qS = .5 * A.rho * v * v * P.S, W = P.m * G, bank = Math.atan2(-r.y, u.y), nose = Math.asin(clamp(f.y, -1, 1)); this.ias = v * Math.sqrt(A.s);
    // how much lift there is to be had. Wings give less past the speed of sound, and stiff controls limit the pull there too
    const most = qS * lerp(P.cl, P.clf, S.flapT) / W * (M > .9 ? clamp(1.35 - .4 * M, .45, 1) : 1) + (S.vl || 0), trim = lerp(u.y, (1 - f.y * f.y) / Math.max(u.y, .4), clamp((u.y - .25) / .3, 0, 1) * clamp((.94 - Math.abs(f.y)) * 8, 0, 1)); let y = iy; if (P.nose) { if (nose > P.nose && y > 0) y = 0; if (nose < -P.nose * 1.3 && y < 0) y = 0; }
    let ask = y >= 0 ? trim + y ** 1.4 * Math.max(0, P.pull - trim) : trim - y * (P.neg - trim); if (P.nose && nose > P.nose + .04) ask -= .5; if (P.nose && nose < -P.nose * 1.3 - .04) ask += .4; this.stall = most < trim * .98 || ask > most * 1.04 && y > .35; const got = clamp(ask, -most * .6, most); this.n = lerp(this.n, got, 1 - Math.exp(-dt * clamp(qS / W * 1.1, 1.2, 5)));
    const quick = clamp(v / (stallAt(P, S.y) * 1.9), .25, 1) * (M > 1.4 ? .6 : 1); let ro = ix * P.roll * quick; if (P.bank) { if (bank > P.bank && ro > 0 || bank < -P.bank && ro < 0) ro = 0; if (Math.abs(bank) > P.bank + .03) ro = -Math.sign(bank) * .35; } if (!ix && Math.abs(bank) < .14 && Math.abs(nose) < .9) ro -= bank * 1.4; if (most < .95) ro += Math.sin(S.t * 1.7) * .5 * clamp(1.2 - most, 0, 1); this.p = lerp(this.p, ro, 1 - Math.exp(-dt * clamp(P.roll * 2.2, 2, 7)));
    const T = S.dry ? 0 : thrust(P, S.thr, A, v), sin = Math.sin(this.alpha), wx = ((this.n - u.y) * G + T * sin / P.m) / v, wy = r.y * G / v; // the flight path curves with lift, and gravity bends it
    q.setFromAxisAngle(Z, -this.p * dt); this.q.multiply(q); q.setFromAxisAngle(X, clamp(wx, -1.2, 1.4) * dt); this.q.multiply(q); q.setFromAxisAngle(Y, clamp(wy, -1, 1) * dt); this.q.multiply(q).normalize(); this.axes();
    let Dr = this.drag(P, A, v, this.n, S); if (P.hp && (S.dry || S.thr < .05)) Dr += qS * .012; if (this.stall) Dr += qS * .09; const a = this.acc = (T * Math.cos(this.alpha) - Dr) / P.m - G * f.y; this.v = Math.max(5, v + a * dt); this.vy = this.v * f.y; this.T = T;
    // too much G, or faster than the airframe can stand
    const g = Math.max(0, Math.abs(this.n) / (this.n < 0 ? Math.abs(P.neg) * 1.05 : P.lim) - 1.04), fast = this.over = Math.max(this.ias / P.vne, M / P.mmo) - 1; this.stress = clamp(this.stress + ((!P.fbw && g > 0) || fast > .04 ? Math.min(.38 * (P.weak || 1), ((P.fbw ? 0 : g * 1.1) + Math.max(0, fast - .04) * 1.5 + .04) * (P.weak || 1)) : -.35) * dt, 0, 1); if (this.stress >= 1) this.event = 'snap';
    this.loop = Math.abs(wx) > .05 && Math.abs(this.p) < 1.1 ? this.loop + wx * dt : this.loop * Math.exp(-dt * 2); this.spin = Math.abs(this.p) > .5 ? this.spin + this.p * dt : 0; if (Math.abs(this.loop) > 6.1) { this.event = 'loop'; this.loop = 0; } if (Math.abs(this.spin) > 6.15) { this.event = 'roll'; this.spin = 0; }
    this.alpha = lerp(this.alpha, clamp((this.n * W / Math.max(qS, 1) - .15) / (P.hp ? 5 : P.k > .14 ? 2.8 : 4.2), -.12, this.stall ? .32 : .28), 1 - Math.exp(-dt * 5));
  }
}
