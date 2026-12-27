import * as THREE from 'three';
import { type Carving } from './carved';
import { capRing } from './city';
import { bulb, glazed, turned } from './navoi-street';
import { scales } from './kokcha';

/** The National Park by Beshyogʻoch: the parliament with its colonnade and blue dome, and the rotunda of Alisher Navoiy. */
export const MILLIY = {
  majlis: { x: -3425.4, z: 614, h: 16, whole: true }, majlisRoof: { x: -3425.3, z: 613.7, h: 20, whole: true }, majlisDome: { x: -3424.4, z: 611.4, h: 27, whole: true },
  navoiyFoot: { x: -3215.9, z: 812, h: 8, whole: true }, navoiyMid: { x: -3215.9, z: 811.8, h: 9, whole: true }, navoiyTop: { x: -3215.8, z: 812.3, h: 10, whole: true },
} as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WHITE = lin(0xdfe0de), STONE = lin(0xb9bdc4), GREY = lin(0x8f959d), GRANITE = lin(0x7d6a62), GOLD = [lin(0x9a7a30), lin(0xb08d3c), lin(0x846626)], BLUE = [0x3f7fb0, 0x4a8dbd, 0x356f9e].map(lin), GILT = lin(0xc9a13d), BRONZE = lin(0x4b4338);
const middle = (r: number[]) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [x / r.length / 5, z / r.length / 5]; };
const walls = (ring: number[], c: Carving) => { const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10]; return Array.from({ length: n }, (_, i) => c.side(P(i), P(i + 1))).filter((s) => s.l > 0.05); };
/** Ribs of white over a blue dome, a spike of gold on top. */
function ribbed(c: Carving, x: number, z: number, r: number, y: number, h: number) { scales(c, x, z, r, y, h, 36, BLUE); turned(c, x, z, [[r * 0.13, y + h * 0.96], [r * 0.13, y + h * 1.04], [0.05, y + h * 1.08]], GILT, 12); turned(c, x, z, bulb(r * 0.05, y + h * 1.08, r * 0.09), GILT, 8); turned(c, x, z, [[0.07, y + h * 1.1], [0.02, y + h * 1.5]], GILT, 5); }

export function carveMilliy(kind: string, ring: number[], c: Carving) {
  if (kind === 'majlis') for (const s of walls(ring, c)) { const L = s.l; s.face(0, 0, L, 16, 0, GREY); s.block(-0.4, 0, L + 0.4, 1.8, 0, 1.2, GRANITE); if (L > 6) { glazed(c, s, 0.6, L - 0.6, 1.8, 14.4, GOLD, { step: 2.6, floor: 4.2, d: 0.1 }); for (let u = 0; u < L; u += 6.6) s.block(u, 1.8, u + 0.35, 15, 0, 0.35, WHITE); } }
  else if (kind === 'majlisRoof') { // a deep white cornice carried by square columns
    for (const s of walls(ring, c)) { const L = s.l, n = Math.max(1, Math.round(L / 8.2)); s.block(0, 15.2, L, 16, -10, 0, WHITE); s.face(0, 16, L, 20.4, 0, STONE); s.block(-0.4, 15.9, L + 0.4, 16.5, 0, 0.45, WHITE); s.block(-0.5, 19.8, L + 0.5, 20.6, -0.3, 0.55, WHITE); for (let u = 1.4; u < L - 1; u += 1.4) s.face(u, 16.6, u + 0.07, 19.7, 0.03, GREY); if (L > 12) for (let i = 0; i <= n; i++) { const u = 1.2 + (i * (L - 2.4)) / n; s.block(u - 0.62, 0.5, u + 0.62, 15.2, -1.9, -0.65, WHITE); s.block(u - 0.85, 14.4, u + 0.85, 15.2, -2.1, -0.4, WHITE); s.block(u - 0.85, 0, u + 0.85, 0.9, -2.1, -0.4, GRANITE); } if (L > 60) { const m = L / 2; for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) s.block(m + i * 3 - 0.6, 17.4, m + i * 3 + 0.6, 18.9, 0, 0.14, GILT); } }
    capRing(c.plain, [ring], 20.3, lin(0x9da1a4)); const [x, z] = middle(ring); turned(c, x, z, [[2.4, 16.4], [2.4, 16.5]], GILT, 12);
  } else if (kind === 'majlisDome') { const [x, z] = middle(ring); turned(c, x, z, [[17.4, 20.3], [17.4, 21.6], [18.2, 21.8], [18.2, 22.5], [17, 22.6]], WHITE, 36); ribbed(c, x, z, 16.6, 22.5, 7.2); }
  else if (kind === 'navoiyFoot') { // eight thin columns, a white ring and a ribbed dome over the poet; it stands on a mound with steps
    const [x, z] = middle(ring), Y = 3.4; for (let i = 0; i < 9; i++) turned(c, x, z, [[13.4 - i * 0.62, i * (Y / 9)], [13.4 - i * 0.62, (i + 1) * (Y / 9)], [12.8 - i * 0.62, (i + 1) * (Y / 9)]], i % 2 ? STONE : GREY, 32); turned(c, x, z, [[8, Y], [0, Y + 0.01]], STONE, 32);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; turned(c, x + Math.cos(a) * 5.1, z + Math.sin(a) * 5.1, [[0.6, Y], [0.6, Y + 0.5], [0.36, Y + 0.7], [0.32, Y + 11.2], [0.62, Y + 11.8]], WHITE, 10); }
    turned(c, x, z, [[4.2, Y + 11.8], [6.6, Y + 11.85], [7.6, Y + 13.6], [7.6, Y + 14.7], [5.4, Y + 14.8]], WHITE, 32); turned(c, x, z, [[4.9, Y + 14.8], [4.9, Y + 15.9]], STONE, 28); ribbed(c, x, z, 4.8, Y + 15.9, 5);
    turned(c, x, z, [[1, Y], [1, Y + 1.5], [0.8, Y + 1.6], [0.01, Y + 1.61]], GRANITE, 4); turned(c, x, z, [[0.75, Y + 1.6], [0.5, Y + 3.6], [0.62, Y + 5], [0.25, Y + 5.5], [0.3, Y + 5.9], [0.36, Y + 6.2], [0.05, Y + 6.6]], BRONZE, 12);
  }
}
