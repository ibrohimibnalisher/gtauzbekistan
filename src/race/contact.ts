import type { CarBody } from '../car/physics';
import type { Hit } from '../traffic';

const ends = (c: CarBody) => { const r = c.spec.width / 2, half = c.spec.length / 2 - r * 0.95; return { r, half, cs: Math.cos(c.yaw), sn: Math.sin(c.yaw) }; };
/** Side by side cars touch often: a nudge turns them, but does not spin them round. */
const tame = (c: CarBody, hit: () => number) => { const r = c.r, speed = hit(); c.r = r + (c.r - r) * 0.35; return speed; };
/** Two cars that drive by the same physics touch: both are pushed apart and trade their momentum. Returns the hit as `a` feels it. */
export function touch(a: CarBody, b: CarBody): Hit | null {
  const reach = (a.spec.length + b.spec.length) / 2 + 0.5; if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach || Math.abs(a.y - b.y) > 2.5) return null;
  // Each car is three circles in a row; the deepest overlap counts.
  const p = ends(a), q = ends(b), sum = p.r + q.r; let deep = 0, nx = 0, nz = 0, x = 0, z = 0;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    const bx = b.x + q.cs * q.half * j, bz = b.z + q.sn * q.half * j, dx = a.x + p.cs * p.half * i - bx, dz = a.z + p.sn * p.half * i - bz, d = Math.hypot(dx, dz);
    if (sum - d > deep && d > 1e-3) { deep = sum - d; nx = dx / d; nz = dz / d; x = bx + nx * q.r; z = bz + nz * q.r; }
  }
  if (!deep) return null;
  const [ax, az] = a.worldVelocity(), [bx, bz] = b.worldVelocity(), side = a.sideHit(nx, nz), ma = a.spec.mass, mb = b.spec.mass;
  const speed = tame(a, () => a.collide(x, z, nx, nz, deep, bx, bz, mb)); tame(b, () => b.collide(x, z, -nx, -nz, deep, ax, az, ma));
  return speed > 0 ? { speed, jolt: (speed * mb) / (ma + mb), side, x, z } : null;
}
