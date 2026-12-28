import { along, SERVICE, type Arc, type CityMap } from './world/data';
import { wrap } from './world/route';

/** Metres that turning round costs. */
const TURN = 25;
/** The shortest way from `s` metres along an arc to the street the player drives on. It may begin by turning round. */
export function wayTo(map: CityMap, from: Arc, s: number, me: { x: number; z: number; yaw: number; y?: number }, far = 900): Arc[] | null {
  const n = map.nearest(me.x, me.z, 40, (e) => e.cls !== SERVICE, me.y); if (!n) return null;
  const facing = (a: Arc, at: number) => Math.abs(wrap(along(a, a.dir ? a.edge.len - at : at).h - me.yaw));
  // Roadways can lie side by side or on top of each other: every one that the player is on, and drives along, will do.
  const goals = new Set<Arc>([[...map.arcsOf[n.edge.id]].sort((a, b) => facing(a, n.s) - facing(b, n.s))[0]]), r = 25;
  for (const e of map.edgesIn(me.x - r, me.z - r, me.x + r, me.z + r)) { if (e.cls === SERVICE || e === n.edge) continue; const q = map.nearest(me.x, me.z, e.width / 2 + 0.5, (o) => o === e, me.y); if (q) for (const a of map.arcsOf[e.id]) if (facing(a, q.s) < 0.6) goals.add(a); }
  const cost = new Map<Arc, number>([[from, from.edge.len - s]]), prev = new Map<Arc, Arc>(), open = new Set([from]);
  if (!goals.has(from) && from.twin) { cost.set(from.twin, s + TURN); open.add(from.twin); }
  while (open.size) {
    let a!: Arc, best = Infinity; for (const o of open) { const c = cost.get(o)!; if (c < best) { best = c; a = o; } }
    if (goals.has(a)) { const way = [a]; while (prev.has(way[0])) way.unshift(prev.get(way[0])!); return way; }
    if (best > far) return null;
    open.delete(a);
    for (const b of a.out) { if (b.edge.cls === SERVICE) continue; const c = best + b.edge.len; if (c < (cost.get(b) ?? Infinity)) { cost.set(b, c); prev.set(b, a); open.add(b); } }
  }
  return null;
}
