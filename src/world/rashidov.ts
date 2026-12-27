import { type Carving, type Front, type Metal, type Side } from './carved';
import { lin } from './city';
import { glazed } from './navoi-street';
import { rows } from './temur-south';

/** Buildings of Sharof Rashidov and Islom Karimov streets, measured and drawn in the way of centre.ts. */
const PANEL: Front = { height: 60, bay: 99, smooth: true, wall: 0xeef0f1, trim: 0xf8f9f9, frame: 0x3a444c, base: { h: 0.5, col: 0x8b8f92 }, openings: [], bands: [] };
/** The ministry on the corner of Navoiy: yellow stone, long white balconies. */
const STONE9: Front = { height: 32, bay: 5, smooth: true, wall: 0xd6cba8, trim: 0xf1efe6, frame: 0xf0efe9, base: { h: 0.6, col: 0x7d5143 }, openings: rows(8, 5.6, 3.1, { w: 2.4, h: 1.5, bars: 2 }), bands: [{ y: 29.4, h: 0.3, out: 0.2 }, { y: 31.4, h: 0.6, out: 0.3 }] };
/** The palace with two floors of glass between its pillars, and the one beside it behind a colonnade. */
const GLASSY2: Front = { height: 15, bay: 5.2, smooth: true, wall: 0xe0d6c0, trim: 0xece4d2, frame: 0x2f3b44, base: { h: 1, col: 0x8a7a68 }, openings: [{ w: 3.7, y0: 1.2, y1: 9, bars: 2 }, { w: 2.9, y0: 10.2, y1: 12.3, arch: true, bars: 1 }], pier: { every: 1, w: 1, from: 1 }, bands: [{ y: 9.4, h: 0.4, out: 0.2 }, { y: 13.2, h: 1.8, out: 0.9, col: 0xd9d3c6 }] };
const LOGGIA: Front = { height: 14, bay: 5, smooth: true, wall: 0xe6d8b6, trim: 0xf4ead2, frame: 0x39454c, base: { h: 1.2, col: 0x8f7462 }, openings: [{ w: 3.6, y0: 1.3, y1: 10, bars: 3 }], bands: [{ y: 13.3, h: 0.7, out: 1.2 }] };
const GRANITE = 0xb4674a;
/** The hotel: cream plaster over brown stone, iron balconies, orange under the eaves. */
const PALACE: Front = { height: 14.6, bay: 4.1, smooth: true, wall: 0xe2d2ab, trim: 0xf0e6cb, frame: 0xf2f0ea, base: { h: 0.8, col: 0x5c4239 }, openings: [{ w: 2.1, y0: 1.1, y1: 3.6, bars: 1 }, ...rows(3, 5.2, 3.1, { w: 1.5, h: 2.3, bars: 1 })], bands: [{ y: 4.2, h: 0.35, out: 0.25 }, { y: 13.9, h: 0.35, out: 0.7, col: 0xc9803f }, { y: 14.25, h: 0.35, out: 1.4, col: 0xb79a78 }] };
const BACK: Front = { ...PALACE, height: 20, openings: [{ w: 2.1, y0: 1.1, y1: 3.6, bars: 1 }, ...rows(5, 5.2, 2.95, { w: 1.4, h: 1.9, bars: 1 })], bands: [{ y: 4.2, h: 0.35, out: 0.25 }, { y: 18.6, h: 0.35, out: 0.7, col: 0xc9803f }] };
/** The Yaushev merchants' house and the brick house next to it. */
const YAUSHEV: Front = { height: 12.4, bay: 3.6, smooth: true, wall: 0xddd2bb, trim: 0xefe8d8, frame: 0x5c3f2e, base: { h: 1, col: 0xa0705a }, openings: [{ w: 1.9, y0: 1.5, y1: 4.9, bars: 1 }, { w: 1.7, y0: 7.2, y1: 10.4, trim: 0.2, bars: 1 }], bands: [{ y: 5.8, h: 0.45, out: 0.3, col: 0xb9c3d0 }, { y: 6.8, h: 0.2, out: 0.2 }, { y: 11.7, h: 0.7, out: 0.8, teeth: 0.7 }] };
const BRICK3: Front = { height: 14.2, bay: 4.2, wall: 0xb79f7d, trim: 0xd6ccb8, frame: 0xe9e8e2, base: { h: 1.9, col: 0x6a4438 }, openings: rows(3, 2.5, 3.9, { w: 1.5, h: 2.6, trim: 0.12 }), bands: [{ y: 13, h: 0.35, out: 0.2, col: 0x9aa9b8 }, { y: 13.7, h: 0.5, out: 0.7 }] };
/** The white bank: pillars, dark glass three floors high, a row of windows over it. */
const BANKERS: Front = { height: 18, bay: 5.6, smooth: true, wall: 0xf0ece0, trim: 0xfaf7ee, frame: 0x38464c, base: { h: 3.4, col: 0x8d5747 }, openings: [{ w: 1.8, y0: 1.4, y1: 2.8, bars: 1 }, { w: 3.1, y0: 4, y1: 12.6, bars: 2 }, { w: 2.5, y0: 14.2, y1: 16, bars: 1 }], pier: { every: 1, w: 1.5, from: 3.4 }, bands: [{ y: 3.4, h: 0.3, out: 0.25 }, { y: 13.1, h: 0.5, out: 0.5 }, { y: 16.9, h: 1.1, out: 0.9, teeth: 1 }] };
/** No. 2A: blocks of pale stone, a floor of shops, a high floor and a low one. */
const NO2A: Front = { height: 15.6, bay: 4.6, smooth: true, wall: 0xe3d6b4, trim: 0xf0e7cd, frame: 0x4b3a2e, base: { h: 0.9, col: 0x9a5a45 }, openings: [{ w: 2.6, y0: 1.1, y1: 4, bars: 2 }, { w: 2.4, y0: 6.4, y1: 9.6, trim: 0.16, bars: 2 }, { w: 2.4, y0: 11.2, y1: 13.2, trim: 0.16, bars: 2 }], bands: [{ y: 5, h: 0.35, out: 0.25 }, { y: 14.6, h: 1, out: 0.5 }] };
/** The Real school: yellow brick of the eighteen-nineties. */
const REAL: Front = { height: 10.8, bay: 3.9, wall: 0xc9a870, trim: 0xdcc394, frame: 0x6b4c36, base: { h: 1.1, col: 0x8f7a5c }, openings: [{ w: 1.6, y0: 1.7, y1: 4.5, arch: true, trim: 0.24, bars: 1 }, { w: 1.6, y0: 6, y1: 9, arch: true, trim: 0.24, bars: 1 }], pier: { every: 2, w: 0.8, cut: true }, bands: [{ y: 5.1, h: 0.4, out: 0.2 }, { y: 10.1, h: 0.6, out: 0.5, teeth: 0.6 }] };
const EMBASSY: Front = { height: 13.6, bay: 99, smooth: true, wall: 0xdccba2, trim: 0xe9ddbd, frame: 0x2f6b56, base: { h: 1.8, col: 0x9c9384 }, openings: [], bands: [{ y: 12.9, h: 0.7, out: 0.3 }] };
const TOWER40: Front = { height: 40, bay: 3.5, smooth: true, wall: 0xe9e0c4, trim: 0xf4efdf, frame: 0x6a5a4c, base: { h: 0.8, col: 0x8f867a }, openings: [{ w: 2.6, y0: 0.9, y1: 3.3, bars: 2 }, ...rows(11, 5, 3, { w: 1.6, h: 1.5, bars: 1 })], bands: [{ y: 4, h: 0.4, out: 0.5 }, { y: 38.2, h: 0.5, out: 1.1, col: 0xc9803f }, { y: 38.7, h: 1.3, out: 0.7 }] };
const RED: Metal = { col: 0x8f4238, rise: 2.6 }, GREY: Metal = { col: 0x8a857c, rise: 2 };

export const RASHIDOV = {
  forumFar: { x: -595.3, z: -727.2, h: 65, whole: true }, forumWest: { x: -658.1, z: -741.8, h: 65, whole: true }, forumEast: { x: -622, z: -747, h: 70, whole: true }, forumCore: { x: -626.7, z: -731.1, h: 75, whole: true }, ministry9: { x: -624.4, z: -932.5, whole: true }, glassPalace: { x: -670.8, z: -595.5, whole: true }, loggia: { x: -705.9, z: -491.4, h: 15, whole: true },
  blueSlab: { x: -899.3, z: -392, whole: true }, blueTall: { x: -939.3, z: -391.9, h: 50, whole: true }, blueCore: { x: -934.1, z: -404.4, h: 56, whole: true }, senate: { x: -1050.4, z: -189.5, whole: true }, museum: { x: -866.9, z: -46.6, whole: true, stack: true }, lotte: { x: -928.7, z: 82.5, whole: true }, lotteSouth: { x: -971.2, z: 161.4, whole: true }, lotteBack: { x: -909.1, z: 128.8, h: 16, whole: true },
  artists: { x: -1115, z: 239.8, whole: true }, sign40: { x: -1119.8, z: 315.8, whole: true }, yaushev: { x: -757.6, z: 292.6, whole: true }, furniture: { x: -845, z: 290, h: 14, whole: true }, bankers: { x: -580, z: 390, h: 18, whole: true }, bankersGate: { x: -624, z: 374.7, h: 21, whole: true }, bankersPorch: { x: -619.6, z: 361.1, whole: true },
  pipes: { x: -485.3, z: 397.4, h: 60, whole: true }, pipesSouth: { x: -488.7, z: 405.1, h: 50, whole: true }, pipesNorth: { x: -482.6, z: 389.5, h: 50, whole: true }, embassy: { x: -428.1, z: 286.2, whole: true }, greyBox: { x: -336, z: 317.2, whole: true }, realSchool: { x: -346.8, z: 505.5, whole: true }, no2a: { x: -289.9, z: 436.7, whole: true },
} as const;
export type OnRashidov = keyof typeof RASHIDOV;

/** Colours of glass, made when first asked for: `lin` is not ready yet while the files are being read. */
const tones = () => ({ BLUE: [0x35639a, 0x3f72ab, 0x2c5686].map(lin), BRONZE: [0x7a6552, 0x86705c, 0x6d5a49].map(lin), DARK: [0x33424c, 0x3d4e59].map(lin), GREEN: [0x3f7a66, 0x4a8872].map(lin) });
/** A tall frame of white slabs with glass and thin fins inside it. */
function framed(c: Carving, s: Side, foot: number, h: number, o: { side: number; top: number; fin: number; gold?: boolean }) {
  const { BLUE } = tones(), white = lin(0xf3f4f4), a = o.side, b = s.l - o.side, top = h - o.top; glazed(c, s, a, b, foot, top, BLUE, { step: 1.5, floor: 3.4 }); s.block(0, foot, a, h, 0, 0.9, white); s.block(b, foot, s.l, h, 0, 0.9, white); s.block(0, top, s.l, h, 0, 0.9, white);
  const k = Math.round((b - a) / o.fin); for (let i = 1; i < k; i++) { const u = a + ((b - a) * i) / k; s.block(u - 0.18, foot, u + 0.18, top, 0, 0.5, white); } if (o.gold) s.block(a, top - 3.4, b, top - 2.6, 0.02, 0.62, lin(0xc9a24a));
}

export function carveRashidov(kind: OnRashidov, ring: number[], c: Carving) {
  const { BLUE, BRONZE, DARK, GREEN } = tones(), n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, edge = (i: number) => c.side(P(i), P(i + 1)), white = lin(0xf5f2e9), dark = lin(0x2b3238), pale = lin(0xeef0f1);
  const mid = () => { let x = 0, z = 0; for (let i = 0; i < n; i++) { x += P(i)[0]; z += P(i)[1]; } return [x / n, z / n]; };
  if (kind === 'forumFar' || kind === 'forumWest' || kind === 'forumEast' || kind === 'forumCore') {
    // Strips of bronze glass between white panels; the core stands a little higher and is all glass on its slanting sides.
    const h = kind === 'forumWest' || kind === 'forumFar' ? 65 : kind === 'forumEast' ? 70 : 75; c.round(ring, () => ({ ...PANEL, height: h })); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 4) continue; if (kind === 'forumCore') { glazed(c, s, 0.5, L - 0.5, h - 8, h - 1.5, DARK); continue; } const k = Math.max(1, Math.round(L / 4.4)), w = L / k; for (let q = 0; q < k; q++) { const m = (q + 0.5) * w; glazed(c, s, m - 1.15, m + 1.15, 7, h - 5, q % 2 ? BRONZE : DARK, { step: 1.15, floor: 3.4 }); s.block(m - w / 2 - 0.3, 6, m - w / 2 + 0.3, h - 1.5, 0, 0.35, pale); } glazed(c, s, 0.4, L - 0.4, 0.6, 4.6, DARK, { step: 2, floor: 4 }); s.block(-0.4, 4.8, L + 0.4, 6, 0, 1.4, pale); s.block(-0.2, h - 1.2, L + 0.2, h, 0, 0.4, pale); }
  }
  if (kind === 'ministry9') {
    c.round(ring, () => STONE9); for (const [i, a, b] of [[0, 2, 74], [2, 1, 32], [4, 0, 46], [5, 6.8, 13.8]] as const) { const s = edge(i), q = Math.min(b, s.l); for (let f = 0; f < 8; f++) { const y = 5.2 + f * 3.1; s.face(a, y, q, y + 3, 0.04, lin(0xb9ae8c)); glazed(c, s, a + 0.4, q - 0.4, y + 1.2, y + 2.7, DARK, { step: 1.7, floor: 1.5, d: 0.08 }); s.block(a, y, q, y + 1.15, 0, 1.5, white); s.block(a, y - 0.15, q, y, 0, 1.5, lin(0xcfcabb)); } }
    for (const i of [0, 2, 4, 5]) { const s = edge(i); s.block(-1.5, 3.3, s.l + 1.5, 4.5, 0, 3, white); for (let u = 0; u < s.l; u += 5.2) s.block(u, 0, u + 0.7, 3.3, 1.9, 2.6, lin(0x7d5143)); } const f = edge(5); f.bow(f.l / 2 - 1, f.l / 2 + 1, 30, 1, 0.3, 0.5, lin(0x5a86b0), lin(0xc9a24a));
  }
  if (kind === 'glassPalace') { c.round(ring, () => GLASSY2); for (let i = 0; i < n; i++) { const s = edge(i); if (s.l > 20) s.block(3, 15, s.l - 3, 17, -9, -3, lin(0xb9c3c9)); } }
  if (kind === 'loggia') {
    // White columns before a wall of glass, blind arches of cream plaster over them.
    c.round(ring, () => LOGGIA); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l, k = Math.round(L / 5), w = L / k; for (let q = 0; q <= k; q++) s.column(Math.min(L - 0.6, Math.max(0.6, q * w)), 1.2, 10.2, 0.42, 1.5, white); s.block(-1.9, 0, L + 1.9, 1.2, 0, 2.2, lin(0x8f7462)); s.block(-1.9, 10.2, L + 1.9, 13.3, 0, 1.9, lin(0xe6d8b6)); for (let q = 0; q < k; q++) { const m = (q + 0.5) * w; s.bow(m - 1.9, m + 1.9, 10.7, 1.7, 1.9, 2.15, lin(0xcdb98d), lin(0xf4ead2)); } }
  }
  if (kind === 'blueSlab' || kind === 'blueTall' || kind === 'blueCore') {
    const h = kind === 'blueSlab' ? 33 : kind === 'blueTall' ? 50 : 56, foot = kind === 'blueCore' ? 0.5 : 9; c.round(ring, () => ({ ...PANEL, height: h, base: { h: foot, col: GRANITE } })); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 10) continue; if (kind === 'blueCore') { glazed(c, s, 1.2, L - 1.2, 8, h - 3, DARK); continue; } framed(c, s, foot, h, L > 20 ? { side: 2.4, top: 3, fin: 3.1, gold: true } : { side: 3, top: 3.6, fin: 8 }); if (L < 20) { glazed(c, s, L / 2 - 3.4, L / 2 + 3.4, 0.4, foot - 1.6, DARK, { step: 1.1, floor: 1.8, d: 0.2 }); s.block(L / 2 - 4, foot - 1.4, L / 2 + 4, foot - 0.8, 0, 1.6, lin(GRANITE)); } else for (let u = 3; u < L - 3; u += 4.4) s.face(u, 2, u + 2.6, 6.8, 0.16, dark); s.block(-0.3, foot - 0.5, L + 0.3, foot, 0, 1.1, lin(0xc27a5c)); }
  }
  if (kind === 'senate') {
    // A heavy grey eave over golden glass; the ends are blind white stone on red granite.
    c.round(ring, () => ({ ...PANEL, height: 22, wall: 0xdedbd3, base: { h: 5, col: GRANITE } })); for (const i of [1, 3]) { const s = edge(i), L = s.l; glazed(c, s, 1.5, L - 1.5, 5.4, 18, [0x9c7a3c, 0xb08d49, 0x7d6232].map(lin), { step: 2.4, floor: 3.1, d: 0.14 }); for (let u = 1.5; u <= L - 1; u += 4.8) s.block(u - 0.3, 5, u + 0.3, 18.4, 0, 1.1, lin(0xa9a59b)); s.block(-0.6, 18.4, L + 0.6, 22.2, 0, 2.2, lin(0x9b9890)); for (let u = 4; u < L - 4; u += 7.2) s.face(u, 1, u + 4.4, 4.2, 0.16, dark); } for (const i of [0, 2]) { const s = edge(i); s.block(-0.4, 5, s.l + 0.4, 5.5, 0, 0.5, lin(0xc27a5c)); s.block(-2, 20.6, s.l + 2, 22.2, 0, 0.8, lin(0x9b9890)); }
  }
  if (kind === 'museum') {
    // A white cube behind stone lattices, lifted over a low glass floor with a broad slab for its roof.
    const slab = lin(0xd9d5cb), wood = lin(0x6b4a30), [cx, cz] = mid(), inner = (k: number, h: number) => { const r: number[][] = []; for (let i = 0; i < n; i++) { const [x, z] = P(i), l = Math.hypot(x - cx, z - cz); r.push([cx + ((x - cx) * (l - k)) / l, cz + ((z - cz) * (l - k)) / l]); } return { sides: r.map((p, i) => c.side(p, r[(i + 1) % n])), flat: r.flatMap((p) => [p[0] * 10, p[1] * 10]), h }; };
    for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; s.block(0, 0, L, 0.5, -12, 0, lin(0xb3aea2)); s.face(3, 0.5, L - 3, 2.9, -3, wood); for (let u = 4; u < L - 6; u += 5.4) s.face(u, 0.6, u + 3.6, 2.7, -2.95, DARK[0], c.tint); s.block(0, 2.7, L, 4.2, -14, 0, slab); for (let u = 0.4; u < L; u += L - 1.4) s.block(u, 0.5, u + 0.7, 2.7, -0.8, -0.1, slab); }
    const neck = inner(14, 8), cube = inner(9.6, 21); for (const s of neck.sides) { s.face(0, 4.2, s.l, 8, 0, dark); glazed(c, s, 0, s.l, 4.8, 7.6, DARK, { step: 2, floor: 2.8 }); }
    c.round(cube.flat, () => ({ ...PANEL, height: 21.4, wall: 0xe9e7e0, base: { h: 0, col: 0 }, bands: [{ y: 20.6, h: 0.8, out: 0.4 }] })); for (const s of cube.sides) {
      const k = Math.round(s.l / 3), w = s.l / k, hole = lin(0x59626a), stone = lin(0xf6f5f0); s.block(0, 7.4, s.l, 8.2, -8, 0.5, stone); s.face(0, 4.2, s.l, 7.4, -6, dark); for (let q = 0; q < k; q++) { const a = q * w; s.block(a - 0.22, 8.2, a + 0.22, 20.6, 0, 0.6, stone); for (let y = 8.6; y < 20; y += 1) for (let u = 0; u < 3; u++) { const m = a + 0.45 + ((w - 0.9) * (u + 0.5)) / 3, r = 0.3; c.plain.quad(s.at(m - r, y + 0.5, 0.06), s.at(m, y + 0.95, 0.06), s.at(m + r, y + 0.5, 0.06), s.at(m, y + 0.05, 0.06), s.at(0, 0, 1).map((v, i) => v - s.at(0, 0, 0)[i]), hole); } } }
    const top = inner(25, 24); c.round(top.flat, () => ({ ...PANEL, height: 24, wall: 0xd9d5cb, base: { h: 0, col: 0 } }));
  }
  if (kind === 'lotte' || kind === 'lotteSouth' || kind === 'lotteBack') {
    const back = kind === 'lotteBack', iron = lin(0x25282b), brown = lin(0x6a4c40); c.round(ring, () => (back ? BACK : PALACE), back ? undefined : { col: 0xa79884, rise: 1.2 }); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 9) continue; if (!back) { for (let u = 0; u < L; u += 1.36) s.face(u, 0.8, u + 1.3, 1, 0.03, brown); s.face(0, 3.62, L, 4.2, 0.03, brown); } const k = Math.max(1, Math.round(L / 4.1)), w = L / k; for (let q = 0; q < k; q++) { const m = (q + 0.5) * w; if (!back) for (const [a, b] of [[m - w / 2, m - 1.1], [m + 1.1, m + w / 2]]) s.face(a, 0.8, b, 4.2, 0.03, brown); for (let f = 0; f < (back ? 5 : 3); f++) { const y = 5.1 + f * (back ? 2.95 : 3.1); s.block(m - 1.15, y - 0.12, m + 1.15, y, 0, 0.75, white); s.block(m - 1.15, y + 0.95, m + 1.15, y + 1.03, 0.66, 0.75, iron); for (let v = -1.1; v < 1.15; v += 0.2) s.block(m + v, y, m + v + 0.05, y + 0.95, 0.68, 0.73, iron); } } }
  }
  if (kind === 'artists') {
    // The exhibition hall: folded slabs of stone lace that end below in pointed arches.
    const lace = lin(0xf2f1ec), hole = lin(0x8d9499); for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l, k = Math.round(L / 6), w = L / k, o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); s.face(2.4, 0, L - 2.4, 13, -2.6, lin(0x6d747a)); glazed(c, s, 3, L - 3, 0.6, 6, DARK, { d: -2.5, step: 2.2, floor: 2.7 }); s.block(-0.5, 0, L + 0.5, 0.6, -3, 1.6, lin(0xb3aea2)); s.block(-0.2, 13.6, L + 0.2, 14, -5, 0.4, lace);
      for (let q = 0; q < k; q++) {
        const a = q * w, b = a + w, m = (a + b) / 2, d = (u: number) => 0.9 * (1 - Math.abs(u - m) / (w / 2)), foot = (u: number) => { const t = Math.abs(u - m) / (w / 2 - 0.45); return t >= 1 ? 0.6 : 3.4 + 2.5 * (1 - t ** 1.8); }, side = (g: number) => o.map((v, e) => v + g * 0.3 * (s.at(1, 0, 0)[e] - s.at(0, 0, 0)[e])), cuts = [a, a + 0.45, ...Array.from({ length: 9 }, (_, e) => a + 0.45 + ((w - 0.9) * (e + 1)) / 10), b - 0.45, b].sort((x, y) => x - y);
        for (let e = 0; e + 1 < cuts.length; e++) { const [u, v] = [cuts[e], cuts[e + 1]], inside = (u + v) / 2 > a + 0.45 && (u + v) / 2 < b - 0.45, fu = inside ? foot(Math.min(b - 0.46, Math.max(a + 0.46, u))) : 0.6, fv = inside ? foot(Math.min(b - 0.46, Math.max(a + 0.46, v))) : 0.6, g = side((u + v) / 2 < m ? -1 : 1); c.plain.quad(s.at(u, fu, d(u)), s.at(u, 14.4, d(u)), s.at(v, 14.4, d(v)), s.at(v, fv, d(v)), g, lace); c.plain.quad(s.at(v, fv, d(v) - 0.25), s.at(v, 14.4, d(v) - 0.25), s.at(u, 14.4, d(u) - 0.25), s.at(u, fu, d(u) - 0.25), o.map((x) => -x), lace); }
        for (let y = 6.6; y < 13.8; y += 1.25) for (let e = 0; e < 4; e++) { const u = a + 0.5 + ((w - 1) * (e + 0.5)) / 4, r = 0.42, z = d(u) + 0.03, g = side(u < m ? -1 : 1), t = u < m ? 0.3 : -0.3; for (const [r0, col] of [[r, hole], [r * 0.45, lace]] as const) c.plain.quad(s.at(u - r0, y + 0.55, z - t * r0 + (col === lace ? 0.02 : 0)), s.at(u, y + 0.55 + r0 * 1.25, z + (col === lace ? 0.02 : 0)), s.at(u + r0, y + 0.55, z + t * r0 + (col === lace ? 0.02 : 0)), s.at(u, y + 0.55 - r0 * 1.25, z + (col === lace ? 0.02 : 0)), g, col); }
      }
    }
    c.round(ring.map((v, i) => { const m = mid()[i % 2] * 10; return m + (v - m) * 0.9; }), () => ({ ...PANEL, height: 13.8, wall: 0x6d747a }));
  }
  if (kind === 'sign40') { c.round(ring, () => TOWER40); const g = lin(0x2f9a4c), s = edge(1), t = edge(0); for (const q of [s, t]) { q.block(3, 41, q.l - 3, 44, -1.4, -1.2, g); for (let u = 3; u < q.l - 2; u += 3) q.block(u, 40, u + 0.15, 41, -1.4, -1.2, dark); } }
  if (kind === 'yaushev') {
    const a = P(4), b = P(5), k = 0.66, cut = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], r = [...ring.slice(0, 10), cut[0] * 10, cut[1] * 10, ...ring.slice(10)]; c.round(r, (_, i) => (i >= 5 ? YAUSHEV : BRICK3), GREY); const s = c.side(P(5), P(6)), m = s.l / 2, wall = lin(0xddd2bb), o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]);
    c.plain.quad(s.at(m - 9, 12.4, 0.3), s.at(m, 15.8, 0.3), s.at(m, 15.8, 0.3), s.at(m + 9, 12.4, 0.3), o, wall); for (const g of [-1, 1]) c.plain.quad(s.at(m + g * 9.4, 12.4, 0.8), s.at(m + g * 9.4, 12.9, 0.8), s.at(m, 16.4, 0.8), s.at(m, 15.8, 0.8), o, white); for (const g of [-1, 1]) c.plain.quad(s.at(m + g * 9.4, 12.9, -6), s.at(m + g * 9.4, 12.9, 0.9), s.at(m, 16.4, 0.9), s.at(m, 16.4, -6), [0, 1, 0], lin(0x8a857c)); for (const g of [-1, 1]) { s.block(m + g * 5.4 - 2.4, 6.4, m + g * 5.4 + 2.4, 7.4, 0, 1.2, white); }
  }
  if (kind === 'furniture') {
    c.round(ring, () => ({ ...PANEL, height: 14, wall: 0xe9ebec, base: { h: 0.6, col: 0x9b9890 }, bands: [{ y: 13.2, h: 0.8, out: 0.5 }] })); for (const i of [7, 0, 6]) { const s = edge(i), L = s.l; s.block(0, 4, L, 5.3, 0, 0.35, lin(0x2f8f5a)); glazed(c, s, 0.6, L - 0.6, 0.7, 3.8, DARK, { step: 2.2, floor: 3.1 }); if (i === 7) glazed(c, s, 2, L - 2, 5.6, 12, BLUE, { step: 2, floor: 2.1 }); else for (let u = 8; u + 9 < L; u += 14) { s.block(u, 6, u + 8, 12, 0, 0.2, dark); s.face(u + 0.3, 6.3, u + 7.7, 11.7, 0.24, lin([0x2f4f7a, 0x3a3f44, 0x8a6a4a][Math.floor(u / 14) % 3])); } }
  }
  if (kind === 'bankers') c.round(ring, () => BANKERS);
  if (kind === 'bankersGate') { c.round(ring, () => ({ ...BANKERS, height: 21, bay: 99, openings: [], pier: undefined, bands: [{ y: 19.4, h: 1.6, out: 0.8, teeth: 1 }] })); const s = edge(0), L = s.l; for (const u of [0.4, L - 2]) s.block(u, 3.4, u + 1.6, 18.6, 0, 0.8, white); glazed(c, s, 2.4, L - 2.4, 6.4, 17.6, DARK, { step: 1.7, floor: 2.2, edge: white }); s.bow(L / 2 - 1, L / 2 + 1, 18, 1, 0.5, 0.8, lin(0xc9a24a), white); }
  if (kind === 'bankersPorch') { const s = edge(0), L = s.l, D = 13; s.block(-0.8, 4.4, L + 0.8, 6.4, -D, 0.6, white); s.block(-1.2, 6.4, L + 1.2, 6.8, -D, 1, lin(0xe3ddcc)); s.block(-1, 0, L + 1, 0.8, -D, 1, lin(0x9c5a48)); for (let k = 1; k < 5; k++) s.block(-1, 0, L + 1, 0.8 * (1 - k / 5), 1, 1 + k * 0.4, lin(0x9c5a48)); for (const u of [0.6, L * 0.33, L * 0.67, L - 0.6]) for (const d of [-0.4, -6]) s.column(u, 0.8, 4.4, 0.42, d, white); }
  if (kind === 'pipes' || kind === 'pipesNorth' || kind === 'pipesSouth') {
    const stone = 0xcbbd9f; if (kind === 'pipes') { c.round(ring, () => ({ ...PANEL, height: 53, wall: stone })); for (let i = 0; i < n; i++) { const s = edge(i); if (s.l < 15) glazed(c, s, 1.6, s.l - 1.6, 5, 48, DARK, { step: 1.5, floor: 3.1, edge: lin(0xddd1b6) }); s.block(0, 53, s.l, 59, -0.3, -0.1, lin(0x8fb0bd)); for (let u = 0; u < s.l; u += 2.4) s.block(u, 53, u + 0.12, 59.2, -0.1, 0.05, dark); } return; }
    // Round bays of glass between the piers, each with a ringed black cap.
    c.round(ring, () => ({ ...PANEL, height: 50, wall: stone })); for (let i = 1; i < n; i++) { const s = edge(i); if (s.l > 15) continue; const turn = (((i - 1) / (n - 1)) * 4) % 1; if (turn > 0.24 && turn < 0.74) glazed(c, s, 0, s.l, 4.8, 46, [0x4c7484, 0x587f8f, 0x3f6675].map(lin), { step: 3, floor: 3.1 }); for (let y = 46; y < 50; y += 0.8) s.block(-0.05, y, s.l + 0.05, y + 0.5, 0, 0.35, lin(0x4a3d33)); s.block(-0.1, 3.6, s.l + 0.1, 4.6, 0, 1.4, lin(0x4a3d33)); }
  }
  if (kind === 'embassy') { c.round(ring, () => EMBASSY); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; s.block(4, 3.2, L - 10, 10.4, 0, 0.5, lin(0xe9ddbd)); glazed(c, s, 5, L - 11, 4, 9.6, GREEN, { step: 2.1, floor: 2.8, d: 0.55 }); for (let u = 0; u < L; u += 5.2) s.face(u, 1.8, u + 0.06, 12.9, 0.02, lin(0xb9a981)); } }
  if (kind === 'greyBox') { c.round(ring, () => ({ ...PANEL, height: 8.6, wall: 0xa3a5a6, base: { h: 0.4, col: 0x6b6e70 }, bands: [{ y: 7.9, h: 0.7, out: 0.2, col: 0x8d9092 }] })); for (let i = 0; i < n; i++) { const s = edge(i); if (i !== 0) glazed(c, s, 3, s.l - 3, 0.6, 5.2, DARK, { step: 2.4, floor: 2.3 }); } }
  if (kind === 'realSchool') { c.round(ring, () => REAL, RED); const s = edge(5), m = s.l / 2; s.block(m - 6, 0, m + 6, 12.6, 0, 0.7, lin(0xc9a870)); s.block(m - 6.3, 12, m + 6.3, 12.7, 0, 1.1, lin(0xdcc394)); for (const u of [m - 3.6, m, m + 3.6]) { s.block(u - 0.95, 5.8, u + 0.95, 9.2, 0.7, 0.8, lin(0xdcc394)); s.face(u - 0.75, 6, u + 0.75, 9, 0.84, DARK[0], c.tint); s.face(u - 0.8, 1.2, u + 0.8, 4.2, 0.74, u === m ? lin(0x5b3a26) : dark); } }
  if (kind === 'no2a') {
    c.round(ring, () => NO2A); const s = edge(8), L = s.l, wall = lin(0xe3d6b4); s.block(-0.4, 0, L + 0.4, 17.4, -4, 0.8, wall); s.block(-0.7, 16.6, L + 0.7, 17.4, -4, 1.2, lin(0xf0e7cd)); glazed(c, s, 2.4, L - 2.4, 0.8, 14.6, BLUE, { step: 1.5, floor: 1.55, d: 0.86, edge: lin(0xf0e7cd) }); s.block(3, 15.2, L - 3, 15.8, 0.8, 0.95, lin(0x2f7a4c));
  }
}
