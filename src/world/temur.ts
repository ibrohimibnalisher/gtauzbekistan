import { type Carving, type Front, type Metal, type Side } from './carved';
import { lin } from './city';

/** Buildings of Amir Temur street north of the square, measured and drawn in the way of centre.ts. */
const storeys = (n: number, y: number, step: number, o: { u?: number; w: number; h: number; trim?: number; bars?: number }) => Array.from({ length: n }, (_, i) => ({ u: o.u, w: o.w, y0: y + i * step, y1: y + i * step + o.h, trim: o.trim, bars: o.bars ?? 1 }));
/** The law university: two pale yellow storeys with white pilasters under a blue-green roof. */
const LAW: Front = {
  height: 11, bay: 3.9, smooth: true, wall: 0xe9d188, trim: 0xf6f3ea, frame: 0x5a3d2a, base: { h: 1.1, col: 0x9a8d7c }, pier: { every: 1, w: 0.55, col: 0xf4f0e4, from: 1.1 },
  openings: [{ w: 1.7, y0: 1.7, y1: 4.2, trim: 0.14, bars: 2 }, { w: 1.7, y0: 6.3, y1: 8.9, trim: 0.14, bars: 2 }], bands: [{ y: 5.1, h: 0.35, out: 0.25 }, { y: 10.3, h: 0.6, out: 0.7, teeth: 0.8 }],
};
/** The tower hotel: a hollow side of glass between stone fins, the rest grey panels. */
const FLOORS = 16, GLAZED: Front = { height: 60, bay: 2.9, smooth: true, wall: 0x31575e, trim: 0xd5d2c8, frame: 0x2a4248, base: { h: 0.5, col: 0x7d746a }, openings: [], bands: [{ y: 58.6, h: 1.4, out: 0.4, col: 0xd8d4c9 }] };
const PANELS: Front = { height: 60, bay: 3, smooth: true, wall: 0xbfc1bd, trim: 0xd5d2c8, frame: 0x3a464a, base: { h: 0.5, col: 0x7d746a }, openings: storeys(FLOORS, 6.9, 3.3, { w: 1.7, h: 1.75 }), bands: [{ y: 58.6, h: 1.4, out: 0.4, col: 0xd8d4c9 }] };
const FOOT: Front = { height: 6.4, bay: 4.4, smooth: true, wall: 0xd9d2c2, trim: 0xe6e0d2, frame: 0x2b3336, base: { h: 0.5, col: 0x7d746a }, openings: [{ w: 3.6, y0: 0.5, y1: 4.1, bars: 2 }], bands: [{ y: 5.2, h: 0.3, out: 0.35 }, { y: 6, h: 0.4, out: 0.25 }] };
const HALL: Front = { height: 11, bay: 4.4, smooth: true, wall: 0xa58a6c, trim: 0xd9d2c2, frame: 0x2b3336, base: { h: 0.5, col: 0x7d746a }, openings: [{ w: 3, y0: 0.6, y1: 4.2, bars: 2 }, { w: 3, y0: 6.6, y1: 9.2, bars: 2 }], bands: [{ y: 5.2, h: 0.4, out: 0.35 }, { y: 10.4, h: 0.6, out: 0.35 }] };
const DRUM: Front = { height: 10.4, bay: 3.4, smooth: true, wall: 0xd9d2c2, trim: 0xe6e0d2, frame: 0x3b4a4e, base: { h: 0.6, col: 0x7d746a }, openings: [{ w: 2.6, y0: 0.6, y1: 8.8, bars: 2 }], pier: { every: 1, w: 0.5 }, bands: [{ y: 9.6, h: 0.8, out: 0.6 }] };
/** No. 1A: eight storeys of light panels cut by long strips of windows. */
const STRIPS: Front = { height: 33.5, bay: 6, smooth: true, wall: 0xcfd2d0, trim: 0xdfe1de, frame: 0x59646a, base: { h: 0.8, col: 0x7c7f7d }, openings: [{ w: 5.4, y0: 0.9, y1: 3.5, bars: 3 }, ...storeys(7, 5.4, 4, { w: 5.8, h: 1.9, bars: 4 })], bands: [{ y: 4.1, h: 0.3, out: 0.3 }, { y: 32.6, h: 0.9, out: 0.25 }] };
const BLANK: Front = { ...STRIPS, bay: 99, openings: [] };
/** No. 25: ribs of pale metal from the pavement to the crown. */
const RIBBED: Front = { height: 45, bay: 1.7, smooth: true, wall: 0xc3c8c8, trim: 0xe3e6e5, frame: 0x4a555b, base: { h: 0.6, col: 0x6d6f6e }, openings: storeys(12, 5.2, 3.2, { w: 1, h: 1.9, bars: 0 }), pier: { every: 1, w: 0.42, col: 0xe3e6e5, from: 4 }, bands: [{ y: 3.7, h: 0.6, out: 0.5 }, { y: 44, h: 1, out: 0.4 }] };
/** No. 4: peach walls, white glazed balconies and a white board over the shops. */
const PEACH: Front = { height: 14.6, bay: 3.9, wall: 0xf0c9a4, trim: 0xf4f2ec, frame: 0xeceeea, base: { h: 0.4, col: 0x7d746a }, openings: [{ w: 3.3, y0: 0.4, y1: 3, bars: 2 }, ...storeys(3, 5.4, 3.1, { w: 1.7, h: 1.6 })], bands: [{ y: 3.3, h: 0.95, out: 0.9, col: 0xeef0ee }, { y: 14.1, h: 0.5, out: 0.4 }] };
const STALLS: Front = { height: 4, bay: 4, smooth: true, wall: 0xd8d9d5, trim: 0xeef0ee, frame: 0x34393c, base: { h: 0.5, col: 0x7d746a }, openings: [{ w: 3.5, y0: 0.25, y1: 2.75, bars: 2 }], bands: [{ y: 2.95, h: 0.95, out: 0.7, col: 0xeef0ee }] };
/** No. 24: a wall of silver stars over a tall hall of glass. */
const STARS: Front = { height: 29.6, bay: 99, smooth: true, wall: 0x3a4348, trim: 0xe3e5e3, frame: 0x2b3336, base: { h: 0.9, col: 0x5b4238 }, openings: [], bands: [{ y: 6.9, h: 0.85, out: 0.5, col: 0xa33a30 }] };
/** No. 5A: dark brown brick with pale stripes and white balconies, red granite below and a dark roof. */
const BRICKS: Front = { height: 20.6, bay: 3.6, wall: 0x6e4a38, trim: 0xd2b78e, frame: 0xe6e6e0, base: { h: 0.6, col: 0x54302a }, openings: [{ w: 2.7, y0: 0.7, y1: 3.2, bars: 2 }, ...storeys(5, 5, 3.1, { w: 1.6, h: 1.65 })], bands: [{ y: 3.7, h: 0.4, out: 0.35, col: 0x8a4a40 }, ...[0, 1, 2, 3, 4].map((i) => ({ y: 7.2 + i * 3.1, h: 0.35, out: 0.05, col: 0xd2b78e })), { y: 20, h: 0.6, out: 0.6 }] };
/** The nursery school between the yards. */
const NURSERY: Front = { height: 7.2, bay: 3.4, wall: 0xf0e3bf, trim: 0xf8f5ea, frame: 0xf0f0ea, base: { h: 0.6, col: 0x9a8d7c }, openings: storeys(2, 1.3, 3.2, { w: 1.9, h: 1.7, trim: 0.1 }), bands: [{ y: 6.8, h: 0.4, out: 0.5 }] };
const TEAL: Metal = { col: 0x2e6c78, rise: 4, solar: true }, RED: Metal = { col: 0xa8412f, rise: 2.4 }, MANSARD: Metal = { col: 0x3b3432, rise: 3.2, pitch: 0.9 };

export const TEMUR = {
  law: { x: 35.6, z: -335.4, whole: true }, northPalace: { x: 0.1, z: -571.4, h: 60, whole: true }, palaceFoot: { x: 3, z: -530, h: 6, whole: true }, palaceHall: { x: 24.4, z: -530.1, h: 11, whole: true }, palaceDrum: { x: 36.7, z: -563.8, h: 11, whole: true },
  strips: { x: 59.7, z: -735.6, whole: true }, ribbedNorth: { x: 83.6, z: -810.2, whole: true }, peach: { x: 107.5, z: -896.8, whole: true }, stalls: { x: 100.8, z: -857, whole: true }, stars: { x: 158.2, z: -727.9, whole: true }, bricks: { x: 17.1, z: -904.4, whole: true }, nursery: { x: -31.6, z: -919, whole: true },
} as const;
export type OnTemur = keyof typeof TEMUR;

export function carveTemur(kind: OnTemur, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, long = (i: number) => { const a = P(i), b = P(i + 1); return Math.hypot(b[0] - a[0], b[1] - a[1]); }, edge = (i: number) => c.side(P(i), P(i + 1));
  const white = lin(0xf4f1e8), glass = lin(0x9fc0c8), dark = lin(0x23292d);
  /** A slanting bar on a wall, `w` wide. */
  const bar = (s: Side, u0: number, y0: number, u1: number, y1: number, w: number, d: number, col: number[]) => { const l = Math.hypot(u1 - u0, y1 - y0), a = (-(y1 - y0) / l) * w * 0.5, b = ((u1 - u0) / l) * w * 0.5, o = s.at(0, 0, 0), f = s.at(0, 0, 1); c.plain.quad(s.at(u0 - a, y0 - b, d), s.at(u0 + a, y0 + b, d), s.at(u1 + a, y1 + b, d), s.at(u1 - a, y1 - b, d), [f[0] - o[0], 0, f[2] - o[2]], col); };
  if (kind === 'law') {
    c.round(ring, () => LAW, TEAL); const s = edge(2), L = s.l, yellow = lin(0xe9d188), y = 9.2, top = 13.2;
    // Six white columns carry a balcony and a pediment with a yellow field.
    s.block(0, 0, L, 0.9, 0, 4.2, lin(0xa79a88)); for (let i = 1; i < 5; i++) s.block(1, 0, L - 1, 0.9 - i * 0.18, 4.2, 4.2 + i * 0.36, lin(0xb5a996));
    for (let i = 0; i < 6; i++) { const u = 1.2 + (i * (L - 2.4)) / 5; s.block(u - 0.62, 0.9, u + 0.62, 1.35, 2.7, 3.94, white); s.column(u, 1.35, y - 0.5, 0.46, 3.3, white); s.block(u - 0.66, y - 0.55, u + 0.66, y, 2.66, 3.98, white); }
    s.block(0.4, 5.1, L - 0.4, 5.35, 0, 2.7, white); s.block(0.4, 6.15, L - 0.4, 6.25, 2.5, 2.65, white); for (let u = 0.6; u < L - 0.5; u += 0.32) s.block(u, 5.35, u + 0.13, 6.15, 2.52, 2.63, white);
    s.block(0.2, y, L - 0.2, y + 1.1, 0, 4.1, white); s.block(-0.1, y + 1.1, L + 0.1, y + 1.35, 0, 4.4, white); const o = s.at(0, 0, 0), f = s.at(0, 0, 1), out = [f[0] - o[0], 0, f[2] - o[2]], m = L / 2, b = y + 1.35;
    c.plain.quad(s.at(0.6, b, 4), s.at(m, top - 0.2, 4), s.at(m, top - 0.2, 4), s.at(L - 0.6, b, 4), out, yellow); for (const [u0, u1] of [[0, m], [L, m]]) { bar(s, u0, b + 0.15, u1, top, 0.5, 4.3, white); c.plain.quad(s.at(u0, b + 0.35, -3), s.at(u0, b + 0.35, 4.4), s.at(u1, top + 0.25, 4.4), s.at(u1, top + 0.25, -3), [0, 1, 0], lin(TEAL.col)); }
    for (const u of [L / 2 - 4.3, L / 2, L / 2 + 4.3]) s.face(u - 1.1, 0.9, u + 1.1, 4.1, 0.05, lin(0x4a2f20));
  }
  if (kind === 'northPalace') {
    c.round(ring, (_, i) => (i >= 3 && i <= 13 ? GLAZED : PANELS)); const teal = [lin(0x3f7f88), lin(0x4b8d95), lin(0x36727c)], fin = lin(0xd8d4c9);
    // The hollow side: glass in three shades between fins that run from the hall to the roof.
    for (let i = 3; i <= 13; i++) { const s = edge(i), k = Math.max(1, Math.round(s.l / 1.5)), w = s.l / k; for (let q = 0; q < k; q++) { for (let f = 0; f < 16; f++) s.face(q * w, 6 + f * 3.3, (q + 1) * w, 9 + f * 3.3, 0.06, teal[(q * 7 + f * 5 + i) % 3], c.tint); s.block(q * w - 0.13, 5.8, q * w + 0.13, 59.4, 0, 0.5, fin); } for (let f = 0; f < 16; f++) s.face(0, 9 + f * 3.3, s.l, 9.3 + f * 3.3, 0.08, lin(0x9fb0b0)); }
    // a lower crown set back from the edge
    let x = 0, z = 0; for (let i = 0; i < n; i++) { x += P(i)[0] / n; z += P(i)[1] / n; } for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), k = 0.72, A = [x + (a[0] - x) * k, z + (a[1] - z) * k], B = [x + (b[0] - x) * k, z + (b[1] - z) * k], s = c.side(A, B); if (s.l > 0.05) s.face(0, 59, s.l, 63.4, 0, lin(0xc9c6bc)); c.plain.tri([A[0], 63.4, A[1]], [x, 63.4, z], [B[0], 63.4, B[1]], lin(0x8f8d86), [0, 1, 0]); }
  }
  if (kind === 'palaceFoot') c.round(ring, () => FOOT);
  if (kind === 'palaceHall') c.round(ring, () => HALL);
  if (kind === 'palaceDrum') {
    c.round(ring, () => DRUM); const brass = lin(0xb08a45); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += P(i)[0] / n; z += P(i)[1] / n; }
    for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), k = 1.07, A = [x + (a[0] - x) * k, z + (a[1] - z) * k], B = [x + (b[0] - x) * k, z + (b[1] - z) * k], nx = B[1] - A[1], nz = A[0] - B[0], l = Math.hypot(nx, nz) || 1; c.plain.tri([A[0], 10.4, A[1]], [x, 16.6, z], [B[0], 10.4, B[1]], brass, [(nx / l) * 0.6, 0.8, (nz / l) * 0.6]); }
  }
  if (kind === 'strips') c.round(ring, (l) => (l < 9 ? BLANK : STRIPS));
  if (kind === 'ribbedNorth') {
    c.round(ring, () => RIBBED); const pale = lin(0xe3e6e5), steel = lin(0x7d858a);
    for (let i = 0; i < n; i++) { const s = edge(i), m = s.l / 2; s.face(m - 2.6, 4.4, m + 2.6, 44.6, 0.32, lin(0x6f97a8), c.tint); for (let y = 7.6; y < 44; y += 3.2) s.block(m - 2.6, y, m + 2.6, y + 0.35, 0.3, 0.42, pale); for (const u of [m - 2.8, m + 2.6]) s.block(u, 4.2, u + 0.2, 45.6, 0.2, 0.7, pale); for (let u = 0.2; u < s.l - 1; u += 2.6) s.block(u, 45, u + 1.5, 47, -0.4, 0.35, pale); }
    const s = edge(1); for (const [u, d, h] of [[6, -8, 11], [15, -12, 8], [20, -5, 6]]) { s.block(u, 44.5, u + 0.28, 45 + h, d, d + 0.28, steel); for (let k = 2; k < h; k += 2) s.block(u - 0.7, 45 + k, u + 1, 45.08 + k, d, d + 0.1, steel); } s.block(8, 44.4, 17, 47.6, -14, -5, lin(0xb4b9b9));
  }
  if (kind === 'peach') {
    c.round(ring, (l) => (l < 20 ? { ...PEACH, openings: PEACH.openings.slice(1) } : PEACH));
    for (const i of [1, 3]) { const s = edge(i), k = Math.round(s.l / PEACH.bay), w = s.l / k; for (let q = 2; q < k - 2; q += 2) for (let f = 0; f < 3; f++) { const y = 4.7 + f * 3.1, u = q * w + 0.15; s.block(u, y, u + w - 0.3, y + 1, 0, 1.1, white); s.face(u + 0.1, y + 1, u + w - 0.4, y + 2.55, 1.02, [1, 1, 1], c.glass()); s.block(u, y + 2.55, u + w - 0.3, y + 2.7, 0, 1.15, white); for (const v of [u, u + (w - 0.3) / 2, u + w - 0.4]) s.block(v, y + 1, v + 0.1, y + 2.55, 0.95, 1.1, white); }
      for (const [a, b] of [[0.4, 2 * w - 0.4], [s.l - 2 * w + 0.4, s.l - 0.4]]) { s.block(a, 4.4, b, 13.9, 0, 0.12, lin(0xd9b48f)); for (let v = a; v <= b + 0.01; v += (b - a) / 7) s.block(v - 0.07, 4.4, v + 0.07, 13.9, 0.1, 0.5, white); for (let y = 4.4; y < 14; y += 1.05) s.block(a, y, b, y + 0.14, 0.1, 0.46, white); } }
  }
  if (kind === 'stalls') c.round(ring, () => STALLS);
  if (kind === 'stars') {
    c.round(ring, () => STARS); const silver = lin(0xcfd6d8), pier = lin(0xe9ebe9), top = 29.6;
    for (const i of [0, 2]) {
      const s = edge(i), L = s.l, ends = 3.2; s.face(ends, 0.9, L - ends, 6.8, 0.06, glass, c.tint); s.face(ends, 7.8, L - ends, top, 0.06, lin(0x5d7c8a), c.tint); for (const [a, b] of [[0, ends], [L - ends, L]]) s.block(a, 0, b, top + 0.8, 0, 0.75, pier);
      const k = Math.round((L - 2 * ends) / 6.2), w = (L - 2 * ends) / k; for (let q = 0; q <= k; q++) { const u = ends + q * w; bar(s, u - 0.7, 0, u + 0.7, 6.9, 0.55, 0.9, pier); bar(s, u + 0.7, 0, u - 0.7, 6.9, 0.55, 0.86, pier); } s.block(ends, 3.6, L - ends, 3.75, 0.06, 0.16, dark);
      // Each cell is a star of eight points: a square and the same square on its corner.
      const m = 2 * k, e = (L - 2 * ends) / m, rows = 7, h = (top - 7.8) / rows; for (let q = 0; q < m; q++) for (let r = 0; r < rows; r++) { const u = ends + (q + 0.5) * e, y = 7.8 + (r + 0.5) * h, a = e / 2, b = h / 2, x = a * 0.68, v = b * 0.68; for (const [p, t, p1, t1] of [[0, -b, a, 0], [a, 0, 0, b], [0, b, -a, 0], [-a, 0, 0, -b], [-x, -v, x, -v], [x, -v, x, v], [x, v, -x, v], [-x, v, -x, -v]]) bar(s, u + p, y + t, u + p1, y + t1, 0.26, 0.45, silver); }
      // The dark storey above stands back under a white zigzag.
      const t = m >> 1, g = (L - 2) / t; for (let q = 0; q < t; q++) { const u = 1 + q * g; bar(s, u, top + 0.1, u + g / 2, top + 1.5, 0.4, 0.75, white); bar(s, u + g / 2, top + 1.5, u + g, top + 0.1, 0.4, 0.75, white); }
      s.block(2.5, top - 0.8, L - 2.5, top + 3, -8, -2.2, lin(0x30373b)); s.face(3, top + 0.4, L - 3, top + 2.4, -2.15, lin(0x7fa3b2), c.tint);
    }
    for (const i of [1, 3]) { const s = edge(i); s.block(0, 0.9, s.l, top + 0.8, 0, 0.3, pier); s.face(s.l / 2 - 1.2, 8, s.l / 2 + 1.2, top - 1, 0.34, lin(0x7fa3b2), c.tint); }
  }
  if (kind === 'bricks') {
    c.round(ring, () => BRICKS, MANSARD);
    for (let i = 0; i < n; i++) if (long(i) > 30) { const s = edge(i), k = Math.round(s.l / BRICKS.bay), w = s.l / k; for (let q = 1; q < k - 1; q += 3) for (let f = 0; f < 5; f++) { const y = 4.3 + f * 3.1, u = q * w + 0.1; s.block(u, y, u + w - 0.2, y + 1, 0, 1.1, white); s.face(u + 0.1, y + 1, u + w - 0.3, y + 2.5, 1, [1, 1, 1], c.glass()); s.block(u, y + 2.5, u + w - 0.2, y + 2.65, 0, 1.12, white); for (const v of [u, u + w - 0.3]) s.block(v, y + 1, v + 0.1, y + 2.5, 0.9, 1.08, white); } }
  }
  if (kind === 'nursery') c.round(ring, () => NURSERY, RED);
}
