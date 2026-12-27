import type { Carving, Front, Metal } from './carved';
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
/** Mustaqillik 5: a white slab of six storeys with red granite portals. */
const SLAB: Front = {
  height: 21.6, bay: 3.3, smooth: true, wall: 0xe9ecee, trim: 0xf4f5f5, frame: 0xdfe5e6, base: { h: 0.7, col: 0x6a3a30 },
  openings: [0, 1, 2, 3, 4, 5].map((i) => ({ w: 2.55, y0: 1.5 + i * 3.4, y1: 3.4 + i * 3.4, bars: 2 })), bands: [{ y: 21.1, h: 0.5, out: 0.35, col: 0x5d6468 }],
};
const SLAB_END: Front = { ...SLAB, bay: 15, openings: [{ w: 1.5, y0: 4.2, y1: 20, bars: 1 }] };
/** Istiqbol 4: a brick hall with tall pointed windows and a gate with panels of blue mosaic. */
const HALL: Front = {
  height: 9.4, bay: 3.9, wall: 0xcf9466, trim: 0xd8a377, frame: 0x27473c, base: { h: 0.6, col: 0x2e2c2c }, pier: { every: 1, w: 0.5 },
  openings: [{ w: 2, y0: 3.4, y1: 6.7, arch: true, bars: 2 }], bands: [{ y: 8.5, h: 0.35, out: 0.2 }, { y: 9, h: 0.4, out: 0.6, col: 0x6a2f2c }],
};
const HALL_GATE: Front = { ...HALL, height: 13.4, bay: 15, pier: undefined, openings: [{ w: 4.4, y0: 0.4, y1: 6.6, arch: true, trim: 0.35, door: true }, { w: 1.9, y0: 9.4, y1: 11.6, arch: true, trim: 0.2 }], bands: [{ y: 12.9, h: 0.5, out: 0.25, col: 0x8a4a35 }] };
/** Amir Temur 6-8: white stone slabs, slits of dark glass through two storeys, small arches above. */
const SLITS: Front = {
  height: 14.4, bay: 3.5, smooth: true, wall: 0xe6e8e2, trim: 0xf1f2ee, frame: 0x1d2428, base: { h: 1.5, col: 0x6b3f36 }, pier: { every: 1, w: 0.55 },
  openings: [{ w: 1.25, y0: 2.2, y1: 9.3, bars: 1 }, { w: 1.2, y0: 10.6, y1: 12.4, arch: true, trim: 0.16 }], bands: [{ y: 13.7, h: 0.6, out: 0.7 }, { y: 9.8, h: 0.3, out: 0.25 }],
};
const SLITS_DOOR: Front = { ...SLITS, height: 9.8, bay: 3, pier: undefined, base: { h: 0.2, col: 0x6b3f36 }, openings: [{ w: 2.7, y0: 0.3, y1: 9, bars: 1 }], bands: [{ y: 9, h: 0.8, out: 0.5 }] };
/** The white palace on Amir Temur avenue: wings with rows of arches between blocks that hold one great window. */
const PALE = 0xf4f4f0;
const WINGS: Front = {
  height: 15.4, bay: 4.1, smooth: true, wall: PALE, trim: PALE, frame: 0x2d5f7d, base: { h: 0.7, col: 0x3a3c40 },
  openings: [{ w: 2.1, y0: 0.9, y1: 8.6, bars: 1 }, { u: -1, w: 1, y0: 11.7, y1: 13, arch: true, bars: 1 }, { u: 1, w: 1, y0: 11.7, y1: 13, arch: true, bars: 1 }], bands: [{ y: 13.6, h: 0.35, out: 0.5 }, { y: 15, h: 0.4, out: 0.8 }],
};
const PALACE_BLOCK: Front = { ...WINGS, height: 17, bay: 9.3, openings: [{ w: 5, y0: 0.9, y1: 12.2, arch: true, trim: 0.3, bars: 4 }], bands: [{ y: 16.4, h: 0.6, out: 0.35 }] };
/** The restaurant on Sayilgoh: a gallery of carved dark wood over a tiled awning. */
const WOOD = 0x7a4a34, GALLERY: Front = {
  height: 9.6, bay: 3.1, smooth: true, wall: 0xd8cb98, trim: WOOD, frame: 0x3a2c22, base: { h: 0.5, col: 0x5b3c33 },
  openings: [{ w: 2.6, y0: 0.5, y1: 3.3, bars: 3 }, { w: 2.5, y0: 5.2, y1: 7.6, arch: false, bars: 2 }], bands: [{ y: 3.6, h: 0.22, out: 1.7, col: 0x5d3c34 }, { y: 4.95, h: 0.18, out: 0.2 }, { y: 7.7, h: 1.2, out: 0.55, teeth: 0.55 }, { y: 9, h: 0.35, out: 1 }],
};
const SMOKY: Front = {
  height: 9.6, bay: 5.2, wall: 0xc6ab7c, trim: 0xceb68a, frame: 0x43302a, base: { h: 0.7, col: 0x6a4238 }, pier: { every: 1, w: 1 },
  openings: [{ w: 1.9, y0: 1.2, y1: 3.2 }, { w: 2, y0: 5.2, y1: 7.8 }], bands: [{ y: 3.7, h: 0.18, out: 1.5, col: 0x8d4a40 }, { y: 9, h: 0.35, out: 0.7, col: WOOD }],
};
/** The brick house next to it. */
const CORNER: Front = {
  height: 9.8, bay: 3.4, wall: 0xc9ad7b, trim: 0xd3ba8c, frame: 0x2f5a4e, base: { h: 0.7, col: 0x6a4238 },
  openings: [{ w: 1.5, y0: 1.3, y1: 3.7, trim: 0.18 }, { w: 1.5, y0: 5.3, y1: 7.7, arch: true, trim: 0.24 }], bands: [{ y: 4.4, h: 0.3, out: 0.18 }, { y: 8.6, h: 0.5, out: 0.5, teeth: 0.7 }, { y: 9.5, h: 0.3, out: 0.7, col: WOOD }],
};
/** Matbuotchilar 32: seven storeys, ribs of beige stone with blue glass between them. */
const RIBBED: Front = {
  height: 23.4, bay: 3.45, smooth: true, wall: 0xe2d3b4, trim: 0xe9dcc0, frame: 0x54707f, base: { h: 0.4, col: 0x26282a }, pier: { every: 1, w: 1, from: 4.8 },
  openings: [{ w: 3.35, y0: 0.4, y1: 4.1, bars: 2 }, { w: 1.9, y0: 5.4, y1: 18.6, bars: 1 }, { w: 1.5, y0: 19.9, y1: 21.6, bars: 1 }], bands: [{ y: 22.9, h: 0.5, out: 0.4 }, { y: 4.1, h: 0.75, out: 0.35, col: 0x2a2c2e }, { y: 19, h: 0.35, out: 0.25 }],
};
const RIBBED_END: Front = { ...RIBBED, bay: 5, openings: [{ w: 1.6, y0: 5.4, y1: 18.6, bars: 1 }] };
const PAVILION: Front = { height: 4.6, bay: 4, smooth: true, wall: 0xdccba6, trim: 0xe4d6b6, frame: 0x1f2123, base: { h: 0.3, col: 0x2b2c2e }, openings: [{ w: 3.8, y0: 0.3, y1: 3.2, bars: 2 }], bands: [{ y: 3.5, h: 1, out: 0.9 }] };
/** The low part of the hotel: two terraces of dark glass under cream slabs. */
const LOBBY: Front = { height: 7.2, bay: 5, smooth: true, wall: 0xd9cfb6, trim: 0xe5dcc4, frame: 0x26282a, base: { h: 0.4, col: 0x9a4b38 }, openings: [{ w: 4.6, y0: 0.4, y1: 2.9, bars: 2 }, { w: 4.6, y0: 4, y1: 6, bars: 2 }], bands: [{ y: 3, h: 0.9, out: 1.1 }, { y: 6.1, h: 1, out: 0.9 }] };
/** Flats that are still being built behind Matbuotchilar: grey panels and blue glass. */
const FLATS: Front = { height: 46, bay: 7, smooth: true, wall: 0x74787b, trim: 0x8b8f91, frame: 0xb9c6cc, base: { h: 5, col: 0xb7b2a6 }, openings: [{ w: 4.9, y0: 6, y1: 44, bars: 3 }], bands: [{ y: 45.4, h: 0.6, out: 0.2 }] };
/** Mustaqillik 5A is being rebuilt: the house stands behind sheets of pale cloth on a scaffold. */
const WRAPPED: Front = { height: 14.5, bay: 6, smooth: true, wall: 0xd6cdbb, trim: 0xc9bfac, frame: 0x8f897c, base: { h: 0.2, col: 0x8f897c }, pier: { every: 1, w: 0.12, col: 0xb8ae9b }, openings: [], bands: [{ y: 4.7, h: 0.06, out: 0.05 }, { y: 9.5, h: 0.06, out: 0.05 }, { y: 14.2, h: 0.25, out: 0.1 }] };

/** The palace of trade unions on Buxoro street: white slabs, a round hall with tall arched windows, a gate as high as four storeys. */
const UNION: Front = {
  height: 11.6, bay: 4.4, smooth: true, wall: 0xe9e8e1, trim: 0xf3f2ec, frame: 0x24466b, base: { h: 1.2, col: 0x7c4334 }, pier: { every: 1, w: 0.7 },
  openings: [{ w: 1.6, y0: 1.6, y1: 8.6, arch: true, trim: 0.16, bars: 1 }], bands: [{ y: 9.2, h: 0.3, out: 0.2 }, { y: 11, h: 0.6, out: 0.7 }],
};
const UNION_WALL: Front = { ...UNION, height: 14, bay: 99, pier: undefined, openings: [], bands: [{ y: 13.6, h: 0.4, out: 0.2 }] };
const UNION_GATE: Front = { ...UNION, height: 17, bay: 13.5, pier: undefined, openings: [{ w: 6.6, y0: 1.2, y1: 13.6, arch: true, trim: 0.6, bars: 5 }], bands: [{ y: 16.6, h: 0.4, out: 0.25 }] };
/** The Georgian restaurant under the second clock tower: tan brick and white pointed arches, ivy between them. */
const GEORGIA: Front = {
  height: 5.6, bay: 5, wall: 0xb89a78, trim: 0xeeece4, frame: 0x2a2c2e, base: { h: 0.45, col: 0x3a3634 }, pier: { every: 1, w: 1.5, col: 0x48702f },
  openings: [{ w: 2.3, y0: 0.7, y1: 4.1, arch: true, trim: 0.42, bars: 2 }], bands: [{ y: 5, h: 0.6, out: 0.35, col: 0x6b5648 }],
};
/** Two of the towers on Buxoro street are closed with blue glass up to the last floors, the third is bare. */
const GLASSY: Front = { height: 52, bay: 3.7, smooth: true, wall: 0x56697c, trim: 0x8d99a4, frame: 0xc3ced6, base: { h: 0.4, col: 0x6f7376 }, openings: [{ w: 3.3, y0: 0.6, y1: 7, bars: 2 }, { w: 3.3, y0: 8.6, y1: 51, bars: 1 }], bands: [{ y: 7.1, h: 1.2, out: 0.6, col: 0x85898b }] };
const PANELS: Front = { ...FLATS, height: 37, openings: [{ w: 4.9, y0: 6, y1: 35, bars: 3 }], bands: [{ y: 36.4, h: 0.6, out: 0.2 }] };
const PODIUM: Front = { ...GLASSY, height: 9, openings: [{ w: 3.3, y0: 0.6, y1: 7.4, bars: 2 }], bands: [{ y: 7.8, h: 1.2, out: 0.5, col: 0x9a9d9c }] };
/** The low square hall behind Matbuotchilar, with a cream wall over a glass foot. */
const LOW_HALL: Front = { height: 7.4, bay: 5, smooth: true, wall: 0xe3d2ab, trim: 0xeadcbb, frame: 0x26323c, base: { h: 0.3, col: 0x3c3f42 }, openings: [{ w: 4, y0: 0.4, y1: 3.4, bars: 3 }], bands: [{ y: 3.6, h: 0.3, out: 0.3 }, { y: 7, h: 0.4, out: 0.3 }] };
/** Small houses in the yards: plain plaster, one row of windows. */
const HUT: Front = { height: 3.6, bay: 3.4, smooth: true, wall: 0xe0d2b2, trim: 0xece3cc, frame: 0x3a2c22, base: { h: 0.35, col: 0x6a5a4c }, openings: [{ w: 1.4, y0: 1, y1: 2.6, trim: 0.1 }], bands: [{ y: 3.4, h: 0.2, out: 0.35 }] };
/** What covers them, as seen from above: sheet metal in teal, blue, red and grey, with solar panels on many. */
const TEAL = 0x3f7f88, ROOF = {
  law: { col: TEAL, rise: 4, solar: true, lights: true }, teal: { col: 0x57a097, rise: 4, solar: true }, green: { col: 0x3f8377, rise: 4.5 }, corner: { col: TEAL, rise: 4 }, red: { col: 0xa93d40, rise: 3.6, solar: true }, blue: { col: 0x2c67a0, rise: 3 },
  slate: { col: 0x6d7f8d, rise: 4 }, pale: { col: 0xb9c4c6, rise: 3, solar: true }, hut: { col: 0x4f9a90, rise: 2.4 }, brown: { col: 0x8a5a44, rise: 0.5 }, hall: { col: 0xb8434a, rise: 3.4, solar: true }, glass: { col: 0x7fb4cc, rise: 2.2, pitch: 0.24 },
} satisfies Record<string, Metal>;

export type Carved = 'union' | 'georgia' | 'terrace' | 'glassy' | 'bare' | 'panels' | 'podium' | 'hutTeal' | 'hutBrown' | 'hutPink' | 'yard' | 'gazebo' | 'site' | 'slab' | 'hall' | 'slits' | 'palace' | 'gallery' | 'corner' | 'ribbed' | 'pavilion' | 'lobby' | 'flats' | 'lawOne' | 'lawTwo' | 'bank' | 'columns' | 'ministry' | 'turrets' | 'poytaxt';
/** Bare floors and posts of a tower that is still going up, from `y0` to `y1`. */
function frames(c: Carving, ring: number[], y0: number, y1: number) {
  const s = c.side([ring[0] / 10, ring[1] / 10], [ring[2] / 10, ring[3] / 10]), w = Math.hypot(ring[4] - ring[2], ring[5] - ring[3]) / 10, slab = lin(0xa7a49c), post = lin(0x8d8a83);
  for (let y = y0; y <= y1; y += 3.3) s.block(0, y - 0.3, s.l, y, -w, 0, slab);
  const k = Math.max(1, Math.round(s.l / 6)), m = Math.max(1, Math.round(w / 6)); for (let i = 0; i <= k; i++) for (let j = 0; j <= m; j++) if (!i || !j || i === k || j === m) { const u = 0.5 + ((s.l - 1) * i) / k, d = -0.5 - ((w - 1) * j) / m; s.block(u - 0.3, y0 - 3.3, u + 0.3, y1, d - 0.3, d + 0.3, post); }
}
/** Adds one of them to `c`: those of one square share their meshes, so that they cost few draw calls. */
export function carve(kind: Carved, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, long = (i: number) => { const a = P(i), b = P(i + 1); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  /** A wall between two short ones that both lead back from it stands out of the building. */
  const gate = (i: number, l: number) => { if (l < 7.5 || l > 10.6 || long(i - 1) > 2.6 || long(i + 1) > 2.6) return false; const a = P(i), b = P(i + 1), z = P(i - 1), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return (z[0] - a[0]) * nx + (z[1] - a[1]) * nz < -0.8; };
  const edge = (i: number) => c.side(P(i), P(i + 1));
  if (kind === 'corner') c.round(ring, () => CORNER, ROOF.corner);
  if (kind === 'glassy') { c.round(ring, () => GLASSY); frames(c, ring, 52, 59.5); }
  if (kind === 'panels') c.round(ring, () => PANELS);
  if (kind === 'podium') c.round(ring, () => PODIUM);
  if (kind === 'georgia') { c.round(ring, () => GEORGIA, ROOF.glass); const s = edge(3); s.block(0.4, 0, 5.4, 4.2, 0, 3.4, lin(0x4a5357)); s.face(0.6, 0.3, 5.2, 4, 3.42, lin(0x9fb0b4)); for (const u of [0.6, 2, 3.7, 5.2]) s.block(u - 0.05, 0.3, u + 0.05, 4, 3.4, 3.48, lin(0xdfe5e6)); s.block(0.2, 4.2, 5.6, 4.7, 0, 3.7, lin(0xe4e6e4)); }
  if (kind === 'terrace') c.round(ring, () => GEORGIA);
  if (kind === 'hutTeal' || kind === 'gazebo') c.round(ring, () => HUT, ROOF.hut);
  if (kind === 'yard') c.round(ring, () => HUT, ROOF.teal);
  if (kind === 'hutBrown') c.round(ring, () => HUT, ROOF.brown);
  if (kind === 'hutPink') c.round(ring, () => HUT, ROOF.slate);
  if (kind === 'bare') { frames(c, ring, 3.3, 66); const s = edge(0); s.block(8, 0, s.l - 8, 60, -14, -4, lin(0xb39248)); }
  if (kind === 'union') {
    // The south gate and the corners beside it are flat walls; the rest goes round the hall.
    c.round(ring, (l, i) => (i === 8 ? UNION_GATE : i >= 5 && i <= 11 ? UNION_WALL : UNION), { col: 0xc3cacb, rise: 0.2, from: 10.9 }); const w = lin(UNION.wall), teal = lin(0x3f9a90), dark = lin(0x2f7a72), wood = lin(0x6b3d22), step = lin(0x8d4f3e), x = -204.5, z = 228;
    for (const i of [5, 6, 7, 9, 10, 11]) { const q = edge(i); q.block(0, 10.8, q.l, 13.9, -2.4, -0.02, w); }
    const s = edge(8), m = s.l / 2; s.block(0, 0, s.l, 16.9, -9, -0.4, w); s.block(m - 1.5, 1.2, m + 1.5, 5.6, 0, 0.3, w); s.face(m - 1.1, 1.2, m + 1.1, 5.2, 0.34, wood); s.block(m - 3.6, 6.1, m + 3.6, 6.35, 0, 2.2, lin(0xaebcc4)); for (let i = 0; i < 5; i++) s.block(-3 - i * 0.4, 0, s.l + 3 + i * 0.4, 1.2 - i * 0.24, 0, 3.4 + i * 0.4, step);
    // Over the hall a shallow cone of green metal, a drum with windows, a small dome and a spire.
    const lathe = (r0: number, y0: number, r1: number, y1: number, col: number[]) => { const k = 32, up = Math.hypot(r0 - r1, y1 - y0) || 1; for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, b = ((i + 1) / k) * Math.PI * 2, q = (a + b) / 2, P = (r: number, y: number, t: number) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; c.plain.quad(P(r0, y0, a), P(r1, y1, a), P(r1, y1, b), P(r0, y0, b), [(Math.cos(q) * (y1 - y0)) / up, (r0 - r1) / up, (Math.sin(q) * (y1 - y0)) / up], col); } };
    lathe(24, 10.8, 24, 12.6, w); lathe(24, 12.6, 21, 13.2, w); lathe(21, 13.2, 6, 17.8, teal); lathe(4.9, 17.4, 4.9, 20.4, w); lathe(5.4, 20.4, 5.4, 20.9, w); lathe(5.4, 20.9, 4.9, 20.95, w); for (let i = 0; i < 6; i++) { const f = (i * Math.PI) / 12, g = ((i + 1) * Math.PI) / 12; lathe(4.9 * Math.cos(f), 20.9 + 3.8 * Math.sin(f), 4.9 * Math.cos(g), 20.9 + 3.8 * Math.sin(g), i % 2 ? teal : dark); } lathe(0.35, 24.6, 0.05, 28, lin(0xc8a040));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = [x + Math.cos(a) * 4.92, z + Math.sin(a) * 4.92], d = c.side([p[0] - Math.sin(a) * 0.5, p[1] + Math.cos(a) * 0.5], [p[0] + Math.sin(a) * 0.5, p[1] - Math.cos(a) * 0.5]); d.face(0, 18, d.l, 19.9, 0.03, lin(0x2c4a5c)); }
    // Behind its brown fence on the street stands a white shop of one storey.
    const box = [[-146.5, 267], [-135.6, 270.6], [-138.3, 278.6], [-149.2, 275]].flatMap((p) => p.map((v) => v * 10)); c.round(box, () => ({ ...HUT, height: 4, wall: 0xf0f0ec, base: { h: 0.6, col: 0x8a5a44 }, openings: [{ w: 2.4, y0: 0.7, y1: 2.8, bars: 3 }], bands: [{ y: 3.5, h: 0.5, out: 0.5, col: 0xd9dcdc }] }));
  }
  if (kind === 'site') c.round(ring, () => WRAPPED);
  if (kind === 'pavilion') c.round(ring, () => PAVILION);
  if (kind === 'ribbed') c.round(ring, (l) => (l < 30 ? RIBBED_END : RIBBED), { col: 0x8f2f3c, rise: 2.6, solar: true });
  if (kind === 'slab') {
    c.round(ring, (l) => (l < 25 ? SLAB_END : SLAB)); const s = edge(2), red = lin(0x7a3a2e), glass = lin(0x32454f), white = lin(0xeef0f0);
    for (const u of [3.4, 10.4, 17.4]) { const m = s.l - u; for (const e of [-1.9, 1.9]) s.block(m + e - 0.65, 0, m + e + 0.65, 7, 0, 1.4, red); s.block(m - 2.55, 6.1, m + 2.55, 7.2, 0, 1.4, red); s.face(m - 1.3, 0.2, m + 1.3, 6.1, 0.5, glass); for (const e of [-0.45, 0.45]) s.block(m + e - 0.05, 0.2, m + e + 0.05, 6.1, 0.5, 0.58, white); for (const y of [2.6, 4.4]) s.block(m - 1.3, y, m + 1.3, y + 0.1, 0.5, 0.58, white); }
    const a = 4.5, b = s.l - 9, w = lin(SLAB.wall); s.block(a, 14.3, b, 15.5, 0, 1.3, w); s.block(a + 0.05, 15.5, b - 0.05, 17.2, 0, 1.22, glass); s.block(a, 17.2, b, 17.45, 0, 1.35, w); for (let u = a; u <= b; u += (b - a) / 14) s.block(u - 0.05, 15.5, u + 0.05, 17.2, 1.22, 1.28, white);
    s.face(0.7, 1, 2.6, 20.6, 0.05, glass); for (let y = 1; y < 20.6; y += 1.63) s.block(0.7, y, 2.6, y + 0.08, 0.05, 0.11, white);
  }
  if (kind === 'hall') {
    c.round(ring, () => HALL, ROOF.hall); const s = c.side(P(1), P(8)), tile = lin(0x5f8f9c), pale = lin(0x9fb9b4); c.stand(s, 0.4, s.l - 0.4, 1.4, 9, HALL_GATE);
    for (const m of [2.2, s.l - 2.2]) for (const [y0, y1] of [[1.2, 7.4], [8.2, 12.2]]) { s.block(m - 0.75, y0, m + 0.75, y1, 1.4, 1.5, pale); s.block(m - 0.6, y0 + 0.15, m + 0.6, y1 - 0.15, 1.5, 1.54, tile); }
    s.block(3.6, 7.6, s.l - 3.6, 8.4, 1.4, 1.5, pale); s.block(3.75, 7.72, s.l - 3.75, 8.28, 1.5, 1.54, tile);
  }
  if (kind === 'slits') {
    const door = (i: number) => i >= 1 && i <= 5; c.round(ring, (_, i) => (door(i) ? { ...SLITS, height: 14.4, openings: [], pier: undefined, bay: 99 } : SLITS), ROOF.teal); const w = lin(0xf1f2ee);
    // The round entrance hall, a storey lower than the house, between white columns.
    const s = c.side(P(1), P(6)); c.stand(s, 0.2, s.l - 0.2, 2.2, 0, SLITS_DOOR); for (const u of [0.6, s.l / 3, (s.l * 2) / 3, s.l - 0.6]) s.column(u, 0.2, 9, 0.38, 3, w); s.block(-0.2, 9, s.l + 0.2, 10, 0, 3.6, w); for (let i = 0; i < 3; i++) s.block(0, 0, s.l, 0.45 - i * 0.15, 0, 3.7 + i * 0.4, lin(0x6b3f36));
  }
  if (kind === 'palace') {
    c.round(ring, (_, i) => (i === 12 || i === 5 ? { ...PALACE_BLOCK, height: 19, bay: 14.9, bands: [{ y: 18.4, h: 0.6, out: 0.35 }] } : WINGS)); const w = lin(PALE);
    for (const i of [14, 10, 8, 16]) { const s = edge(i), ends = i === 14 || i === 8 ? [s.l - 9.5, s.l - 0.2] : [0.2, 9.5]; c.stand(s, ends[0], ends[1], 2.6, 0, PALACE_BLOCK); const [a, b] = ends[0] < 1 ? [9.8, s.l - 0.6] : [0.6, s.l - 9.8]; s.arcade(a, b, 9, 7.6, 10.7, 2.3, 0.5, w); }
    for (const i of [9, 15]) edge(i).arcade(0.6, long(i) - 0.6, 6, 7.6, 10.7, 1.6, 0.5, w);
  }
  if (kind === 'gallery') {
    const street = 3; c.round(ring, (_, i) => (i === street ? GALLERY : SMOKY), ROOF.green); const s = edge(street), wood = lin(WOOD), dark = lin(0x4a2a1f), iron = lin(0x22262c), k = Math.round(s.l / GALLERY.bay);
    for (let i = 0; i <= k; i++) { const u = Math.min(s.l - 0.25, Math.max(0.25, (i * s.l) / k)); s.column(u, 3.85, 7.7, 0.2, 0.38, wood); if (i % 2 === 0) s.column(u, 0.1, 3.6, 0.2, 1.4, dark); }
    for (let i = 0; i < 4; i++) { const q = edge(i); for (const y of [9.75, 10.55]) q.block(0, y, q.l, y + 0.05, -0.1, -0.05, iron); for (let u = 0; u <= q.l; u += 1.05) q.block(u - 0.02, 9.5, u + 0.02, 10.6, -0.1, -0.06, iron); }
  }
  if (kind === 'lobby') {
    c.round(ring, () => LOBBY); const s = edge(8), red = lin(0xa4513c), step = lin(0xb9ab96);
    for (let i = 0; i < 12; i++) s.block(1.6, 0, 7.4, 3.7 - i * 0.31, 0, 1.6 + i * 0.55, step);
    for (const u of [1.1, 7.9]) for (let i = 0; i < 12; i++) s.block(u - 0.5, 0, u + 0.5, 4.5 - i * 0.31, 0, 1.6 + i * 0.55, red);
  }
  if (kind === 'flats') {
    // The low hall in front of the towers has a sunken roof; the crane stands behind it.
    c.round(ring, () => LOW_HALL); const s = c.side([-300, 196], [-298, 196]), red = lin(0xc8432c), post = lin(0x8d8a83);
    for (const u of [0, 1.7]) for (const d of [0, 1.7]) s.block(u, 0, u + 0.18, 84, -d - 0.18, -d, red);
    for (let y = 4; y < 84; y += 4) { s.block(0, y, 1.88, y + 0.14, -0.18, 0, red); s.block(0, y, 1.88, y + 0.14, -1.88, -1.7, red); s.block(0, y, 0.18, y + 0.14, -1.7, -0.18, red); s.block(1.7, y, 1.88, y + 0.14, -1.7, -0.18, red); }
    for (const [y, d] of [[80, -1.5], [80, -0.4], [81.4, -0.95]]) s.block(-14, y, 44, y + 0.16, d, d + 0.16, red); s.block(-14, 78, -10, 80, -1.8, 0, post);
  }
  if (kind === 'lawOne') c.round(ring, () => LAW_ONE, ROOF.law);
  if (kind === 'lawTwo') c.round(ring, (l) => (l < 40 ? LAW_TWO_END : LAW_TWO), ROOF.law);
  if (kind === 'bank') c.round(ring, (l, i) => (gate(i, l) ? BANK_GATE : BANK), ROOF.teal);
  if (kind === 'poytaxt') c.round(ring, () => ARCADE);
  if (kind === 'turrets') {
    c.round(ring, () => TURRETS, ROOF.slate); const w = lin(0xdcb684);
    for (let i = 0; i < n; i++) if (long(i) > 9) { const s = c.side(P(i), P(i + 1)); for (const u of [0.7, s.l / 2 - 3.2, s.l / 2 + 3.2, s.l - 0.7]) if (s.l > 20 || u < 1 || u > s.l - 1) { s.block(u - 0.7, 0.8, u + 0.7, 8.6, -0.7, 0.45, w); s.block(u - 0.85, 8.6, u + 0.85, 8.9, -0.85, 0.6, w); for (const e of [-0.62, 0, 0.62]) s.block(u + e - 0.19, 8.9, u + e + 0.19, 9.5, 0.2, 0.58, w); } }
  }
  if (kind === 'ministry') {
    c.round(ring, () => MINISTRY, ROOF.pale); const brown = lin(0x5b3c33), wall = lin(0xe8d6a2), glass = lin(0x3b5a6c), white = lin(0xc9d4d8);
    // Above the door on Sayilgoh a deep canopy; beside it two glazed bays stand out of the wall.
    const near = (x: number, z: number) => { let k = 0, d = 1e9; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), q = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z); if (long(i) > 15 && q < d) { d = q; k = i; } } return c.side(P(k), P(k + 1)); };
    const door = near(-215, -74); door.block(2, 4.3, 15, 5.7, 0, 3.2, wall); door.block(1.9, 5.7, 15.1, 6, 0, 3.3, brown); for (const u of [3, 14]) door.block(u - 0.35, 0, u + 0.35, 4.3, 2.4, 3.1, brown); door.block(6, 0, 11, 4.3, 0, 0.35, brown); for (let i = 0; i < 4; i++) door.block(5, 0, 12, 1 - i * 0.25, 0, 1.2 + i * 0.4, brown);
    const bays = near(-236, -75.5); for (const [u0, u1, y] of [[2, 9.5, 8.6], [9.5, 18.5, 5.2]]) { bays.block(u0, y - 0.9, u1, y - 0.15, 0, 1.6, wall); bays.block(u0, y - 0.15, u1, y + 0.1, 0, 1.7, brown); bays.block(u0 + 0.05, y + 0.1, u1 - 0.05, y + 2.6, 0, 1.5, glass); for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 4) bays.block(u - 0.05, y + 0.1, u + 0.05, y + 2.6, 1.5, 1.56, white); bays.block(u0, y + 2.6, u1, y + 2.75, 0, 1.6, white); }
  }
  if (kind === 'columns') {
    let front = 0; for (let i = 0; i < n; i++) if (long(i) > long(front)) front = i;
    c.round(ring, (_, i) => (i === front ? COLUMNS_FRONT : COLUMNS), ROOF.red);
    const s = c.side(P(front), P(front + 1)), m = s.l / 2, w = lin(WHITE), r = lin(RED);
    for (const u of [-3.6, -2.4, 2.4, 3.6]) { s.block(m + u - 0.42, 0, m + u + 0.42, 4.2, 0, 0.9, w); s.column(m + u, 4.7, 9.3, 0.3, 0.6, w); }
    s.block(m - 4.1, 4.2, m + 4.1, 4.7, 0, 1.15, w); s.block(m - 4.1, 9.3, m + 4.1, 10.3, 0, 1.1, w); s.bow(m - 4.1, m + 4.1, 10.3, 2.3, -1.5, 1.1, w, r);
    for (const u of [-8.2, -5.2, 5.2, 8.2]) { for (const e of [-1.15, 1.15]) s.column(m + u + e, 4.6, 8.7, 0.2, 0.32, w); s.block(m + u - 1.4, 8.7, m + u + 1.4, 9.05, 0, 0.55, w); s.bow(m + u - 1.2, m + u + 1.2, 9.05, 0.8, 0, 0.4, w, w); s.block(m + u - 0.95, 7.5, m + u + 0.95, 8.15, 0, 0.7, r); }
  }
}
/** A point inside each of them. */
export const CARVED: Record<Carved, { x: number; z: number; whole: true }> = { lawOne: { x: -174.8, z: 1.9, whole: true }, lawTwo: { x: -125.9, z: -129.8, whole: true }, bank: { x: -62.3, z: 155.1, whole: true }, columns: { x: 126, z: -147.4, whole: true }, ministry: { x: -192.3, z: -54.2, whole: true }, turrets: { x: -184.2, z: -165.1, whole: true }, site: { x: 146.3, z: -127.9, whole: true }, slab: { x: 223.1, z: -170.8, whole: true }, hall: { x: 136.1, z: 227.4, whole: true }, slits: { x: -72, z: 264.2, whole: true }, palace: { x: 33.1, z: 337, whole: true }, gallery: { x: -134.6, z: -203.1, whole: true }, corner: { x: -107.2, z: -192.4, whole: true }, ribbed: { x: -323.6, z: 91.5, whole: true }, pavilion: { x: -302.4, z: 52.6, whole: true }, lobby: { x: 287.8, z: -59.4, whole: true }, flats: { x: -240, z: 160, whole: true }, union: { x: -230, z: 215, whole: true }, georgia: { x: 88, z: 189, whole: true }, terrace: { x: 84, z: 166, whole: true }, glassy: { x: -292, z: 215, whole: true }, bare: { x: -312, z: 173, whole: true }, panels: { x: -262, z: 187, whole: true }, podium: { x: -256, z: 218, whole: true }, hutTeal: { x: -219, z: 153, whole: true }, hutBrown: { x: -215, z: 137, whole: true }, gazebo: { x: -220, z: 170.6, whole: true }, hutPink: { x: -90, z: 168, whole: true }, yard: { x: -200.8, z: -9.7, whole: true }, poytaxt: { x: -326.5, z: -12.5, whole: true } };
