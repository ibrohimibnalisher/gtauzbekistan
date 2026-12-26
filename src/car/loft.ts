import * as THREE from 'three';

/** Small geometry kit: loft a body skin, then cut windows, lamps and shut lines into it as real geometry. */
export type Pt = [number, number];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Monotone cubic through points sorted by x: no overshoot, so profiles stay where they are drawn. */
export function curve(pts: Pt[]): (x: number) => number {
  const n = pts.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Signed distance to a closed polygon, negative inside; r rounds the corners outwards. */
export function polySd(poly: Pt[], r = 0): (x: number, y: number) => number {
  return (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[j], [bx, by] = poly[i];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return (inside ? -1 : 1) * Math.sqrt(d) - r;
  };
}
export const shrink = (poly: Pt[], r: number): Pt[] => {
  // Inset each vertex along its bisector so that rounding by r lands back on the drawn outline.
  const n = poly.length; let area = 0;
  for (let i = 0; i < n; i++) { const [a, b] = [poly[i], poly[(i + 1) % n]]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = Math.sign(area);
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
    const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(e1[0], e1[1]), l2 = Math.hypot(e2[0], e2[1]);
    const n1 = [(-e1[1] / l1) * s, (e1[0] / l1) * s], n2 = [(-e2[1] / l2) * s, (e2[0] / l2) * s];
    const k = r / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
};
export const rounded = (poly: Pt[], r: number) => polySd(shrink(poly, r), r);

export type V = [number, number, number, number, number, number]; // position, normal
export type Tri = [V, V, V];
export type Field = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number;
const mix = (a: V, b: V, t: number): V => [0, 1, 2, 3, 4, 5].map((i) => a[i] + (b[i] - a[i]) * t) as V;

/** Bisect long edges until every triangle that passes `where` is finer than `size`, so small cut-outs come out clean. */
export function refine(tris: Tri[], size: number, where: (t: Tri) => boolean): Tri[] {
  const out: Tri[] = [], stack = tris.slice(), s2 = size * size;
  const d2 = (a: V, b: V) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  while (stack.length) {
    const t = stack.pop()!, l = [d2(t[0], t[1]), d2(t[1], t[2]), d2(t[2], t[0])], k = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2;
    if (l[k] <= s2 || !where(t)) { out.push(t); continue; }
    const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], m = mix(a, b, 0.5); stack.push([a, m, c], [m, b, c]);
  }
  return out;
}

/** Split triangles along f = 0. Returns [inside, outside]. */
export function split(tris: Tri[], f: Field): [Tri[], Tri[]] {
  const inn: Tri[] = [], out: Tri[] = [];
  for (const t of tris) {
    const d = t.map((p) => f(...p));
    if (d[0] <= 0 && d[1] <= 0 && d[2] <= 0) { inn.push(t); continue; }
    if (d[0] > 0 && d[1] > 0 && d[2] > 0) { out.push(t); continue; }
    const a: V[] = [], b: V[] = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      (d[i] <= 0 ? a : b).push(t[i]);
      if (d[i] <= 0 !== d[j] <= 0) { const m = mix(t[i], t[j], d[i] / (d[i] - d[j])); a.push(m); b.push(m); }
    }
    for (let i = 1; i < a.length - 1; i++) inn.push([a[0], a[i], a[i + 1]]);
    for (let i = 1; i < b.length - 1; i++) out.push([b[0], b[i], b[i + 1]]);
  }
  return [inn, out];
}
export function toGeometry(tris: Tri[], offset = 0): THREE.BufferGeometry {
  const p = new Float32Array(tris.length * 9), n = new Float32Array(tris.length * 9);
  let k = 0;
  for (const t of tris) for (const v of t) {
    const l = Math.hypot(v[3], v[4], v[5]) || 1;
    for (let i = 0; i < 3; i++) { n[k] = v[3 + i] / l; p[k++] = v[i] + (v[3 + i] / l) * offset; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

/** Loft a mirrored skin from section(s, v): s runs tail to nose, v from the belly centre line to the roof centre line. */
export function loft(section: (s: number, v: number) => [number, number, number], ns: number, nv: number): Tri[] {
  const P: THREE.Vector3[][] = [];
  for (let i = 0; i <= ns; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i].push(new THREE.Vector3(...section(i / ns, j / nv))); }
  const N = P.map((row) => row.map(() => new THREE.Vector3()));
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), c = new THREE.Vector3();
  const add = (i: number, j: number, k: number, l: number, m: number, n: number) => {
    e1.subVectors(P[k][l], P[i][j]); e2.subVectors(P[m][n], P[i][j]); c.crossVectors(e1, e2);
    N[i][j].add(c); N[k][l].add(c); N[m][n].add(c);
  };
  for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) { add(i, j, i + 1, j + 1, i, j + 1); add(i, j, i + 1, j, i + 1, j + 1); }
  for (const row of N) { row[0].z = 0; row[nv].z = 0; row.forEach((n) => n.normalize()); }
  const v = (i: number, j: number, m: number): V => { const p = P[i][j], n = N[i][j]; return [p.x, p.y, p.z * m, n.x, n.y, n.z * m]; };
  const tris: Tri[] = [];
  for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) {
    tris.push([v(i, j, 1), v(i + 1, j + 1, 1), v(i, j + 1, 1)], [v(i, j, 1), v(i + 1, j, 1), v(i + 1, j + 1, 1)]);
    tris.push([v(i, j, -1), v(i, j + 1, -1), v(i + 1, j + 1, -1)], [v(i, j, -1), v(i + 1, j + 1, -1), v(i + 1, j, -1)]);
  }
  return tris.filter((t) => { const a = t[0], b = t[1], d = t[2]; e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); return c.crossVectors(e1, e2).lengthSq() > 1e-14; });
}
