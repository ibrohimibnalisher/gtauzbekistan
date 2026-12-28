import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { type Spot } from './hastimom';
import { glazed } from './navoi-street';

/** The National Bank on Amir Temur street: a tower of blue glass between white corners, and the bent glass house with two stone slabs in its middle. */
export const YUNUSOBOD = {
  nbuTower: { x: 320.2, z: -2743.2, h: 108, whole: true }, nbuSlabNorth: { x: 228.5, z: -2796.1, h: 65, whole: true }, nbuSlabSouth: { x: 214.7, z: -2813.9, h: 65, whole: true }, nbuMiddle: { x: 223.9, z: -2807.4, h: 60, whole: true },
  nbuWingEast: { x: 235.7, z: -2774.6, h: 55, whole: true }, nbuBrowEast: { x: 244.6, z: -2776.6, h: 60, whole: true }, nbuWingWest: { x: 211.2, z: -2843.1, h: 55, whole: true }, nbuBrowWest: { x: 219.1, z: -2846.5, h: 60, whole: true },
} as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const BLUE = [0x2a6592, 0x3372a2, 0x245a86].map(lin), STONE = lin(0xc6c2bb), JOINT = lin(0xaeaaa3), DARK = lin(0x1c2733), GOLD = lin(0xc9a65a), ROOF = lin(0x8a8d90);
const spots = (ring: number[]) => { const P: Spot[] = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, ring[i + 1] / 10]); return P; };
const slab = (s: Side, H: number) => { s.face(0, 0, s.l, H, 0, STONE); for (let y = 3.4; y < H; y += 3.4) s.face(0, y, s.l, y + 0.06, 0.02, JOINT); };

/** N, B and U in gold bars, `y` above the ground, their middle at `m`. */
function letters(s: Side, m: number, y: number, h: number) {
  const w = h * 0.62, t = h * 0.17, gap = h * 1.02, bar = (u0: number, y0: number, u1: number, y1: number) => s.block(m - u1, y + y0, m - u0, y + y1, 0.5, 0.8, GOLD); // seen from the street a wall runs from right to left
  const n = -gap - w / 2; bar(n, 0, n + t, h); bar(n + w - t, 0, n + w, h); for (let i = 0; i < 6; i++) bar(n + t * 0.6 + (i * (w - t * 1.8)) / 6, h - ((i + 1) * h) / 6, n + t * 1.6 + (i * (w - t * 1.8)) / 6, h - (i * h) / 6);
  const b = -w / 2; bar(b, 0, b + t, h); for (const q of [0, 0.415, 0.83]) bar(b + t, q * h, b + w * 0.85, q * h + t); bar(b + w * 0.78, t * 0.7, b + w, h * 0.45); bar(b + w * 0.72, h * 0.54, b + w * 0.94, h - t * 0.7);
  const u = gap - w / 2; bar(u, t * 0.6, u + t, h); bar(u + w - t, t * 0.6, u + w, h); bar(u + t * 0.5, 0, u + w - t * 0.5, t);
}
function tower(c: Carving, P: Spot[]) {
  // On the map the corners are cut in; in truth they are flat white walls with a strip of glass.
  const long = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 12; }), O: Spot[] = []; P.forEach((p, i) => { if (long[i] || long[(i + P.length - 1) % P.length]) O.push(p); });
  const H = 108; for (let i = 0; i < O.length; i++) {
    const s = c.side(O[i], O[(i + 1) % O.length]), L = s.l; slab(s, H); s.block(-0.05, H - 0.8, L + 0.05, H + 1.2, -0.5, 0.12, STONE);
    if (L < 12) { glazed(c, s, L * 0.36, L * 0.64, 4, H - 4, BLUE, { step: 1.4, floor: 3.4, d: 0.04 }); for (let y = 12; y < H - 6; y += 3.4) s.face(L * 0.84, y, L * 0.84 + 0.7, y + 0.9, 0.04, DARK); continue; }
    const a = 2.1, b = L - 2.1; for (const [y0, y1, d] of [[9, 44, 0.3], [45.2, 57, 0.55], [58.2, H - 14, 0.3], [H - 12.8, H, 0.6]]) { glazed(c, s, a, b, y0, y1, BLUE, { step: 1.5, floor: 3.4, d }); s.block(a, y0 - 1.2, b, y0, 0, d * 0.5, DARK); }
    // The glass goes on above the roof and ends in a pointed bow with two shoulders.
    const m = L / 2, r = m - a, top = (u: number) => { const t = Math.abs(u - m) / r; return H + (t < 0.56 ? 3.4 + 4.6 * (1 - (t / 0.56) ** 1.9) : 3.4 * Math.sqrt(Math.max(0, 1 - ((t - 0.56) / 0.44) ** 2))); }, k = 18, out = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]), back = out.map((v) => -v);
    for (let j = 0; j < k; j++) { const u = a + ((b - a) * j) / k, w = a + ((b - a) * (j + 1)) / k; s.fan(s.at(u, H, 0.6), s.at(u, top(u), 0.6), s.at(w, top(w), 0.6), s.at(w, H, 0.6), out, BLUE[j % 3]); s.fan(s.at(u, H, -0.2), s.at(u, top(u), -0.2), s.at(w, top(w), -0.2), s.at(w, H, -0.2), back, BLUE[2]); s.fan(s.at(u, top(u), -0.2), s.at(u, top(u), 0.6), s.at(w, top(w), 0.6), s.at(w, top(w), -0.2), [0, 1, 0], BLUE[1]); }
    letters(s, m, H - 7.6, 4.6);
  }
  capRing(c.plain, [O.flatMap((p) => [p[0] * 10, p[1] * 10])], H, ROOF);
}
/** How far a wall is from the middle of its bend, from 0 to 1. */
const bend = (P: Spot[]) => { const X = P.reduce((t, p) => t + p[0], 0) / P.length, Z = P.reduce((t, p) => t + p[1], 0) / P.length, far = Math.max(...P.map((p) => Math.hypot(p[0] - X, p[1] - Z))); return (a: Spot, b: Spot) => Math.hypot((a[0] + b[0]) / 2 - X, (a[1] + b[1]) / 2 - Z) / far; };

export function carveYunusobod(kind: string, ring: number[], c: Carving) {
  const P = spots(ring), k = kind as keyof typeof YUNUSOBOD, n = P.length; if (k === 'nbuTower') return tower(c, P);
  const H = YUNUSOBOD[k].h, off = bend(P), each = (f: (s: Side, a: Spot, b: Spot) => void) => { for (let i = 0; i < n; i++) { const s = c.side(P[i], P[(i + 1) % n]); if (s.l > 0.05) f(s, P[i], P[(i + 1) % n]); } };
  if (k === 'nbuSlabNorth' || k === 'nbuSlabSouth') each((s) => { slab(s, H); if (s.l > 6) for (const t of [0.3, 0.7]) glazed(c, s, s.l * t - 0.8, s.l * t + 0.8, 3, H - 6, BLUE, { step: 1.6, floor: 3.4, d: 0.04 }); s.block(-0.05, H - 0.6, s.l + 0.05, H + 0.6, -0.4, 0.15, STONE); });
  // The brow of the upper floors hangs before the wing, its lower edge cut in steps towards the middle.
  else if (k === 'nbuBrowEast' || k === 'nbuBrowWest') { each((s, a, b) => { const y = 38 + 3.6 * Math.round(3 * (1 - Math.min(1, off(a, b)))); glazed(c, s, 0, s.l, y, H, BLUE, { step: 1.6, floor: 3.4, d: 0 }); s.block(0, y - 0.5, s.l, y, -2, 0.05, DARK); glazed(c, s, 0, s.l, 4, y - 0.5, BLUE, { step: 1.6, floor: 3.4, d: -1.6 }); }); }
  else each((s, a, b) => { s.face(0, 0, s.l, 4, 0, STONE); glazed(c, s, 0, s.l, 4, H, BLUE, { step: 1.6, floor: 3.4, d: 0 }); if (s.l > 9) return; const y = 38 + 3.6 * Math.round(4 * (1 - Math.min(1, off(a, b) * 1.1))); glazed(c, s, 0, s.l, y, H + 1, BLUE, { step: 1.6, floor: 3.4, d: 0.9 }); s.block(0, y - 0.6, s.l, y, 0, 0.95, DARK); });
  capRing(c.plain, [ring], H, ROOF);
}
