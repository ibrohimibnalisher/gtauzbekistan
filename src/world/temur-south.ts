import { type Carving, type Front, type Metal, type Side } from './carved';
import { lin } from './city';

/** Buildings of Amir Temur street south of the square, down to the Moscow university, measured and drawn in the way of centre.ts. */
export const rows = (n: number, y: number, step: number, o: { u?: number; w: number; h: number; trim?: number; bars?: number; arch?: boolean }) => Array.from({ length: n }, (_, i) => ({ u: o.u, w: o.w, y0: y + i * step, y1: y + i * step + o.h, trim: o.trim, bars: o.bars ?? 1, arch: o.arch }));
/** The long house of white stone: small arches over a red granite foot, blue glass four storeys high above them. */
const BLUE: Front = { height: 23.6, bay: 7, smooth: true, wall: 0xe4e7e6, trim: 0xf3f4f2, frame: 0x33475a, base: { h: 1.7, col: 0x7a4a3c }, openings: [...rows(1, 2.5, 0, { u: -1.7, w: 1.1, h: 2.5, trim: 0.14, arch: true }), ...rows(1, 2.5, 0, { u: 1.7, w: 1.1, h: 2.5, trim: 0.14, arch: true })], bands: [{ y: 6, h: 0.5, out: 0.4 }, { y: 20.3, h: 0.4, out: 0.3 }, { y: 22.6, h: 1, out: 0.9, teeth: 1 }] };
const SLAB: Front = { ...BLUE, bay: 5.6, openings: [{ w: 1.9, y0: 2.4, y1: 5.2, bars: 1 }] };
const GATE: Front = { height: 21, bay: 8.8, smooth: true, wall: 0xe4e7e6, trim: 0xf3f4f2, frame: 0x33475a, base: { h: 1.7, col: 0x7a4a3c }, openings: [{ w: 5.2, y0: 1.7, y1: 17.6, arch: true, trim: 0.5, bars: 4 }], bands: [{ y: 19.4, h: 1.2, out: 0.7 }] };
/** No. 11: a white hall whose arched windows go up nearly to the roof. */
const ARCHED: Front = { height: 10.4, bay: 3.1, smooth: true, wall: 0xf0ece0, trim: 0xf8f6ef, frame: 0xa8903c, base: { h: 1.4, col: 0x4b5153 }, openings: [{ w: 1.8, y0: 2.2, y1: 8.7, arch: true, bars: 2 }], pier: { every: 1, w: 0.5, from: 1.4 }, bands: [{ y: 9.7, h: 0.7, out: 0.35 }] };
/** No. 13A: a low cream palace behind a row of square white pillars. */
const LONG: Front = { height: 11.4, bay: 3.5, smooth: true, wall: 0xeedda9, trim: 0xf8f5ea, frame: 0x4d4334, base: { h: 1.2, col: 0x8b8074 }, openings: [{ w: 1.9, y0: 1.6, y1: 4.6, bars: 1 }, { w: 1.9, y0: 5.5, y1: 8.6, bars: 1 }], bands: [{ y: 9.4, h: 0.5, out: 1.3 }, { y: 10.6, h: 0.8, out: 0.9, teeth: 0.9 }] };
/** No. 14 on the corner of Islom Karimov street, and the plainer house beside it. */
const CORNER: Front = { height: 14.6, bay: 3.8, smooth: true, wall: 0xe9d595, trim: 0xf7f2e2, frame: 0x4b382b, base: { h: 1.3, col: 0x6e645a }, openings: rows(3, 2, 4.1, { w: 1.6, h: 2.4, trim: 0.16 }), bands: [{ y: 5.3, h: 0.25, out: 0.18 }, { y: 13.8, h: 0.6, out: 0.7, teeth: 0.8 }] };
const WINGS: Front = { ...CORNER, height: 11.6, wall: 0xe4d092, openings: rows(3, 1.6, 3.3, { w: 1.55, h: 1.9 }), bands: [{ y: 11, h: 0.5, out: 0.7 }] };
/** No. 16: white panels with thin dark slits, and the round tower on its white ring. */
const SLITS: Front = { height: 16.8, bay: 2.3, smooth: true, wall: 0xeceeed, trim: 0xf7f8f7, frame: 0x3a444c, base: { h: 0.5, col: 0x6b6f70 }, openings: [{ w: 1.9, y0: 0.6, y1: 3.4, bars: 1 }, { w: 1, y0: 4.9, y1: 15.4, bars: 0 }], bands: [{ y: 3.8, h: 0.4, out: 0.6 }, { y: 16.2, h: 0.6, out: 0.2 }] };
const RING: Front = { height: 10.4, bay: 4, smooth: true, wall: 0xeceeed, trim: 0xf7f8f7, frame: 0x3a444c, base: { h: 0.6, col: 0x9a5a48 }, openings: [{ w: 3.4, y0: 1, y1: 3.2, bars: 2 }, { w: 2.6, y0: 6.2, y1: 8, bars: 2 }], bands: [{ y: 4, h: 0.6, out: 0.5 }, { y: 9.8, h: 0.6, out: 0.2 }] };
const DRUM: Front = { height: 43, bay: 3.8, smooth: true, wall: 0xddd19f, trim: 0xf0ead0, frame: 0x6a5a4a, base: { h: 0.4, col: 0x9a8d7c }, openings: rows(10, 11.4, 3.1, { w: 3.3, h: 1.35, bars: 4 }), bands: [] };
/** Four storeys of cream plaster from the fifties: Nos. 15, 17 and 19. */
const GRAND: Front = { height: 17.4, bay: 4.1, smooth: true, wall: 0xe9dbb0, trim: 0xf4eedb, frame: 0x4b3d30, base: { h: 1.5, col: 0x50504f }, openings: rows(4, 2, 3.75, { w: 1.7, h: 2.1, trim: 0.12 }), pier: { every: 2, w: 0.7, col: 0xf1e8cc, from: 1.5 }, bands: [{ y: 4.9, h: 0.25, out: 0.2 }, { y: 16.4, h: 0.9, out: 0.95, teeth: 0.8 }] };
const OCHRE19: Front = { ...GRAND, wall: 0xe3bd78, pier: { every: 1, w: 0.85, col: 0xf6f3ea, from: 1.5 }, openings: rows(4, 2, 3.75, { w: 1.6, h: 2.1, trim: 0.1 }) };
/** The school: rosy beige, three storeys. */
const SCHOOL: Front = { height: 11.6, bay: 3.8, smooth: true, wall: 0xe8d3c2, trim: 0xf5ebe0, frame: 0xf0f0ec, base: { h: 0.9, col: 0xb79a86 }, openings: rows(3, 1.4, 3.5, { w: 1.9, h: 2.1, trim: 0.14 }), bands: [{ y: 3.95, h: 0.25, out: 0.2 }, { y: 7.5, h: 0.25, out: 0.2 }, { y: 11, h: 0.5, out: 0.6 }] };
/** The Moscow university: pale yellow, white round tall windows. */
const LOMONOSOV: Front = { height: 11.8, bay: 3.9, smooth: true, wall: 0xe8d493, trim: 0xf8f5ea, frame: 0x47525c, base: { h: 1.1, col: 0x7a6e62 }, openings: rows(2, 1.7, 4.6, { w: 1.7, h: 3, trim: 0.2 }), bands: [{ y: 5.3, h: 0.3, out: 0.22 }, { y: 11, h: 0.6, out: 0.6, teeth: 0.8 }] };
/** No. 37: grey stone cut into tall slabs. */
const SLABS: Front = { height: 15.2, bay: 4.2, smooth: true, wall: 0xd8d5d0, trim: 0xe9e7e2, frame: 0x3b3f42, base: { h: 1, col: 0x55504c }, openings: [{ w: 2, y0: 1.4, y1: 4, bars: 1 }, { w: 1.7, y0: 5.6, y1: 8.8, bars: 1 }, { w: 1.7, y0: 9.8, y1: 12.8, bars: 1 }], bands: [{ y: 14.4, h: 0.8, out: 1, teeth: 1 }] };
const YEAR: Front = { ...SLABS, height: 10.8, bay: 4, wall: 0xe5e2da, openings: rows(3, 1.2, 3, { w: 2.2, h: 1.8 }), bands: [{ y: 9.7, h: 1.1, out: 0.3 }] };
/** No. 39: a low stone palace with fluted columns in the middle and a pavilion on the corner. */
const PALACE: Front = { height: 9.8, bay: 4.4, smooth: true, wall: 0xddd8ce, trim: 0xeeebe3, frame: 0x3f4a52, base: { h: 1.1, col: 0x5a3a30 }, openings: [{ w: 1.5, y0: 1.6, y1: 3.6, bars: 1 }, { w: 1.4, y0: 5, y1: 7, trim: 0.3, bars: 1 }], bands: [{ y: 8.2, h: 0.3, out: 0.3 }, { y: 9.1, h: 0.7, out: 0.8 }] };
const MAROON: Metal = { col: 0x82333f, rise: 3 }, RED: Metal = { col: 0xa03a34, rise: 3 }, GREEN: Metal = { col: 0x3f6a58, rise: 1.6 }, SOLAR: Metal = { col: 0x4d5a5c, rise: 2, solar: true };

export const TEMUR_SOUTH = {
  blueLong: { x: -108, z: 429.8, whole: true }, arched: { x: -45.9, z: 485.9, whole: true }, longPalace: { x: -57.3, z: 567.4, whole: true }, blueCorner: { x: -172, z: 554.6, whole: true }, no14: { x: -154.4, z: 687.3, whole: true }, slitHouse: { x: -158.5, z: 776.8, whole: true },
  tower: { x: -166.7, z: 817.2, h: 42.8, whole: true }, towerCore: { x: -166.7, z: 818.7, h: 49.4, whole: true }, towerRing: { x: -166.7, z: 820.9, h: 10.4, whole: true }, no15: { x: -74.1, z: 686.9, whole: true }, no17: { x: -76.4, z: 734, whole: true }, no19: { x: -89.4, z: 777.9, whole: true }, no19wing: { x: -11.9, z: 792.2, whole: true },
  school31: { x: 111.7, z: 1032, whole: true }, lomonosov: { x: 106.8, z: 1148.2, whole: true }, no37: { x: 157.1, z: 1086.5, whole: true }, no35: { x: 178.2, z: 1049.5, whole: true }, no39: { x: 269.1, z: 1171.2, whole: true },
} as const;
export type OnTemurSouth = keyof typeof TEMUR_SOUTH;

/** White columns before a wall with a beam, and over it a gable when `rise` is given. */
export function portico(c: Carving, s: Side, u0: number, u1: number, o: { n: number; foot: number; top: number; out: number; r: number; rise?: number; field?: number; roof?: number; col?: number }) {
  const white = lin(o.col ?? 0xf5f2e9), { foot, top, out } = o, step = lin(0xaaa094), w = u1 - u0; s.block(u0 - 0.6, 0, u1 + 0.6, foot, 0, out + 1, step); for (let i = 1; i < 5; i++) s.block(u0 - 0.6, 0, u1 + 0.6, foot * (1 - i / 5), out + 1, out + 1 + i * 0.34, step);
  for (let i = 0; i < o.n; i++) { const u = u0 + o.r * 1.4 + (i * (w - o.r * 2.8)) / (o.n - 1); s.block(u - o.r * 1.35, foot, u + o.r * 1.35, foot + 0.4, out - o.r * 1.35, out + o.r * 1.35, white); s.column(u, foot + 0.4, top - 0.5, o.r, out, white); s.block(u - o.r * 1.4, top - 0.55, u + o.r * 1.4, top, out - o.r * 1.4, out + o.r * 1.4, white); }
  const d = out + o.r * 1.6; s.block(u0 - 0.2, top, u1 + 0.2, top + 1, 0, d, white); s.block(u0 - 0.5, top + 1, u1 + 0.5, top + 1.3, 0, d + 0.4, white); if (!o.rise) return;
  const y = top + 1.3, p = s.at(0, 0, 0), q = s.at(0, 0, 1), n = [q[0] - p[0], 0, q[2] - p[2]], m = (u0 + u1) / 2, roof = lin(o.roof ?? 0x8f8a80), peak = y + o.rise; c.plain.quad(s.at(u0, y, d - 0.1), s.at(m, peak - 0.3, d - 0.1), s.at(m, peak - 0.3, d - 0.1), s.at(u1, y, d - 0.1), n, lin(o.field ?? 0xe9d188));
  for (const [a, b] of [[u0 - 0.5, m], [u1 + 0.5, m]]) { c.plain.quad(s.at(a, y, d + 0.3), s.at(a, y + 0.55, d + 0.3), s.at(b, peak + 0.4, d + 0.3), s.at(b, peak - 0.15, d + 0.3), n, white); c.plain.quad(s.at(a, y + 0.56, -4), s.at(a, y + 0.56, d + 0.4), s.at(b, peak + 0.42, d + 0.4), s.at(b, peak + 0.42, -4), [0, 1, 0], roof); }
}

export function carveTemurSouth(kind: OnTemurSouth, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, edge = (i: number) => c.side(P(i), P(i + 1)), long = (i: number) => edge(i).l;
  const white = lin(0xf5f2e9), stone = lin(0xe4e7e6), sky = [lin(0x3f7fc4), lin(0x4a8acc), lin(0x3673b6)], dark = lin(0x2b3238);
  if (kind === 'blueLong') {
    // Narrow strips of blue glass between broad slabs of stone, all along the street.
    c.round(ring, () => SLAB); for (let i = 0; i < n; i++) { const s = edge(i), k = Math.round(s.l / 5.6), w = s.l / k; for (let q = 0; q < k; q++) { const m = (q + 0.5) * w; for (let f = 0; f < 4; f++) for (const v of [-1.35, 0.02]) s.face(m + v, 6.9 + f * 3.3, m + v + 1.33, 10.15 + f * 3.3, 0.05, sky[(q + f * 2 + (v > 0 ? 1 : 0)) % 3], c.tint); s.block(q * w - 1.4, 6.5, q * w + 1.4, 20.3, 0, 0.4, stone); } }
  }
  if (kind === 'blueCorner') {
    c.round(ring, () => BLUE); for (let i = 0; i < n; i++) if (long(i) > 12) { const s = edge(i), k = Math.max(1, Math.round(s.l / 8)), w = s.l / k; for (let q = 0; q < k; q++) { const a = q * w + 0.55, b = (q + 1) * w - 0.55, e = (b - a) / 4; for (let f = 0; f < 4; f++) for (let m = 0; m < 4; m++) s.face(a + e * m, 6.9 + f * 3.3, a + e * (m + 1) - 0.06, 10.1 + f * 3.3, 0.05, sky[(q + f * 2 + m) % 3], c.tint); s.block(q * w - 0.5, 6.5, q * w + 0.5, 20.3, 0, 0.45, stone); } s.block(s.l - 0.5, 6.5, s.l, 20.3, 0, 0.45, stone); }
    const e = edge(5), f = edge(8); c.stand(e, e.l * 0.42 - 4.4, e.l * 0.42 + 4.4, 2, 0.4, GATE); c.stand(f, f.l / 2 - 5.4, f.l / 2 + 5.4, 1.2, 0.4, { ...GATE, height: 25.4, bay: 10.8, openings: [{ w: 7.4, y0: 1.7, y1: 20.6, arch: true, trim: 0.6, bars: 5 }], bands: [{ y: 23.8, h: 1.4, out: 0.8 }] });
  }
  if (kind === 'arched') { c.round(ring, () => ARCHED); const iron = lin(0x6a3a30), s = edge(6); for (const y of [11, 11.5]) s.block(0, y, s.l, y + 0.05, -0.6, -0.55, iron); for (let u = 0; u < s.l; u += 1.6) s.block(u, 10.3, u + 0.05, 11.5, -0.6, -0.55, iron); s.block(7, 0, 11, 0.7, 0, 1.6, lin(0x5a6062)); s.face(7.6, 0.7, 10.4, 3.4, 0.06, dark); }
  if (kind === 'longPalace') {
    c.round(ring, () => LONG); for (const i of [0, 4]) { const s = edge(i), k = Math.round(s.l / 3.5); for (let q = 0; q <= k; q++) { const u = Math.min(s.l - 0.35, Math.max(0.35, (q * s.l) / k)); s.block(u - 0.32, 0, u + 0.32, 9.4, 0.75, 1.35, white); s.block(u - 0.45, 8.9, u + 0.45, 9.4, 0.62, 1.48, white); } }
    portico(c, edge(2), 0.6, edge(2).l - 0.6, { n: 6, foot: 0.8, top: 9.2, out: 1.8, r: 0.38 });
  }
  if (kind === 'no14') {
    // The pavilion with the gable comes forward to the street; the long wings beside it are plainer.
    c.round(ring, (_, i) => (i >= 8 && i <= 10 ? { ...CORNER, bay: 99, openings: [], bands: CORNER.bands.slice(1) } : WINGS), { ...MAROON, from: 11.55 }); const s = edge(10), L = s.l, wall = lin(0xe9d595);
    for (const u of [L * 0.2, L * 0.5, L * 0.8]) { s.face(u - 1.25, 1, u + 1.25, 4.6, 0.16, dark, c.pane); s.block(u - 1.45, 6.6, u + 1.45, 10.6, 0.05, 0.14, white); s.face(u - 1.2, 6.8, u + 1.2, 10.4, 0.18, lin(0x6c8a92), c.tint); s.block(u - 0.05, 6.8, u + 0.05, 10.4, 0.18, 0.26, white); s.block(u - 1.2, 9, u + 1.2, 9.1, 0.18, 0.26, white); }
    portico(c, s, 0.4, L - 0.4, { n: 4, foot: 1, top: 12, out: 1.9, r: 0.55, rise: 2.8, field: 0xe9d595, roof: 0x82333f }); s.block(L / 2 - 0.6, 5, L / 2 + 0.6, 6.2, 0.14, 0.3, lin(0xc9b27a)); for (const i of [0, 4, 7]) { const t = edge(i); for (let u = 5; u < t.l - 3; u += 11) t.block(u, 11.8, u + 1.6, 14.4, -4, -2.8, wall); }
  }
  if (kind === 'slitHouse') {
    c.round(ring, () => SLITS); const s = edge(0), steel = lin(0x39444f); // The northern half has a dark frame with thin blue fins over glass.
    s.block(0, 16.2, 24.4, 17.6, 0, 1.3, steel); s.block(23.4, 3.8, 24.4, 16.2, 0, 1.3, steel); s.block(0, 3.8, 0.9, 16.2, 0, 1.3, steel); s.face(0.9, 4.2, 23.4, 16.2, 0.3, lin(0x5f7f94), c.tint); for (let u = 2; u < 23; u += 1.5) s.block(u, 4.2, u + 0.3, 16.2, 0.3, 1.05, lin(u % 4 < 2 ? 0xe6eaec : 0x7f9db4)); s.block(6, 3.2, 18, 3.8, 0, 3.4, steel);
  }
  if (kind === 'towerRing') c.round(ring, () => RING);
  if (kind === 'towerCore') c.round(ring, () => ({ ...DRUM, height: 45.2, bay: 99, openings: [], base: { h: 0, col: 0 } }));
  if (kind === 'tower') {
    c.round(ring, () => DRUM); const pale = lin(0xf0ead6), gold = lin(0xd9b04e), brown = lin(0x9c8468);
    for (let i = 0; i < n; i++) { const s = edge(i); for (let f = 0; f < 10; f++) s.block(-0.05, 12.9 + f * 3.1, s.l + 0.05, 14.4 + f * 3.1, 0, 0.35, lin(0xe0d5a4)); // Slabs lean out round the crown with golden arches between them.
      s.block(-0.25, 40.6, 0.25, 47.2, 0.1, 1.5, pale); s.block(s.l / 2 - 0.2, 41, s.l / 2 + 0.2, 46.4, 0.1, 1.1, pale); s.block(0.2, 41.4, s.l - 0.2, 43.4, 0, 0.75, brown); s.bow(0.25, s.l - 0.25, 43.6, 1.3, 0.05, 0.85, gold, pale); s.block(0, 45.4, s.l, 45.9, 0, 0.9, pale); }
  }
  if (kind === 'no15') { c.round(ring, () => GRAND, SOLAR); for (let i = 1; i < 5; i++) { const s = edge(i); s.block(-0.05, 9.1, s.l + 0.05, 9.4, 0, 1.3, white); s.block(-0.05, 10.2, s.l + 0.05, 10.35, 1.1, 1.3, white); for (let u = 0.15; u < s.l; u += 0.4) s.block(u, 9.4, u + 0.16, 10.2, 1.12, 1.28, white); } }
  if (kind === 'no17') { c.round(ring, () => ({ ...GRAND, wall: 0xf0e6c8, pier: undefined }), SOLAR); const s = edge(6), L = s.l; for (let i = 0; i < 5; i++) { const u = 0.9 + (i * (L - 1.8)) / 4; s.block(u - 0.8, 0, u + 0.8, 1.5, 0, 1.5, lin(0x50504f)); s.column(u, 1.5, 15.6, 0.62, 0.75, white); s.block(u - 0.85, 15.3, u + 0.85, 16.3, 0, 1.5, white); } s.block(-0.2, 16.3, L + 0.2, 17.6, 0, 1.7, white); }
  if (kind === 'no19' || kind === 'no19wing') c.round(ring, () => OCHRE19, SOLAR);
  if (kind === 'school31') { c.round(ring, () => SCHOOL, RED); const s = edge(11), m = s.l / 2; s.block(m - 6, 3.9, m + 6, 4.6, 0, 3.4, white); for (const u of [m - 5.6, m - 2, m + 2, m + 5.6]) s.column(u, 0, 3.9, 0.2, 3, white); s.block(m - 2.8, 4.6, m + 2.8, 5.5, 3, 3.2, lin(0x2d4f9a)); }
  if (kind === 'lomonosov') {
    c.round(ring, () => LOMONOSOV, RED); const s = c.side(P(10), P(16)), L = s.l, m = L / 2, a = m - 11, b = m + 11, g = s.at(0, 0, 0), h = s.at(0, 0, 1), D = Math.max(...[11, 12, 13, 14, 15].map((i) => (P(i)[0] - g[0]) * (h[0] - g[0]) + (P(i)[1] - g[2]) * (h[2] - g[2]))) + 0.4; s.block(a, 0, b, 13.2, -5, D, lin(0xe8d493)); for (const u of [m - 6.6, m, m + 6.6]) { s.face(u - 1.9, 1.2, u + 1.9, 4.3, D + 0.04, lin(0x5b3423)); s.block(u - 2.2, 4.6, u + 2.2, 9.6, D - 0.1, D + 0.1, white); s.face(u - 1.9, 4.8, u + 1.9, 9.4, D + 0.14, lin(0x6f8791), c.tint); for (const v of [-0.65, 0.65]) s.block(u + v - 0.05, 4.8, u + v + 0.05, 9.4, D + 0.14, D + 0.22, white); }
    portico(c, s, a, b, { n: 4, foot: 1.2, top: 11.6, out: D + 2.6, r: 0.55, rise: 3.6, field: 0xe8d493, roof: 0xa03a34 }); s.block(m - 0.6, 13.8, m + 0.6, 15, D + 3.3, D + 3.6, white);
  }
  if (kind === 'no37') {
    c.round(ring, () => SLABS, GREEN); for (const i of [1, 3]) { const s = edge(i), k = Math.round(s.l / 4.2); for (let q = 0; q <= k; q++) { const u = Math.min(s.l - 0.7, Math.max(0.7, (q * s.l) / k)); s.block(u - 0.7, 0, u + 0.7, 14.4, 0, 1, lin(0xe1deda)); } }
    const s = edge(0), L = s.l; s.block(2, 4.6, L - 2, 5.2, 0, 4.6, white); for (let u = 2.6; u < L - 2; u += 4) s.column(u, 0, 4.6, 0.34, 4.1, white); for (let u = 4; u < L - 3; u += 4.4) s.column(u, 5.2, 14.2, 0.5, 0.8, white); s.block(2, 6.15, L - 2, 6.25, 4.4, 4.5, lin(0xc9a94e)); for (let u = 2.2; u < L - 2; u += 0.5) s.block(u, 5.2, u + 0.06, 6.15, 4.42, 4.48, lin(0xc9a94e));
    for (const i of [0, 1, 3]) { const t = edge(i); t.block(4, 15, t.l - 4, 18, -9, -3, lin(0xd8d5d0)); t.block(3.5, 18, t.l - 3.5, 18.4, -9.4, -2.5, white); }
  }
  if (kind === 'no35') c.round(ring, () => YEAR);
  if (kind === 'no39') {
    c.round(ring, () => PALACE, GREEN); const s = edge(1), m = s.l / 2, col = 0xe9e5da; portico(c, s, m - 13, m + 13, { n: 8, foot: 0.9, top: 8.2, out: 2.6, r: 0.5, col }); s.block(m - 13, 9.4, m + 13, 12, -4, 1.2, lin(0xddd8ce));
    for (const [a, b] of [[0.3, 9.3], [s.l - 9.3, s.l - 0.3]]) { s.block(a, 0, b, 11.2, -6, 1.4, lin(0xddd8ce)); s.face(a + 2.6, 1.4, b - 2.6, 8, 1.45, lin(0x55748a), c.tint); for (const u of [a + 1.3, b - 1.3]) { s.block(u - 0.75, 0, u + 0.75, 1.1, 1.4, 2, lin(0x5a3a30)); s.block(u - 0.6, 1.1, u + 0.6, 8.8, 1.4, 1.9, white); s.block(u - 0.8, 8, u + 0.8, 8.9, 1.4, 2.1, white); } s.block(a - 0.3, 9.4, b + 0.3, 10, -6, 2, white); s.block(a - 0.6, 11, b + 0.6, 11.4, -6.4, 2.3, white); s.block(a + 1.2, 11.4, b - 1.2, 14.2, -5, 0.4, lin(0xddd8ce)); for (const u of [a + 2.4, (a + b) / 2, b - 2.4]) s.face(u - 0.55, 12, u + 0.55, 13.6, 0.44, dark, c.pane); s.block(a + 0.8, 14.2, b - 0.8, 14.7, -5.4, 0.9, white); }
  }
}
