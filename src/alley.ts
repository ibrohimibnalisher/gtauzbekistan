import type { CityMap, Detail } from './world/data';

/**
 * Sayilgoh, the walking street between the square of Amir Temur and Sharof Rashidov street. The map knows its paving;
 * its old trees, lamps and kiosks were looked at in panoramas and are placed here. x = east, z = south, in metres.
 */
export const ALLEY = { x: -150, z: -64.4, dx: -0.9398, dz: -0.3417, length: 540 };
/** `along` the street from its eastern end, `side` to the right of someone who walks west. */
export const onAlley = (along: number, side: number): [number, number] => [ALLEY.x + ALLEY.dx * along - ALLEY.dz * side, ALLEY.z + ALLEY.dz * along + ALLEY.dx * side];
const row = (from: number, step: number) => Array.from({ length: Math.floor((ALLEY.length - from) / step) + 1 }, (_, i) => from + i * step);
export interface AlleySpot { x: number; z: number; /** 1 on the right of the street, -1 on the left. */ side: 1 | -1 }
const spots = (from: number, step: number, off: number, shift: number): AlleySpot[] => ([1, -1] as const).flatMap((side) => row(from + (side < 0 ? shift : 0), step).map((a) => { const [x, z] = onAlley(a, off * side); return { x, z, side }; }));
export const ALLEY_TREES = spots(22, 15, 10.6, 7), ALLEY_LAMPS = spots(16, 30, 8.6, 15), KIOSKS = spots(44, 52, 7.4, 26);
/** The way down to the metro at the head of Mustaqillik avenue: its near left corner, the direction it runs in, and its size. */
export const METRO = { x: 234.1, z: -117.1, dx: 0.835, dz: -0.55, length: 10.2, width: 4.1 };

/** Whether a point is in the way down to the metro or closer to it than `room`. */
export const inMetro = (x: number, z: number, room = 0) => { const a = x - METRO.x, b = z - METRO.z, u = a * METRO.dx + b * METRO.dz, v = b * METRO.dx - a * METRO.dz; return u > -room && u < METRO.length + room && v > -room && v < METRO.width + room; };
/** Adds the trees of the street to a square of the map as it is loaded, and takes away those that stand in the metro entrance: from there on they are trees like all others. */
export function plantAlley(i: number, j: number, size: number, d: Detail): Detail {
  if (Math.floor(METRO.x / size) === i && Math.floor(METRO.z / size) === j) for (let k = d.trees.length - 3; k >= 0; k -= 3) if (inMetro(d.trees[k] / 10, d.trees[k + 1] / 10, 1)) d.trees.splice(k, 3);
  for (const { x, z } of ALLEY_TREES) if (Math.floor(x / size) === i && Math.floor(z / size) === j) d.trees.push(Math.round(x * 10), Math.round(z * 10), 2); return d;
}
/** Makes the kiosks and the metro entrance solid. */
export function buildAlley(map: CityMap) {
  for (const { x, z } of KIOSKS) map.post(x, z, 1.9); for (const { x, z } of ALLEY_LAMPS) map.post(x, z, 0.15);
  const { x, z, dx, dz, length: l, width: w } = METRO, ring = [[x, z], [x + dx * l, z + dz * l], [x + dx * l - dz * w, z + dz * l + dx * w], [x - dz * w, z + dx * w]]; ring.forEach(([a, b], i) => { const [e, f] = ring[(i + 1) % 4]; map.wall(a, b, e, f); });
}
