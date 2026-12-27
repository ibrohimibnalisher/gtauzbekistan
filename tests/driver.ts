import type { Controls } from '../src/car/physics';
import type { Sim } from '../src/sim';
import { wrap } from '../src/world/route';

/** Keeps to the way the navigator shows, slows down for bends, and stops at `goal`. `cruise` in km/h. */
export function follow(sim: Sim, goal: { x: number; z: number }, cruise = 45): Controls {
  const c = sim.car, r = sim.route, left = Math.hypot(goal.x - c.x, goal.z - c.z); let aim: { x: number; z: number } = goal, bend = 0;
  if (r) {
    const at = (s: number) => { let i = 0; while (i < r.cum.length - 2 && r.cum[i + 1] < s) i++; const t = Math.min(1, Math.max(0, (s - r.cum[i]) / (r.cum[i + 1] - r.cum[i] || 1))); return { x: r.pts[2 * i] + (r.pts[2 * i + 2] - r.pts[2 * i]) * t, z: r.pts[2 * i + 1] + (r.pts[2 * i + 3] - r.pts[2 * i + 1]) * t }; };
    let s = 0, best = Infinity; for (let q = 0; q < r.len; q += 3) { const p = at(q), d = Math.hypot(p.x - c.x, p.z - c.z); if (d < best) { best = d; s = q; } }
    if (left > 14) aim = at(Math.min(r.len, s + 5 + c.kmh * 0.12)); const way = (q: number) => { const a = at(q), b = at(q + 4); return Math.atan2(b.z - a.z, b.x - a.x); };
    for (let q = s; q < Math.min(r.len - 8, s + 8 + c.kmh * 0.6); q += 5) bend = Math.max(bend, Math.abs(wrap(way(q + 6) - way(q))));
  }
  const want = left < 9 ? 0 : Math.min(cruise, bend > 0.35 ? 16 : bend > 0.15 ? 26 : 99, 6 + left * 0.9), off = wrap(Math.atan2(aim.z - c.z, aim.x - c.x) - c.yaw), over = c.kmh - want;
  return { throttle: over < -1 ? 0.6 : 0, brake: over > 3 && c.kmh > 0.5 ? Math.min(0.6, over / 25 + 0.15) : 0, steer: Math.max(-1, Math.min(1, off * 2.2)), handbrake: want === 0 && c.kmh < 3, nitro: false };
}
