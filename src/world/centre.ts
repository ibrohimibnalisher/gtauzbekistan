import * as THREE from 'three';
import { Carving, type Front } from './carved';
import { lin } from './city';

/**
 * Buildings around the square of Amir Temur, each measured and drawn from what the street shows. Outlines come from
 * the map; heights, windows and mouldings were looked at in panoramas and written down here. No picture is used.
 */
const BRICK = 0xd8c096, SAND = 0xdcc79c;
/** First hall of the law university: three storeys of square windows between pillars of cut blocks. */
const LAW_ONE: Front = {
  height: 14.6, bay: 3.7, wall: 0xcfbf9c, trim: 0xd9ccae, frame: 0x7a4326, base: { h: 1, col: 0x5a5650 }, pier: { every: 4, w: 1.5, cut: true },
  openings: [{ w: 1.5, y0: 1.7, y1: 4.2, trim: 0.22 }, { w: 1.6, y0: 5.9, y1: 8.7, trim: 0.24 }, { w: 1.9, y0: 10.6, y1: 12.5, trim: 0.22, bars: 2 }],
  bands: [{ y: 4.95, h: 0.3, out: 0.16 }, { y: 9.5, h: 0.32, out: 0.2 }, { y: 13.5, h: 0.45, out: 0.5 }],
};
/** Second hall: round-headed windows, a row of brackets over the second storey and a dark stone foot. */
const LAW_TWO: Front = {
  height: 14.4, bay: 3.2, wall: BRICK, trim: 0xdfcca4, frame: 0x7a4326, base: { h: 1.6, col: 0x3b3a3a }, pier: { every: 5, w: 0.9 },
  openings: [{ w: 1.25, y0: 2.2, y1: 4.6, trim: 0.18 }, { w: 1.3, y0: 6, y1: 8.6, arch: true, trim: 0.26 }, { w: 1.35, y0: 10.9, y1: 12.9, arch: true, trim: 0.26 }],
  bands: [{ y: 5.05, h: 0.28, out: 0.16 }, { y: 9.75, h: 0.4, out: 0.48, teeth: 0.8 }, { y: 13.55, h: 0.35, out: 0.4 }],
};
const LAW_TWO_END: Front = { ...LAW_TWO, bay: 4.8, pier: { every: 1, w: 0.9 }, openings: [{ w: 1.6, y0: 2.2, y1: 4.6, trim: 0.2 }, { w: 2.5, y0: 5.7, y1: 8.6, arch: true, trim: 0.28 }, { w: 2.5, y0: 10.6, y1: 12.9, arch: true, trim: 0.28 }] };
/** The bank on the corner of Amir Temur avenue: tall windows in pairs, small arches above, a heavy cornice, a foot of red granite. */
const BANK: Front = {
  height: 14, bay: 5.2, wall: SAND, trim: 0xe6d3aa, frame: 0x2e2f30, base: { h: 1.75, col: 0x9a5140 },
  openings: [-1.3, 1.3].flatMap((u) => [{ u, w: 1.5, y0: 2.2, y1: 8.2, trim: 0.1 }, { u, w: 1.5, y0: 9.6, y1: 11.5, arch: true, trim: 0.18 }]),
  bands: [{ y: 8.7, h: 0.35, out: 0.2 }, { y: 12.6, h: 0.75, out: 0.75, teeth: 0.7 }, { y: 13.6, h: 0.4, out: 0.3 }],
};
/** Its parts that stand out by two metres hold one great arched window. */
const BANK_GATE: Front = {
  ...BANK, height: 14.9, bay: 8.8, openings: [{ w: 4.8, y0: 2.4, y1: 9.4, arch: true, trim: 0.3, bars: 4 }, { u: -1.35, w: 1.5, y0: 10.6, y1: 12.3, trim: 0.14 }, { u: 1.35, w: 1.5, y0: 10.6, y1: 12.3, trim: 0.14 }],
  bands: [{ y: 9.85, h: 0.4, out: 0.25 }, { y: 13.2, h: 0.8, out: 0.8, teeth: 0.7 }, { y: 14.5, h: 0.4, out: 0.3 }],
};
const WHITE = 0xf3f1ea, RED = 0xa8232b;
/** The two-storey house with white columns at the head of Mustaqillik avenue. */
const COLUMNS: Front = {
  height: 10.4, bay: 3.6, wall: 0xd8b070, trim: WHITE, frame: 0x26262a, base: { h: 1.1, col: 0x8f8b83 },
  openings: [{ w: 1.7, y0: 1.5, y1: 3.4, trim: 0.24, bars: 3 }, { w: 1.6, y0: 5.4, y1: 8, trim: 0.3, bars: 3 }],
  bands: [{ y: 4.2, h: 0.3, out: 0.25 }, { y: 9.3, h: 0.25, out: 0.3 }, { y: 10.1, h: 0.3, out: 0.45, col: RED }],
};
const COLUMNS_FRONT: Front = {
  ...COLUMNS, bay: 20, openings: [...[-8.2, -5.2, 5.2, 8.2].flatMap((u) => [{ u, w: 1.7, y0: 1.5, y1: 3.4, trim: 0.24, bars: 3 }, { u, w: 1.6, y0: 5.4, y1: 8, trim: 0.3, bars: 3 }]), { w: 2.6, y0: 0.4, y1: 3.8, door: true }, { w: 2.9, y0: 4.9, y1: 9.2, arch: true, trim: 0.3, bars: 5 }],
};

/** The ministry of justice on Sayilgoh: yellow slabs, carved strips between white windows, a brown granite foot. */
const MINISTRY: Front = {
  height: 11.6, bay: 3.3, smooth: true, wall: 0xe8d6a2, trim: 0xefe2bb, frame: 0xf2f2ee, base: { h: 1.1, col: 0x5b3c33 }, pier: { every: 1, w: 0.95, col: 0xd9c188 },
  openings: [{ w: 1.45, y0: 1.7, y1: 4, bars: 1 }, { w: 1.45, y0: 5.4, y1: 7.7, bars: 1 }, { w: 1.45, y0: 8.8, y1: 10.6, bars: 1 }], bands: [{ y: 11.1, h: 0.5, out: 0.35, col: 0x6b4a3e }],
};
/** The low house with turrets beside it. */
const TURRETS: Front = {
  height: 7, bay: 3.2, wall: 0xd3a56f, trim: 0xdcb684, frame: 0x5c3a28, base: { h: 0.8, col: 0x8a7a68 },
  openings: [{ w: 1.35, y0: 1.7, y1: 4.7, arch: true, trim: 0.28 }], bands: [{ y: 5.7, h: 0.3, out: 0.3, teeth: 0.62 }, { y: 6.7, h: 0.3, out: 0.3, col: 0x9c3b30 }],
};
/** Poytaxt: a row of shop windows in black frames under a grey canopy, and a yellow storey over it. */
const ARCADE: Front = {
  height: 13, bay: 4.2, smooth: true, wall: 0xe6d293, trim: 0xf0e4bd, frame: 0x222325, base: { h: 1.3, col: 0x2b2c2e }, pier: { every: 3, w: 0.8, from: 7 },
  openings: [{ w: 4.18, y0: 1.3, y1: 4.8, bars: 1 }, { w: 2.5, y0: 8.4, y1: 10.8, bars: 3 }],
  bands: [{ y: 4.8, h: 0.6, out: 0.3, col: 0x26272a }, { y: 5.4, h: 0.65, out: 1.2, col: 0xa9a69e }, { y: 7, h: 0.4, out: 0.3 }, { y: 11.6, h: 0.3, out: 0.25 }, { y: 12.6, h: 0.4, out: 0.45 }],
};

export type Carved = 'lawOne' | 'lawTwo' | 'bank' | 'columns' | 'ministry' | 'turrets' | 'poytaxt';
export function carve(kind: Carved, ring: number[]): THREE.Mesh[] {
  const c = new Carving(), n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, long = (i: number) => { const a = P(i), b = P(i + 1); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  /** A wall between two short ones that both lead back from it stands out of the building. */
  const gate = (i: number, l: number) => { if (l < 7.5 || l > 10.6 || long(i - 1) > 2.6 || long(i + 1) > 2.6) return false; const a = P(i), b = P(i + 1), z = P(i - 1), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return (z[0] - a[0]) * nx + (z[1] - a[1]) * nz < -0.8; };
  if (kind === 'lawOne') c.round(ring, () => LAW_ONE);
  if (kind === 'lawTwo') c.round(ring, (l) => (l < 40 ? LAW_TWO_END : LAW_TWO));
  if (kind === 'bank') c.round(ring, (l, i) => (gate(i, l) ? BANK_GATE : BANK));
  if (kind === 'poytaxt') c.round(ring, () => ARCADE);
  if (kind === 'turrets') {
    c.round(ring, () => TURRETS); const w = lin(0xdcb684);
    for (let i = 0; i < n; i++) if (long(i) > 9) { const s = c.side(P(i), P(i + 1)); for (const u of [0.7, s.l / 2 - 3.2, s.l / 2 + 3.2, s.l - 0.7]) if (s.l > 20 || u < 1 || u > s.l - 1) { s.block(u - 0.7, 0.8, u + 0.7, 8.6, -0.7, 0.45, w); s.block(u - 0.85, 8.6, u + 0.85, 8.9, -0.85, 0.6, w); for (const e of [-0.62, 0, 0.62]) s.block(u + e - 0.19, 8.9, u + e + 0.19, 9.5, 0.2, 0.58, w); } }
  }
  if (kind === 'ministry') {
    c.round(ring, () => MINISTRY); const brown = lin(0x5b3c33), wall = lin(0xe8d6a2), glass = lin(0x3b5a6c), white = lin(0xc9d4d8);
    // Above the door on Sayilgoh a deep canopy; beside it two glazed bays stand out of the wall.
    const near = (x: number, z: number) => { let k = 0, d = 1e9; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), q = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z); if (long(i) > 15 && q < d) { d = q; k = i; } } return c.side(P(k), P(k + 1)); };
    const door = near(-215, -74); door.block(2, 4.3, 15, 5.7, 0, 3.2, wall); door.block(1.9, 5.7, 15.1, 6, 0, 3.3, brown); for (const u of [3, 14]) door.block(u - 0.35, 0, u + 0.35, 4.3, 2.4, 3.1, brown); door.block(6, 0, 11, 4.3, 0, 0.35, brown); for (let i = 0; i < 4; i++) door.block(5, 0, 12, 1 - i * 0.25, 0, 1.2 + i * 0.4, brown);
    const bays = near(-236, -75.5); for (const [u0, u1, y] of [[2, 9.5, 8.6], [9.5, 18.5, 5.2]]) { bays.block(u0, y - 0.9, u1, y - 0.15, 0, 1.6, wall); bays.block(u0, y - 0.15, u1, y + 0.1, 0, 1.7, brown); bays.block(u0 + 0.05, y + 0.1, u1 - 0.05, y + 2.6, 0, 1.5, glass); for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 4) bays.block(u - 0.05, y + 0.1, u + 0.05, y + 2.6, 1.5, 1.56, white); bays.block(u0, y + 2.6, u1, y + 2.75, 0, 1.6, white); }
  }
  if (kind === 'columns') {
    let front = 0; for (let i = 0; i < n; i++) if (long(i) > long(front)) front = i;
    c.round(ring, (_, i) => (i === front ? COLUMNS_FRONT : COLUMNS));
    const s = c.side(P(front), P(front + 1)), m = s.l / 2, w = lin(WHITE), r = lin(RED);
    for (const u of [-3.6, -2.4, 2.4, 3.6]) { s.block(m + u - 0.42, 0, m + u + 0.42, 4.2, 0, 0.9, w); s.column(m + u, 4.7, 9.3, 0.3, 0.6, w); }
    s.block(m - 4.1, 4.2, m + 4.1, 4.7, 0, 1.15, w); s.block(m - 4.1, 9.3, m + 4.1, 10.3, 0, 1.1, w); s.bow(m - 4.1, m + 4.1, 10.3, 2.3, -1.5, 1.1, w, r);
    for (const u of [-8.2, -5.2, 5.2, 8.2]) { for (const e of [-1.15, 1.15]) s.column(m + u + e, 4.6, 8.7, 0.2, 0.32, w); s.block(m + u - 1.4, 8.7, m + u + 1.4, 9.05, 0, 0.55, w); s.bow(m + u - 1.2, m + u + 1.2, 9.05, 0.8, 0, 0.4, w, w); s.block(m + u - 0.95, 7.5, m + u + 0.95, 8.15, 0, 0.7, r); }
  }
  return c.meshes();
}
/** A point inside each of them. */
export const CARVED: Record<Carved, { x: number; z: number; whole: true }> = { lawOne: { x: -174.8, z: 1.9, whole: true }, lawTwo: { x: -125.9, z: -129.8, whole: true }, bank: { x: -62.3, z: 155.1, whole: true }, columns: { x: 126, z: -147.4, whole: true }, ministry: { x: -192.3, z: -54.2, whole: true }, turrets: { x: -184.2, z: -165.1, whole: true }, poytaxt: { x: -326.5, z: -12.5, whole: true } };
