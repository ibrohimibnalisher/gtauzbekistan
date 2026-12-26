import type { CityMap } from './world/data';

/** Somewhere the player can stop to do business. x = east, z = south, in metres, at the kerb. */
export type PlaceKind = 'station' | 'workshop' | 'showroom';
/** `heading` is the direction of the traffic at this kerb; the lot lies to its right. Without it nothing is built. */
export interface Place { id: string; kind: PlaceKind; x: number; z: number; heading?: number }
export type PlaceEvent = { type: 'placeEntered' | 'placeLeft'; place: Place };

/**
 * Every place in the city. The map names no fuel stations or workshops, so these spots are ours: straight kerbs with
 * room for a lot between the street and the next building, tree or lamp.
 */
export const PLACES: Place[] = [
  { id: 'station-square', kind: 'station', x: -47.7, z: 260.4, heading: 1.733 },
  { id: 'station-mustaqillik', kind: 'station', x: 598.5, z: -361.1, heading: 2.609 },
  { id: 'station-north', kind: 'station', x: 98.8, z: -685.8, heading: 1.732 },
  { id: 'station-rashidov', kind: 'station', x: -787.9, z: -436.8, heading: -1.238 },
  { id: 'station-karimov', kind: 'station', x: -874.7, z: 240.7, heading: 0.3 },
  { id: 'station-mahtumquli', kind: 'station', x: 871.9, z: 354.1, heading: 0.363 },
  { id: 'station-azimov', kind: 'station', x: 566.7, z: 959.7, heading: 2.45 },
  { id: 'station-south', kind: 'station', x: -381.8, z: 1195, heading: 2.431 },
  { id: 'workshop-centre', kind: 'workshop', x: 458.6, z: 171.8, heading: 0.352 },
  { id: 'workshop-south', kind: 'workshop', x: -368.3, z: 622.5, heading: -1.784 },
  { id: 'workshop-west', kind: 'workshop', x: -1257.4, z: -1108.5, heading: 1.682 },
  { id: 'workshop-north', kind: 'workshop', x: 1239.7, z: -1208.4, heading: 0.483 },
  { id: 'workshop-east', kind: 'workshop', x: 1049.1, z: 1069.9, heading: 2.348 },
  { id: 'workshop-far-west', kind: 'workshop', x: -925.7, z: 908.5, heading: 0.891 },
  { id: 'showroom-centre', kind: 'showroom', x: 293.2, z: 590.7, heading: -0.861 },
  { id: 'showroom-south', kind: 'showroom', x: 54, z: 1005.4, heading: -2.269 },
];

/** The lot, in metres: along the kerb, away from it, and how far from the kerb the driving lane and the pumps are. */
export const LOT = { length: 15, depth: 9, lane: 2.4, island: 5 };
/** A building across the whole back of the lot. */
const HALL = [5.9, 8].flatMap((y) => [-6.2, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8, 6.2].map((x): [number, number, number] => [x, y, 0.95]));
/** What stands in a lot and stops a car: x along the street, y away from the kerb, and a radius. */
const SOLID: Partial<Record<PlaceKind, [x: number, y: number, radius: number][]>> = {
  station: [[-4.6, LOT.island, 0.3], [-2, LOT.island, 0.55], [2, LOT.island, 0.55], [4.6, LOT.island, 0.3], [7, 1, 0.45], [-2.4, 8.2, 0.9], [-0.8, 8.2, 0.9], [0.8, 8.2, 0.9], [2.4, 8.2, 0.9]],
  workshop: HALL,
  showroom: HALL,
};
/** Pools of light over the lots after dark. */
export const lotLights = (places: readonly Place[]) => places.flatMap((p) => p.heading === undefined ? [] : [{ x: p.x - Math.sin(p.heading) * LOT.island, z: p.z + Math.cos(p.heading) * LOT.island, r: 15 }]);
const built = new WeakMap<CityMap, Set<Place>>();
/** Makes the buildings of these places solid, once on each map. */
export function buildPlaces(map: CityMap, places: readonly Place[]) {
  const done = built.get(map) ?? new Set(); built.set(map, done);
  for (const p of places) {
    if (p.heading === undefined || done.has(p)) continue; done.add(p);
    const c = Math.cos(p.heading), s = Math.sin(p.heading);
    for (const [x, y, r] of SOLID[p.kind] ?? []) map.post(p.x + c * x - s * y, p.z + s * x + c * y, r);
  }
}

/** How close the car must stop, in metres, and how fast it may creep before it counts as gone. */
const REACH = 12, STOPPED = 1, CREEP = 6;

/** The place the car has stopped at. A car that only passes by is not there. */
export function placeNear(places: readonly Place[], now: Place | null, x: number, z: number, kmh: number): Place | null {
  const away = (p: Place) => Math.hypot(p.x - x, p.z - z);
  if (now && kmh < CREEP && away(now) < REACH) return now;
  if (kmh > STOPPED) return null;
  return places.reduce<Place | null>((best, p) => (away(p) < (best ? away(best) : REACH) ? p : best), null);
}
