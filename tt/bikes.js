import * as T from 'three';
import { build, box, cyl, ball, cone } from '../shared/geo.js';
// top speed m/s, acceleration, handling (grip m/s²), braking
export const BIKES = {
  Superbike: { cost: 0, top: 84, acc: 15, grip: 20.500, brk: 21, col: '#e8332f', note: 'The big one' },
  Supersport: { cost: 0, top: 77, acc: 13, grip: 23.500, brk: 23, col: '#2f8de4', note: 'Loves corners' },
  Classic: { cost: 300, top: 70, acc: 11, grip: 22, brk: 17, col: '#20803f', note: '1960s charm', old: 1 },
  Electric: { cost: 700, top: 80, acc: 19, grip: 21, brk: 21, col: '#19b8a6', note: 'Silent rocket', ev: 1 },
  Sidecar: { cost: 1000, top: 76, acc: 13, grip: 25, brk: 22, col: '#f0a01e', note: 'Never falls over', side: 1 },
};
export const PAINT = ['#e8332f', '#ff8a1f', '#ffcf2a', '#20803f', '#19b8a6', '#2f8de4', '#6a45d8', '#f45aa5', '#f4f6fb', '#2a2f42'];
const H = Math.PI / 2, DK = '#20242f', SV = '#b9c0ce', tor = (r, t) => new T.TorusGeometry(r, t, 7, 18);
const wheel = (z, r = .34, w = .1, x = 0) => [[tor(r - w * .8, w), DK, [x, r, z], [0, H, 0]], [cyl(r * .55, r * .55, .06, 14), SV, [x, r, z], [0, 0, H]], [cyl(.05, .05, .2, 6), DK, [x, r, z], [0, 0, H]]];
/* nose points to -z */
export function bikeGeo(k, c) {
  const b = BIKES[k], p = [];
  if (b.side) { p.push(...wheel(-.95, .27, .1), ...wheel(.75, .27, .13), ...wheel(.35, .27, .12, 1.05), [box(.6, .5, 2.3), c, [0, .55, -.1]], [cone(.42, .9, 8), c, [0, .52, -1.55], [-H, 0, 0], [1, 1, .75]], [box(1, .1, 1.9), c, [.75, .3, .2]], [box(.5, .4, .9), c, [.95, .5, -.75], [.35, 0, 0]], [box(.08, .4, .1), DK, [1.15, .6, .6]], [box(.5, .4, .06), '#9ed8f5', [0, .95, -.85], [-.7, 0, 0]], [box(.36, .3, .05), '#fff', [0, .62, 1.07]]); return build(p); }
  p.push(...wheel(-.74), ...wheel(.72, .34, .12), [box(.07, .7, .07), SV, [-.13, .62, -.62], [-.35, 0, 0]], [box(.07, .7, .07), SV, [.13, .62, -.62], [-.35, 0, 0]], [box(.1, .1, .8), SV, [.14, .4, .42]]);
  if (b.old) p.push([cyl(.19, .16, .75, 12), c, [0, .88, -.12], [H, 0, 0], [1, 1, .85]], [box(.26, .14, .6), DK, [0, .87, .5]], [box(.3, .4, .45), SV, [0, .5, -.05]], [cyl(.12, .12, .4, 8), '#8b93a5', [0, .72, -.12]], [cyl(.06, .07, 1.1, 8), SV, [.2, .36, .5], [H, 0, 0]], [cyl(.17, .17, .05, 14), '#fff', [0, .84, -.86], [H, 0, 0]], [box(.6, .05, .05), SV, [0, .98, -.55]], [box(.28, .22, .16), c, [0, .92, .84]]);
  else p.push([box(.36, .5, .95), c, [0, .6, -.15]], [cone(.27, .62, 6), c, [0, .86, -.86], [-H - .15, 0, 0], [1, 1, .8]], [box(.38, .1, .7), '#fff', [0, .68, -.2]], [box(.28, .26, .52), c, [0, .92, -.12], [.15, 0, 0]], [box(.22, .13, .62), c, [0, .97, .72], [.28, 0, 0]], [box(.3, .22, .04), '#9ed8f5', [0, 1.06, -.68], [-.8, 0, 0]], [box(.24, .2, .04), '#fff', [0, 1.02, 1.03]], [box(.62, .05, .05), DK, [0, .95, -.52]], ...(b.ev ? [[box(.4, .1, .75), '#8dff7a', [0, .44, -.15]], [box(.2, .05, .05), '#8dff7a', [0, 1.1, 1.02]]] : [[cyl(.07, .08, .7, 8), SV, [.2, .5, .72], [H - .25, 0, 0]]]));
  return build(p);
}
export function riderGeo(c, k, lid = '#ffffff') {
  const s = BIKES[k].side, y = s ? -.1 : 0, r = (x, z, dy = 0) => [[box(.4, .56, .34), c, [x, 1.17 + y + dy, z + .22], [-.95, 0, 0]], [ball(.19, 12), lid, [x, 1.36 + y + dy, z - .22]], [box(.26, .1, .1), DK, [x, 1.36 + y + dy, z - .37]], [box(.1, .14, .3), '#ff3b4e', [x, 1.5 + y + dy, z - .18]], [box(.12, .12, .5), c, [x - .24, 1.08 + y + dy, z - .2], [.35, 0, 0]], [box(.12, .12, .5), c, [x + .24, 1.08 + y + dy, z - .2], [.35, 0, 0]], [box(.15, .16, .5), DK, [x - .2, .86 + y + dy, z + .3], [.4, 0, 0]], [box(.15, .16, .5), DK, [x + .2, .86 + y + dy, z + .3], [.4, 0, 0]]];
  return build(s ? [...r(0, .1), ...r(.72, .35, -.42)] : r(0, .05));
}
