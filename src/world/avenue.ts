import { type Carving, type Front, type Metal } from './carved';
import { lin } from './city';

/** Buildings of Mustaqillik avenue and of the corner with Shahrisabz street, measured and drawn in the way of centre.ts. */
const STONE = 0xe3d6b8, CREAM = 0xe9dfb4;
/** The bank of cream stone: a storey of offices under four bands of dark glass, with blades against the sun over each. */
const BANDS: Front = {
  height: 21.6, bay: 5.2, smooth: true, wall: STONE, trim: 0xece1c8, frame: 0x23282c, base: { h: 1.2, col: 0x6a625a },
  openings: [{ w: 3.6, y0: 1.6, y1: 4.4, bars: 2 }, ...[0, 1, 2, 3].map((i) => ({ w: 5.14, y0: 5.9 + i * 4, y1: 8.6 + i * 4, bars: 3 }))],
  bands: [...[0, 1, 2, 3].map((i) => ({ y: 8.75 + i * 4, h: 0.1, out: 0.95, col: 0x3a3f42 })), { y: 4.8, h: 0.5, out: 0.4 }, { y: 21, h: 0.6, out: 0.9 }],
};
/** Its ends are stone, with windows in threes. */
const THREES: Front = { ...BANDS, height: 21.7, bay: 6.5, openings: [0, 1, 2, 3, 4].flatMap((i) => [-1.9, 0, 1.9].map((u) => ({ u, w: 1.2, y0: i ? 2 + i * 4 : 1.6, y1: i ? 4.7 + i * 4 : 4.4, bars: 1 }))), bands: [{ y: 4.8, h: 0.5, out: 0.4 }, { y: 13.2, h: 0.3, out: 0.2 }, { y: 21, h: 0.6, out: 0.9 }] };
/** The old three-storey house of the mortgage bank: round windows over the arched ones, white mouldings. */
const OLD: Front = {
  height: 13, bay: 3.5, smooth: true, wall: CREAM, trim: 0xf1ecd6, frame: 0x4a2a24, base: { h: 1.2, col: 0x5a3b36 },
  openings: [{ w: 1.3, y0: 1.8, y1: 4, trim: 0.3 }, { w: 0.62, y0: 4.62, y1: 5.24, arch: true, trim: 0.2, bars: 0 }, { w: 1.15, y0: 6.7, y1: 8.7, trim: 0.16 }, { w: 1.15, y0: 9.9, y1: 11.7, trim: 0.16 }],
  bands: [{ y: 5.7, h: 0.35, out: 0.28 }, { y: 9.2, h: 0.14, out: 0.12 }, { y: 12.4, h: 0.5, out: 0.55, teeth: 0.9 }],
};
/** Its big neighbour on Shahrisabz street: four storeys of square windows round an arch as high as the house. */
const OFFICE: Front = {
  height: 16.4, bay: 3.7, smooth: true, wall: 0xe6dcc6, trim: 0xf0e8d6, frame: 0x35302c, base: { h: 1.3, col: 0x6a4238 }, pier: { every: 3, w: 0.5, from: 4.8 },
  openings: [0, 1, 2, 3].map((i) => ({ w: 1.6, y0: 1.7 + i * 3.7, y1: 3.6 + i * 3.7, trim: 0.14 })), bands: [{ y: 4.5, h: 0.3, out: 0.2 }, { y: 15.4, h: 0.4, out: 0.4 }, { y: 16, h: 0.4, out: 0.6 }],
};
const OFFICE_GATE: Front = { ...OFFICE, height: 18.6, bay: 11, pier: undefined, openings: [{ w: 5.4, y0: 1.3, y1: 14.6, arch: true, trim: 0.55, bars: 4 }], bands: [{ y: 17.8, h: 0.8, out: 0.6 }] };
/** Shahrisabz 30A: tan brick, white balconies on the second floor, green awnings over every window. */
const AWNED: Front = {
  height: 12.2, bay: 4.1, wall: 0xd0b78e, trim: 0xf1efe8, frame: 0x2e2a28, base: { h: 0.4, col: 0x4a4644 },
  openings: [{ w: 3.5, y0: 0.4, y1: 3.4, bars: 2 }, { w: 1.4, y0: 5.4, y1: 7.6, trim: 0.14 }, { w: 1.4, y0: 8.8, y1: 10.8, trim: 0.14 }], bands: [{ y: 4, h: 0.35, out: 1.5 }, { y: 11.6, h: 0.6, out: 0.6 }],
};
/** Flats of the sixties: ochre brick over a dark row of shops, and white loggias. */
const OCHRE: Front = {
  height: 15.2, bay: 3.7, wall: 0xcda768, trim: 0xe9e4d6, frame: 0xe4e6e2, base: { h: 0.3, col: 0x3a3836 },
  openings: [{ w: 3.5, y0: 0.4, y1: 3.4, bars: 2 }, ...[0, 1, 2].map((i) => ({ w: 1.6, y0: 5.9 + i * 3.1, y1: 7.5 + i * 3.1, bars: 1 }))], bands: [{ y: 3.5, h: 1.1, out: 0.7, col: 0x2f3234 }, { y: 14.7, h: 0.5, out: 0.4 }],
};
const FLATS: Front = { ...OCHRE, height: 13.4, smooth: true, wall: 0xe7dcbd, openings: [0, 1, 2, 3].map((i) => ({ w: 1.6, y0: 1.2 + i * 3.1, y1: 2.8 + i * 3.1, bars: 1 })), base: { h: 0.7, col: 0x8b877f }, bands: [{ y: 13, h: 0.4, out: 0.35 }] };
/** The end walls of those flats carry a lattice of yellow blocks between white floors. */
const LATTICE: Front = { ...FLATS, bay: 99, openings: [], bands: [...[0, 1, 2, 3].map((i) => ({ y: 0.9 + i * 3.1, h: 2.2, out: 0.06, col: 0xcaa648 })), { y: 13, h: 0.4, out: 0.35 }] };
/** One storey of shops at the feet of the towers: glass, a black strip, a white one. */
const SHOPS: Front = { height: 6.6, bay: 4.6, smooth: true, wall: 0x3a3d40, trim: 0xe9eae7, frame: 0x26292b, base: { h: 0.35, col: 0x3a3836 }, openings: [{ w: 4.5, y0: 0.4, y1: 3.5, bars: 2 }], bands: [{ y: 3.6, h: 1.3, out: 0.12, col: 0x34373a }, { y: 4.9, h: 1.7, out: 0.3 }] };
/** The yellow hall under a red roof, with round-headed windows of green glass through both storeys. */
const YELLOW: Front = {
  height: 11, bay: 5.2, smooth: true, wall: 0xdcb851, trim: 0xf6f4ec, frame: 0x24483f, base: { h: 0.9, col: 0x7a4334 }, pier: { every: 1, w: 0.7, col: 0xe6c768 },
  openings: [{ w: 2.2, y0: 1.5, y1: 9, arch: true, trim: 0.32, bars: 2 }], bands: [{ y: 10.2, h: 0.8, out: 0.6 }],
};
/** The long shop that bends round the square with the fountain: glass below, and a band of windows that steps up and down in the cream wall. */
const STEPPED: Front = {
  height: 10.6, bay: 7.2, smooth: true, wall: 0xd9d2b2, trim: 0xe4dec4, frame: 0x24282a, base: { h: 0.4, col: 0x4a4844 },
  openings: [{ w: 7.1, y0: 0.4, y1: 3.5, bars: 3 }, { u: -2.7, w: 1.75, y0: 5.4, y1: 7.7, bars: 0 }, { u: -0.9, w: 1.8, y0: 6.6, y1: 7.7, bars: 0 }, { u: 0.9, w: 1.8, y0: 5.4, y1: 7.7, bars: 0 }, { u: 2.7, w: 1.75, y0: 6.6, y1: 7.7, bars: 0 }],
  bands: [{ y: 3.6, h: 0.5, out: 1.4, col: 0x5a5c5a }, { y: 10.2, h: 0.4, out: 0.35 }],
};
/** Four storeys with glazed loggias in pairs, and lattices of yellow blocks between them. */
const LOGGIAS: Front = {
  height: 13.6, bay: 7, smooth: true, wall: 0xe0d5b0, trim: 0xeae3cc, frame: 0xdfe0da, base: { h: 0.8, col: 0x8b877f },
  openings: [{ u: -1.5, w: 1.4, y0: 1.5, y1: 2.9, bars: 1 }, { u: 1.5, w: 1.4, y0: 1.5, y1: 2.9, bars: 1 }], bands: [{ y: 3.7, h: 0.2, out: 1.1 }, { y: 6.9, h: 0.2, out: 1.1 }, { y: 10.1, h: 0.2, out: 1.1 }, { y: 13.2, h: 0.4, out: 1.2 }],
};
/** Mustaqillik 20: two storeys of pale stone under a brown roof, shops below and a gateway to the yard. */
const TWO: Front = {
  height: 9.2, bay: 4.4, smooth: true, wall: 0xddcba2, trim: 0xe6d8b6, frame: 0x3a322c, base: { h: 0.6, col: 0x6a5a4c },
  openings: [{ w: 2.6, y0: 0.7, y1: 3.8, bars: 2 }, { w: 1.4, y0: 5.7, y1: 7.6, trim: 0.12 }], bands: [{ y: 4.7, h: 0.3, out: 0.18 }, { y: 8.8, h: 0.4, out: 0.8, col: 0x6b4436 }],
};
/** Mustaqillik 29: three tall storeys of pale lemon with white round the windows, under a red roof. */
const LEMON: Front = {
  height: 13.4, bay: 3.6, smooth: true, wall: 0xdfe0b4, trim: 0xf3f3e6, frame: 0xe9eae4, base: { h: 1, col: 0x8a8578 },
  openings: [0, 1, 2].map((i) => ({ w: 1.5, y0: 1.7 + i * 4, y1: 4 + i * 4, trim: 0.2, bars: 1 })), bands: [{ y: 4.9, h: 0.3, out: 0.2 }, { y: 12.8, h: 0.6, out: 0.6 }],
};
/** Istiqlol 9: the white bank behind the car park, windows in fours and a row of portholes above them. */
const BANK: Front = {
  height: 12, bay: 7, smooth: true, wall: 0xe9e3d6, trim: 0xf4f0e6, frame: 0x3a4a78, base: { h: 1, col: 0x9a948a },
  openings: [{ w: 4.6, y0: 1.4, y1: 4.8, bars: 3 }, ...[-1.8, -0.6, 0.6, 1.8].map((u) => ({ u, w: 0.8, y0: 6.6, y1: 8.4, bars: 0 })), ...[-2.4, -0.8, 0.8, 2.4].map((u) => ({ u, w: 0.55, y0: 9.6, y1: 10.15, bars: 0 }))], bands: [{ y: 5.4, h: 0.4, out: 0.5 }, { y: 11.5, h: 0.5, out: 0.4 }],
};
/** Shahrisabz 5: the long nine-storey house, all white balconies and strips of window, over a row of shops. */
const NINE: Front = {
  height: 30.2, bay: 6.2, smooth: true, wall: 0xdcd9cf, trim: 0xece9e0, frame: 0xd4d6d2, base: { h: 0.4, col: 0x3a3836 },
  openings: [{ w: 6, y0: 0.4, y1: 3.8, bars: 3 }, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ w: 6.1, y0: 6.3 + i * 2.95, y1: 7.85 + i * 2.95, bars: 4 }))], bands: [{ y: 4, h: 1, out: 1.6, col: 0x6d7274 }, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ y: 5.2 + i * 2.95, h: 1.05, out: 0.3 })), { y: 29.4, h: 0.8, out: 0.35 }],
};
/** The small two-storey house of dark panels and sea-green glass at the bend. */
const TEAL: Front = { height: 7.4, bay: 2.4, smooth: true, wall: 0x3b4650, trim: 0x55626c, frame: 0x23292e, base: { h: 0.3, col: 0x2c3136 }, openings: [{ w: 1.9, y0: 0.4, y1: 3, bars: 1 }, { w: 1.9, y0: 4, y1: 6.5, bars: 1 }], bands: [{ y: 3.3, h: 0.4, out: 0.2 }, { y: 6.9, h: 0.5, out: 0.4 }] };
const ROOF = { bank: { col: 0xc2303c, rise: 0.8, from: 20.8, solar: true }, salmon: { col: 0xc2604c, rise: 3.6, solar: true }, crimson: { col: 0xa8374a, rise: 4.2, solar: true }, orange: { col: 0xd89a55, rise: 4.6 }, pale: { col: 0xc3cbca, rise: 1.6, solar: true }, red: { col: 0xb04a54, rise: 4.4 }, brown: { col: 0x5d4a45, rise: 3.2 }, tin: { col: 0x9fb0b4, rise: 2.4 }, brick: { col: 0xa8444c, rise: 3 }, slate: { col: 0x77828a, rise: 2.6 } } satisfies Record<string, Metal>;

export type OnAvenue = 'bands' | 'old' | 'office' | 'orange' | 'awned' | 'ochre' | 'avenueFlats' | 'shops' | 'yellow' | 'stepped' | 'loggias' | 'two' | 'north' | 'avenueYard' | 'lemon' | 'bankLeft' | 'bankMid' | 'bankRight' | 'nine' | 'teal' | 'cars';
export function carveAvenue(kind: OnAvenue, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, long = (i: number) => { const a = P(i), b = P(i + 1); return Math.hypot(b[0] - a[0], b[1] - a[1]); }, edge = (i: number) => c.side(P(i), P(i + 1));
  const white = lin(0xeeece4), stone = lin(STONE), dark = lin(0x22282c), grey = lin(0x8a847a);
  if (kind === 'bands') {
    c.round(ring, (_, i) => (i === 4 || i === 5 ? BANDS : THREES), ROOF.bank); const a = edge(4), b = edge(5);
    c.stand(a, 0.05, 13.5, 0.3, 0, THREES); c.stand(b, b.l - 13.5, b.l - 0.05, 0.3, 0, THREES);
    // The corner over the steps is cut away on both sides: glass three storeys high behind square columns.
    for (const [s, u0, u1] of [[a, a.l - 12, a.l], [b, 0, 12]] as const) { s.face(u0, 1.2, u1, 9.1, 0.05, dark, c.pane); s.block(u0, 9.1, u1, 10.2, 0, 1.7, stone); for (const u of [u0 + 0.6, (u0 + u1) / 2, u1 - 0.6]) s.block(u - 0.55, 1.2, u + 0.55, 9.1, 0.5, 1.6, stone); for (let i = 0; i < 6; i++) s.block(u0 - i * 0.2, 0, u1 + i * 0.2, 1.3 - i * 0.21, 0, 2 + i * 0.4, grey); }
  }
  if (kind === 'old') {
    c.round(ring, () => OLD, ROOF.salmon); const s = edge(4), iron = lin(0x2a2c2e);
    // Three bays with a door, a balcony and a small pediment on the long side, one on the rounded corner.
    for (const u of [9, s.l / 2, s.l - 9]) { s.block(u - 2.6, 0, u - 2.2, 12.4, 0, 0.22, white); s.block(u + 2.2, 0, u + 2.6, 12.4, 0, 0.22, white); s.block(u - 2, 6.2, u + 2, 6.4, 0, 1.1, white); s.block(u - 2, 7.2, u + 2, 7.27, 1.02, 1.09, iron); for (let k = -1.9; k <= 1.95; k += 0.25) s.block(u + k, 6.4, u + k + 0.04, 7.2, 1.03, 1.07, iron); s.block(u - 1, 0, u + 1, 3.9, 0, 0.12, iron); s.bow(u - 2.6, u + 2.6, 12.9, 1.3, -0.6, 0.3, lin(CREAM), white); for (let i = 0; i < 4; i++) s.block(u - 2, 0, u + 2, 1 - i * 0.25, 0, 1 + i * 0.35, grey); }
    const e = edge(3); e.block(0.3, 6.2, e.l - 0.3, 6.4, 0, 1, white); e.block(0.3, 7.2, e.l - 0.3, 7.27, 0.92, 0.99, iron);
  }
  if (kind === 'office') {
    c.round(ring, () => OFFICE, ROOF.crimson); let k = 0; for (let i = 5; i < 25; i++) if (long(i) > 23.5) k = i; if (long(k) > 12) c.stand(edge(k), long(k) / 2 - 5.5, long(k) / 2 + 5.5, 1.4, 4, OFFICE_GATE);
  }
  if (kind === 'orange') c.round(ring, () => ({ ...FLATS, height: 10.8, openings: FLATS.openings.slice(0, 3), bands: [{ y: 10.4, h: 0.4, out: 0.35 }] }), ROOF.orange);
  if (kind === 'awned') {
    c.round(ring, (l) => (l < 20 ? { ...AWNED, openings: AWNED.openings.slice(1) } : AWNED), ROOF.pale); const s = edge(3), green = lin(0x1f5a3c), k = Math.round(s.l / AWNED.bay);
    for (let i = 0; i < k; i++) { const u = ((i + 0.5) * s.l) / k; for (const y of [7.1, 10.3]) { s.bow(u - 0.95, u + 0.95, y, 0.75, 0, 0.6, green, green); s.block(u - 0.95, y - 0.25, u + 0.95, y, 0.05, 0.62, green); } s.block(u - 1.1, 8.1, u + 1.1, 8.25, 0, 0.6, white); }
    for (const u of [0.9, s.l * 0.2, s.l * 0.8, s.l - 0.9]) s.block(u - 0.4, 4.3, u + 0.4, 11.6, 0, 0.7, white); s.block(0, 5.2, s.l, 5.3, 1.35, 1.48, white); for (let u = 0.2; u < s.l; u += 0.45) s.block(u, 4.35, u + 0.14, 5.2, 1.37, 1.46, white); s.block(s.l / 2 - 4, 3.1, s.l / 2 + 4, 3.8, 1.5, 3.6, green);
  }
  if (kind === 'ochre' || kind === 'avenueFlats') {
    c.round(ring, (l) => (l < 16 ? (kind === 'avenueFlats' ? LATTICE : { ...OCHRE, openings: [] }) : kind === 'avenueFlats' ? FLATS : OCHRE)); const y0 = kind === 'avenueFlats' ? 3.6 : 5.3, floors = 3;
    // Loggias stand out of the wall in columns, every fourth bay.
    for (let i = 0; i < n; i++) if (long(i) > 30) { const s = edge(i), k = Math.round(s.l / 3.7), w = s.l / k; for (let q = 1; q < k; q += 4) for (let f = 0; f < floors; f++) { const y = y0 + f * 3.1; s.block(q * w + 0.1, y, (q + 1) * w - 0.1, y + 1.05, 0, 1.15, white); s.face(q * w + 0.3, y + 1.1, (q + 1) * w - 0.3, y + 2.6, 0.7, [1, 1, 1], c.pane); s.block(q * w + 0.1, y + 2.65, (q + 1) * w - 0.1, y + 2.8, 0, 1.15, white); } }
  }
  if (kind === 'shops') c.round(ring, () => SHOPS);
  if (kind === 'stepped') c.round(ring, () => STEPPED);
  if (kind === 'loggias') {
    c.round(ring, () => LOGGIAS, ROOF.brown); const block = lin(0xc9a24e), hole = lin(0x6b5428);
    for (let i = 0; i < n; i++) if (long(i) > 12) { const s = edge(i), k = Math.round(s.l / 7), w = s.l / k; for (let q = 0; q < k; q++) for (let f = 0; f < 3; f++) { const y = 3.9 + f * 3.2, u = q * w; s.block(u + 0.2, y, u + w - 1.9, y + 1, 0, 1.05, white); s.face(u + 0.3, y + 1, u + w - 2, y + 2.95, 0.95, [1, 1, 1], c.pane); for (let b = 0.3; b < w - 2; b += 1.5) s.block(u + b, y + 1, u + b + 0.09, y + 2.95, 0.95, 1.02, white); s.block(u + w - 1.7, y, u + w - 0.1, y + 2.98, 0.4, 0.95, block); for (let r = 0; r < 5; r++) for (let h = 0; h < 3; h++) s.face(u + w - 1.56 + h * 0.5, y + 0.2 + r * 0.56, u + w - 1.26 + h * 0.5, y + 0.52 + r * 0.56, 0.96, hole); } }
  }
  if (kind === 'two') { c.round(ring, () => TWO, ROOF.tin); const s = edge(3); s.face(s.l - 7.2, 0, s.l - 2.4, 4.1, 0.04, lin(0x2a2622)); s.block(s.l - 7.8, 0, s.l - 7.2, 4.6, 0, 0.2, stone); s.block(s.l - 2.4, 0, s.l - 1.8, 4.6, 0, 0.2, stone); }
  if (kind === 'north' || kind === 'avenueYard') c.round(ring, () => ({ ...OLD, openings: [OLD.openings[0], ...OLD.openings.slice(2)] }), ROOF.brick);
  if (kind === 'lemon') c.round(ring, () => LEMON, ROOF.brick);
  if (kind === 'bankLeft' || kind === 'bankRight') c.round(ring, () => BANK);
  if (kind === 'bankMid') {
    c.round(ring, () => ({ ...BANK, height: 15, openings: BANK.openings.map((o) => (o.y0 > 9 ? { ...o, y0: 11.4, y1: 12 } : o)), bands: [BANK.bands![0], { y: 14.5, h: 0.5, out: 0.4 }] }));
    // The middle of the side over the car park: a tall grille under a round arch, and the green name board on the roof.
    let k = 0, z = -1e9; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), m = (a[1] + b[1] - a[0] - b[0]) / 2; if (long(i) > 25 && m > z) { z = m; k = i; } }
    const s = edge(k), u = s.l / 2, cream = lin(0xe9e3d6), iron = lin(0x3a3634); s.block(u - 4.6, 0, u + 4.6, 15.4, 0, 0.9, cream); s.face(u - 1.9, 7.6, u + 1.9, 12, 0.93, dark, c.pane); s.bow(u - 1.9, u + 1.9, 12, 1.2, 0.85, 0.95, dark, dark); s.bow(u - 2.5, u + 2.5, 12.9, 1.1, 0.85, 1.15, white, white);
    for (let x = -1.9; x <= 1.95; x += 0.76) s.block(u + x - 0.05, 7.6, u + x + 0.05, 12, 0.94, 1.02, white); for (const y of [8.6, 9.7, 10.8]) s.block(u - 1.9, y, u + 1.9, y + 0.09, 0.94, 1.02, white);
    s.face(u - 3, 1, u + 3, 5.6, 0.93, dark, c.pane); for (const x of [-3.6, -1.2, 1.2, 3.6]) s.block(u + x - 0.35, 0, u + x + 0.35, 5.8, 1.9, 2.6, cream); s.block(u - 4.6, 5.8, u + 4.6, 6.7, 0, 2.8, cream); s.block(u - 5, 0, u + 5, 0.4, 0, 3.6, grey); s.block(u - 0.06, 15, u + 0.06, 19, -1.2, -1.1, iron); s.block(u - 4.4, 15.4, u + 4.4, 17.1, 0.1, 0.4, lin(0x2f9a3e));
  }
  if (kind === 'nine') c.round(ring, (l) => (l < 3 ? { ...NINE, openings: [] } : l < 14 ? { ...NINE, bay: 99, openings: [], bands: [NINE.bands![0], NINE.bands!.at(-1)!] } : NINE));
  if (kind === 'cars') c.round(ring, () => ({ ...SHOPS, height: 5.4, wall: 0xc9cbc8, bands: [{ y: 3.6, h: 1, out: 1.2, col: 0x6d7274 }, { y: 4.6, h: 0.8, out: 0.3 }] }));
  if (kind === 'teal') c.round(ring, () => TEAL, ROOF.slate);
  if (kind === 'yellow') c.round(ring, () => YELLOW, ROOF.red);
}
/** A point inside each of them. */
export const AVENUE: Record<OnAvenue, { x: number; z: number; whole: true }> = Object.fromEntries(([['bands', 440.3, -299.7], ['old', 477.4, -320.6], ['office', 392, -440], ['orange', 395, -386], ['awned', 471.2, -363.6], ['ochre', 627.4, -414.8], ['avenueFlats', 655.3, -345.2], ['shops', 806.5, -423], ['yellow', 836.9, -532.4], ['stepped', 939.3, -658.7], ['loggias', 973.7, -526.6], ['two', 909.5, -488], ['north', 1051.5, -519.4], ['avenueYard', 1011.5, -519.9], ['lemon', 739, -480], ['bankLeft', 349, -378], ['bankMid', 362, -356], ['bankRight', 383, -349], ['nine', 506, -469], ['teal', 588, -390], ['cars', 534.9, -410.9]] as const).map(([k, x, z]) => [k, { x, z, whole: true }])) as Record<OnAvenue, { x: number; z: number; whole: true }>;
