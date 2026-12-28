import { type Carving, type Front, type Side, slopes } from './carved';
import { capRing, lin } from './city';
import { glazed, turned } from './navoi-street';
import { rows } from './temur-south';

/** Hastimom: the old square with its mosque, madrasas and library, and the Centre of Islamic Civilization south of it. Measured on satellite views and panoramas. */
export const HASTIMOM = {
  civ: { x: -3340, z: -2700, h: 28, whole: true }, civTent: { x: -3303, z: -2690, h: 33, whole: true }, civDome: { x: -3283.2, z: -2679.2, h: 45, whole: true }, civNorth: { x: -3304, z: -2736.7, h: 35, whole: true }, civEast: { x: -3214.7, z: -2705.2, h: 35, whole: true }, civSouth: { x: -3272, z: -2627, h: 35, whole: true }, civWest: { x: -3364, z: -2660, h: 35, whole: true }, civWestLow: { x: -3357, z: -2661, h: 32, whole: true },
  glassEast: { x: -3225, z: -2587, whole: true }, glassWest: { x: -3287, z: -2568, whole: true }, grounds: { x: -3283, z: -2600, whole: false, open: true },
  mosque: { x: -3190, z: -2915, h: 10, whole: true }, mosqueHall: { x: -3226.8, z: -2926.2, h: 12, whole: true }, mosqueGate: { x: -3190.4, z: -2937.5, h: 18, whole: true }, mosqueFront: { x: -3241.2, z: -2921.7, h: 42.8, whole: true }, mosqueDomeS: { x: -3222.9, z: -2898.6, h: 16, whole: true }, mosqueDomeN: { x: -3237.2, z: -2951.6, h: 16, whole: true }, ablution: { x: -3188.1, z: -2878.8, whole: true },
  minaretS: { x: -3164.4, z: -2894.6, whole: true, stack: true }, minaretN: { x: -3191.4, z: -2986.1, whole: true, stack: true },
  barak: { x: -3400, z: -2894, h: 10, whole: true }, barakTomb: { x: -3429.9, z: -2872, h: 18, whole: true }, barakDome: { x: -3429.5, z: -2862.8, h: 25, whole: true }, barakGate: { x: -3379.4, z: -2880.1, h: 25, whole: true }, barakDomeS: { x: -3380.2, z: -2863, h: 20, whole: true }, barakDomeN: { x: -3388.6, z: -2892.9, h: 20, whole: true },
  muyi: { x: -3300, z: -2890, h: 7, whole: true }, muyiDome: { x: -3291.9, z: -2883.5, h: 12, whole: true }, tilla: { x: -3340, z: -2849, h: 6, whole: true }, tillaDome: { x: -3324.4, z: -2851.6, h: 11, whole: true },
  institute: { x: -3390, z: -3090, whole: true }, brickHouse: { x: -3256.7, z: -3018.8, whole: true }, kaffal: { x: -3484, z: -3009, h: 10.8, whole: true }, kaffalDome: { x: -3480.7, z: -3008.9, h: 10.4, whole: true },
} as const;
export type OnHastimom = keyof typeof HASTIMOM;

export type Spot = [number, number];
/** What a piece of wall is covered with. */
export interface Skin { col: number[]; of: 'plain' | 'brick' | 'tile' }
/** Where each pattern lies in the texture of tiles, from its lower to its upper edge; and how many times longer than high it is. */
const ROW = { stars: [0.5, 1, 2], chain: [0.25, 0.5, 4], script: [0, 0.25, 4] } as const;
type Pattern = keyof typeof ROW;
export const GLAZE = [1, 1, 1];

export const outward = (s: Side) => { const p = s.at(0, 0, 0), q = s.at(0, 0, 1); return [q[0] - p[0], 0, q[2] - p[2]]; };
/** Tiles over a rectangle: the pattern is `size` metres high and repeats upwards; `up` lays it on its side. */
export function mosaic(c: Carving, s: Side, u0: number, y0: number, u1: number, y1: number, d: number, what: Pattern, size: number, up = false) {
  const [a, b, long] = ROW[what], n = outward(s), k = Math.max(1, Math.round((up ? u1 - u0 : y1 - y0) / size)), h = (up ? u1 - u0 : y1 - y0) / k, over = h * long;
  for (let i = 0; i < k; i++) {
    const [p, q, r, t] = up ? [u0 + i * h, y0, u0 + (i + 1) * h, y1] : [u0, y0 + i * h, u1, y0 + (i + 1) * h]; c.tile.quad(s.at(p, q, d), s.at(p, t, d), s.at(r, t, d), s.at(r, q, d), n, GLAZE);
    const uv = up ? [[0, a], [(t - q) / over, a], [(t - q) / over, b], [0, b]] : [[0, a], [0, b], [(r - p) / over, b], [(r - p) / over, a]]; for (const j of [0, 1, 2, 0, 2, 3]) c.tile.uv.push(...uv[j]);
  }
}
/** A flat piece of wall, or one with four given corners. */
function lay(c: Carving, s: Side, k: Skin, p: Spot[], d: number, from = 0, high = 3) {
  const to = k.of === 'brick' ? c.wall : k.of === 'tile' ? c.tile : c.plain; to.quad(s.at(p[0][0], p[0][1], d), s.at(p[1][0], p[1][1], d), s.at(p[2][0], p[2][1], d), s.at(p[3][0], p[3][1], d), outward(s), k.col);
  if (k.of !== 'plain') for (const j of [0, 1, 2, 0, 2, 3]) { const [u, y] = p[j]; if (k.of === 'brick') to.uv.push(u, y); else to.uv.push(u / (2 * high), 0.5 + (0.5 * (y - from)) / high); }
}
export const plate = (c: Carving, s: Side, k: Skin, u0: number, y0: number, u1: number, y1: number, d = 0) => { if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return; if (k.of === 'tile') mosaic(c, s, u0, y0, u1, y1, d, 'stars', 3); else lay(c, s, k, [[u0, y0], [u0, y1], [u1, y1], [u1, y0]], d); };
/** The line of a pointed arch, from its left foot over its tip to the right one. */
function pointed(m: number, w: number, spring: number, top: number): Spot[] {
  const r = w / 2, h = top - spring, half = Array.from({ length: 7 }, (_, i): Spot => { const t = i / 6, q = 1 - t; return [-r * q * q - 2 * t * q * r, 2 * t * q * h * 0.62 + t * t * h]; }); return [...half.map(([u, y]): Spot => [m + u, spring + y]), ...half.slice(0, 6).reverse().map(([u, y]): Spot => [m - u, spring + y])];
}
export interface Niche { w: number; foot: number; spring: number; top: number; deep: number }
export type Back = (u0: number, u1: number, y0: number, y1: number, d: number) => void;
/** A piece of wall with a pointed arch cut into it, and what is seen at the back of the arch. */
export function niche(c: Carving, s: Side, u0: number, u1: number, y0: number, y1: number, m: number, o: Niche, skin: Skin, back: Back, over = skin, d = 0) {
  const r = o.w / 2, a = m - r, b = m + r, line = pointed(m, o.w, o.spring, o.top), e = s.at(1, 0, 0).map((v, i) => v - s.at(0, 0, 0)[i]), w = e.map((v) => -v), side = skin.of === 'tile' ? GLAZE.map((v) => v * 0.6) : skin.col.map((v) => v * 0.82), q = d - o.deep;
  plate(c, s, skin, u0, y0, a, y1, d); plate(c, s, skin, b, y0, u1, y1, d); plate(c, s, skin, a, y0, b, o.foot, d);
  for (let i = 0; i + 1 < line.length; i++) { const [p, g] = [line[i], line[i + 1]]; lay(c, s, over, [p, [p[0], y1], [g[0], y1], g], d, o.spring, y1 - o.spring); const tilt = (p[0] + g[0]) / 2 - m; c.plain.quad(s.at(p[0], p[1], d), s.at(g[0], g[1], d), s.at(g[0], g[1], q), s.at(p[0], p[1], q), [(-e[0] * tilt) / r, -0.6, (-e[2] * tilt) / r], side); }
  c.plain.quad(s.at(a, o.foot, d), s.at(a, o.spring, d), s.at(a, o.spring, q), s.at(a, o.foot, q), e, side); c.plain.quad(s.at(b, o.foot, q), s.at(b, o.spring, q), s.at(b, o.spring, d), s.at(b, o.foot, d), w, side); c.plain.quad(s.at(a, o.foot, d), s.at(a, o.foot, q), s.at(b, o.foot, q), s.at(b, o.foot, d), [0, 1, 0], side); back(a, b, o.foot, o.top, q);
}
/** The same arch `n` times along the wall. */
export function row(c: Carving, s: Side, u0: number, u1: number, y0: number, y1: number, n: number, o: Niche, skin: Skin, back: Back, over = skin, d = 0) { const w = (u1 - u0) / n, k = Math.min(1, (w * 0.86) / o.w); for (let i = 0; i < n; i++) niche(c, s, u0 + i * w, u0 + (i + 1) * w, y0, y1, u0 + (i + 0.5) * w, { ...o, w: o.w * k }, skin, back, over, d); }

/** Turns a profile round an upright line like `turned`, of brick. */
export function spun(c: Carving, x: number, z: number, line: Spot[], col: number[], n = 24) {
  for (let k = 0; k + 1 < line.length; k++) { const [r0, y0] = line[k], [r1, y1] = line[k + 1], w = (Math.PI * 2 * r0) / n; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, t = (a + b) / 2, P = (q: number, r: number, y: number) => [x + Math.cos(q) * r, y, z + Math.sin(q) * r]; c.wall.quad(P(a, r0, y0), P(a, r1, y1), P(b, r1, y1), P(b, r0, y0), [Math.cos(t), 0, Math.sin(t)], col); const u = i * w; for (const [g, v] of [[u, y0], [u, y1], [u + w, y1], [u, y0], [u + w, y1], [u + w, y0]]) c.wall.uv.push(g, v); } }
}
/** A belt of tiles round a drum or a minaret. */
function belt(c: Carving, x: number, z: number, r: number, y0: number, y1: number, what: Pattern, n = 32) {
  const [a, b, long] = ROW[what], times = Math.max(1, Math.round((Math.PI * 2 * r) / ((y1 - y0) * long))); for (let i = 0; i < n; i++) { const p = (i / n) * Math.PI * 2, q = ((i + 1) / n) * Math.PI * 2, t = (p + q) / 2, P = (g: number, y: number) => [x + Math.cos(g) * r, y, z + Math.sin(g) * r], u = (i * times) / n, v = ((i + 1) * times) / n; c.tile.quad(P(p, y0), P(p, y1), P(q, y1), P(q, y0), [Math.cos(t), 0, Math.sin(t)], GLAZE); c.tile.uv.push(u, a, u, b, v, b, u, a, v, b, v, a); }
}
/** The outline of a dome, wider just above its foot, with a tip. */
const SWELL: Spot[] = [[0.95, 0], [0.99, 0.1], [1, 0.22], [0.97, 0.36], [0.89, 0.51], [0.77, 0.65], [0.6, 0.78], [0.4, 0.89], [0.18, 0.97], [0.02, 1]];
/** A dome of glazed bricks; with `ribs` it is folded like a melon in two colours. */
export function dome(c: Carving, x: number, z: number, r: number, y: number, h: number, col: number[], ribs = 0, dark = col, tip = 0.32) {
  const line = SWELL.map(([a, b]): Spot => [a * r, y + b * h]), gold = lin(0xd8a63a); turned(c, x, z, [[r * 0.05, y + h * 0.97], [r * 0.1, y + h * (1 + tip * 0.2)], [r * 0.03, y + h * (1 + tip * 0.35)], [r * 0.07, y + h * (1 + tip * 0.55)], [0.01, y + h * (1 + tip)]], gold, 8); if (!ribs) return turned(c, x, z, line, col, 28);
  for (let i = 0; i < ribs; i++) for (let j = 0; j < 4; j++) { const at = (q: number) => { const t = ((i + q / 4) / ribs) * Math.PI * 2, k = 1 + 0.055 * Math.sin((q / 4) * Math.PI); return { t, k }; }, [p, g] = [at(j), at(j + 1)], t = (p.t + g.t) / 2 + (j - 1.5) * 0.12, tone = j === 0 || j === 3 ? dark : col; for (let k = 0; k + 1 < line.length; k++) { const [r0, y0] = line[k], [r1, y1] = line[k + 1], up = r0 - r1, m = Math.hypot(up, y1 - y0), P = (o: { t: number; k: number }, R: number, Y: number) => [x + Math.cos(o.t) * R * o.k, Y, z + Math.sin(o.t) * R * o.k]; c.plain.quad(P(p, r0, y0), P(p, r1, y1), P(g, r1, y1), P(g, r0, y0), [(Math.cos(t) * (y1 - y0)) / m, up / m, (Math.sin(t) * (y1 - y0)) / m], tone); } }
}
/** A portal: a tall slab with a great arch, tiles in stripes at its sides and a band of script over it. */
export function portal(c: Carving, ring: Spot[], away: Spot, H: number, skin: Skin, o: { foot: number; w: number; spring: number; top: number; edge: Pattern; steps?: number; back: (s: Side, u0: number, u1: number, d: number) => void }) {
  const n = ring.length, mid = ring.reduce((t, p): Spot => [t[0] + p[0] / n, t[1] + p[1] / n], [0, 0]), sides = ring.map((p, i) => c.side(p, ring[(i + 1) % n])), way = (s: Side) => { const q = outward(s); return q[0] * (mid[0] - away[0]) + q[2] * (mid[1] - away[1]); }, front = sides.reduce((a, b) => (way(b) * (b.l > 9 ? 1 : 0) > way(a) * (a.l > 9 ? 1 : 0) ? b : a)), thick = sides.find((s) => s.l < 9)?.l ?? 3;
  capRing(c.plain, [ring.flatMap((p) => [p[0] * 10, p[1] * 10])], H - 0.3, skin.col); for (const s of sides) if (s !== front) plate(c, s, skin, 0, 0, s.l, H);
  const s = front, W = s.l, wide = W * o.w, edge = (W - wide) / 2 - W * 0.055, y2 = o.top + H * 0.07, stone = skin.col.map((v) => Math.min(1, v * 1.06));
  niche(c, s, edge, W - edge, 0, y2, W / 2, { w: wide, foot: o.foot, spring: o.spring, top: o.top, deep: thick * 0.86 }, skin, (a, b, _0, _1, d) => o.back(s, a, b, d), { col: GLAZE, of: 'tile' });
  plate(c, s, skin, 0, 0, edge, y2); plate(c, s, skin, W - edge, 0, W, y2); plate(c, s, skin, 0, y2, W, H);
  mosaic(c, s, edge + 0.2, y2 + (H - y2) * 0.2, W - edge - 0.2, y2 + (H - y2) * 0.72, 0.06, 'script', (H - y2) * 0.52);
  const b = edge * 0.2, low = H * 0.15, k = o.edge === 'chain' ? 3 : 5, g = (H * 0.95 - low) / k; for (const u of [0, W - edge]) for (let i = 0; i < k; i++) { const y = low + i * g; if (o.edge === 'chain') { mosaic(c, s, u + b, y, u + edge - b, y + g * 0.8, 0.06, 'chain', edge - 2 * b, true); mosaic(c, s, u + b, y + g * 0.82, u + edge - b, y + g, 0.06, 'stars', g * 0.18); } else mosaic(c, s, u + b, y + 0.3, u + edge - b, y + g - 0.3, 0.06, 'stars', edge - 2 * b); }
  for (const u of [0, W - 0.3, edge - 0.15, W - edge - 0.15]) s.block(u, 0, u + 0.3, H, 0, 0.14, stone); s.block(-0.1, H - 0.4, W + 0.1, H, 0, 0.3, stone); s.block(-0.05, 0, edge, o.foot, 0, 0.25, stone); s.block(W - edge, 0, W + 0.05, o.foot, 0, 0.25, stone);
  if (o.steps) for (let i = 0; i < 6; i++) s.block(W * 0.14, 0, W * 0.86, o.foot * (1 - i / 6), i * o.steps, (i + 1) * o.steps, stone);
}
const BRICKS: Front = { height: 9.6, bay: 3.4, wall: 0xdcc094, trim: 0xc2a271, frame: 0x5a4030, base: { h: 0.7, col: 0xa99a80 }, openings: rows(2, 1.6, 3.9, { w: 1.5, h: 2.6, arch: true, trim: 0.1, bars: 1 }), pier: { every: 2, w: 0.5, col: 0xd0b385 }, bands: [{ y: 8.5, h: 0.9, out: 0.15 }] };

export function carveHastimom(kind: OnHastimom, ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number): Spot => { const k = ((i % n) + n) % n; return [ring[2 * k] / 10, ring[2 * k + 1] / 10]; }, edge = (i: number) => c.side(P(i), P(i + 1)), all = () => Array.from({ length: n }, (_, i) => P(i)), mid = (): Spot => all().reduce((t, p): Spot => [t[0] + p[0] / n, t[1] + p[1] / n], [0, 0]);
  const brick: Skin = { col: lin(0xead2ac), of: 'brick' }, cream: Skin = { col: lin(0xddd0b8), of: 'plain' }, turquoise = lin(0x4fb7ae), jade = [lin(0x3fa3ad), lin(0x256b80)], wood = lin(0x7a4425), gold = lin(0xd39a2c), dark = lin(0x3a342e), white = lin(0xe8e0d0), pale = lin(0xf0e9da);
  const door = (s: Side, col: number[]): Back => (a, b, y0, y1, d) => { s.face(a, y0, b, y1, d, col); const m = (a + b) / 2, deep = col.map((v) => v * 0.55); s.face(m - 0.04, y0, m + 0.04, y1, d + 0.03, deep); for (const [p, q] of [[a, m], [m, b]]) for (let y = y0 + 0.25; y + 0.9 < y1 - 0.8; y += 1.15) s.face(p + 0.2, y, q - 0.2, y + 0.9, d + 0.03, col.map((v) => v * 0.8)); };
  const window = (s: Side, col: number[]): Back => (a, b, y0, y1, d) => { s.face(a, y0, b, y1, d, GLAZE, c.glass()); const k = Math.max(1, Math.round((b - a) / 0.8)); for (let i = 0; i <= k; i++) { const u = a + ((b - a) * i) / k; s.face(u - 0.05, y0, u + 0.05, y1, d + 0.04, col); } for (let y = y0; y < y1; y += 1.1) s.face(a, y - 0.05, b, y + 0.05, d + 0.04, col); };
  const grille = (s: Side): Back => (a, b, y0, y1, d) => mosaic(c, s, a, y0, b, y1, d, 'stars', Math.min(1.6, (y1 - y0) / 2)), bare = (s: Side, k: Skin): Back => (a, b, y0, y1, d) => plate(c, s, { ...k, col: k.col.map((v) => v * 0.88) }, a, y0, b, y1, d);
  const at = (o: Spot, u: number, v: number): Spot => [o[0] + 0.957 * u + 0.291 * v, o[1] - 0.291 * u + 0.957 * v], block = (o: Spot, u0: number, v0: number, u1: number, v1: number) => { const q = [at(o, u0, v0), at(o, u1, v0), at(o, u1, v1), at(o, u0, v1)]; return { ring: q.flatMap((p) => [p[0] * 10, p[1] * 10]), north: c.side(q[0], q[1]), east: c.side(q[1], q[2]), south: c.side(q[2], q[3]), west: c.side(q[3], q[0]) }; };
  const HEART: Spot = [-3283.2, -2679.2];

  if (kind === 'civ') {
    // Two floors of arches in cream stone; a little tower at every corner, a blue-green roof with four light wells.
    const H = 19.6, towers = [15, 24, 41, 54], gates = [7, 20, 33, 48], inTower = (i: number) => towers.some((t) => i === t || i === (t + 1) % n);
    for (let i = 0; i < n; i++) {
      if (gates.includes(i)) continue; const s = edge(i), L = s.l; s.block(-0.05, 0, L + 0.05, 1.2, 0, 0.35, lin(0xb9ab95));
      if (inTower(i) && L > 5) { niche(c, s, 0, L, 1.2, 16.6, L / 2, { w: L * 0.42, foot: 2, spring: 10.4, top: 13.6, deep: 0.8 }, cream, grille(s)); plate(c, s, cream, 0, 16.6, L, H); mosaic(c, s, L * 0.22, 17.4, L * 0.78, 19, 0.05, 'script', 1.6); continue; }
      if (L < 9) { plate(c, s, cream, 0, 1.2, L, H); s.block(-0.05, 18.8, L + 0.05, H, 0, 0.5, white); continue; }
      const k = Math.max(2, Math.round(L / 4.6)), w = L / k, out = [3, 11, 29, 37].includes(i);
      if (out) { niche(c, s, L * 0.28, L * 0.72, 1.2, 16, L / 2, { w: L * 0.3, foot: 1.2, spring: 8.4, top: 11.6, deep: 1.6 }, cream, grille(s), { col: GLAZE, of: 'tile' }); for (const [a, b] of [[0, L * 0.28], [L * 0.72, L]]) { row(c, s, a, b, 1.2, 9.4, 1, { w: 1.8, foot: 2, spring: 6, top: 7.8, deep: 0.5 }, cream, grille(s)); plate(c, s, cream, a, 9.4, b, 16); mosaic(c, s, a + 0.9, 10.4, b - 0.9, 14.6, 0.05, 'stars', 2.1); } plate(c, s, cream, 0, 16, L, H); mosaic(c, s, 1.2, 16.5, L - 1.2, 17.9, 0.05, 'script', 1.4); }
      else { row(c, s, 0, L, 1.2, 9.4, k, { w: 2.9, foot: 1.9, spring: 5.8, top: 8, deep: 0.6 }, cream, grille(s)); row(c, s, 0, L, 9.4, 15.2, k * 3, { w: 0.95, foot: 10.8, spring: 13, top: 13.9, deep: 0.45 }, cream, window(s, dark)); plate(c, s, cream, 0, 15.2, L, H); for (let q = 0; q < k; q++) { mosaic(c, s, (q + 0.5) * w - 1.5, 15.9, (q + 0.5) * w + 1.5, 17.3, 0.05, 'script', 1.4); s.block(q * w - 0.3, 1.2, q * w + 0.3, 18.2, 0, 0.22, white); } s.block(0, 9.2, L, 9.8, 0, 0.35, white); }
      s.block(-0.05, 18.2, L + 0.05, 18.6, 0, 0.35, white); s.block(-0.05, 19, L + 0.05, H, 0, 0.55, white);
    }
    for (const t of towers) { const [a, b, d] = [P(t), P(t + 1), P(t + 2)], q: Spot[] = [a, b, d, [a[0] + d[0] - b[0], a[1] + d[1] - b[1]]]; q.forEach((p, i) => { const s = c.side(p, q[(i + 1) % 4]); plate(c, s, cream, 0, H - 1, s.l, 23); s.block(-0.05, 22.4, s.l + 0.05, 23, 0, 0.35, white); }); capRing(c.plain, [q.flatMap((p) => [p[0] * 10, p[1] * 10])], 22.9, lin(0x8fd3d6)); }
    capRing(c.plain, [ring], H - 0.5, lin(0x4b97a6)); for (const [x, z] of [[-3331, -2686], [-3252, -2711], [-3318, -2630], [-3237.5, -2654]]) { const b = block(at([x, z], -7.5, -5), 0, 0, 15, 10); for (const s of [b.north, b.east, b.south, b.west]) { s.face(0, H - 0.6, s.l, H + 1, 0, white); s.block(0, H + 0.9, s.l, H + 1, -1.4, 0, white); } capRing(c.plain, [b.ring], H - 0.3, dark); }
  }
  if (kind === 'civNorth' || kind === 'civEast' || kind === 'civSouth' || kind === 'civWest') portal(c, all(), HEART, 30.5, cream, { foot: 1.2, w: 0.46, spring: 14, top: 21.6, edge: 'stars', steps: 0.9, back: (s, a, b, d) => {
    const w = b - a; plate(c, s, cream, a, 1.2, b, 1.9, d); row(c, s, a, b, 1.9, 8, 3, { w: 2.5, foot: 1.9, spring: 5, top: 6.6, deep: 0.3 }, cream, () => 0, cream, d); for (let i = 0; i < 3; i++) { const m = a + ((i + 0.5) * w) / 3; door(s, gold)(m - 1.25, m + 1.25, 1.9, 6.6, d - 0.28); }
    row(c, s, a, b, 8, 13.4, 3, { w: 2.2, foot: 8.8, spring: 11, top: 12.4, deep: 0.3 }, cream, window(s, white), cream, d); mosaic(c, s, a, 13.4, b, 21.6, d, 'stars', 2.05); for (const [y, t] of [[8, 0.35], [13.4, 0.4]]) s.block(a, y, b, y + t, d, d + 0.4, white);
  } });
  if (kind === 'civTent') {
    // Under the dome: eight walls, and over them planes of white stone that draw together into a circle.
    const [x, z] = HEART, H = 24.5, R = 15.9, top = 36.4; for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l, a = P(i), b = P(i + 1); row(c, s, 0, L, 19, H, 5, { w: 1.8, foot: 20.2, spring: 21.8, top: 22.9, deep: 0.4 }, cream, window(s, dark)); s.block(-0.1, H - 0.5, L + 0.1, H, 0, 0.5, white);
      for (let k = 0; k < 6; k++) { const p = (t: number): number[] => [a[0] + (b[0] - a[0]) * t, H, a[1] + (b[1] - a[1]) * t], q = (t: number): number[] => { const e = p(t), l = Math.hypot(e[0] - x, e[2] - z); return [x + ((e[0] - x) / l) * R, top, z + ((e[2] - z) / l) * R]; }, m = q((k + 0.5) / 6), f = [(m[0] - x) / R, 0.75, (m[2] - z) / R], l = Math.hypot(...f); c.plain.quad(p(k / 6), q(k / 6), q((k + 1) / 6), p((k + 1) / 6), f.map((v) => v / l), k % 2 ? white : pale); }
      // Ribs of gold cross from corner to corner.
      for (const [g, h] of [[a, b], [b, a]]) { const f = (t: number, d: number) => { const e = [g[0] + (h[0] - g[0]) * t * 0.5, g[1] + (h[1] - g[1]) * t * 0.5], l = Math.hypot(e[0] - x, e[1] - z), r = l + (R - l) * t + d; return [x + ((e[0] - x) / l) * r, H + (top - H) * t + 0.25, z + ((e[1] - z) / l) * r]; }; for (let k = 0; k < 6; k++) { const p0 = f(k / 6, 0), p1 = f((k + 1) / 6, 0), o = [(h[0] - g[0]) / L * 0.7, 0, (h[1] - g[1]) / L * 0.7], A = p0, B = p1, C = p1.map((v, i) => v + o[i]), D = p0.map((v, i) => v + o[i]), up = [(p0[0] - x) / 22, 0.75, (p0[2] - z) / 22]; if (g === a) c.plain.quad(A, B, C, D, up, lin(0xc9a35c)); else c.plain.quad(D, C, B, A, up, lin(0xc9a35c)); } }
    }
  }
  if (kind === 'civDome') {
    const [x, z] = HEART; turned(c, x, z, [[16.3, 36], [16.3, 37], [15.3, 37.3], [15.3, 38]], white, 48); turned(c, x, z, [[15.2, 38], [15.2, 43.4], [16, 43.8], [16, 44.6], [14.6, 45.2]], lin(0xd9b56a), 48); belt(c, x, z, 15.35, 41.6, 43.4, 'script', 48);
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, s = c.side([x + Math.cos(t - 0.045) * 15.3, z + Math.sin(t - 0.045) * 15.3], [x + Math.cos(t + 0.045) * 15.3, z + Math.sin(t + 0.045) * 15.3]), f = outward(s); if (f[0] * Math.cos(t) + f[2] * Math.sin(t) > 0) s.face(0, 38.4, s.l, 41.2, 0.08, GLAZE, c.pane); else c.side(s.at(s.l, 0, 0).filter((_, k) => k !== 1), s.at(0, 0, 0).filter((_, k) => k !== 1)).face(0, 38.4, s.l, 41.2, 0.08, GLAZE, c.pane); }
    dome(c, x, z, 14.8, 45, 18, jade[0], 40, jade[1], 0.36);
  }
  if (kind === 'glassEast' || kind === 'glassWest') { for (let i = 0; i < n; i++) { const s = edge(i); glazed(c, s, 0, s.l, 0.2, 4.6, [lin(0x5fa59d), lin(0x6fb3aa), lin(0x559890)], { step: 1.5, floor: 2.2 }); s.block(0, 4.6, s.l, 4.8, 0, 0.1, white); } capRing(c.tint, [ring], 4.7, lin(0x6fb3aa)); }
  if (kind === 'grounds') {
    // The rows of shops under white slats on both sides of the southern stairs, the ring in the pool and six flags to the west.
    const Q = (px: number, py: number): Spot => [-3570 + px * 0.762, -3074.7 + py * 0.762];
    for (const q of [[Q(442, 652), Q(577, 613), Q(583, 662), Q(455, 696)], [Q(253, 707), Q(385, 668), Q(396, 716), Q(265, 753)]]) {
      const f = c.side(q[2], q[3]), L = f.l, wall = lin(0xb9b1a2), green = lin(0x4f7a3a), D = Math.hypot(q[1][0] - q[2][0], q[1][1] - q[2][1]); for (const [d0, d1, h] of [[0, -8, 0.9], [-8, -17, 1.8], [-17, -D, 2.8]]) { f.block(0, 0, L, h, d1, d0, wall); f.block(0, h, L, h + 0.1, d1, d0, lin(0xd3ccbd)); for (const a of d0 > -10 ? [d0 - 1.2, d0 - 4.4] : [d1 + 2]) f.block(0.8, h + 0.1, L - 0.8, h + 0.8, a - 1.4, a, green); }
      for (let u = 1; u < L - 1; u += 1.1) f.block(u, 6.3, u + 0.35, 6.45, -D + 0.5, -18, white); for (const d of [-D + 0.5, -18.2]) { f.block(0.6, 6.1, L - 0.6, 6.3, d, d + 0.2, white); for (let u = 1; u < L; u += 6.6) f.block(u, 2.8, u + 0.2, 6.1, d, d + 0.2, white); }
    }
    // The old square is paved with bricks the colour of sand.
    const square = [[-3384.8, -2914.7], [-3255.2, -2952.8], [-3233.9, -2853.7], [-3244.6, -2856.8], [-3342.9, -2830.9], [-3339.1, -2806.5], [-3354.3, -2802.7], [-3373.4, -2842.3]], k = c.wall.p.length; capRing(c.wall, [square.flat()], 0.17, lin(0xd9cbb2), 1); for (let i = k; i < c.wall.p.length; i += 3) c.wall.uv.push(c.wall.p[i] / 2, c.wall.p[i + 2] / 2);
    const x = -3160.8, z = -2765.3, steel = lin(0xb9c4cc); turned(c, x, z, [[6.2, 0], [6.2, 0.7], [0.1, 0.7]], pale, 32);
    for (const [R, turn, y] of [[4.4, 0.5, 5], [3.7, 0.75, 4.7], [3, 1, 4.3]]) { const cs = Math.cos(turn), sn = Math.sin(turn), N = 32, M = 6, p = (i: number, j: number) => { const a = (i / N) * Math.PI * 2, b = (j / M) * Math.PI * 2, r = R + Math.cos(b) * 0.36, w = Math.sin(b) * 0.36; return [x + Math.cos(a) * r * cs - w * sn, y + Math.sin(a) * r, z + Math.cos(a) * r * sn + w * cs]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = ((i + 0.5) / N) * Math.PI * 2, b = ((j + 0.5) / M) * Math.PI * 2, o = [Math.cos(a) * Math.cos(b) * cs - Math.sin(b) * sn, Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b) * sn + Math.sin(b) * cs]; c.tint.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), o, steel); } }
    for (let i = 0; i < 6; i++) { const X = -3391.5 + i * 1.75, Z = -2649 + i * 5.7; turned(c, X, Z, [[0.09, 0], [0.05, 13.5], [0.12, 13.6], [0.01, 13.8]], steel, 6); for (const [y0, y1, col] of [[12.6, 13.3, 0x1f9fd0], [11.9, 12.6, 0xf4f4f2], [11.2, 11.9, 0x2f9a4c]] as const) for (const g of [1, -1]) { const s = c.side(g > 0 ? [X, Z] : [X + 2.9, Z + 1.3], g > 0 ? [X + 2.9, Z + 1.3] : [X, Z]); s.face(0.06, y0, s.l, y1, 0.01, lin(col)); } }
  }

  if (kind === 'mosque') {
    const O: Spot = [-3250.5, -2959.5], B = 1.5, tiles: Skin = { col: GLAZE, of: 'tile' }, roof = { col: 0xb97a4c, rise: 1.5, pitch: 0.17 }, plinth = lin(0x5d7768);
    const rest = (s: Side, H: number) => { const L = s.l, k = Math.max(1, Math.round(L / 4.4)); row(c, s, 0, L, B, H - 1.6, k, { w: 2, foot: B + 1.2, spring: B + 4.4, top: B + 6, deep: 0.5 }, brick, grille(s)); plate(c, s, brick, 0, H - 1.6, L, H); s.block(-0.05, H - 0.45, L + 0.05, H, 0, 0.3, brick.col); s.block(-0.05, 0, L + 0.05, B, 0, 0.3, plinth); };
    const yard = (s: Side, H: number) => { const L = s.l; row(c, s, 0, L, B, H, Math.max(1, Math.round(L / 4)), { w: 3, foot: B, spring: B + 4.6, top: B + 6.4, deep: 1.6 }, brick, bare(s, brick)); s.block(0, H - 0.45, L, H, 0, 0.3, brick.col); };
    const deck = block(O, -7, -1.5, 53.5, 78); for (const s of [deck.north, deck.east, deck.south, deck.west]) for (let i = 0; i < 5; i++) s.block(-i * 0.42, 0, s.l + i * 0.42, B * (1 - i / 5), i * 0.42 - 0.02, (i + 1) * 0.42, lin(0xbcb1a0)); capRing(c.plain, [deck.ring], B, lin(0xc3b8a6));
    for (const v of [0, 51.5]) {
      const H = B + 9.4, b = block(O, 0, v, 26, v + 25.5), s = b.west, L = s.l; for (const q of [b.north, b.south, b.east]) if (q === b.east) plate(c, q, brick, 0, B, q.l, H); else rest(q, H);
      // The way in: an arch with a wooden door in a frame of tiles, a tall narrow window on each side.
      const a = L / 2 - 5, e = L / 2 + 5; for (const [p, q] of [[0, a], [e, L]]) { niche(c, s, p, q, B, H, (p + q) / 2, { w: 2, foot: B + 1.6, spring: B + 5, top: B + 6.4, deep: 0.5 }, brick, grille(s)); mosaic(c, s, (p + q) / 2 - 1.5, B + 7, (p + q) / 2 + 1.5, B + 7.9, 0.06, 'script', 0.9); } s.block(0, H - 0.4, a, H, 0, 0.25, brick.col); s.block(e, H - 0.4, L, H, 0, 0.25, brick.col); s.block(-0.05, 0, L + 0.05, B + 0.5, 0, 0.3, plinth);
      const G: Spot[] = [s.at(a, 0, 0), s.at(a, 0, 1.7), s.at(e, 0, 1.7), s.at(e, 0, 0)].map((p): Spot => [p[0], p[2]]), T = H + 1.3, f = c.side(G[1], G[2]); for (const [p, q] of [[G[0], G[1]], [G[2], G[3]], [G[3], G[0]]]) { const w = c.side(p, q); plate(c, w, brick, 0, p === G[3] ? H - 1 : 0, w.l, T); } capRing(c.plain, [G.flatMap((p) => [p[0] * 10, p[1] * 10])], T - 0.2, brick.col);
      niche(c, f, 1.9, f.l - 1.9, 0, T - 2, f.l / 2, { w: 5, foot: B, spring: B + 4.6, top: B + 7.2, deep: 1.7 }, brick, (p, q, y0, y1, d) => { plate(c, f, brick, p, y0, q, y1, d); const m = (p + q) / 2; niche(c, f, m - 1.7, m + 1.7, y0, y1 - 1, m, { w: 2.8, foot: y0, spring: y0 + 3.2, top: y0 + 4.6, deep: 0.3 }, brick, door(f, wood), brick, d + 0.32); }, tiles); plate(c, f, brick, 0, 0, 1.9, T); plate(c, f, brick, f.l - 1.9, 0, f.l, T); plate(c, f, brick, 1.9, T - 2, f.l - 1.9, T);
      mosaic(c, f, 2, T - 1.7, f.l - 2, T - 0.5, 0.05, 'script', 1.2); for (const u of [0.45, f.l - 1.45]) for (let i = 0; i < 3; i++) mosaic(c, f, u, B + 1 + i * 2.9, u + 1, B + 3.5 + i * 2.9, 0.05, 'stars', 1.25); f.block(0, T - 0.35, f.l, T, 0, 0.2, brick.col);
      slopes(c.plain, b.ring, H, roof); const [x, z] = at(O, 11.8, v + 12.7); const pad = block(at(O, 11.8, v + 12.7), -7, -7, 7, 7); for (const q of [pad.north, pad.east, pad.south, pad.west]) q.block(0, H, q.l, H + 1.7, -0.3, 0, lin(0x9aa5a8)); capRing(c.plain, [pad.ring], H + 1.6, lin(0x9aa5a8));
      spun(c, x, z, [[6.3, H + 1.5], [6.3, H + 2.6], [5.8, H + 2.8], [5.8, H + 5]], brick.col, 32); belt(c, x, z, 5.88, H + 2.9, H + 4.6, 'stars', 32); turned(c, x, z, [[6, H + 4.7], [6, H + 5], [5.6, H + 5.1]], lin(0x2c6f8c), 32); dome(c, x, z, 5.9, H + 5, 7.4, turquoise);
    }
    { // The hall, whose great blind portal looks at the square.
      const H = B + 10.4, b = block(O, -2, 25.5, 24.5, 51.5), s = b.west, L = s.l, T = B + 12.6; for (const q of [b.north, b.south]) plate(c, q, brick, 0, B, q.l, H); yard(b.east, H); slopes(c.plain, b.ring, H, roof); s.block(-0.05, 0, L + 0.05, B + 0.5, 0, 0.3, plinth);
      const x0 = 1.5, x1 = L - 1.5; plate(c, s, brick, 0, B, x0, T); plate(c, s, brick, x1, B, L, T); plate(c, s, brick, x0, T - 2.4, x1, T); mosaic(c, s, 3.6, T - 2, x1 - 2, T - 0.7, 0.05, 'script', 1.3); for (const u of [1.9, L - 3.3]) mosaic(c, s, u, T - 2, u + 1.4, T - 0.7, 0.05, 'stars', 1.3); s.block(0, T - 0.35, L, T, 0, 0.35, brick.col);
      for (const u of [x0, x1 - 2.4]) { plate(c, s, brick, u, B, u + 2.4, T - 2.4); for (const [y0, y1] of [[1.2, 4], [4.7, 6.9], [7.6, 9.6]]) mosaic(c, s, u + 0.6, B + y0, u + 1.8, B + y1, 0.05, 'stars', y1 - y0); for (const v of [u + 0.1, u + 2.1]) s.block(v, B, v + 0.2, T - 2.4, 0, 0.16, brick.col); }
      const [p, q] = [x0 + 2.4, x1 - 2.4], [g, h] = [p + 3.6, q - 3.6]; plate(c, s, brick, p, B, q, T - 2.4, -1.2); for (const u of [p, q]) s.block(u - 0.02, B, u + 0.02, T - 2.4, -1.2, 0, brick.col.map((v) => v * 0.85)); s.block(p, T - 2.45, q, T - 2.4, -1.2, 0, brick.col.map((v) => v * 0.8)); for (const [u, w] of [[g, 0.35], [h - 0.35, 0.35], [g + 1, 0.2], [h - 1.2, 0.2]]) s.block(u, B, u + w, T - 4.4, -1.2, -0.75, brick.col); s.block(g, T - 4.4, h, T - 4, -1.2, -0.75, brick.col); niche(c, s, g + 1.3, h - 1.3, B, T - 4.8, L / 2, { w: 3, foot: B + 0.6, spring: B + 4.2, top: B + 6, deep: 0.35 }, brick, grille(s), brick, -0.8);
      for (const w of [c.side([s.at(0, 0, 0)[0], s.at(0, 0, 0)[2]], [s.at(0, 0, -1.6)[0], s.at(0, 0, -1.6)[2]]), c.side([s.at(L, 0, -1.6)[0], s.at(L, 0, -1.6)[2]], [s.at(L, 0, 0)[0], s.at(L, 0, 0)[2]]), c.side([s.at(L, 0, -1.6)[0], s.at(L, 0, -1.6)[2]], [s.at(0, 0, -1.6)[0], s.at(0, 0, -1.6)[2]])]) { plate(c, w, brick, 0, H - 0.6, w.l, T); } s.block(0, T - 0.3, L, T - 0.2, -1.6, 0, brick.col);
    }
    for (const [v0, v1] of [[1.5, 20], [57, 76.5]]) { // The two wings round the yard, open to the east like a porch.
      const H = B + 8.6, b = block(O, 26, v0, 52.5, v1); rest(v0 < 9 ? b.north : b.south, H); yard(v0 < 9 ? b.south : b.north, H); slopes(c.plain, b.ring, H, roof);
      const s = b.east, L = s.l, T = H + 1; plate(c, s, brick, 0, 0, 2, T); plate(c, s, brick, L - 2, 0, L, T); plate(c, s, brick, 2, T - 2.6, L - 2, T); mosaic(c, s, 0.8, T - 1.8, L - 0.8, T - 0.6, 0.05, 'script', 1.2); s.block(0, T - 0.35, L, T, 0, 0.3, brick.col); s.block(0, T - 0.4, L, T - 0.3, -2, 0, brick.col);
      for (const u of [2, L - 2]) s.block(u - 0.02, B, u + 0.02, T - 2.6, -2.8, 0, brick.col.map((v) => v * 0.8)); s.block(2, T - 2.7, L - 2, T - 2.6, -2.8, 0, wood); row(c, s, 2, L - 2, B, T - 2.6, 3, { w: 3, foot: B, spring: B + 3.4, top: B + 5, deep: 0.3 }, { ...brick, col: brick.col.map((v) => v * 0.8) }, (p, q, y0, y1, d) => door(s, wood)(p, q, y0, y1, d), brick, -2.8); for (let i = 1; i < 4; i++) s.column(2 + (i * (L - 4)) / 4, B, T - 2.6, 0.26, -0.5, wood);
    }
    { const b = block(O, 50.2, 31, 53.4, 46.5), H = B + 11, q = [b.north, b.east, b.south, b.west]; for (const s of [q[0], q[2]]) plate(c, s, brick, 0, 0, s.l, H); capRing(c.plain, [b.ring], H - 0.2, brick.col); for (const s of [q[1], q[3]]) { const L = s.l; niche(c, s, 2.6, L - 2.6, 0, H - 2.4, L / 2, { w: 7.4, foot: B, spring: B + 5, top: B + 7.9, deep: 1.55 }, brick, () => 0, tiles); for (const u of [0, L - 2.6]) { plate(c, s, brick, u, 0, u + 2.6, H); for (let i = 0; i < 3; i++) mosaic(c, s, u + 0.6, B + 1 + i * 3, u + 2, B + 3.6 + i * 3, 0.05, 'stars', 1.3); } plate(c, s, brick, 2.6, H - 2.4, L - 2.6, H); mosaic(c, s, 1, H - 1.9, L - 1, H - 0.6, 0.05, 'script', 1.3); s.block(0, H - 0.35, L, H, 0, 0.25, brick.col); } }
  }
  if (kind === 'ablution') { for (let i = 0; i < n; i++) edge(i).block(0, 0, edge(i).l, 1.3, -0.4, 0, white); const s = edge(0), L = s.l, w = edge(1).l; for (const [a, b] of [[1, L * 0.24], [L * 0.27, L * 0.73], [L * 0.76, L - 1]]) { s.block(a, 0, b, 3, -w + 0.8, -0.8, lin(0xc8ccca)); s.face(a + 0.2, 0.4, b - 0.2, 2.7, -0.75, lin(0x7d8d92), c.tint); } }
  if (kind === 'minaretS' || kind === 'minaretN') {
    const [x, z] = kind === 'minaretS' ? [-3164.4, -2894.6] : [-3191.4, -2986.1], y = 48.4, col = lin(0xe3c396); spun(c, x, z, [[4.1, 0], [4.1, 2.6], [3.7, 2.9], [2.45, y - 4]], col, 28); for (const [a, h] of [[17, 0.9], [30, 0.9], [40.5, 1.1]]) belt(c, x, z, 3.7 - ((a - 2.9) / (y - 6.9)) * 1.25 + 0.05, a, a + h, 'chain', 28);
    spun(c, x, z, [[2.45, y - 4], [2.7, y - 2.6], [3.2, y - 0.9], [3.2, y]], col, 28); belt(c, x, z, 3.24, y - 0.8, y - 0.1, 'script', 28); turned(c, x, z, [[3.2, y], [2.5, y]], col, 28); spun(c, x, z, [[2.45, y], [2.45, y + 4]], col, 24); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2, r = 2.47, h = 0.2, A: Spot = [x + Math.cos(t - h) * r, z + Math.sin(t - h) * r], D: Spot = [x + Math.cos(t + h) * r, z + Math.sin(t + h) * r]; let s = c.side(A, D); const f = outward(s); if (f[0] * Math.cos(t) + f[2] * Math.sin(t) < 0) s = c.side(D, A); s.face(0, y + 0.8, s.l, y + 3, 0.03, dark); }
    turned(c, x, z, [[2.45, y + 3.9], [3.1, y + 4.4], [3.1, y + 4.9], [2.3, y + 5]], col, 24); dome(c, x, z, 2.3, y + 5, 2.4, turquoise, 0, turquoise, 0.6);
  }

  if (kind === 'barak') {
    const H = 7, tiles: Skin = { col: GLAZE, of: 'tile' }, chalk: Skin = { col: lin(0xe9e2d4), of: 'plain' }; for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l, front = i === 3 || i === 7, yard = i >= 10; if (i === 5) continue; if (L < 3.6) { plate(c, s, brick, 0, 0, L, H); continue; } const k = Math.max(1, Math.round(L / 4.1));
      if (yard) row(c, s, 0, L, 0, H - 1.2, k, { w: 2.8, foot: 0.4, spring: 2.9, top: 4.6, deep: 0.9 }, brick, (a, b, y0, y1, d) => { plate(c, s, chalk, a, y0, b, y1, d); const m = (a + b) / 2; s.face(m - 0.55, y0, m + 0.55, y0 + 2.1, d + 0.04, wood); }); else row(c, s, 0, L, 0, H - 1.2, k, { w: 2.7, foot: 0.5, spring: 3.3, top: 5, deep: 0.7 }, brick, bare(s, brick), front ? tiles : brick);
      plate(c, s, brick, 0, H - 1.2, L, H); if (front) for (let q = 0; q < k; q++) mosaic(c, s, ((q + 0.14) * L) / k, H - 0.95, ((q + 0.86) * L) / k, H - 0.5, 0.05, 'script', 0.45); s.block(0, H - 0.3, L, H, 0, 0.2, brick.col);
    } capRing(c.plain, [ring], H - 0.35, lin(0x9fb2c0));
  }
  if (kind === 'barakGate') portal(c, all(), [-3400, -2874], 20.5, brick, { foot: 0.5, w: 0.5, spring: 8.8, top: 13.8, edge: 'chain', back: (s, a, b, d) => { plate(c, s, brick, a, 9.4, b, 13.8, d); row(c, s, a, b, 0.5, 5, 3, { w: 1.9, foot: 0.7, spring: 3, top: 4.2, deep: 0.25 }, brick, bare(s, brick), { col: GLAZE, of: 'tile' }, d); row(c, s, a, b, 5, 9.4, 3, { w: 1.9, foot: 5.3, spring: 7.4, top: 8.6, deep: 0.25 }, brick, bare(s, brick), { col: GLAZE, of: 'tile' }, d); const m = (a + b) / 2; s.face(m - 0.85, 0.7, m + 0.85, 3.4, d - 0.2, dark);  for (const [p, q] of [[0, 0.5], [0.25, 0.75], [0.5, 1], [0, 0.25], [0.75, 1]]) { const w = (b - a) * (q - p), l = pointed(a + ((b - a) * (p + q)) / 2, w, 9.5, 9.5 + w * 0.62); for (let i = 0; i + 1 < l.length; i++) { const [g, h] = [l[i], l[i + 1]]; lay(c, s, { col: pale, of: 'plain' }, [g, [g[0], g[1] + 0.16], [h[0], h[1] + 0.16], h], d + 0.05); } } } });
  if (kind === 'barakDomeN' || kind === 'barakDomeS') { const [x, z] = kind === 'barakDomeN' ? [-3388.6, -2892.9] : [-3380.2, -2863]; spun(c, x, z, [[3.5, 6.4], [3.5, 7.6], [2.95, 7.8], [2.95, 10.4]], brick.col, 24); belt(c, x, z, 3, 8, 10.3, 'stars', 28); turned(c, x, z, [[3.05, 10.3], [3.2, 10.5], [3, 10.7]], lin(0x2c6f8c), 28); dome(c, x, z, 3.05, 10.6, 4.4, turquoise, 0, turquoise, 0.4); }
  if (kind === 'barakTomb') { const H = 12; for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 9) { plate(c, s, brick, 0, 0, L, H); continue; } row(c, s, 0, L, 0, 9.6, 3, { w: 4.4, foot: 0.6, spring: 5.2, top: 7.8, deep: 0.8 }, brick, bare(s, brick)); plate(c, s, brick, 0, 9.6, L, H); s.block(0, H - 0.4, L, H, 0, 0.3, brick.col); } capRing(c.plain, [ring], H - 0.3, lin(0x9fb2c0)); }
  if (kind === 'barakDome') { const [x, z] = mid(); spun(c, x, z, [[7, 11.6], [7, 13], [5.7, 13.4], [5.7, 17]], brick.col, 16); belt(c, x, z, 5.78, 13.8, 16.6, 'stars', 32); turned(c, x, z, [[5.7, 16.6], [6, 17], [5.6, 17.3]], lin(0x2c6f8c), 32); dome(c, x, z, 5.8, 17.2, 7, turquoise); }
  if (kind === 'muyi' || kind === 'tilla') {
    const H = kind === 'muyi' ? 7 : 6.8; for (let i = 0; i < n; i++) {
      const s = edge(i), L = s.l; if (L < 2.6) { plate(c, s, brick, 0, 0, L, H); s.block(0, H - 0.4, L, H, 0, 0.25, brick.col); continue; } const f = outward(s), k = Math.max(1, Math.round(L / 3.7));
      // Muyi Muborak turns blind arches to the north; Tilla Shaykh has glass doors up to the frieze at its eastern end.
      if (kind === 'tilla' && f[0] > 0.8) row(c, s, 0, L, 0, H - 1.5, 2, { w: 3.8, foot: 0.4, spring: 3.2, top: 5.2, deep: 0.3 }, brick, window(s, wood)); else if (kind === 'muyi' && f[2] < -0.5) row(c, s, 0, L, 0, H - 1.5, k, { w: 2.8, foot: 0.6, spring: 3.4, top: 4.9, deep: 0.22 }, brick, bare(s, brick));
      else row(c, s, 0, L, 0, H - 1.5, k, { w: 2.5, foot: 0.8, spring: 3.4, top: 5, deep: 0.4 }, brick, (a, b, y0, y1, d) => { plate(c, s, brick, a, y0, b, y1, d); window(s, wood)(a + 0.3, b - 0.3, y0 + 0.3, y0 + 2.5, d + 0.03); s.block(a + 0.1, y0 + 2.5, b - 0.1, y0 + 2.7, d, d + 0.16, wood); mosaic(c, s, (a + b) / 2 - 0.4, y0 + 2.9, (a + b) / 2 + 0.4, y0 + 3.6, d + 0.05, 'stars', 0.7); });
      plate(c, s, brick, 0, H - 1.5, L, H); if (kind === 'tilla' && f[0] > 0.8) mosaic(c, s, 0.6, H - 1.2, L - 0.6, H - 0.6, 0.05, 'script', 0.6); s.block(-0.05, H - 1.3, L + 0.05, H - 1.15, 0, 0.12, brick.col); s.block(-0.05, H - 0.4, L + 0.05, H, 0, 0.3, brick.col);
    } capRing(c.plain, [ring], H - 0.4, lin(0xcfd6d2));
  }
  if (kind === 'muyiDome') { const [x, z] = HASTIMOM.muyiDome ? [-3291.9, -2883.5] : mid(); spun(c, x, z, [[3.3, 6.5], [3.3, 7.6], [2.7, 7.9], [2.7, 8.6]], brick.col, 16); dome(c, x, z, 2.8, 8.5, 3.4, lin(0x3b8fb4), 24, lin(0x245f85), 0.4); }
  if (kind === 'tillaDome') { const [x, z] = mid(); spun(c, x, z, [[2.8, 6.3], [2.8, 7.4], [2.3, 7.7], [2.3, 8.4]], brick.col, 16); dome(c, x, z, 2.35, 8.3, 2.9, turquoise, 0, turquoise, 0.4); }
  if (kind === 'institute') { c.round(ring, () => ({ ...BRICKS, height: 11.6, openings: rows(3, 1.3, 3.4, { w: 1.4, h: 2.2, arch: true, trim: 0.1, bars: 1 }), bands: [{ y: 10.8, h: 0.8, out: 0.15 }] }), { col: 0x3f8f80, rise: 1.8 }); for (let i = 0; i < n; i++) { const s = edge(i); if (s.l > 8) mosaic(c, s, 0.4, 10.95, s.l - 0.4, 11.45, 0.2, 'script', 0.5); } }
  if (kind === 'brickHouse') c.round(ring, () => ({ ...BRICKS, height: 9 }), { col: 0xb9c1c4, rise: 1.2, lights: true });
  if (kind === 'kaffal') { const H = 8.6; for (let i = 0; i < n; i++) { const s = edge(i), L = s.l; if (L < 3) { plate(c, s, brick, 0, 0, L, H); continue; } row(c, s, 0, L, 0, H - 1.2, Math.max(1, Math.round(L / 5)), { w: 3, foot: 0.6, spring: 4.2, top: 6.2, deep: 0.8 }, brick, bare(s, brick)); plate(c, s, brick, 0, H - 1.2, L, H); s.block(0, H - 0.35, L, H, 0, 0.25, brick.col); } capRing(c.plain, [ring], H - 0.3, lin(0xb7a88f)); }
  if (kind === 'kaffalDome') { const [x, z] = mid(); spun(c, x, z, [[4.2, 8.2], [4.2, 9.4], [3.6, 9.7], [3.6, 11.4]], brick.col, 16); dome(c, x, z, 3.7, 11.2, 4.6, lin(0xc79c69), 0, brick.col, 0.3); }
}
