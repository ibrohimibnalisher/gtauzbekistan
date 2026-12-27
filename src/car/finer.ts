import * as THREE from 'three';

/**
 * A copy of the shape with no edge longer than `most` metres where `zone` says so. An edge is always cut in the
 * middle, whichever triangle asks, so neighbours still fit. Stops at `limit` triangles.
 */
export function finer(g: THREE.BufferGeometry, most: number, zone: (x: number, y: number, z: number) => boolean, limit = 260_000): THREE.BufferGeometry {
  const names = Object.keys(g.attributes), sizes = names.map((n) => g.attributes[n].itemSize), values = names.map((n) => Array.from(g.attributes[n].array)), P = values[names.indexOf('position')];
  let I: ArrayLike<number> = g.index!.array, count = P.length / 3;
  for (let pass = 0; pass < 6 && I.length / 3 < limit; pass++) {
    const middles = new Map<number, number>(), out: number[] = [], before = count;
    const cut = (a: number, b: number) => {
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2]; if (Math.hypot(ax - bx, ay - by, az - bz) <= most || !zone((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)) return -1;
      const key = a < b ? a * before + b : b * before + a; let m = middles.get(key); if (m !== undefined) return m; m = count++; middles.set(key, m);
      values.forEach((v, k) => { for (let i = 0; i < sizes[k]; i++) v.push((v[a * sizes[k] + i] + v[b * sizes[k] + i]) / 2); }); return m;
    };
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], ab = cut(a, b), bc = cut(b, c), ca = cut(c, a), n = Number(ab >= 0) + Number(bc >= 0) + Number(ca >= 0);
      if (!n) out.push(a, b, c); else if (n === 3) out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else {
        // Turned so that the cut edges come first.
        const [p, q, r, pq, qr] = n === 1 ? (ab >= 0 ? [a, b, c, ab, -1] : bc >= 0 ? [b, c, a, bc, -1] : [c, a, b, ca, -1]) : ab < 0 ? [b, c, a, bc, ca] : bc < 0 ? [c, a, b, ca, ab] : [a, b, c, ab, bc];
        if (n === 1) out.push(p, pq, r, pq, q, r); else out.push(pq, q, qr, p, pq, qr, p, qr, r);
      }
    }
    if (!middles.size) break; I = out;
  }
  const f = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(count > 65535 ? Uint32Array.from(I) : Uint16Array.from(I), 1)); names.forEach((n, k) => f.setAttribute(n, new THREE.BufferAttribute(Float32Array.from(values[k]), sizes[k]))); return f;
}
