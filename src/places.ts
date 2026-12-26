/** Somewhere the player can stop to do business. x = east, z = south, in metres, at the kerb. */
export type PlaceKind = 'station' | 'workshop' | 'showroom';
export interface Place { id: string; kind: PlaceKind; x: number; z: number }
export type PlaceEvent = { type: 'placeEntered' | 'placeLeft'; place: Place };

/** Every place in the city. */
export const PLACES: Place[] = [];

/** How close the car must stop, in metres, and how fast it may creep before it counts as gone. */
const REACH = 12, STOPPED = 1, CREEP = 6;

/** The place the car has stopped at. A car that only passes by is not there. */
export function placeNear(places: Place[], now: Place | null, x: number, z: number, kmh: number): Place | null {
  const away = (p: Place) => Math.hypot(p.x - x, p.z - z);
  if (now && kmh < CREEP && away(now) < REACH) return now;
  if (kmh > STOPPED) return null;
  return places.reduce<Place | null>((best, p) => (away(p) < (best ? away(best) : REACH) ? p : best), null);
}
