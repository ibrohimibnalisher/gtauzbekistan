import { type Carving, type Front, type Metal, type Side } from './carved';
import { lin } from './city';
import { portico, rows } from './temur-south';

/** Buildings of Alisher Navoiy street from Amir Temur street to the Uzbekgidroenergo house, measured and drawn in the way of centre.ts. */
const PALE = 0xf5f2e9;
/** The Palace of Forums' neighbour, the library: white marble over red granite, glass as high as the house with a gold lattice. */
const MARBLE: Front = { height: 20.5, bay: 6.6, smooth: true, wall: 0xeceae3, trim: 0xf7f5ee, frame: 0x33475a, base: { h: 3.1, col: 0xb0694c }, openings: [{ u: -1, w: 1.7, y0: 1.5, y1: 2.4, bars: 1 }, { u: 1.2, w: 1.7, y0: 1.5, y1: 2.4, bars: 1 }], bands: [{ y: 17.6, h: 0.5, out: 0.3 }, { y: 18.4, h: 1.1, out: 0.8, teeth: 0.9 }] };
const BOWED: Front = { ...MARBLE, bay: 5.4, openings: [{ w: 3.3, y0: 4.2, y1: 13.4, arch: true, trim: 0.35, bars: 3 }] };
/** The hotel on the corner: a white block with tall blue glass, on two floors of red granite. */
const HYATT: Front = { height: 34, bay: 4.2, smooth: true, wall: 0xe3e8e9, trim: 0xf0f3f3, frame: 0x7a4a40, base: { h: 0.6, col: 0x5c332b }, openings: [{ w: 2.6, y0: 1, y1: 5.2, bars: 2 }], bands: [{ y: 33.2, h: 0.8, out: 0.35 }] };
/** Two twin office houses of nine floors, white plaster with small windows and a strip of green glass. */
const NINE: Front = { height: 30.2, bay: 4.4, smooth: true, wall: 0xeff0ee, trim: 0xf9f9f7, frame: 0x55666c, base: { h: 0.6, col: 0x8d8d8a }, openings: rows(8, 4.6, 3.05, { w: 2.2, h: 1.5, bars: 2 }), bands: [{ y: 29.2, h: 1, out: 0.7, teeth: 1 }] };
/** The white house with green glass and two domes over a row of shops. */
const OFFICE: Front = { height: 29.8, bay: 4.6, smooth: true, wall: 0xefefec, trim: 0xfafaf8, frame: 0x2f6a62, base: { h: 0.5, col: 0x8a8580 }, openings: [{ w: 3, y0: 0.6, y1: 7, bars: 2 }, ...rows(5, 10, 3.2, { w: 1.7, h: 1.9, trim: 0.14 })], bands: [{ y: 8.4, h: 0.9, out: 0.7, teeth: 0.9 }, { y: 26, h: 0.5, out: 0.5 }, { y: 28.6, h: 1.1, out: 0.9, teeth: 0.9 }] };
const SHOPS: Front = { ...OFFICE, height: 9.4, bay: 5.2, openings: [{ w: 3.5, y0: 0.6, y1: 7, arch: true, trim: 0.3, bars: 3 }], pier: { every: 1, w: 0.8, from: 0.5 }, bands: [{ y: 7.7, h: 0.4, out: 0.3 }, { y: 8.6, h: 0.8, out: 0.7, teeth: 0.9 }] };
/** No. 15A. */
const SUNNY: Front = { height: 11.2, bay: 4.4, smooth: true, wall: 0xefdca0, trim: 0xf9f1d8, frame: 0x54483c, base: { h: 1.2, col: 0xa95a3e }, openings: rows(3, 1.7, 3.3, { w: 2.4, h: 1.7 }), bands: [{ y: 10.6, h: 0.5, out: 0.5 }] };
/** Ochre plaster of the fifties with pointed arches of shops below: Nos. 6, 14 and 16. */
const OCHRE: Front = { height: 15.8, bay: 3.7, smooth: true, wall: 0xdcc38c, trim: 0xeadcb4, frame: 0xf0eee6, base: { h: 0.9, col: 0x8f7e66 }, openings: [{ w: 2.3, y0: 0.9, y1: 3.9, arch: true, trim: 0.35, bars: 2 }, ...rows(3, 5.5, 3.3, { w: 1.5, h: 2, bars: 1 })], bands: [{ y: 4.7, h: 0.3, out: 0.25 }, { y: 11.4, h: 0.25, out: 0.2 }, { y: 15, h: 0.6, out: 0.9, teeth: 0.9 }] };
const THREE: Front = { ...OCHRE, height: 14.4, bay: 4.1, wall: 0xe0c98f, openings: [{ w: 2.5, y0: 0.9, y1: 4.2, arch: true, trim: 0.4, bars: 2 }, ...rows(2, 6.1, 3.9, { w: 1.5, h: 2.3, bars: 1 })], bands: [{ y: 5, h: 0.3, out: 0.25 }, { y: 13.2, h: 0.5, out: 0.45, teeth: 0.6 }, { y: 14, h: 0.4, out: 0.6 }] };
const CORNER8: Front = { ...OCHRE, height: 16, wall: 0xe2c98b, trim: 0xf0e2b8, bay: 4.6, openings: rows(4, 1.7, 3.5, { w: 1.6, h: 2.1, trim: 0.14 }), base: { h: 1.1, col: 0x4c4a47 }, bands: [{ y: 15, h: 0.8, out: 0.8, teeth: 0.9 }] };
const PLAIN: Front = { height: 13.8, bay: 3.5, smooth: true, wall: 0xe0cb92, trim: 0xe9d9aa, frame: 0xf0efe9, base: { h: 1.2, col: 0x9a8a72 }, openings: rows(4, 1.4, 3.15, { w: 1.9, h: 1.5, bars: 2 }), bands: [{ y: 13.3, h: 0.4, out: 0.6 }] };
/** No. 3 and the corner house with the little tower. */
const GREY: Front = { height: 14.6, bay: 3.9, smooth: true, wall: 0xd6ccb4, trim: 0xe3dac4, frame: 0x6a5545, base: { h: 0.8, col: 0x8a8276 }, openings: [{ w: 2.6, y0: 0.8, y1: 3.3, bars: 2 }, ...rows(3, 4.9, 3.2, { w: 1.4, h: 1.9, bars: 1 })], bands: [{ y: 4, h: 0.25, out: 0.25 }, { y: 14.1, h: 0.4, out: 0.8 }] };
const BELVEDERE: Front = { ...GREY, height: 16.6, wall: 0xe4d6af, trim: 0xf0e5c4, openings: [{ w: 2.2, y0: 0.8, y1: 3.9, arch: true, bars: 1 }, ...rows(3, 5.6, 3.4, { w: 1.5, h: 2.1, bars: 1, trim: 0.14 })], bands: [{ y: 4.8, h: 0.3, out: 0.3 }, { y: 15.9, h: 0.6, out: 0.7, teeth: 0.8 }] };
/** No. 7: sandstone arches below, a long pane of glass above. */
const SAND: Front = { height: 17.2, bay: 4.7, smooth: true, wall: 0xe4d5ae, trim: 0xf0e6c8, frame: 0x4f4a44, base: { h: 1, col: 0x8f8472 }, openings: [{ w: 2.5, y0: 1.4, y1: 5.6, arch: true, trim: 0.4, bars: 2 }], bands: [{ y: 7, h: 0.4, out: 0.3 }, { y: 15.2, h: 0.4, out: 0.3 }, { y: 16.3, h: 0.9, out: 0.9 }] };
const PAVILION: Front = { ...SAND, height: 19.6, openings: [...SAND.openings, { w: 1.5, y0: 8.4, y1: 12.6, bars: 1 }, { w: 1.4, y0: 13.6, y1: 15.2, bars: 1 }], bands: [{ y: 7, h: 0.4, out: 0.3 }, { y: 17.2, h: 0.4, out: 0.4 }, { y: 18.8, h: 0.8, out: 0.9 }] };
/** No. 9: brown stone with carved arches on the balconies and a dark open floor under the roof. */
const HOTEL: Front = { height: 15.6, bay: 5.1, smooth: true, wall: 0xcdbd9f, trim: 0xe3d7bd, frame: 0x463a30, base: { h: 0.7, col: 0x8a5a48 }, openings: [{ w: 2.6, y0: 0.7, y1: 3.9, arch: true, trim: 0.5, bars: 1 }, ...rows(3, 5.6, 3.25, { w: 1.5, h: 2, bars: 1 })], bands: [{ y: 4.5, h: 0.3, out: 0.25 }, { y: 15.2, h: 0.4, out: 0.4 }] };
const HALL: Front = { height: 11.6, bay: 5, smooth: true, wall: 0xd8d0bf, trim: 0xe9e3d5, frame: 0x54483c, base: { h: 0.8, col: 0x9b8d7a }, openings: [{ w: 4, y0: 1, y1: 9, bars: 3 }], bands: [{ y: 9.3, h: 2.3, out: 1.1, col: 0xd3cab6 }] };
/** No. 13, the university. */
const CREAM: Front = { height: 14.2, bay: 4.3, smooth: true, wall: 0xede6d3, trim: 0xf8f4e8, frame: 0x574b40, base: { h: 1, col: 0xa3988a }, openings: rows(4, 1.5, 3.3, { w: 1.6, h: 1.9, trim: 0.12 }), pier: { every: 1, w: 0.5, from: 1 }, bands: [{ y: 7.6, h: 0.25, out: 0.2 }, { y: 13.5, h: 0.5, out: 0.6 }] };
/** No. 12: two floors, white, dark panes between broad pillars. */
const WHITE: Front = { height: 10.6, bay: 4.2, smooth: true, wall: 0xf0eee7, trim: 0xfaf9f4, frame: 0x2f3436, base: { h: 1.6, col: 0x9b9a96 }, openings: rows(2, 2.2, 4.1, { w: 2.1, h: 2.9 }), pier: { every: 1, w: 1, from: 1.6 }, bands: [{ y: 9.9, h: 0.5, out: 0.8 }] };
/** No. 18A, the bank: yellow boards of stone between grooved pillars. */
const BANK: Front = { height: 17.4, bay: 3.9, smooth: true, wall: 0xe3c67b, trim: 0xefe6cf, frame: 0x3f4a6a, base: { h: 0.9, col: 0x9c5648 }, openings: rows(4, 1.5, 3.55, { w: 1.9, h: 2.2, bars: 2 }), pier: { every: 1, w: 1.1, cut: true, col: 0xe9e2cf }, bands: [{ y: 15.2, h: 1.6, out: 0.25 }, { y: 16.8, h: 0.6, out: 1.3, teeth: 0.8 }] };
/** No. 20: five floors in yellow bands over dark shop windows. */
const BANDS: Front = { height: 19.6, bay: 4.6, smooth: true, wall: 0xe8d9ac, trim: 0xf0e6c6, frame: 0xe9e9e4, base: { h: 0.9, col: 0x3c3f42 }, openings: [{ w: 4, y0: 0.9, y1: 4, bars: 1 }, ...rows(4, 6.7, 3.2, { w: 3, h: 1.7, bars: 3 })], bands: [{ y: 4.2, h: 1.5, out: 0.35, col: 0x54575b }, ...[8.8, 12, 15.2].map((y) => ({ y, h: 0.25, out: 0.25 })), { y: 19, h: 0.6, out: 0.8 }] };
const YELLOW: Front = { height: 13.6, bay: 3.8, smooth: true, wall: 0xefdda6, trim: 0xf8efd2, frame: 0x5a4334, base: { h: 1.4, col: 0x4f4d4b }, openings: rows(3, 2, 3.75, { w: 1.7, h: 2.4, trim: 0.16 }), bands: [{ y: 5.3, h: 0.25, out: 0.2 }, { y: 13, h: 0.5, out: 0.7 }] };
const LIME: Front = { ...YELLOW, wall: 0xe6ddc8, trim: 0xf2ecdc };
/** Nos. 17 and 21. */
const TEA: Front = { ...GREY, height: 12.6, wall: 0xe3d9bd, trim: 0xf0e8d2, openings: [{ w: 1.9, y0: 0.9, y1: 3.4, arch: true, bars: 1 }, ...rows(2, 5, 3.6, { w: 1.6, h: 2.1, bars: 1 })], bands: [{ y: 4.1, h: 0.25, out: 0.2 }, { y: 12, h: 0.4, out: 0.8 }] };
const TALL21: Front = { ...TEA, height: 17.8, bay: 3.8, openings: [{ w: 1.9, y0: 0.9, y1: 3.4, arch: true, bars: 1 }, ...rows(3, 5, 3.3, { w: 1.5, h: 2, bars: 1 }), { w: 1.7, y0: 15, y1: 17.2, arch: true, trim: 0.2, bars: 0 }], bands: [{ y: 4.1, h: 0.25, out: 0.2 }, { y: 14.3, h: 0.3, out: 0.3 }] };
/** The little mausoleum of yellow brick. */
const TOMB: Front = { height: 8.6, bay: 10, wall: 0xd8ab62, trim: 0xe4bf7e, frame: 0x7a3f22, base: { h: 0.8, col: 0xb98d55 }, openings: [{ w: 2.6, y0: 1.8, y1: 6, arch: true, trim: 0.4, bars: 1 }], bands: [{ y: 7.9, h: 0.4, out: 0.2 }] };
const RED: Metal = { col: 0x9a3a36, rise: 2.6 }, SLATE: Metal = { col: 0x7d7a74, rise: 2.4 }, SOLAR: Metal = { col: 0x737a7e, rise: 2.6, solar: true };

export const NAVOI = {
  mast: { x: -2011.7, z: -897.8, whole: true, stack: true }, /** On the map a hut, in truth only the steps of No. 18. */ no18steps: { x: -1760.8, z: -1121.5, h: 3.8, whole: true },
  library: { x: -438.8, z: -640, h: 20.5, whole: true }, libraryDrum: { x: -438.8, z: -680, h: 26.6, whole: true }, hyatt: { x: -112.7, z: -578.6, whole: true }, domed: { x: -293.4, z: -806.2, whole: true }, domedShop: { x: -320.5, z: -795.8, h: 7.1, whole: true }, nineShop: { x: -231.2, z: -774.9, h: 3.8, whole: true }, nineEast: { x: -228.1, z: -785, whole: true }, nineWest: { x: -399, z: -836.2, whole: true }, no15a: { x: -500.2, z: -865.1, whole: true },
  no3: { x: -1153.2, z: -962.7, whole: true }, no2: { x: -1102, z: -930, h: 12, whole: true }, no2mid: { x: -1107.8, z: -956, h: 16, whole: true }, no2top: { x: -1104.5, z: -952, h: 20, whole: true }, no2k: { x: -1072, z: -1025.5, whole: true }, no4: { x: -1168, z: -1070, h: 10, whole: true }, no4top: { x: -1138, z: -1056, h: 12, whole: true }, no6: { x: -1223.3, z: -1089.8, whole: true },
  no8: { x: -1284, z: -1091, h: 20, whole: true }, no8wing: { x: -1276, z: -1125, h: 16, whole: true }, no10: { x: -1354.7, z: -1097.3, h: 16, whole: true }, no7: { x: -1286.5, z: -977, whole: true }, no9: { x: -1390.7, z: -979, whole: true }, no11a: { x: -1447.1, z: -979.4, whole: true }, no13: { x: -1483.5, z: -1001.2, whole: true }, no12: { x: -1434.8, z: -1108.6, h: 10.8, whole: true }, no14n: { x: -1458.5, z: -1114, whole: true },
  no16: { x: -1583.1, z: -1127.8, whole: true }, no17n: { x: -1710.4, z: -1032.8, whole: true }, no18a: { x: -1720.8, z: -1134.3, whole: true }, no18: { x: -1759.9, z: -1135.3, whole: true }, no20: { x: -1848.3, z: -1193.5, whole: true }, tomb: { x: -1888.5, z: -1148, h: 9, whole: true }, tombDrum: { x: -1884.3, z: -1143.8, h: 12, whole: true }, gidro: { x: -1986.6, z: -1190.4, whole: true },
  no21: { x: -1839.5, z: -1056.3, whole: true }, no21b: { x: -1795.1, z: -1052.1, whole: true }, no21v: { x: -1872.7, z: -1053.2, whole: true },
} as const;
export type OnNavoi = keyof typeof NAVOI;

/** Turns a profile of [radius, height] round an upright line: domes, drums and spires. */
export function turned(c: Carving, x: number, z: number, line: [number, number][], col: number[], n = 24) {
  for (let k = 0; k + 1 < line.length; k++) { const [r0, y0] = line[k], [r1, y1] = line[k + 1], up = r0 - r1, h = y1 - y0, m = Math.hypot(up, h) || 1; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, t = (a + b) / 2, P = (q: number, r: number, y: number) => [x + Math.cos(q) * r, y, z + Math.sin(q) * r]; c.plain.quad(P(a, r0, y0), P(a, r1, y1), P(b, r1, y1), P(b, r0, y0), [(Math.cos(t) * h) / m, up / m, (Math.sin(t) * h) / m], col); } }
}
export const bulb = (r: number, y: number, h: number): [number, number][] => [...Array.from({ length: 7 }, (_, i): [number, number] => { const t = (i / 7) * (Math.PI / 2); return [Math.cos(t) * r, y + Math.sin(t) * h]; }), [0.12, y + h], [0.1, y + h * 1.35], [0.01, y + h * 1.55]];
/** Blue glass in panes from `u0` to `u1`, its head bent like a bow when `rise` is given. */
export function glazed(c: Carving, s: Side, u0: number, u1: number, y0: number, y1: number, tone: number[][], o: { step?: number; floor?: number; d?: number; rise?: number; edge?: number[] } = {}) {
  const d = o.d ?? 0.05, k = Math.max(1, Math.round((u1 - u0) / (o.step ?? 1.6))), w = (u1 - u0) / k, f = Math.max(1, Math.round((y1 - y0) / (o.floor ?? 3.2))), h = (y1 - y0) / f;
  for (let i = 0; i < k; i++) for (let j = 0; j < f; j++) s.face(u0 + i * w + 0.03, y0 + j * h + 0.04, u0 + (i + 1) * w - 0.03, y0 + (j + 1) * h - 0.04, d, tone[(i * 2 + j * 3) % tone.length], c.tint);
  if (o.rise) for (let i = 0; i < k; i++) { const at = (u: number) => y1 + o.rise! * (1 - ((2 * (u - u0)) / (u1 - u0) - 1) ** 2), a = u0 + i * w, b = a + w, n = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); c.tint.quad(s.at(a, y1, d), s.at(a, at(a), d), s.at(b, at(b), d), s.at(b, y1, d), n, tone[i % tone.length]); }
  if (o.edge) for (const u of [u0, u1]) s.block(u - 0.16, y0 - 0.15, u + 0.16, y1, 0, d + 0.12, o.edge);
}
/** A lattice of gold stars down the middle of a tall window. */
function lattice(s: Side, m: number, y0: number, y1: number, w: number) {
  const gold = lin(0xb89a56), k = Math.round((y1 - y0) / w), h = (y1 - y0) / k; for (const u of [m - w / 2, m + w / 2]) s.face(u - 0.05, y0, u + 0.05, y1, 0.14, gold);
  for (let i = 0; i < k; i++) { const y = y0 + i * h; s.face(m - w / 2, y, m + w / 2, y + 0.07, 0.14, gold); for (let q = 0; q < 6; q++) { const t = (q + 0.5) / 6; for (const v of [t, 1 - t]) s.face(m - w / 2 + v * w - 0.09, y + t * h - h / 12, m - w / 2 + v * w + 0.09, y + t * h + h / 12, 0.14, gold); } }
}

export function carveNavoi(kind: OnNavoi, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, edge = (i: number) => c.side(P(i), P(i + 1)), out = (i: number) => { const [a, b] = [P(i), P(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { l, x: (b[1] - a[1]) / l, z: -(b[0] - a[0]) / l }; };
  const mid = () => { let x = 0, z = 0; for (let i = 0; i < n; i++) { x += P(i)[0]; z += P(i)[1]; } return [x / n, z / n]; }, white = lin(PALE), dark = lin(0x2b3238), sky = [lin(0x3f7fc4), lin(0x4a8acc), lin(0x3673b6)], deep = [lin(0x2f5f94), lin(0x3a70a8), lin(0x27527f)], green = [lin(0x4f9a90), lin(0x5aa79c), lin(0x438a80)];
  if (kind === 'mast') {
    // The old television mast: four legs, braces crossing between them, red and white by turns.
    const [x, z] = mid(), top = 172, half = (y: number) => 11.3 + ((1.3 - 11.3) * y) / top, a0 = Math.atan2(P(0)[1] - z, P(0)[0] - x), red = lin(0xb8382e), pale = lin(0xe9e9e6), levels = [0]; for (let y = 0; y < top - 3;) levels.push((y = Math.min(top, y + Math.max(4.5, half(y) * 1.25))));
    const at = (i: number, y: number) => { const t = a0 + (i * Math.PI) / 2, r = half(y) * Math.SQRT2; return [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; };
    const bar = (p: number[], q: number[], w: number, col: number[]) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(d[0], d[2]) || 1, u = l > 0.5 ? [-d[2] / l, 0, d[0] / l] : [1, 0, 0], v = l > 0.5 ? [0, 1, 0] : [0, 0, 1]; for (const [f, g] of [[u, v], [v, u]]) for (const k of [-1, 1]) { const E = (o: number[], s: number) => o.map((c, i) => c + (f[i] * k + g[i] * s) * w); c.plain.quad(E(p, -k), E(q, -k), E(q, k), E(p, k), f.map((c) => c * k), col); c.plain.quad(E(p, k), E(q, k), E(q, -k), E(p, -k), f.map((c) => c * k), col); } };
    for (let j = 0; j + 1 < levels.length; j++) { const [y0, y1] = [levels[j], levels[j + 1]], col = Math.floor((y0 / top) * 7) % 2 ? pale : red, w = 0.16 + half(y0) * 0.022; for (let i = 0; i < 4; i++) { bar(at(i, y0), at(i, y1), w * 1.5, col); bar(at(i, y0), at(i + 1, y1), w * 0.7, col); bar(at(i + 1, y0), at(i, y1), w * 0.7, col); bar(at(i, y1), at(i + 1, y1), w * 0.7, col); } }
    for (const y of [70, 118, 150]) turned(c, x, z, [[half(y) * 1.5, y], [half(y) * 1.5, y + 1.1]], pale, 12); turned(c, x, z, [[0.7, top], [0.5, top + 9], [0.1, top + 18]], red, 8); turned(c, x, z, [[1.1, 0], [1, top]], pale, 8);
  }
  if (kind === 'library') {
    const porch = (i: number) => { const o = out(i); return i >= 5 && i <= 17 && Math.abs(o.x) < 0.52; }, curve = (i: number) => i >= 4 && i <= 17; c.round(ring, (_, i) => (porch(i) ? { ...MARBLE, openings: [], bay: 99 } : curve(i) ? BOWED : MARBLE)); const stone = lin(0xf3f1ea), granite = lin(0xb0694c);
    for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l; if (porch(i)) { glazed(c, s, 0, L, 3.4, 15.4, deep, { floor: 3 }); s.block(-0.1, 15.4, L + 0.1, 18.4, 0, 2.6, stone); s.block(-0.2, 18.4, L + 0.2, 19.4, 0, 3.3, stone); s.block(-0.1, 0, L + 0.1, 3.1, 0, 3.4, granite); for (let k = 1; k < 8; k++) s.block(-0.4, 0, L + 0.4, 3.1 * (1 - k / 8), 3.4, 3.4 + k * 0.75, granite); const k = Math.max(1, Math.round(L / 5)); for (let q = 0; q < k; q++) s.column((q * L) / k, 3.1, 15.4, 0.62, 1.9, stone); continue; }
      if (curve(i) || L < 6) continue; const gate = i === 28, a = gate ? 11.5 : 0, k = Math.round(L / 6.6), w = L / k; if (gate) {
        // The way into the yard: arches within arches, and a narrow arched window on each side.
        const m = L / 2; c.stand(s, 0.4, L - 0.4, 0.9, 0.4, { ...MARBLE, height: 21.8, bay: 99, openings: [], bands: [{ y: 18.8, h: 0.5, out: 0.3 }, { y: 19.8, h: 1.1, out: 0.8, teeth: 0.9 }] });
        for (const [r, d, col] of [[7.2, 1.0, 0xf7f5ee], [6.2, 1.06, 0xd9d6cd], [5.2, 1.12, 0xf7f5ee], [4.3, 1.18, 0x3a5a78]] as const) { const p = Array.from({ length: 17 }, (_, q) => { const t = Math.PI - (q * Math.PI) / 16; return [m + Math.cos(t) * r, 9.4 + Math.sin(t) * r]; }), o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); for (let q = 0; q < 16; q++) c.plain.quad(s.at(p[q][0], 9.4, d), s.at(p[q][0], p[q][1], d), s.at(p[q + 1][0], p[q + 1][1], d), s.at(p[q + 1][0], 9.4, d), o, lin(col)); if (r < 5) s.face(m - r, 0.4, m + r, 9.4, d, lin(col)); }
        for (const g of [-1, 1]) { for (const v of [4.8, 6.6]) s.column(m + g * v, 0.4, 9.4, 0.55, 1.7, stone); glazed(c, s, m + g * 11.6 - 1.3, m + g * 11.6 + 1.3, 4.6, 14.6, sky, { d: 0.98, rise: 1.4, edge: stone }); lattice(s, m + g * 11.6, 4.8, 14.8, 1.1); } continue; }
      for (let q = 0; q < k; q++) { const m = (q + 0.5) * w; if (Math.abs(m - L / 2) < a) continue; glazed(c, s, m - 1.75, m + 1.75, 3.7, 16.6, sky, { step: 1.2, floor: 1.6 }); lattice(s, m, 3.7, 16.6, 1.35); s.block(m - 1.95, 3.4, m + 1.95, 3.7, 0, 0.25, stone); }
    }
  }
  if (kind === 'libraryDrum') { for (let i = 0; i < n; i++) { const s = edge(i); s.block(0, 18, s.l, 23, -0.4, 0, lin(0xf0eee8)); s.block(-0.1, 22.6, s.l + 0.1, 23.2, -0.4, 0.4, white); } const [x, z] = mid(); turned(c, x, z, [[27, 23], [24.5, 24.6], [18, 26.4], [9, 27.6], [0.1, 28]], lin(0x9fc3cf), 32); }
  if (kind === 'hyatt') {
    const red = lin(0x8d4a3d), pale = lin(0xeef2f2); c.round(ring, () => HYATT);
    for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l; s.face(0, 5.4, L, 6.6, 0.03, red); if (L > 3) for (let u = 0; u + 0.01 < L; u += 4.2) s.block(u, 0, Math.min(L, u + 1.1), 6.6, 0, 0.18, red); s.block(-0.18, 6.6, L + 0.18, 7.1, 0, 0.3, lin(0x7a3d33)); if (L < 6) continue;
      const broad = (a: number, b: number) => { glazed(c, s, a, b, 8, 24.6, sky, { rise: 1.5, edge: pale }); glazed(c, s, a, b, 28.4, 30.8, sky); }, slit = (m: number) => { glazed(c, s, m - 0.95, m + 0.95, 8, 25, sky, { rise: 0.7, step: 0.95, edge: pale }); s.face(m - 0.95, 28.6, m + 0.95, 29.6, 0.05, dark); };
      if (L < 12) { slit(L / 2); continue; } if (L < 26) { broad(L / 2 - L * 0.24, L / 2 + L * 0.24); slit(L * 0.12); slit(L * 0.88); continue; }
      for (const g of [0, 1]) { const m = g ? L - 9.5 : 9.5; broad(m - 4.4, m + 4.4); slit(m - 6.8); slit(m + 6.8); } const a = 18.6, b = L - 18.6, k = Math.max(1, Math.round((b - a) / 3.4)), w = (b - a) / k; for (let q = 0; q < k; q++) { const m = a + (q + 0.5) * w; glazed(c, s, m - 1.1, m + 1.1, 8, 24.6, sky, { rise: 0.8, step: 1.1 }); glazed(c, s, m - 1.4, m + 1.4, 29.4, 32, sky, { step: 1.4 }); s.face(m - 0.9, 27.2, m + 0.9, 27.9, 0.05, dark); } }
  }
  if (kind === 'nineEast' || kind === 'nineWest') {
    c.round(ring, () => NINE); for (let i = 0; i < n; i++) { const s = edge(i); if (s.l < 20) glazed(c, s, s.l * 0.56, s.l * 0.56 + 2.6, 5, 28, green, { step: 1.3 }); }
  }
  if (kind === 'nineShop') {
    // The car showroom before the eastern one.
    c.round(ring, () => ({ ...NINE, height: 5, bay: 99, openings: [], bands: [{ y: 4, h: 1, out: 0.5 }] })); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 5) continue; glazed(c, s, 0.3, L - 0.3, 0.6, 3.9, [lin(0x46565c), lin(0x52646a)], { step: 2.3, floor: 3.3 }); for (let u = 0.3; u < L; u += 4.6) s.block(u - 0.3, 0, u + 0.3, 4, 0, 0.5, white); if (out(i).z > 0.5 && L > 20) for (const [a, b] of [[4, 13], [L - 15, L - 1]]) s.block(a, 4.05, b, 4.95, 0.5, 0.6, lin(0xc9303a)); }
  }
  if (kind === 'domedShop') c.round(ring, (l) => (l < 4 ? { ...SHOPS, bay: 99, openings: [] } : SHOPS));
  if (kind === 'domed') {
    c.round(ring, () => OFFICE); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 9) continue; for (const m of L > 20 ? [L * 0.22, L * 0.5, L * 0.78] : [L / 2]) { glazed(c, s, m - 1.9, m + 1.9, 9.6, 25.4, green, { d: 0.16, edge: white }); s.block(m - 2.3, 25.4, m + 2.3, 26, 0, 0.6, white); } }
    for (const [x, z] of [[-349, -818], [-279, -797]]) { turned(c, x, z, [[6.4, 29.6], [6.4, 32.4], [6.9, 32.6], [6.9, 33.2]], white); turned(c, x, z, [[6.9, 33.2], [5.6, 33.3]], white); turned(c, x, z, bulb(5.6, 33.2, 4.4), lin(0x4f9c78)); }
  }
  if (kind === 'no15a') c.round(ring, () => SUNNY);
  if (kind === 'no3') {
    c.round(ring, () => GREY, SLATE); for (const i of [1, 3]) { const s = edge(i); for (let u = 9; u < s.l - 6; u += 15.6) { for (const y of [4.6, 7.8, 11]) { s.block(u - 1.8, y, u + 1.8, y + 0.2, 0, 1.1, lin(0xe3dac4)); s.block(u - 1.8, y + 0.2, u + 1.8, y + 1.1, 1, 1.1, lin(0xc9bd9f)); } } }
  }
  if (kind === 'no2') { c.round(ring, () => ({ ...GREY, wall: 0xe4d6af })); }
  if (kind === 'no2mid') { c.round(ring, () => BELVEDERE); for (let i = 0; i < n; i++) { const s = edge(i); s.block(0, 17.5, s.l, 17.7, -0.5, -0.2, white); for (let u = 0.2; u < s.l; u += 0.5) s.block(u, 16.5, u + 0.2, 17.5, -0.45, -0.25, white); } }
  if (kind === 'no2top') { c.round(ring, () => ({ ...BELVEDERE, height: 20.6, bay: 2.3, openings: [{ w: 0.9, y0: 17.4, y1: 19.4, arch: true, bars: 0 }], bands: [{ y: 20.3, h: 0.3, out: 0.9 }] })); const [x, z] = mid(); turned(c, x, z, [[4.6, 20.5], [0.3, 22.4], [0.12, 22.6], [0.1, 25.6], [0.01, 25.7]], lin(0xb79d6a), 4); }
  if (kind === 'no2k') { c.round(ring, () => PLAIN); const s = edge(2); for (const y of [4.7, 7.8, 10.9]) { s.block(0.5, y - 0.2, 5.5, y + 0.95, 0, 1.2, lin(0xe6d49f)); } s.block(0, 3.1, 7, 4.4, 0, 0.35, white); }
  if (kind === 'no4') {
    // Six pointed arches stand before the court; the wings keep three storeys with round windows on top.
    const wing: Front = { ...OCHRE, height: 12.8, wall: 0xe3d2a4, trim: 0xf1e6c6, bay: 4.1, openings: [...rows(2, 1.7, 3.5, { w: 1.6, h: 2.3, trim: 0.14 }), { w: 1.8, y0: 9.3, y1: 11.3, arch: true, trim: 0.18, bars: 2 }], pier: { every: 1, w: 0.9, from: 1.1 }, bands: [{ y: 8.4, h: 0.4, out: 0.35 }, { y: 12.1, h: 0.6, out: 0.8, teeth: 0.8 }], base: { h: 1.1, col: 0xa8705c } }; c.round(ring, () => wing, SOLAR);
    const s = c.side(P(4), P(9)), L = s.l, wall = lin(0xe3d2a4), pale = lin(0xf1e6c6), red = lin(0xa8705c), a = 2.6, b = L - 2.6, w = (b - a) / 6; for (let k = 1; k < 6; k++) s.block(-1, 0, L + 1, 1.2 * (1 - k / 6), 0.4, 0.4 + k * 0.6, red); s.block(0, 0, L, 1.2, -4, 0.4, red);
    for (const [p, q] of [[0, a], [b, L]]) { s.block(p, 1.2, q, 14.2, -4, 0.2, lin(0xd6c492)); s.block(p + 0.2, 2, q - 0.2, 12.4, 0.2, 0.34, pale); }
    for (let k = 0; k < 6; k++) { const u = a + k * w, m = u + w / 2, r = w / 2 - 0.62; s.face(u, 12, u + w, 12.8, 0, wall); const o = s.at(0, 0, 1).map((v, i) => v - s.at(0, 0, 0)[i]), arc = Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = Math.abs(2 * t - 1); return [m - r + t * 2 * r, 9 + 2.6 * (1 - x ** 2.2) + (x < 0.12 ? (0.12 - x) * 2 : 0)]; }); for (const [f, g] of [[u, m - r], [m + r, u + w]]) s.block(f, 1.2, g, 12, -1, 0, wall); for (let i = 0; i < 12; i++) { const [ua, ya] = arc[i], [ub, yb] = arc[i + 1]; c.plain.quad(s.at(ua, ya, 0), s.at(ua, 12, 0), s.at(ub, 12, 0), s.at(ub, yb, 0), o, wall); } if (k) { s.block(u - 0.95, 1.2, u + 0.95, 2.2, 0, 1.2, red); s.column(u, 2.2, 12, 0.5, 0.6, pale); } }
    s.block(0, 12, L, 12.8, -20, 0, wall); s.block(-0.4, 12.8, L + 0.4, 13.4, -20.4, 1.3, pale); s.block(0, 13.4, L, 15, -19.6, 0.4, wall); s.block(-0.8, 15, L + 0.8, 15.5, -20.6, 1.6, pale); for (let u = 0.3; u < L; u += 0.9) s.block(u, 14.6, u + 0.3, 15, 0.4, 1.2, pale); s.face(L / 2 - 1.2, 1.2, L / 2 + 1.2, 4.4, -3.1, lin(0x6a3b20));
  }
  if (kind === 'no6') {
    c.round(ring, () => OCHRE, SLATE); const s = edge(9); for (let k = 0; k < 3; k++) { const m = s.l * (0.2 + k * 0.3); for (const y of [8.4, 11.7]) { s.block(m - 2.3, y - 0.15, m + 2.3, y, 0, 0.9, white); for (let u = m - 2.2; u < m + 2.2; u += 0.32) s.block(u, y, u + 0.14, y + 0.8, 0.72, 0.86, white); s.block(m - 2.3, y + 0.8, m + 2.3, y + 0.95, 0.68, 0.9, white); } for (const v of [-1.1, 1.1]) s.block(m + v - 0.95, 10.2, m + v + 0.95, 10.45, 0, 0.18, white); }
  }
  if (kind === 'no8') {
    const wall = lin(0xe2c98b), pale = lin(0xf0e2b8), step = lin(0x4a4b4c); c.round(ring, () => ({ ...CORNER8, height: 20.4, bay: 99, openings: [], bands: [{ y: 14.6, h: 0.4, out: 0.3 }, { y: 19.2, h: 0.4, out: 0.4 }, { y: 19.8, h: 0.6, out: 0.8, teeth: 0.8 }] }));
    for (let i = 0; i < n; i++) { const s = edge(i), m = s.l / 2; s.block(m - 0.75, 15.8, m + 0.75, 18.4, 0, 0.08, pale); s.face(m - 0.6, 16, m + 0.6, 18.2, 0.12, lin(0x74868c), c.tint); if (out(i).z < -0.2) continue; s.block(m - 1.9, 1, m + 1.9, 11, 0, 0.12, pale); s.face(m - 1.45, 1.4, m + 1.45, 4.4, 0.16, i === 0 ? lin(0x5b4632) : lin(0x74868c), i === 0 ? c.plain : c.tint); s.face(m - 1.45, 5.4, m + 1.45, 7.4, 0.16, lin(0x74868c), c.tint); glazed(c, s, m - 1.45, m + 1.45, 8.6, 10.8, [lin(0x74868c), lin(0x82959b)], { d: 0.18, rise: 1.2, step: 1 }); s.block(m - 1.6, 7.6, m + 1.6, 8.6, 0.1, 0.8, pale); s.block(m - 0.6, 13, m + 0.6, 14.1, 0, 0.14, wall); }
    for (const i of [0, 1]) { const s = edge(i); for (let k = 0; k < 7; k++) s.block(-1 - k * 0.2, 0, s.l + 1 + k * 0.2, 1.4 * (1 - k / 7), 0, 1.6 + k * 0.42, step); } const d = edge(0); d.bow(d.l / 2 - 2, d.l / 2 + 2, 4.8, 0.9, 0, 2.2, lin(0x6b4a3a), lin(0x5a3c30));
  }
  if (kind === 'no8wing' || kind === 'no10') c.round(ring, (l, i) => (kind === 'no8wing' && l < 7.5 && i > 3 ? { ...CORNER8, bay: 99, openings: [] } : CORNER8), SLATE);
  if (kind === 'no7') {
    c.round(ring, () => SAND); for (const i of [5, 6]) {
      const s = edge(i), L = s.l; for (const [a, b] of i === 5 ? [[0, 13.6], [L - 13, L]] : [[0, 11], [L - 11, L]]) c.stand(s, a, b, 0.7, 11, { ...PAVILION, bay: (b - a) / 3 }); const a = 14, b = L - 13.6; glazed(c, s, a, b, 7.6, 15, [lin(0x6fa3b4), lin(0x7fb2c1), lin(0x5f94a8), lin(0x8abac7)], { step: 1.5, floor: 1.85 }); }
    // The porch on the side street.
    const s = edge(6), m = s.l / 2, k = 6; for (let q = 0; q < k; q++) s.column(m - 12 + (q * 24) / (k - 1), 0.4, 5.2, 0.42, 6, white); s.block(m - 13, 5.2, m + 13, 6.6, 0, 6.8, lin(0xe4d5ae)); s.block(m - 13.3, 6.6, m + 13.3, 7, 0, 7.2, white); s.block(m - 13, 0, m + 13, 0.4, 0, 7.4, lin(0xb7ab95));
  }
  if (kind === 'no9') {
    c.round(ring, () => HOTEL); const wood = lin(0x4a3c31), pale = lin(0xe3d7bd), stone = lin(0xb8a98c); for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; s.face(0, 15.6, L, 18, -1.6, wood); for (let u = 0; u <= L; u += L / Math.max(1, Math.round(L / 3.2)) - 1e-6) s.block(Math.min(u, L - 0.4), 15.6, Math.min(u + 0.4, L), 18, -0.6, 0, pale); s.block(0, 16.5, L, 16.65, -0.3, -0.15, wood); s.block(-1.4, 18, L + 1.4, 18.5, -9, 1.4, stone); s.block(-1.2, 18.5, L + 1.2, 18.9, -9, 1.1, lin(0x8f8069)); if (L < 14) continue; const k = Math.round(L / 5.1), w = L / k; for (let q = 0; q < k; q += 2) for (const y of [5.5, 8.75, 12]) { const m = (q + 0.5) * w; s.block(m - 1.7, y - 0.35, m + 1.7, y - 0.1, 0, 1, pale); s.block(m - 1.7, y - 0.1, m + 1.7, y + 0.75, 0.86, 1, pale); s.block(m - 1.75, y + 2.1, m + 1.75, y + 2.7, 0, 0.3, pale); for (const v of [-1.6, -0.55, 0.55, 1.6]) s.block(m + v - 0.09, y + 0.7, m + v + 0.09, y + 2.1, 0.05, 0.25, pale); } }
  }
  if (kind === 'no11a') { c.round(ring, () => HALL); for (let i = 0; i < n; i++) { const s = edge(i); if (s.l < 9) continue; const k = Math.round(s.l / 5); for (let q = 0; q <= k; q++) { const u = Math.min(s.l - 0.4, Math.max(0.4, (q * s.l) / k)); s.block(u - 0.4, 0, u + 0.4, 9.3, 0, 1, white); } } }
  if (kind === 'no13') {
    c.round(ring, () => CREAM, RED); const s = edge(5), a = 0.6, b = 21, D = 1.4; s.block(a, 0, b, 15, -6, D, lin(0xede6d3)); for (let q = 0; q < 3; q++) { const m = a + 3.6 + q * 6.6; glazed(c, s, m - 2.1, m + 2.1, 1.4, 13.2, deep, { d: D + 0.05, step: 1.05, floor: 2 }); } portico(c, s, a, b, { n: 4, foot: 1.2, top: 13.6, out: D + 2.2, r: 0.62, rise: 3.4, field: 0xede6d3, roof: 0x9a3a36 }); const m = (a + b) / 2; s.bow(m - 0.8, m + 0.8, 16, 0.8, D + 3, D + 3.3, lin(0x35529a), white);
  }
  if (kind === 'no12') { c.round(ring, () => WHITE, { ...SOLAR, rise: 2 }); const s = edge(0); c.stand(s, 0, 9, 1.4, 5, { ...WHITE, height: 12, bands: [{ y: 9, h: 0.4, out: 0.4 }, { y: 10.2, h: 0.4, out: 0.8 }, { y: 11.4, h: 0.6, out: 1.2 }] }); for (let u = 16; u < s.l - 6; u += 15) { s.block(u - 1.2, 10.4, u + 1.2, 11, -2.4, 0.1, lin(0x5a6470)); s.block(u - 0.6, 11, u + 0.6, 11.7, -2.4, 0.1, lin(0x5a6470)); } }
  if (kind === 'no14n' || kind === 'no16') {
    c.round(ring, () => THREE, SLATE); const s = edge(kind === 'no14n' ? 4 : 0), L = s.l, wall = lin(0xe0c98f), pale = lin(0xeadcb4), glass = [lin(0x6c7f86), lin(0x7c9097)], rust = lin(0xc9b06f); for (let u = 0; u < L; u += 1.15) for (let y = 1; y < 3.2; y += 0.55) if ((u * 7 + y * 5) % 3 < 2.2) s.face(u, y, u + 1.05, y + 0.48, 0.03, rust);
    // Bays with a round-headed window come out of the wall, balconies hang between them, and a high arch leads into the yard.
    const from = kind === 'no16' ? 20 : 7, gate = kind === 'no16' ? L * 0.52 : L * 0.72; for (let u = from; u < L - 5; u += 12.3) { if (Math.abs(u - gate) < 5) continue; s.block(u - 2.2, 9.2, u + 2.2, 14.6, 0, 1.1, wall); s.block(u - 2.5, 14.6, u + 2.5, 15.1, -0.6, 1.4, pale); s.block(u - 2.6, 8.7, u + 2.6, 9.2, 0, 1.4, pale); glazed(c, s, u - 1.3, u + 1.3, 9.9, 11.6, glass, { d: 1.14, rise: 1.3, step: 0.87, floor: 2, edge: pale }); const v = u + 6.1; if (v < L - 4 && Math.abs(v - gate) > 4) { s.block(v - 1.5, 5.7, v + 1.5, 5.95, 0, 1.1, pale); for (let q = v - 1.45; q < v + 1.45; q += 0.24) s.block(q, 5.95, q + 0.06, 6.9, 1, 1.06, lin(0x59503f)); s.block(v - 1.5, 6.9, v + 1.5, 7, 0.95, 1.1, lin(0x59503f)); } }
    s.block(gate - 3.4, 0, gate + 3.4, 8.2, 0, 0.35, wall); for (const g of [-1, 1]) for (let y = 0.8; y < 4.6; y += 0.7) s.block(gate + g * 2.7 - 0.5, y, gate + g * 2.7 + 0.5, y + 0.6, 0.3, 0.5, pale); s.face(gate - 2.1, 0, gate + 2.1, 4.4, 0.4, dark); const o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); for (const [r, d, col] of [[2.9, 0.38, pale], [2.1, 0.41, dark]] as const) c.plain.quad(s.at(gate - r, 4.4, d), s.at(gate, 4.4 + r * 1.25, d), s.at(gate, 4.4 + r * 1.25, d), s.at(gate + r, 4.4, d), o, col);
    if (kind === 'no16') { s.block(1.4, 5.8, 12.4, 13.2, 0, 0.35, white); s.face(2, 6.3, 11.8, 12.7, 0.38, lin(0x43464a)); }
  }
  if (kind === 'no17n') { c.round(ring, () => TEA, SLATE); const s = edge(5), m = s.l / 2; s.block(m - 6, 4.1, m + 6, 4.5, 0, 1.4, white); for (const u of [m - 5.6, m - 1.9, m + 1.9, m + 5.6]) s.column(u, 4.5, 11.8, 0.3, 1, white); }
  if (kind === 'no18a') {
    c.round(ring, () => BANK, { ...SLATE, rise: 1.6 }); for (const i of [0, 1, 2, 8]) { const s = edge(i), groove = lin(0xc9ab62); for (let y = 1.3; y < 15; y += 0.62) for (const [a, b] of i === 1 ? [[s.l - 4.4, s.l]] : i === 0 ? [] : [[0, 5], [s.l - 5, s.l]]) s.face(a, y, b, y + 0.07, 0.17, groove); } const s = edge(1); s.block(4, 15.5, 5.6, 16.5, 0.25, 0.35, lin(0xc8303a)); s.block(6, 15.6, 18, 16.3, 0.25, 0.32, lin(0x555a60));
    const p = edge(0); p.block(-2, 4.2, 9, 5, 0, 4.4, white); for (const u of [-1.4, 3.4, 8.4]) p.column(u, 0, 4.2, 0.35, 3.8, white);
  }
  if (kind === 'no18') { c.round(ring, () => ({ ...WHITE, height: 10.8, openings: [], bay: 99, pier: undefined, base: { h: 1.6, col: 0x9d948a } })); const s = edge(1), L = s.l; glazed(c, s, 0.4, L - 0.4, 6, 9.6, [lin(0x5b8fb0), lin(0x86aebf), lin(0x3f7ea6)], { step: 2.1, floor: 3.6 }); s.face(1, 1.8, L - 1, 4.4, 0.05, dark); for (const u of [L * 0.27, L * 0.75]) c.plain.quad(s.at(u - 3.6, 4.5, 1.6), s.at(u - 3.6, 5.6, 0), s.at(u + 3.6, 5.6, 0), s.at(u + 3.6, 4.5, 1.6), [0, 0.8, 0.6], lin(0xc23b3f)); for (let k = 0; k < 8; k++) s.block(0, 0, L, 1.8 * (1 - k / 8), 0, 2 + k * 0.4, lin(0xb0aaa0)); }
  if (kind === 'no20') { c.round(ring, () => BANDS); const s = edge(0); for (const [a, w, col] of [[8, 9, 0xc23b3f], [24, 7, 0xe9e9e6], [38, 8, 0xd8782f], [56, 8, 0xc23b3f], [74, 9, 0x3f7ea6]]) s.block(a, 4.5, a + w, 5.4, 0.35, 0.45, lin(col)); s.block(0, 0, s.l, 0.9, 0, 5, lin(0x55575a)); for (let u = 14; u < s.l; u += 26) for (let k = 0; k < 5; k++) s.block(u, 0, u + 6, 0.9 * (1 - k / 5), 5, 5.4 + k * 0.4, lin(0x6a6c6f)); }
  if (kind === 'tomb') {
    c.round(ring, () => TOMB); const s = edge(2), L = s.l, m = L / 2, brick = lin(0xd8ab62), pale = lin(0xe4bf7e), o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); s.block(m - 3.9, 0, m + 3.9, 10.6, -1.4, 1.2, brick); for (const u of [m - 3.9, m + 3.2]) s.block(u, 0, u + 0.7, 10.9, 1.2, 1.4, pale); s.block(m - 3.9, 10.2, m + 3.9, 10.9, 1.2, 1.4, pale);
    for (const [r, h, d, col] of [[2.7, 6, 1.24, 0xb9874a], [1.7, 4.4, 1.3, 0xf0ead8], [1.2, 3.8, 1.34, 0x9a4e22]] as const) { s.face(m - r, 0.8, m + r, h, d, lin(col)); c.plain.quad(s.at(m - r, h, d), s.at(m - r * 0.55, h + r * 0.75, d), s.at(m, h + r * 1.05, d), s.at(m, h, d), o, lin(col)); c.plain.quad(s.at(m, h, d), s.at(m, h + r * 1.05, d), s.at(m + r * 0.55, h + r * 0.75, d), s.at(m + r, h, d), o, lin(col)); } s.block(m - 1, 7.6 + 1.5, m + 1, 9.8, 1.24, 1.32, lin(0x2c4a7a)); for (let k = 0; k < 6; k++) s.block(-2, 0, L + 2, 0.9 * (1 - k / 6), 1.2, 2.4 + k * 0.45, lin(0x4d4a47));
  }
  if (kind === 'tombDrum') { const [x, z] = mid(); turned(c, x, z, [[3.4, 8.4], [3.4, 10.2]], lin(0xd8ab62)); turned(c, x, z, bulb(3.5, 10.2, 3.6), lin(0xc99550)); }
  if (kind === 'gidro') {
    c.round(ring, (_, i) => (i >= 12 && i <= 14 ? { ...LIME, bay: 99, openings: [] } : i === 7 || i === 11 || i === 15 ? YELLOW : YELLOW), RED); const s = edge(13), L = s.l, stone = lin(0xe9e1cd), w = L / 5; s.block(0, 0, L, 14.6, -4, 0.5, lin(0xe6ddc8));
    for (let k = 0; k < 5; k++) { const m = (k + 0.5) * w; for (const [y, h] of [[6.2, 2.1], [9.9, 3]]) { s.block(m - 0.95, y - 0.15, m + 0.95, y + h + 0.15, 0.5, 0.6, stone); s.face(m - 0.75, y, m + 0.75, y + h, 0.64, lin(0x5d6d74), c.tint); } s.face(m - 0.85, 1.6, m + 0.85, 4.4, 0.62, k === 2 || k === 1 ? lin(0x6b3c22) : dark); } for (let k = 0; k <= 5; k++) { const u = Math.min(L - 0.6, Math.max(0.6, k * w)); s.block(u - 0.55, 1.4, u + 0.55, 13.6, 0.5, 1.15, stone); }
    s.block(-0.3, 13.6, L + 0.3, 14.8, 0.3, 1.5, stone); const o = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]), m = L / 2; c.plain.quad(s.at(-0.3, 14.8, 1.3), s.at(m, 18, 1.3), s.at(m, 18, 1.3), s.at(L + 0.3, 14.8, 1.3), o, stone); for (const [a, b] of [[-0.8, m], [L + 0.8, m]]) { c.plain.quad(s.at(a, 14.8, 1.7), s.at(a, 15.3, 1.7), s.at(b, 18.7, 1.7), s.at(b, 18.1, 1.7), o, white); c.plain.quad(s.at(a, 15.3, -7), s.at(a, 15.3, 1.8), s.at(b, 18.7, 1.8), s.at(b, 18.7, -7), [0, 1, 0], lin(0x9a3a36)); }
    for (let k = 0; k < 9; k++) s.block(-2, 0, L + 2, 1.5 * (1 - k / 9), 0.5, 2.4 + k * 0.42, lin(0xb9ae98));
  }
  if (kind === 'no21' || kind === 'no21b') c.round(ring, () => TEA, SLATE);
  if (kind === 'no21v') { c.round(ring, () => TALL21); for (let i = 0; i < n; i++) { const s = edge(i); s.block(-1.3, 17.8, s.l + 1.3, 18.2, -7.4, 1.3, lin(0xb79d6a)); for (let u = 0.2; u < s.l; u += 1) s.block(u, 17.45, u + 0.2, 17.8, 0, 1.1, lin(0x9c8456)); } }
}
