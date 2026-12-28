import type { LocalName } from '../career/checkpoints';
import { placesOn } from '../places';
import { along, laneOffset, Surf, type Arc, type CityMap, type Edge } from '../world/data';

/** A spot where someone gets in or out. x, z is in the right-hand lane, `kerb` where they stand on the pavement. */
export interface Stop { name: LocalName; x: number; z: number; heading: number; kerb: { x: number; z: number } }

/** Metres: from a junction, from a roadside place, from the edge of the city, and between two stops. */
const CLEAR = { junction: 16, place: 30, edge: 150, stops: 110, sameStreet: 330 };
const quiet = (e: Edge) => e.cls <= 5 && !e.link && !e.h && e.len > 2 * CLEAR.junction + 6;

/** The spot on this side of the street nearest to `near` metres along it where the pavement is free. */
function spotOn(map: CityMap, arc: Arc, near: number, name: LocalName): Stop | null {
  const { edge } = arc;
  for (let step = 0; step < edge.len; step += 4) for (const s of step ? [near - step, near + step] : [near]) {
    if (s < CLEAR.junction || s > edge.len - CLEAR.junction) continue;
    const lane = along(arc, s, laneOffset(arc, 0)); if (!map.holds(lane.x, lane.z, CLEAR.edge)) continue;
    if (placesOn(map).some((p) => Math.hypot(p.x - lane.x, p.z - lane.z) < CLEAR.place)) continue;
    for (const out of [1.2, 1.8, 2.6]) {
      const { x, z } = along(arc, s, edge.width / 2 + out), g = map.surface(x, z);
      if (g === Surf.Road || g === Surf.Water || map.contacts(x, z, 0.7).length) continue;
      return { name, x: lane.x, z: lane.z, heading: lane.h, kerb: { x, z } };
    }
  }
  return null;
}
/** The stop that serves a point of the city: on the nearest street that has room, on the side of the point if it can be. */
function stopNear(map: CityMap, open: Set<number>, x: number, z: number, name: LocalName): Stop | null {
  const tried = new Set<number>();
  for (let i = 0; i < 8; i++) {
    const n = map.nearest(x, z, 260, (e) => quiet(e) && !tried.has(e.id)); if (!n) return null; tried.add(n.edge.id);
    const at = (a: Arc) => (a.dir ? n.edge.len - n.s : n.s), side = (a: Arc) => { const p = along(a, at(a), 3); return Math.hypot(p.x - x, p.z - z); };
    for (const arc of map.arcsOf[n.edge.id].filter((a) => open.has(a.id)).sort((a, b) => side(a) - side(b))) { const s = spotOn(map, arc, at(arc), name); if (s) return s; }
  }
  return null;
}

const known = new WeakMap<CityMap, { stops: Stop[]; cafes: Stop[] }>();
/** Cafés that exist only in this game, spread over the city. */
const CAFES: { name: LocalName; x: number; z: number }[] = [
  { name: ['“Qirq qozon” oshxonasi', 'Столовая «Кырк казан»', 'Qirq Qozon canteen'], x: 330, z: -230 },
  { name: ['“Oltin kapgir” osh markazi', 'Центр плова «Олтин капгир»', 'Oltin Kapgir plov house'], x: -420, z: 420 },
  { name: ['“Sakkiz tandir” somsaxonasi', 'Самсахона «Саккиз тандыр»', 'Sakkiz Tandir samsa bakery'], x: 640, z: -760 },
  { name: ['“Zira bobo” choyxonasi', 'Чайхана «Зира бобо»', 'Zira Bobo teahouse'], x: -760, z: -640 },
  { name: ['“Chorraha lagʻmon”', '«Чорраха лагман»', 'Chorraha Lagman'], x: 760, z: 560 },
  { name: ['“Tungi shashlik”', '«Тунги шашлык»', 'Tungi Shashlik'], x: -900, z: 760 },
  { name: ['“Yetti xil manti”', '«Етти хил манты»', 'Yetti Xil Manti'], x: 150, z: 860 },
];
/** Streets one can both reach from the middle of the city and come back from: at its edge some lead only out or only in. */
function connected(map: CityMap): Set<number> {
  const next = (a: Arc) => (a.out.length ? a.out : a.twin ? [a.twin] : []), back = new Map<number, Arc[]>();
  for (const a of map.arcs) for (const o of next(a)) { const b = back.get(o.id); if (b) b.push(a); else back.set(o.id, [a]); }
  const middle = map.nearest(0, 0, 400, quiet)!.edge, spread = (go: (a: Arc) => Arc[]) => { const seen = new Set<number>(), todo = map.arcsOf[middle.id].slice(0, 1); for (let a; (a = todo.pop()); ) if (!seen.has(a.id)) { seen.add(a.id); todo.push(...go(a)); } return seen; };
  const out = spread(next), home = spread((a) => back.get(a.id) ?? []); return new Set([...out].filter((id) => home.has(id)));
}
/** The stop where the story sends the player: the nearest there is to a point of the city. */
export function stopAt(map: CityMap, at: { x: number; z: number; name: LocalName }): Stop {
  const { stops } = cityStops(map), far = (s: Stop) => Math.hypot(s.x - at.x, s.z - at.z); return { ...stops.reduce((a, b) => (far(b) < far(a) ? b : a)), name: at.name };
}
/** Stops at the places on the map and along the named streets, and the cafés. The same map always gives the same ones. */
export function cityStops(map: CityMap): { stops: Stop[]; cafes: Stop[] } {
  if (map.city?.stops) return map.city; const old = known.get(map); if (old) return old;
  const open = connected(map), stops: Stop[] = [], far = (s: Stop, all: Stop[], d: number) => all.every((o) => Math.hypot(o.x - s.x, o.z - s.z) >= d);
  for (const [uz, ru, en, x, z] of map.raw.places) { const s = stopNear(map, open, x / 10, z / 10, [uz, ru, en]); if (s) stops.push(s); }
  for (const e of map.edges) {
    if (e.name < 0 || !quiet(e)) continue;
    const arcs = map.arcsOf[e.id].filter((a) => open.has(a.id)); if (!arcs.length) continue;
    const name = map.raw.names[e.name], s = spotOn(map, arcs[e.id % arcs.length], e.len / 2, name);
    if (s && far(s, stops, CLEAR.stops) && far(s, stops.filter((o) => o.name === name), CLEAR.sameStreet)) stops.push(s);
  }
  const cafes = CAFES.flatMap((c) => stopNear(map, open, c.x, c.z, c.name) ?? []), all = { stops, cafes }; known.set(map, all); return all;
}
