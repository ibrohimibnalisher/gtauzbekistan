/** How two cars, or a car and a wall, push each other. Knows nothing of drivers or streets. */

/** Is one of the two on a bridge over the other? */
export const apart = (a: { y?: number }, b: { y?: number }) => Math.abs((a.y ?? 0) - (b.y ?? 0)) > 2.5;

export interface Body { x: number; z: number; /** How high its roadway lies, and how steeply it goes up. */ y?: number; tilt?: number; yaw: number; vx: number; vz: number; spin: number; mass: number; len: number; wid: number }
/** Where two boxes touch. The normal points from the first to the second. */
export interface Touch { nx: number; nz: number; depth: number; x: number; z: number }
export type Side = 'front' | 'rear' | 'left' | 'right';

/** How much two cars bounce: a little when they touch, hardly at all in a crash, where the metal folds instead. */
const bounce = (speed: number) => 0.05 + 0.28 * Math.exp(-speed / 3);
const RUB = 0.35;
const inertia = (b: Body) => (b.mass * (b.len ** 2 + b.wid ** 2)) / 12;

export function touch(a: Body, b: Body): Touch | null {
  if (apart(a, b)) return null;
  const dx = b.x - a.x, dz = b.z - a.z, far = (Math.hypot(a.len, a.wid) + Math.hypot(b.len, b.wid)) / 2; if (dx * dx + dz * dz > far * far) return null;
  const ca = Math.cos(a.yaw), sa = Math.sin(a.yaw), cb = Math.cos(b.yaw), sb = Math.sin(b.yaw), c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb); let depth = Infinity, nx = 0, nz = 0;
  for (const [x, z, ra, rb] of [[ca, sa, a.len / 2, (b.len * c + b.wid * s) / 2], [-sa, ca, a.wid / 2, (b.len * s + b.wid * c) / 2], [cb, sb, (a.len * c + a.wid * s) / 2, b.len / 2], [-sb, cb, (a.len * s + a.wid * c) / 2, b.wid / 2]]) {
    const d = dx * x + dz * z, over = ra + rb - Math.abs(d); if (over <= 0) return null; if (over < depth - 1e-6) { depth = over; const k = d < 0 ? -1 : 1; nx = x * k; nz = z * k; }
  }
  // The middle of the corners that lie in the other car.
  let x = 0, z = 0, n = 0; for (const [p, q] of [[a, b], [b, a]]) { const cp = Math.cos(p.yaw), sp = Math.sin(p.yaw), cq = Math.cos(q.yaw), sq = Math.sin(q.yaw); for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = p.x + (cp * u * p.len - sp * v * p.wid) / 2, Z = p.z + (sp * u * p.len + cp * v * p.wid) / 2, ex = X - q.x, ez = Z - q.z; if (Math.abs(ex * cq + ez * sq) <= q.len / 2 + 0.02 && Math.abs(ez * cq - ex * sq) <= q.wid / 2 + 0.02) { x += X; z += Z; n++; } } }
  return n ? { nx, nz, depth, x: x / n, z: z / n } : { nx, nz, depth, x: a.x + dx / 2, z: a.z + dz / 2 };
}
/** Exchanges momentum where two cars touch, or a car and a wall when there is no second one. Returns the closing speed, 0 when they part already. */
export function strike(a: Body, b: Body | null, { nx, nz, x, z }: Touch): number {
  const ax = x - a.x, az = z - a.z, bx = b ? x - b.x : 0, bz = b ? z - b.z : 0;
  const vx = a.vx - a.spin * az - (b ? b.vx - b.spin * bz : 0), vz = a.vz + a.spin * ax - (b ? b.vz + b.spin * bx : 0), vn = vx * nx + vz * nz; if (vn <= 0) return 0;
  const ia = 1 / inertia(a), ib = b ? 1 / inertia(b) : 0, m = 1 / a.mass + (b ? 1 / b.mass : 0), ra = ax * nz - az * nx, rb = bx * nz - bz * nx, j = ((1 + bounce(vn)) * vn) / (m + ra * ra * ia + rb * rb * ib);
  const tx = -nz, tz = nx, vt = vx * tx + vz * tz, qa = ax * tz - az * tx, qb = bx * tz - bz * tx, jt = Math.max(-RUB * j, Math.min(RUB * j, vt / (m + qa * qa * ia + qb * qb * ib))), jx = nx * j + tx * jt, jz = nz * j + tz * jt, most = (v: number) => Math.max(-5, Math.min(5, v));
  a.vx -= jx / a.mass; a.vz -= jz / a.mass; a.spin = most(a.spin - (ax * jz - az * jx) * ia); if (b) { b.vx += jx / b.mass; b.vz += jz / b.mass; b.spin = most(b.spin + (bx * jz - bz * jx) * ib); } return vn;
}
/** The side of a car that is hit by something pushing along (nx,nz). */
export function sideHit(yaw: number, nx: number, nz: number): Side { const c = Math.cos(yaw), s = Math.sin(yaw), ahead = -(nx * c + nz * s), right = nx * s - nz * c; return Math.abs(ahead) > Math.abs(right) ? (ahead > 0 ? 'front' : 'rear') : right > 0 ? 'right' : 'left'; }
/** Slides on without a driver: the wheels are braked, and they roll easier than they slip sideways. */
export function slide(b: Body, dt: number) {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), less = (v: number, by: number) => Math.sign(v) * Math.max(0, Math.abs(v) - by * dt), u = less(b.vx * c + b.vz * s, 5), v = less(b.vz * c - b.vx * s, 7.5);
  b.vx = u * c - v * s; b.vz = u * s + v * c; b.spin = less(b.spin, 3.2); b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.spin * dt;
}
