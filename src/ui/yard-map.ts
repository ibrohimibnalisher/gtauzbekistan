import { CONES, DUMMIES, FINISH, HILL, LANES, planOf, RAILS, ZEBRA } from '../exam/course';
import type { YardView } from '../exam/yard';
import { MAPC } from './mapdraw';

/** The yard under the round map, with the way through the exercise being driven. */
export function drawYard(g: CanvasRenderingContext2D, { test, origin }: YardView, k: number) {
  g.save(); g.translate(origin.x, origin.z); g.fillStyle = MAPC.park; g.fillRect(-60, -60, 290, 290); g.fillStyle = '#39565b'; for (const [x0, z0, x1, z1] of DUMMIES) g.fillRect(x0, z0, x1 - x0, z1 - z0); g.fillStyle = MAPC.road; for (const [x0, z0, x1, z1] of LANES) g.fillRect(x0, z0, x1 - x0, z1 - z0);
  g.fillStyle = 'rgba(12,34,38,.35)'; g.fillRect(7.5, HILL.end, 5, HILL.foot - HILL.end); g.fillStyle = '#e9f3ef'; g.fillRect(7.5, ZEBRA.z0, 5, 1); g.fillRect(7.5, ZEBRA.z1 - 1, 5, 1); g.fillRect(RAILS.x0 + 0.6, 60, 0.5, 32); g.fillRect(RAILS.x1 - 1.1, 60, 0.5, 32); g.fillRect(99.5, FINISH.to, 4.5, 0.8);
  if (test) { g.strokeStyle = MAPC.route; g.lineWidth = 3 / k; g.lineCap = g.lineJoin = 'round'; const { legs } = planOf(test.exercise), now = legs.length === 1 ? 0 : test.going.stood ? 2 : -1; legs.forEach(({ way }, i) => { if (now >= 0 ? i !== now : i > 1) return; g.setLineDash(i === 1 ? [1.6, 1.6] : []); g.beginPath(); way.forEach(([x, z], j) => (j ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }); g.setLineDash([]); }
  g.fillStyle = '#ff8a3c'; for (const c of CONES) { g.beginPath(); g.arc(c.x, c.z, 0.7, 0, 7); g.fill(); } g.restore();
}
