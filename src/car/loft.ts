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
  const n = poly.length, ax = poly.map((p) => p[0]), ay = poly.map((p) => p[1]), ex = ax.map((x, i) => ax[(i + 1) % n] - x), ey = ay.map((y, i) => ay[(i + 1) % n] - y), l = ex.map((x, i) => x * x + ey[i] * ey[i] || 1e-12);
  const x0 = Math.min(...ax), x1 = Math.max(...ax), y0 = Math.min(...ay), y1 = Math.max(...ay);
  return (x, y) => {
    // Well outside, the distance to the box around it will do.
    const off = Math.max(x0 - x, x - x1, y0 - y, y - y1); if (off > 0.09) return off - r;
    let d = Infinity, inside = false;
    for (let i = 0; i < n; i++) {
      const wx = x - ax[i], wy = y - ay[i]; let t = (wx * ex[i] + wy * ey[i]) / l[i]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = wx - ex[i] * t, qy = wy - ey[i] * t, m = qx * qx + qy * qy; if (m < d) d = m;
      if (ay[i] > y !== ay[(i + 1) % n] > y && wx < (ex[i] * wy) / ey[i]) inside = !inside;
    }
    return (inside ? -Math.sqrt(d) : Math.sqrt(d)) - r;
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
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t];

/**
 * Halves edges until each is shorter than `size` allows at its middle. Only the edge itself decides, so
 * neighbours always agree and no cracks open between them. `size` must change no faster than distance does,
 * or a long edge left whole keeps its triangle's other two being cut for ever.
 */
export function refine(tris: Tri[], size: (x: number, y: number, z: number, n: V) => number): Tri[] {
  const out: Tri[] = [], stack = tris.slice();
  while (stack.length) {
    const t = stack.pop()!; if ([0, 1, 2].some((i) => { const b = t[(i + 1) % 3]; return t[i][0] === b[0] && t[i][1] === b[1] && t[i][2] === b[2]; })) continue; // folded flat: nothing to see
    // Summed, not mixed: the middle must come out the same from either end.
    const mid = [0, 1, 2].map((i) => { const a = t[i], b = t[(i + 1) % 3], m = a.map((v, k) => (v + b[k]) / 2) as V; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > size(m[0], m[1], m[2], m) ? m : null; });
    const u = [0, 1, 2].map((k) => t[1][k] - t[0][k]), w = [0, 1, 2].map((k) => t[2][k] - t[0][k]), sliver = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) < 1e-8;
    const n = sliver ? 0 : mid.filter(Boolean).length; if (!n) { out.push(t); continue; }
    if (n === 3) { const [p, q, r] = mid as V[]; stack.push([t[0], p, r], [p, t[1], q], [r, q, t[2]], [p, q, r]); continue; }
    // Turn the triangle so that its first edge is cut and, with two cuts, the third is not.
    const k = n === 1 ? mid.findIndex(Boolean) : (mid.findIndex((m) => !m) + 1) % 3, a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], p = mid[k]!;
    if (n === 1) stack.push([a, p, c], [p, b, c]); else { const q = mid[(k + 1) % 3]!; stack.push([p, b, q], [a, p, q], [a, q, c]); }
  }
  return out;
}

/** Split triangles along f = 0. Returns [inside, outside]. */
export function split(tris: Tri[], f: Field): [Tri[], Tri[]] {
  const inn: Tri[] = [], out: Tri[] = [];
  for (const t of tris) {
    const [p, q, r] = t, d = [f(p[0], p[1], p[2], p[3], p[4], p[5]), f(q[0], q[1], q[2], q[3], q[4], q[5]), f(r[0], r[1], r[2], r[3], r[4], r[5])];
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
/** Keep what is inside every field. Cut one by one, so that corners between them stay sharp. */
export function within(tris: Tri[], fields: Field[]): [Tri[], Tri[]] {
  const out: Tri[] = []; let inn = tris;
  for (const f of fields) { const [a, b] = split(inn, f); inn = a; for (const t of b) out.push(t); }
  return [inn, out];
}
/** Cut triangles along f = each level and keep all of them, so that edges run along a fold instead of across it. */
export function score(tris: Tri[], f: Field, levels: number[]): Tri[] {
  const lo = Math.min(...levels), hi = Math.max(...levels), far: Tri[] = []; let near: Tri[] = [];
  for (const t of tris) { const d = t.map((p) => f(...p)); (Math.max(...d) < lo || Math.min(...d) > hi ? far : near).push(t); }
  for (const l of levels) { const [a, b] = split(near, (x, y, z, a, b, c) => f(x, y, z, a, b, c) - l); near = a.concat(b); }
  return far.concat(near);
}
/** Raise every point by height(point) along its normal, and turn the normals to match. */
export function raise(tris: Tri[], height: Field): Tri[] {
  const seen = new Map<V, V>(), e = 0.004;
  const move = (v: V): V => {
    let to = seen.get(v); if (to) return to;
    const l = Math.hypot(v[3], v[4], v[5]) || 1, a = v[3] / l, b = v[4] / l, c = v[5] / l, [x, y, z] = v, h = height(x, y, z, a, b, c);
    if (h === 0) { to = [x, y, z, a, b, c]; seen.set(v, to); return to; }
    // The gradient along the surface tilts the normal.
    const gx = (height(x + e, y, z, a, b, c) - height(x - e, y, z, a, b, c)) / (2 * e), gy = (height(x, y + e, z, a, b, c) - height(x, y - e, z, a, b, c)) / (2 * e), gz = (height(x, y, z + e, a, b, c) - height(x, y, z - e, a, b, c)) / (2 * e), k = gx * a + gy * b + gz * c;
    to = [x + a * h, y + b * h, z + c * h, a - gx + k * a, b - gy + k * b, c - gz + k * c]; seen.set(v, to); return to;
  };
  return tris.map((t) => [move(t[0]), move(t[1]), move(t[2])]);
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
