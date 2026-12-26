import { along, SERVICE, type Arc, type CityMap } from './world/data';
import { wrap } from './world/route';

/** Metres that turning round costs. */
const TURN = 25;
/** The shortest way from `s` metres along an arc to the street the player drives on. It may begin by turning round. */
export function wayTo(map: CityMap, from: Arc, s: number, me: { x: number; z: number; yaw: number }, far = 900): Arc[] | null {
  const n = map.nearest(me.x, me.z, 40, (e) => e.cls !== SERVICE); if (!n) return null;
  const facing = (a: Arc) => Math.abs(wrap(along(a, a.dir ? a.edge.len - n.s : n.s).h - me.yaw));
  const goal = map.arcs.filter((a) => a.edge.id === n.edge.id).sort((a, b) => facing(a) - facing(b))[0];
  const cost = new Map<Arc, number>([[from, from.edge.len - s]]), prev = new Map<Arc, Arc>(), open = new Set([from]);
  if (from !== goal && from.twin) { cost.set(from.twin, s + TURN); open.add(from.twin); }
  while (open.size) {
    let a!: Arc, best = Infinity; for (const o of open) { const c = cost.get(o)!; if (c < best) { best = c; a = o; } }
    if (a === goal) { const way = [a]; while (prev.has(way[0])) way.unshift(prev.get(way[0])!); return way; }
    if (best > far) return null;
    open.delete(a);
    for (const b of a.out) { if (b.edge.cls === SERVICE) continue; const c = best + b.edge.len; if (c < (cost.get(b) ?? Infinity)) { cost.set(b, c); prev.set(b, a); open.add(b); } }
  }
  return null;
}
