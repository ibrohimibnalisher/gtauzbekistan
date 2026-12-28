import * as THREE from 'three';
import { type Carving } from './carved';
import { Soup } from './city';
import { city, lit } from './light';
import { canvas, tex } from './textures';

/** Mega Planet in Yunusobod, at the corner of Ahmad Donish and Yangishahar streets: two halls of dark metal whose eastern walls lean out over the pavement and bend round into the roof, the one at the corner in a red frame with red ribs behind it. Measured from photographs and panoramas. */
export const MEGA = { megaPlanet: { x: 950, z: -6241, whole: true } } as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (a: number[], k: number) => a.map((v) => Math.min(1, v * k));
const METAL = lin(0x6b6e72), SEAM = lin(0x4a4d51), DARK = lin(0x26282c), LOUVRE = lin(0x85888c), WHITE = lin(0xc6cacd), PLASTER = lin(0xc4c6c6), ROOF = lin(0xa3aeb2), FASCIA = lin(0x4b4e53), STEP = lin(0x55575a), RUST = lin(0x7a4a3c), PANELS = lin(0x26344c), LAMP = lin(0x8f9498);
const GLASS = [0x203c42, 0x234147, 0x1e393f, 0x26464b].map(lin), SHOP = [0x2b373c, 0x35444a, 0x222c31].map(lin);
/** How deep the building is: it measures 77.7 by 62.1 m. */
const D = 62.1, UP = [0, 1, 0], DOWN = [0, -1, 0];
type P2 = [number, number];

/** The cut through a leaning wall: from its foot at `y0` out to the belly, then round the corner to the roof. `x` is counted from the foot. */
function bend(y0: number, lean: number, belly: number, top: number): P2[] {
  const p: P2[] = [], n = 7, k = lean / (belly - y0), cx = lean + (top - belly) * k * 0.75, r = (top - belly) * 1.15; for (let i = 0; i <= n; i++) p.push([(lean * i) / n, y0 + ((belly - y0) * i) / n]);
  for (let i = 1; i <= 9; i++) { const t = i / 9, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; p.push([lean * a + cx * b + (cx - r) * c, belly * a + top * b + top * c]); } return p;
}
/** The hall behind the great glass wall, and the hall with the ribs: where the foot of the leaning wall is, counted from the western corner. */
const FIRST = { e0: 38.9, foot: 57, y0: 4.2, n0: 0, n1: 9.5, top: 24, cut: bend(4.2, 6, 20.2, 24) }, SECOND = { e0: 56, foot: 73.7, y0: 8, n0: 8.5, n1: 62.6, top: 24.6, cut: bend(8, 5, 20.4, 24.6) }, RIBS = [[-0.5, 1.6], [4.4, 0.95], [7.3, 0.95], [10.2, 0.95], [12.6, 1.1]] as const, RIBBED = 12.6;

/** The outline seen from its own corner: `e` metres along Yangishahar street to the east, `n` metres in from it. */
function frame(ring: number[]) {
  const all: P2[] = []; for (let i = 0; i < ring.length; i += 2) all.push([ring[i] / 10, ring[i + 1] / 10]);
  const T = 0.24, U = (p: P2) => p[0] * Math.cos(T) - p[1] * Math.sin(T), V = (p: P2) => p[0] * Math.sin(T) + p[1] * Math.cos(T), far = (f: (p: P2) => number) => all.reduce((a, b) => (f(b) > f(a) ? b : a)), sw = far((p) => V(p) - U(p)), se = far((p) => U(p) + V(p)), l = Math.hypot(se[0] - sw[0], se[1] - sw[1]);
  const E = [(se[0] - sw[0]) / l, 0, (se[1] - sw[1]) / l], N = [E[2], 0, -E[0]]; return { E, N, at: (e: number, n: number, y: number) => [sw[0] + E[0] * e + N[0] * n, y, sw[1] + E[2] * e + N[2] * n] };
}
type Frame = ReturnType<typeof frame>;
/** Four corners, wound so that they are seen from the side `n` points to. */
function quad(s: Soup, a: number[], b: number[], c: number[], d: number[], n: number[], col: number[], uv?: number[][]) {
  const p = b.map((v, i) => v - a[i]), q = c.map((v, i) => v - a[i]), k = (p[1] * q[2] - p[2] * q[1]) * n[0] + (p[2] * q[0] - p[0] * q[2]) * n[1] + (p[0] * q[1] - p[1] * q[0]) * n[2], v = k >= 0 ? [a, b, c, d] : [d, c, b, a]; s.quad(v[0], v[1], v[2], v[3], n, col);
  if (uv) { const w = k >= 0 ? uv : [...uv].reverse(); for (const i of [0, 1, 2, 0, 2, 3]) s.uv.push(...w[i]); }
}
const add = (f: Frame, x: number, y: number, z = 0) => { const l = Math.hypot(x, y, z); return [(f.E[0] * x + f.N[0] * z) / l, y / l, (f.E[2] * x + f.N[2] * z) / l]; };
/** A box with its sides along the two streets. */
function box(s: Soup, f: Frame, e0: number, e1: number, n0: number, n1: number, y0: number, y1: number, col: number[]) {
  const P = f.at, S = f.N.map((v) => -v), W = f.E.map((v) => -v);
  quad(s, P(e0, n0, y0), P(e0, n0, y1), P(e1, n0, y1), P(e1, n0, y0), S, col); quad(s, P(e0, n1, y0), P(e0, n1, y1), P(e1, n1, y1), P(e1, n1, y0), f.N, col); quad(s, P(e0, n0, y0), P(e0, n0, y1), P(e0, n1, y1), P(e0, n1, y0), W, col); quad(s, P(e1, n0, y0), P(e1, n0, y1), P(e1, n1, y1), P(e1, n1, y0), f.E, col);
  quad(s, P(e0, n0, y1), P(e0, n1, y1), P(e1, n1, y1), P(e1, n0, y1), UP, col); if (y0 > 0.05) quad(s, P(e0, n0, y0), P(e0, n1, y0), P(e1, n1, y0), P(e1, n0, y0), DOWN, col);
}
/** A flat piece that looks to the south (`n` is where it stands) or to the east (`e` is). */
const south = (s: Soup, f: Frame, e0: number, e1: number, y0: number, y1: number, n: number, col: number[]) => quad(s, f.at(e0, n, y0), f.at(e0, n, y1), f.at(e1, n, y1), f.at(e1, n, y0), f.N.map((v) => -v), col);
const east = (s: Soup, f: Frame, n0: number, n1: number, y0: number, y1: number, e: number, col: number[]) => quad(s, f.at(e, n0, y0), f.at(e, n0, y1), f.at(e, n1, y1), f.at(e, n1, y0), f.E, col);
/** The same line `t` metres further in, for the inner edge of a frame. */
function inner(p: P2[], t: number): P2[] {
  const nor = p.slice(1).map((b, i): P2 => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return p.map((a, i): P2 => { const u = nor[Math.max(0, i - 1)], v = nor[Math.min(nor.length - 1, i)], k = 1 + u[0] * v[0] + u[1] * v[1]; return [a[0] + ((u[0] + v[0]) * t) / k, a[1] + ((u[1] + v[1]) * t) / k]; });
}
/** How far the leaning wall reaches at a height. */
const reach = (cut: P2[], y: number) => { for (let i = 1; i < cut.length; i++) if (y <= cut[i][1] + 1e-6) { const [a, b] = [cut[i - 1], cut[i]]; if (b[1] - a[1] < 1e-6) return b[0]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return cut.at(-1)![0]; };

type Hall = typeof FIRST;
/** The glass wall to the street, cut off along the lean. */
function face(c: Carving, f: Frame, h: Hall) {
  const S = f.N.map((v) => -v), cut = h.cut, X = (x: number) => h.foot + x; for (let i = 1; i < cut.length; i++) { const [a, b] = [cut[i - 1], cut[i]]; quad(c.plain, f.at(h.e0, h.n0, a[1]), f.at(h.e0, h.n0, b[1]), f.at(X(b[0]), h.n0, b[1]), f.at(X(a[0]), h.n0, a[1]), S, SEAM); }
  const rows = Math.round((h.top - h.y0) / 1.42), dy = (h.top - h.y0) / rows; for (let j = 0; j < rows; j++) { const y0 = h.y0 + j * dy + 0.04, y1 = y0 + dy - 0.08, r0 = X(reach(cut, y0)) - 0.2, r1 = X(reach(cut, y1)) - 0.2; for (let i = 0, e = h.e0; e < Math.max(r0, r1); i++, e += 1.5) { const b0 = Math.min(e + 1.44, r0), b1 = Math.min(e + 1.44, r1); if (b0 > e || b1 > e) quad(c.tint, f.at(e, h.n0 - 0.05, y0), f.at(e, h.n0 - 0.05, y1), f.at(Math.max(e, b1), h.n0 - 0.05, y1), f.at(Math.max(e, b0), h.n0 - 0.05, y0), S, GLASS[(i * 5 + j * 3 + ((i * j) % 3)) % 4]); } }
}
/** The frame round a glass wall: along the lean, the bend and the roof, and under it where there is nothing below. */
function border(s: Soup, f: Frame, h: Hall, o: { frame: number[]; wide: number; out: number; under: boolean }) {
  const S = f.N.map((v) => -v), cut = h.cut, X = (x: number) => h.foot + x, line: P2[] = [...(o.under ? [[h.e0 - h.foot, h.y0] as P2] : []), ...cut, [h.e0 - h.foot, h.top]], rim = inner(line, o.wide); rim.at(-1)![0] = line.at(-1)![0]; if (o.under) rim[0][0] = line[0][0];
  for (let i = 1; i < line.length; i++) { const [a, b, p, q] = [line[i - 1], line[i], rim[i], rim[i - 1]], n0 = h.n0 - o.out, dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < 1e-3) continue; quad(s, f.at(X(a[0]), n0, a[1]), f.at(X(b[0]), n0, b[1]), f.at(X(p[0]), n0, p[1]), f.at(X(q[0]), n0, q[1]), S, o.frame); quad(s, f.at(X(p[0]), n0, p[1]), f.at(X(q[0]), n0, q[1]), f.at(X(q[0]), h.n0, q[1]), f.at(X(p[0]), h.n0, p[1]), add(f, -dy, dx), mix(o.frame, 0.7)); quad(s, f.at(X(a[0]), n0, a[1]), f.at(X(b[0]), n0, b[1]), f.at(X(b[0]), h.n0 + 0.05, b[1]), f.at(X(a[0]), h.n0 + 0.05, a[1]), add(f, dy, -dx), o.frame); }
}
/** The leaning wall and its bend, from `n0` to `n1`, pushed `d` metres out of its line. */
function shell(s: Soup, f: Frame, h: Hall, n0: number, n1: number, d: number, step: number, col: (i: number, j: number) => number[], gap = 0) {
  const k = Math.max(1, Math.round((n1 - n0) / step)), w = (n1 - n0) / k, line = inner(h.cut, -d); line.push([line.at(-1)![0] - 1.6, line.at(-1)![1]]);
  for (let j = 1; j < line.length; j++) { const [a, b] = [line[j - 1], line[j]], nor = add(f, b[1] - a[1], a[0] - b[0]), g = gap / Math.max(0.3, Math.hypot(b[0] - a[0], b[1] - a[1])), lo: P2 = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; for (let i = 0; i < k; i++) quad(s, f.at(h.foot + lo[0], n0 + i * w + gap, lo[1]), f.at(h.foot + b[0], n0 + i * w + gap, b[1]), f.at(h.foot + b[0], n0 + (i + 1) * w, b[1]), f.at(h.foot + lo[0], n0 + (i + 1) * w, lo[1]), nor, col(i, j)); }
}
/** The flat end of a hall. */
function end(s: Soup, f: Frame, h: Hall, n: number, col: number[]) { for (let i = 1; i < h.cut.length; i++) { const [a, b] = [h.cut[i - 1], h.cut[i]]; quad(s, f.at(h.e0, n, a[1]), f.at(h.e0, n, b[1]), f.at(h.foot + b[0], n, b[1]), f.at(h.foot + a[0], n, a[1]), f.N, col); } }
/** A rib: a red strip that stands out of the glass and follows the bend. */
function rib(s: Soup, f: Frame, h: Hall, n0: number, n1: number) {
  shell(s, f, h, n0, n1, 0.12, 9, () => [1, 1, 1]); const out = inner(h.cut, -0.12), deep = inner(h.cut, 0.75); for (let j = 1; j < out.length; j++) for (const [n, k] of [[n0, -1], [n1, 1]]) quad(s, f.at(h.foot + out[j - 1][0], n, out[j - 1][1]), f.at(h.foot + out[j][0], n, out[j][1]), f.at(h.foot + deep[j][0], n, deep[j][1]), f.at(h.foot + deep[j - 1][0], n, deep[j - 1][1]), f.N.map((v) => v * k), [0.72, 0.72, 0.72]);
}
/** Shop windows with a dark frame; every other one is lit in the evening. */
function windows(c: Carving, at: (u0: number, u1: number, y0: number, y1: number, d: number, col: number[], s: Soup) => void, u0: number, u1: number, y0: number, y1: number, w = 3.1) { const k = Math.max(1, Math.round((u1 - u0) / w)), l = (u1 - u0) / k; for (let i = 0; i < k; i++) { at(u0 + i * l + 0.12, u0 + (i + 1) * l - 0.12, y0, y1 - 0.75, 0.05, SHOP[i % 3], i % 2 ? c.bright : c.tint); at(u0 + i * l + 0.12, u0 + (i + 1) * l - 0.12, y1 - 0.65, y1, 0.05, SHOP[(i + 1) % 3], c.tint); at(u0 + (i + 0.5) * l - 0.04, u0 + (i + 0.5) * l + 0.04, y0, y1 - 0.75, 0.08, DARK, c.plain); } }

export function carveMega(ring: number[], c: Carving) {
  const f = frame(ring), s = c.plain, W = f.E.map((v) => -v), P = f.at;
  // The body: white sheets to Yangishahar street, whitewash with small windows to the yards behind.
  box(s, f, 0, FIRST.e0, 0, D, 0, 23.6, PLASTER); box(s, f, FIRST.e0, 57, 9.4, D, 0, 23.6, PLASTER); box(s, f, 57, 71.8, 10, D, 0, 8, DARK); south(s, f, 0, 29.2, 4.6, 23.6, -0.06, WHITE); for (let y = 6.4; y < 23; y += 1.8) south(s, f, 0, 29.2, y, y + 0.035, -0.08, mix(WHITE, 0.72)); for (let e = 2.9; e < 29; e += 2.92) south(s, f, e, e + 0.035, 4.6, 23.6, -0.08, mix(WHITE, 0.72));
  box(s, f, -0.3, 29.4, -0.45, 0.4, 23.2, 24.3, FASCIA); box(s, f, -0.3, 0.3, 0.4, D, 23.2, 24.1, FASCIA); box(s, f, 0, 56, D - 0.4, D + 0.25, 23.2, 24.1, FASCIA); box(s, f, 0, 29.2, -0.35, 0, 0, 4.6, LOUVRE); for (let y = 0.4; y < 4.5; y += 0.42) south(s, f, 0, 29.2, y, y + 0.12, -0.37, mix(LOUVRE, 0.6));
  for (let k = 0; k < 9; k++) { const n = 4 + k * 6.6; quad(s, P(-0.25, n, 0), P(-0.25, n, 23.2), P(-0.25, n + 0.55, 23.2), P(-0.25, n + 0.55, 0), W, mix(PLASTER, 0.86)); for (const y of [6.4, 11.6, 16.8, 20.8]) { quad(s, P(-0.03, n + 2.6, y), P(-0.03, n + 2.6, y + 0.9), P(-0.03, n + 4.6, y + 0.9), P(-0.03, n + 4.6, y), W, DARK); if (k < 8) quad(s, P(4 + k * 6.4, D + 0.03, y), P(4 + k * 6.4, D + 0.03, y + 0.9), P(6 + k * 6.4, D + 0.03, y + 0.9), P(6 + k * 6.4, D + 0.03, y), f.N, DARK); } if (k % 3 === 1) for (let q = 0; q < 3; q++) box(s, f, -0.95, 0, n + 1.4 + q * 1.3, n + 2.4 + q * 1.3, 4.3, 5.7, WHITE); }
  // The roof: skylights, tables of solar panels, air ducts and a rust-red walk behind the bend.
  quad(s, P(0, 0.4, 23.7), P(0, D - 0.4, 23.7), P(71.9, D - 0.4, 23.7), P(71.9, 0.4, 23.7), UP, ROOF); quad(s, P(68, 24, 23.75), P(68, D - 1, 23.75), P(71.6, D - 1, 23.75), P(71.6, 24, 23.75), UP, RUST);
  for (const e of [30.8, 49.6]) { const n = 35.5, a = 5.6, b = 4.2, y = 24, t = 26.4, C = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => P(e + x, n + z, y)), R = [P(e - 2, n, t), P(e + 2, n, t)]; box(s, f, e - a, e + a, n - b, n + b, 23.6, y, LAMP); quad(c.tint, C[0], C[1], R[1], R[0], add(f, 0, 0.87, -0.5), GLASS[3]); quad(c.tint, C[3], C[2], R[1], R[0], add(f, 0, 0.87, 0.5), GLASS[1]); quad(c.tint, C[0], C[3], R[0], R[0], add(f, -0.55, 0.83), GLASS[0]); quad(c.tint, C[1], C[2], R[1], R[1], add(f, 0.55, 0.83), GLASS[2]); }
  for (const n0 of [13.5, 42]) for (let i = 0; i < 6; i++) { const n = n0 + i * 2.7, u = add(f, 0, 0.94, -0.34); quad(s, P(44, n, 24), P(44, n + 2, 24.7), P(61.5, n + 2, 24.7), P(61.5, n, 24), u, PANELS); quad(s, P(44, n + 2, 23.7), P(44, n + 2, 24.7), P(61.5, n + 2, 24.7), P(61.5, n + 2, 23.7), f.N, LAMP); }
  for (const [e, n, l, w] of [[26, 43, 9, 2.4], [27, 48, 6, 2], [24, 26, 7, 2.6], [36, 24, 5, 2], [38, 52, 4, 3], [15, 34, 2.4, 2.4], [34, 58, 8, 1.6], [48, 58.5, 9, 1.4]]) box(s, f, e, e + l, n, n + w, 23.7, 25.3, LAMP); box(s, f, 6, 24, 34.6, 35.1, 23.7, 24.3, WHITE); box(s, f, 24, 24.5, 4, 30, 23.7, 24.3, WHITE); box(s, f, 8, 62, 12, 12.5, 23.7, 24.2, WHITE);
  // The stack of boards between the white wall and the glass one.
  box(s, f, 29.2, 38.9, -1, 11, 0, 26.6, FASCIA); for (let y = 4.4; y < 26; y += 0.45) { south(s, f, 35.9, 38.8, y, y + 0.14, -1.03, LOUVRE); quad(s, P(29.17, -0.9, y), P(29.17, -0.9, y + 0.14), P(29.17, 0, y + 0.14), P(29.17, 0, y), W, LOUVRE); } box(s, f, 28.9, 39.2, -1.3, 11.2, 26.3, 27, DARK);
  // The first hall. Its leaning side is seen from the crossing, over the shops.
  quad(s, P(FIRST.e0, 0, 23.98), P(FIRST.e0, FIRST.n1, 23.98), P(60.5, FIRST.n1, 23.98), P(60.5, 0, 23.98), UP, ROOF); face(c, f, FIRST); border(s, f, FIRST, { frame: METAL, wide: 0.75, out: 0.45, under: false }); end(s, f, FIRST, FIRST.n1, FASCIA);
  const belt = (e0: number, e1: number, y0: number, y1: number, d: number, col: number[], q: Soup) => south(q, f, e0, e1, y0, y1, 1.8 - d, col); box(s, f, 38.9, 56.8, 1.8, 9.4, 0, 4.2, DARK); windows(c, belt, 39.2, 56.6, 0.3, 3.4); box(s, f, 38, 60, -2.4, 3, 3.5, 4.2, FASCIA); quad(s, P(FIRST.e0, 0, 4.18), P(FIRST.e0, 9.4, 4.18), P(57, 9.4, 4.18), P(57, 0, 4.18), DOWN, FASCIA);
  // The hall at the corner: glass, and dark glass where the red ribs go (they shine in the evening, so `megaView` draws them).
  face(c, f, SECOND); const n = SECOND.n0;
  const pane = inner(SECOND.cut, 0.7); for (let j = 1; j < pane.length; j++) { const [a, b] = [pane[j - 1], pane[j]], nor = add(f, b[1] - a[1], a[0] - b[0]); for (let i = 0; i < 8; i++) { const u = n + 0.6 + (i * (RIBBED - 0.6)) / 8; quad((i * 5 + j * 3) % 7 < 2 && j < 9 ? c.bright : c.tint, P(SECOND.foot + a[0], u, a[1]), P(SECOND.foot + b[0], u, b[1]), P(SECOND.foot + b[0], u + (RIBBED - 0.6) / 8, b[1]), P(SECOND.foot + a[0], u + (RIBBED - 0.6) / 8, a[1]), nor, GLASS[(i + j * 3) % 4]); } if (j < 9) quad(s, P(SECOND.foot + a[0] + 0.06, n, a[1]), P(SECOND.foot + a[0] + 0.07, n, a[1] + 0.13), P(SECOND.foot + a[0] + 0.07, n + RIBBED, a[1] + 0.13), P(SECOND.foot + a[0] + 0.06, n + RIBBED, a[1]), nor, DARK); }
  quad(s, P(SECOND.e0, n, 8), P(SECOND.e0, SECOND.n1, 8), P(SECOND.foot, SECOND.n1, 8), P(SECOND.foot, n, 8), DOWN, FASCIA); quad(s, P(SECOND.e0, n, 24.58), P(SECOND.e0, SECOND.n1, 24.58), P(76, SECOND.n1, 24.58), P(76, n, 24.58), UP, ROOF); end(s, f, SECOND, SECOND.n1, FASCIA); quad(s, P(SECOND.e0, n, 23.6), P(SECOND.e0, n, 24.6), P(SECOND.e0, SECOND.n1, 24.6), P(SECOND.e0, SECOND.n1, 23.6), W, FASCIA);
  // The shops under it stand on a step, behind posts that carry a deep dark cornice.
  const E1 = 83.4, floor = 0.9; box(s, f, 57.5, E1 - 0.8, 2.2, D + 0.4, 0, floor, STEP); for (let i = 0; i < 5; i++) { box(s, f, E1 - 0.8, E1 + 1.1 - i * 0.38, 9, 24, 0, 0.18 * (i + 1), mix(STEP, 0.9 + i * 0.05)); box(s, f, 62, 76, 0.3 + i * 0.38, 2.2, 0, 0.18 * (i + 1), mix(STEP, 0.9 + i * 0.05)); }
  box(s, f, 57.2, 78, 4.6, 10.2, floor, 5.4, DARK); box(s, f, 71, 78, 10, D, floor, 5.4, DARK); windows(c, (a, b, y0, y1, d, col, q) => south(q, f, a, b, y0, y1, 4.6 - d, col), 57.5, 77.8, floor + 0.1, 5.2); windows(c, (a, b, y0, y1, d, col, q) => east(q, f, a, b, y0, y1, 78 + d, col), 4.8, D - 0.2, floor + 0.1, 5.2, 3.6);
  box(s, f, 57.2, E1, 1.4, D + 0.9, 5.4, 8, FASCIA); box(s, f, 57, E1 + 0.35, 1.05, D + 1.2, 7.7, 8.1, DARK); for (let k = 0; k < 11; k++) box(s, f, E1 - 1.35, E1 - 0.9, 2 + k * 6, 2.45 + k * 6, floor, 5.4, LAMP); for (const e of [60, 66, 72]) box(s, f, e, e + 0.45, 2, 2.45, floor, 5.4, LAMP);
  // In the middle the cornice swells, and a screen stands on it.
  box(s, f, E1, E1 + 1.6, 33, 45, 5.7, 8.9, FASCIA); box(s, f, 77.5, E1 - 0.6, 33.6, 44.4, 8, 9, DARK); box(s, f, 80, 81.2, 33.6, 44.4, 9, 14.6, DARK); for (const m of [34.5, 43.2]) box(s, f, 79.4, 80, m, m + 0.4, 9, 13.5, FASCIA);
}

let made: { metal: THREE.MeshStandardMaterial; sign: THREE.MeshStandardMaterial } | null = null;
/** Where every sign lies on one sheet: left, top, width and height in pixels. */
const BOARDS = ['BELLISSIMO', 'DATUM', 'OLIGARCH', 'TERRA PRO', 'JUST', 'RICH AROMA', 'SELFIE', 'BOWLER', 'SARKOR', 'FIX PRICE'], TONES = [['#c4262b', '#fff'], ['#2b2d30', '#e8e8e6'], ['#1d1c1a', '#d9b04a'], ['#aeb9c2', '#fff'], ['#2f3f70', '#fff'], ['#33363a', '#e9e6df'], ['#b8692f', '#fff'], ['#dfe5ea', '#2f5aa8'], ['#26282b', '#fff'], ['#5aa632', '#fff']];
const BELTS = [['BELLISSIMO PIZZA', '#cf2127', '#fff'], ['KORZINKA', '#d81f26', '#fff'], ['SAFIA', '#6b5a3c', '#f3e6c4'], ['MEGA PLANET', '#2a3560', '#e8503f'], ['GELATERIA', '#1f3f93', '#fff'], ['COFFEE', '#26282b', '#f0e4cf']];
function sheet() {
  return canvas(1024, 1024, (g) => {
    const say = (t: string, x: number, y: number, w: number, h: number, col: string, k = 0.62) => { g.fillStyle = col; g.font = `800 ${Math.round(h * k)}px "Onest Variable", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h * 0.54, w * 0.92); }; g.clearRect(0, 0, 1024, 1024);
    BOARDS.forEach((t, i) => { const x = (i % 2) * 320, y = Math.floor(i / 2) * 96; g.fillStyle = TONES[i][0]; g.fillRect(x, y, 320, 96); say(t, x, y, 320, 96, TONES[i][1], 0.5); }); BELTS.forEach(([t, a, b], i) => { const x = (i % 2) * 512, y = 744 + Math.floor(i / 2) * 64; g.fillStyle = a; g.fillRect(x, y, 512, 64); say(t, x, y, 512, 64, b); });
    g.fillStyle = '#c21d1a'; g.fillRect(860, 10, 150, 150); say('MEGAPLANET', 0, 490, 1024, 126, '#c4211b', 0.98); say('MEGA PLANET', 0, 622, 660, 112, '#e2281f', 0.86); g.fillStyle = '#d8202a'; g.beginPath(); g.arc(724, 678, 50, 0, 7); g.fill(); say('korzinka', 780, 622, 244, 112, '#d8202a', 0.6);
    // The two bent rings over the name.
    g.lineCap = 'round'; for (const [col, r, a, b] of [['#2f7fd0', 62, 1.9, 5.2], ['#1c4f9c', 50, 2.2, 4.9], ['#d8382c', 62, 5.2, 8.2], ['#a4262a', 50, 4.9, 8.5]] as const) { g.strokeStyle = col; g.lineWidth = 15; g.beginPath(); g.arc(744, 80, r, a, b); g.stroke(); }
    const sky = g.createLinearGradient(660, 190, 1010, 400); sky.addColorStop(0, '#d5316f'); sky.addColorStop(1, '#f0b04a'); g.fillStyle = sky; g.fillRect(660, 190, 350, 210); say('MEGA', 660, 220, 350, 90, '#fff', 0.9); say('PLANET', 660, 300, 350, 70, '#fff', 0.8);
  });
}
/** What needs surfaces of its own: the bent sheets of metal, which shine a little, and all the names on one sheet. */
export function megaView(ring: number[]): THREE.Object3D[] {
  const Std = THREE.MeshStandardMaterial, f = frame(ring), metal = new Soup(), sign = new Soup(), P = f.at, S = f.N.map((v) => -v), one = [1, 1, 1];
  if (!made) { const map = tex(sheet(), true, false); made = { metal: lit(new Std({ vertexColors: true, roughness: 0.42, metalness: 0.45 }), { reach: 11 }), sign: new Std({ map, vertexColors: true, transparent: true, alphaTest: 0.35, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1, side: THREE.DoubleSide }) }; }
  const tone = (i: number, j: number) => mix(METAL, 0.94 + (((i * 7 + j * 5) % 5) / 5) * 0.12); for (const [h, a, b] of [[FIRST, FIRST.n0 - 0.4, FIRST.n1], [SECOND, SECOND.n0 + RIBBED + 1, SECOND.n1]] as const) { shell(metal, f, h, a, b, -0.05, 60, () => SEAM); shell(metal, f, h, a, b, 0, 2.9, tone, 0.035); }
  // Frame and ribs take their red from a plain patch of the sheet, and glow with the names after dark.
  border(sign, f, SECOND, { frame: one, wide: 1.25, out: 0.5, under: true }); for (const [u, w] of RIBS) rib(sign, f, SECOND, SECOND.n0 + u, SECOND.n0 + u + w); while (sign.uv.length * 3 < sign.p.length * 2) sign.uv.push(935 / 1024, 1 - 85 / 1024);
  const uv = (x: number, y: number, w: number, h: number) => { const a = x / 1024, b = (x + w) / 1024, t = 1 - y / 1024, u = 1 - (y + h) / 1024; return [[a, u], [a, t], [b, t], [b, u]]; };
  const front = (e0: number, e1: number, y0: number, y1: number, n: number, at: number[][]) => quad(sign, P(e0, n, y0), P(e0, n, y1), P(e1, n, y1), P(e1, n, y0), S, one, at), side = (n0: number, n1: number, y0: number, y1: number, e: number, at: number[][], lean = 0) => quad(sign, P(e, n0, y0), P(e + lean, n0, y1), P(e + lean, n1, y1), P(e, n1, y0), add(f, y1 - y0, -lean), one, at);
  BOARDS.forEach((_, i) => front(29.5, 35.7, 24.1 - i * 2.08, 26 - i * 2.08, -1.08, uv((i % 2) * 320, Math.floor(i / 2) * 96, 320, 96)));
  front(40, 58, 24.9, 27.2, 0.6, uv(0, 490, 1024, 126)); const belt = (i: number) => uv((i % 2) * 512, 744 + Math.floor(i / 2) * 64, 512, 64);
  front(49.5, 56.5, 4.3, 5.3, -2.45, belt(1)); front(60, 71, 5.8, 7.3, 1.34, belt(0)); front(72, 82.5, 5.8, 7.3, 1.34, belt(2)); side(2.5, 9, 5.8, 7.3, E, belt(0)); side(10, 25, 5.8, 7.3, E, belt(2)); side(26, 32, 5.8, 7.3, E, belt(5)); side(34, 44, 6.3, 8.3, E + 1.63, belt(3)); side(46, 59, 5.8, 7.3, E, belt(4));
  // The name lies on the leaning metal, the screen stands before it.
  const lean = (y: number) => SECOND.foot + reach(SECOND.cut, y) + 0.4; quad(sign, P(lean(16.2), 41, 16.2), P(lean(18.7), 41, 18.7), P(lean(18.7), 57, 18.7), P(lean(16.2), 57, 16.2), add(f, 2.5, lean(16.2) - lean(18.7)), one, uv(0, 622, 660, 112)); quad(sign, P(lean(18.6), 47.1, 18.6), P(lean(20.3) + 0.35, 47.1, 22.4), P(lean(20.3) + 0.35, 50.9, 22.4), P(lean(18.6), 50.9, 18.6), add(f, 3.8, lean(18.6) - lean(20.3)), one, uv(664, 0, 160, 160)); side(34, 44, 9.4, 14.3, 81.25, uv(660, 190, 350, 210));
  const a = [68, 10.5], b = [77, 18], n = add(f, 7.5, 0, -9); quad(sign, P(a[0], a[1], 26.1), P(a[0], a[1], 29.3), P(b[0], b[1], 29.3), P(b[0], b[1], 26.1), n, one, uv(664, 622, 360, 112));
  const m = new THREE.Mesh(metal.geo(), made.metal), t = new THREE.Mesh(sign.geo(), made.sign); m.castShadow = m.receiveShadow = t.castShadow = true; made.metal.emissive.set(0x34383e); m.onBeforeRender = () => { made!.metal.emissiveIntensity = city.night.value * 0.55; }; t.onBeforeRender = () => { made!.sign.emissiveIntensity = 0.16 + city.night.value * 0.95; }; return [m, t];
}
const E = 83.46;
