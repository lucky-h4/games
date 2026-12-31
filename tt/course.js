// A pocket-sized Mountain Course: the famous corners in the right order, squeezed into about two minutes.
// [name, metres, turn in degrees (+ is right), climb in metres, scenery]
export const PARTS = [
  ['Grandstand', 260, 0, 0, 'town'], ['Bray Hill', 300, -14, -26, 'town'], ['', 90, 0, 3, 'town'], ['Quarter Bridge', 120, 92, 0, 'town'], ['', 150, -10, 2, 'village'], ['Braddan Bridge', 95, -58, 0, 'village'], ['', 95, 52, 1, 'village'],
  ['Union Mills', 170, 30, 2, 'village'], ['', 160, -26, 2, 'village'], ['Crosby', 380, 8, 7, 'country'], ['Greeba Castle', 130, -38, 0, 'glen'], ['', 120, 42, 0, 'glen'], ['', 120, -26, 0, 'glen'], ['', 160, 0, 0, 'country'], ['Ballacraine', 110, 92, 0, 'village'],
  ['Glen Helen', 120, -48, 3, 'glen'], ['', 110, 52, 3, 'glen'], ['', 110, -44, 3, 'glen'], ['', 110, 38, 3, 'glen'], ['Cronk-y-Voddy', 360, -8, 8, 'country'], ['Barregarrow', 160, -18, -16, 'country'], ['Kirk Michael', 280, 14, 0, 'village'], ['', 160, 26, 0, 'country'],
  ['Ballaugh Bridge', 130, 0, 0, 'village'], ['', 110, 24, 0, 'village'], ['Quarry Bends', 110, -42, 0, 'glen'], ['', 110, 44, 0, 'glen'], ['Sulby Straight', 680, 0, 0, 'country'], ['Sulby Bridge', 100, 86, 0, 'village'], ['', 200, -22, 0, 'country'],
  ['Ramsey', 180, 10, 0, 'town'], ['Parliament Square', 90, 78, 0, 'town'], ['', 90, -66, 2, 'town'], ['', 120, 20, 6, 'glen'], ['Ramsey Hairpin', 105, -160, 6, 'glen'], ['', 140, 12, 10, 'glen'], ['Gooseneck', 120, 100, 10, 'mountain'], ['Mountain Mile', 620, 10, 46, 'mountain'],
  ['The Bungalow', 130, -46, 2, 'mountain'], ['', 110, 42, 2, 'mountain'], ['', 200, -10, 2, 'mountain'], ['Windy Corner', 130, 72, -5, 'mountain'], ['', 240, -14, -14, 'mountain'], ['Kate’s Cottage', 150, -36, -14, 'mountain'], ['', 330, 0, -30, 'mountain'], ['Creg-ny-Baa', 110, 78, 0, 'mountain'],
  ['', 300, -8, -16, 'country'], ['Hillberry', 170, 44, -3, 'country'], ['', 180, -16, 0, 'town'], ['Governor’s Bridge', 90, 150, -2, 'town'], ['Glencrutchery Road', 360, -6, 0, 'town'], ['', 420, 0, 0, 'town'],
];
export const STEP = 5, HALF = 5.4;
/* START and FINISH are the same white line. The road carries on past it with a copy of the first few hundred metres, so a new lap can begin without a join. */
export const START = 70, FINISH = ((PARTS.reduce((a, p) => a + p[1], 0) / STEP | 0) - 1) * STEP - 330, LAP = FINISH - START; export const N0 = (FINISH + 850) / STEP;
/* the pit lane, on the right by the Grandstand. All measured in metres from the line: entry, end of the opening, exit, back on the road */
export const PIT = { in: -205, wall: -140, out: 45, end: 105, lane: 9.6, box: 12.4, edge: 14.4, lim: 17 }, BOX = i => -75 + i * 9;
export const pitD = s => s > FINISH - 700 ? s - FINISH : s < START + 300 ? s - START : 999;
export const K = new Float32Array(N0), Y = new Float32Array(N0), X = new Float32Array(N0), Z = new Float32Array(N0), A = new Float32Array(N0), SIDE = new Float32Array(N0), ZONE = [], NAME = []; // curvature, height, position, heading, how far scenery may spread
{ let i = 0, y = 0, a = 0, x = 0, z = 0; for (const [n, len, turn, dh, zone] of PARTS) { const m = Math.round(len / STEP); let w = 0; for (let j = 0; j < m; j++) w += Math.min(1, Math.sin((j + .5) / m * Math.PI) * 1.8); for (let j = 0; j < m && i < N0; j++, i++) { K[i] = turn * Math.PI / 180 * Math.min(1, Math.sin((j + .5) / m * Math.PI) * 1.8) / w / STEP; Y[i] = y + dh * (1 - Math.cos((j + .5) / m * Math.PI)) / 2; ZONE[i] = zone; if (!j && n) NAME.push([i * STEP, n]); } y += dh; } while (i < N0) { K[i] = 0; Y[i] = y; ZONE[i] = 'town'; i++; }
  for (const [s, n] of NAME) { const c = s / STEP | 0; if (n === 'Ballaugh Bridge') for (let j = -4; j <= 4; j++) Y[c + 13 + j] += 2.5 * Math.cos(j / 5 * Math.PI / 2) ** 2; if (n === 'Cronk-y-Voddy') for (let j = -9; j <= 9; j++) Y[c + 38 + j] += 2.200 * Math.cos(j / 10 * Math.PI / 2) ** 2; if (n === 'Barregarrow') for (let j = -4; j <= 4; j++) Y[c + 30 + j] -= 1.200 * Math.cos(j / 5 * Math.PI / 2) ** 2; }
  { const L = LAP / STEP, d = Y[L] - Y[0]; for (let j = L; j < N0; j++) { K[j] = K[j - L]; Y[j] = Y[j - L] + d; ZONE[j] = ZONE[j - L]; } }
  for (let j = 0; j < N0; j++) { A[j] = a; X[j] = x; Z[j] = z; a += K[j] * STEP; x += Math.sin(a) * STEP; z -= Math.cos(a) * STEP; }
  for (let j = 0; j < N0; j++) { let k = 0; for (let q = Math.max(0, j - 14); q < Math.min(N0, j + 15); q++) k = Math.max(k, Math.abs(K[q])); SIDE[j] = Math.min(120, .8 / Math.max(k, .0001)); } }
export const LEN = (N0 - 1) * STEP;
const at = (arr, s) => { const f = Math.max(0, Math.min(N0 - 1.001, s / STEP)), i = f | 0; return arr[i] + (arr[i + 1] - arr[i]) * (f - i); };
export const curv = s => at(K, s), height = s => at(Y, s), head = s => at(A, s), zone = s => ZONE[Math.max(0, Math.min(N0 - 1, s / STEP | 0))];
export function pos(s, off, out) { const a = at(A, s); out.x = at(X, s) + Math.cos(a) * off; out.z = at(Z, s) + Math.sin(a) * off; out.y = at(Y, s); return out; }
/* how steeply the land rises on each side, blended so places run smoothly into one another */
export const LAND = [new Float32Array(N0), new Float32Array(N0)]; { const raw = (i, d) => ({ mountain: d ? -.4 : .42, glen: .34 }[ZONE[i]] ?? .03); for (let i = 0; i < N0; i++) for (const d of [0, 1]) { let t = 0, n = 0; for (let q = Math.max(0, i - 14); q <= Math.min(N0 - 1, i + 14); q++) { t += raw(q, d); n++; } LAND[d][i] = t / n; }
  for (let i = 0; i < N0; i++) { const d = pitD(i * STEP), q = Math.max(PIT.in - d, d - PIT.end, 0) / 60; LAND[1][i] *= Math.min(1, q); } } // the pits are flat
export const lift = (s, x) => LAND[x > 0 ? 1 : 0][Math.max(0, Math.min(N0 - 1, s / STEP | 0))] * Math.max(0, Math.abs(x) - 8);
const CAP = new Float32Array(N0).fill(999); { const c = NAME.find(q => q[1] === 'Ballaugh Bridge')[0] / STEP; for (let i = c + 7; i < c + 14; i++) CAP[i] = 52; }
/* quickest sensible speed at every point, for a given grip and braking power */
export function line(grip, brake, top) { const v = new Float32Array(N0); for (let i = 0; i < N0; i++) v[i] = Math.min(top, CAP[i], Math.sqrt(grip / Math.max(Math.abs(K[i]), 1e-5))); for (let i = N0 - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * STEP)); return s => at(v, s); }
