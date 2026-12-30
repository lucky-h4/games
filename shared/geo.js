// Tiny helper: glue coloured primitives into one geometry so each kind of thing is a single draw call.
import * as T from 'three';
const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
/* parts: [geometry, colour, [x,y,z], [rx,ry,rz], [sx,sy,sz]] */
export function build(parts) {
  const P = [], N = [], C = [];
  for (const [g0, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    m.compose(new T.Vector3(...p), q.setFromEuler(e.set(...r)), new T.Vector3(...s)); g.applyMatrix4(m);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    c.set(col); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  return o;
}
export const box = (w, h, d) => new T.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
export const ball = (r, n = 10) => new T.SphereGeometry(r, n, Math.max(5, n * .7 | 0));
export const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
export const ico = (r, d = 1) => new T.IcosahedronGeometry(r, d);
