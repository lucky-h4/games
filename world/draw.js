// Tiny SVG drawing helpers. Everything in Little World is drawn with these: flat shapes, soft shading, no outlines.
export const R = (x, y, w, h, f, r = 0, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${a}/>`;
export const C = (x, y, r, f, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
export const E = (x, y, a, b, f, z = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${z}/>`;
export const P = (d, f, a = '') => `<path d="${d}" fill="${f}" ${a}/>`;
export const L = (d, c, w = 5, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
export const W = (x, y, s, t, f = '#fff', a = '') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="800" fill="${f}" text-anchor="middle" font-family="Grandstander,sans-serif" ${a}>${t}</text>`;
export const G = (t, ...s) => `<g transform="${t}">${s.join('')}</g>`;
export const at = (x, y, ...s) => `<g transform="translate(${x} ${y})">${s.join('')}</g>`;
export const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.length < 6 ? c[(i + 1) / 2] + c[(i + 1) / 2] : c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dk = (c, t = .16) => mix(c, '#3a1f4d', t), lt = (c, t = .3) => mix(c, '#ffffff', t);
export const star = (x, y, r, f) => P('M' + N(10, i => { const a = i * .6283 - 1.5708, q = i % 2 ? r * .48 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}${i < 9 ? 'L' : 'Z'}`; }), f);
export const heart = (x, y, s, f) => P(`M${x} ${y + s * .9}C${x - s * 1.5} ${y - s * .1} ${x - s * .8} ${y - s} ${x} ${y - s * .3}C${x + s * .8} ${y - s} ${x + s * 1.5} ${y - s * .1} ${x} ${y + s * .9}Z`, f);
export const flower = (x, y, r, f, m = '#ffcf3a') => N(5, i => C((x + Math.cos(i * 1.257 - 1.57) * r).toFixed(1), (y + Math.sin(i * 1.257 - 1.57) * r).toFixed(1), (r * .72).toFixed(1), f)) + C(x, y, r * .55, m);
export const GLOW = '<defs>' + [['w', '#ffd977'], ['c', '#9fd8ff'], ['p', '#b9a6ff']].map(([k, c]) => `<radialGradient id="gl-${k}"><stop stop-color="${c}" stop-opacity=".55"/><stop offset=".45" stop-color="${c}" stop-opacity=".26"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('') + '</defs>';
export const glow = (x, y, r, k = 'w') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gl-${k})" style="pointer-events:none"/>`;
export const shine = (x, y, r = 6, a = -30) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .55}" fill="#fff" opacity=".55" transform="rotate(${a} ${x} ${y})"/>`;
