import * as THREE from 'three';
import { type Carving } from './carved';
import { capRing } from './city';
import { type Back, GLAZE, mosaic, outward, plate, portal, row, type Skin, type Spot } from './hastimom';
import { scales } from './kokcha';
import { turned } from './navoi-street';

/** The Minor mosque over the Bozsuv canal: white marble, two portals, a blue dome and two slim minarets. */
export const MINOR = {
  minorHall: { x: -378.6, z: -2704.9, h: 17.2, whole: true }, minorGate: { x: -347.3, z: -2734.1, h: 23.4, whole: true }, minorInner: { x: -375.9, z: -2705.7, h: 23.4, whole: true }, minorDrum: { x: -392.8, z: -2689.5, h: 23.4, whole: true }, minorDome: { x: -392.5, z: -2689.5, h: 33.1, whole: true },
  minorEast: { x: -354.1, z: -2689.8, h: 40, whole: true }, minorNorth: { x: -392.4, z: -2729.6, h: 40, whole: true },
} as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const MARBLE = lin(0xe0e3e6), SHADE = lin(0xc6ccd3), PLINTH = lin(0x86685c), WOOD = lin(0x8a4a28), DARK = lin(0x39434f), LACE = lin(0xb5c0cc), BLUE = [0x2f86b4, 0x3c94c0, 0x2878a4].map(lin), white: Skin = { col: MARBLE, of: 'plain' }, tiles: Skin = { col: GLAZE, of: 'tile' };
const middle = (r: number[]) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [x / r.length / 5, z / r.length / 5]; };

export function carveMinor(kind: string, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number): Spot => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], all = Array.from({ length: n }, (_, i) => P(i)), [x, z] = middle(ring);
  if (kind === 'minorHall') {
    const H = 15; for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)), L = s.l, k = Math.max(1, Math.round(L / 5.4)), back: Back = (a, b, y0, y1, d) => { plate(c, s, { ...white, col: LACE }, a, y0, b, y1, d); const m = (a + b) / 2; s.face(m - 0.7, y0 + 0.5, m + 0.7, y0 + 4.2, d + 0.04, DARK); for (const u of [-0.25, 0.2]) s.face(m + u, y0 + 0.5, m + u + 0.06, y0 + 4.2, d + 0.06, MARBLE); }; s.block(-0.1, 0, L + 0.1, 1.3, 0, 0.4, PLINTH); if (L > 4) { row(c, s, 0, L, 0, 10.6, k, { w: 3, foot: 2.4, spring: 6, top: 8.4, deep: 0.5 }, white, back); for (let q = 0; q < k; q++) { const m = ((q + 0.5) * L) / k; mosaic(c, s, m - 1.7, 11.2, m + 1.7, 13.2, 0.05, 'stars', 2); } } plate(c, s, white, 0, L > 4 ? 10.6 : 0, L, H); s.block(-0.1, 13.8, L + 0.1, 14.2, 0, 0.3, SHADE); s.block(-0.15, H, L + 0.15, H + 0.7, -0.4, 0.4, MARBLE); }
    capRing(c.plain, [ring], H + 0.1, lin(0xc9ccce));
  } else if (kind === 'minorGate' || kind === 'minorInner') portal(c, all, [-392.8, -2689.5], kind === 'minorGate' ? 29 : 26.5, white, { foot: 1.3, w: 0.5, spring: 13, top: 20, edge: 'stars', steps: kind === 'minorGate' ? 0.7 : undefined, back: (s, a, b, d) => { plate(c, s, white, a, 0, b, 20, d); row(c, s, a, b, 9, 13.5, 5, { w: 1.4, foot: 9.4, spring: 11.4, top: 12.6, deep: 0.3 }, white, (u, v, y0, y1, q) => plate(c, s, { ...white, col: LACE }, u, y0, v, y1, q), tiles, d + 0.32); const m = (a + b) / 2; s.block(m - 1.9, 1.3, m + 1.9, 7.4, d, d + 0.2, SHADE); s.block(m - 1.4, 1.3, m + 1.4, 6.4, d + 0.2, d + 0.3, WOOD); for (const u of [a + 0.7, b - 2.1]) mosaic(c, s, u, 2, u + 1.4, 8, d + 0.05, 'chain', 1.4, true); } });
  else if (kind === 'minorDrum') { turned(c, x, z, [[13, 15], [13, 17], [12.2, 17.3], [12.2, 20.8], [12.8, 21.2], [12.8, 22], [11, 22.2]], MARBLE, 40); for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, at = (q: number): Spot => [x + Math.cos(q) * 12.22, z + Math.sin(q) * 12.22], s = c.side(at(t + 0.06), at(t - 0.06)), f = outward(s), g = f[0] * Math.cos(t) + f[2] * Math.sin(t) > 0 ? s : c.side(at(t - 0.06), at(t + 0.06)); g.face(0, 17.8, g.l, 20, 0.06, DARK); g.face(g.l * 0.22, 20, g.l * 0.78, 20.4, 0.06, DARK); } }
  else if (kind === 'minorDome') scales(c, x, z, 11, 22.1, 15.5, 44, BLUE);
  else { // a minaret: a square foot, a slim shaft, a gallery with arches and a blue cap
    turned(c, x, z, [[4.3, 0], [4.3, 9.6], [3.6, 10.2], [3.6, 11]], MARBLE, 8); turned(c, x, z, [[4.6, 0], [4.6, 1.3], [4.3, 1.35]], PLINTH, 8); turned(c, x, z, [[2.5, 10.8], [2.15, 40.5], [2.9, 42], [2.9, 43], [1.9, 43.05], [1.9, 46.6], [2.5, 47.1], [2.5, 47.6], [1.8, 47.7]], MARBLE, 20); for (const y of [14, 20, 26, 32, 38]) turned(c, x, z, [[2.62 - (y - 10) * 0.012, y], [2.62 - (y - 10) * 0.012, y + 0.5]], SHADE, 20);
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; turned(c, x + Math.cos(t) * 1.9, z + Math.sin(t) * 1.9, [[0.36, 43.5], [0.36, 46]], DARK, 6); } scales(c, x, z, 1.8, 47.6, 3.2, 14, BLUE);
  }
}
