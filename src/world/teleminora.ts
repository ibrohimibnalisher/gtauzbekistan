import * as THREE from 'three';
import { type Carving } from './carved';
import { capRing } from './city';
import { type Spot } from './hastimom';
import { glazed, turned } from './navoi-street';

/** The television tower: 375 metres of lattice on three white legs, over a low glass hall in the shape of a triangle. */
export const TOWER = { teleminora: { x: 428, z: -3843, whole: true, stack: true, round: 60 } } as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const LEG = lin(0xe9e2d0), SEAM = lin(0xcfc6b0), HOLE = lin(0x6d675b), NET = lin(0xb9c0c1), CORE = lin(0x3d5560), POD = lin(0x55737c), PODNET = lin(0xc3c6bf), MAST = lin(0xc4c9cc), RED = lin(0xa8473c), DISH = lin(0xe3e5e6), SHEET = lin(0xaab7c1), RIB = lin(0x8b98a3), PANES = [0x35505c, 0x3f5d6a, 0x2d454f].map(lin);
const X = 428, Z = -3843;

/** The net of crossing bars round a tube, between two heights: `n` crossings round it. */
function net(c: Carving, n: number, rows: number, y0: number, y1: number, r: (y: number) => number, w: number, col: number[]) {
  const P = (a: number, y: number, d: number) => { const R = r(y) + d; return [X + Math.cos(a) * R, y, Z + Math.sin(a) * R]; }, h = (y1 - y0) / rows, g = (Math.PI * 2) / n;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) for (const way of [1, -1]) {
    const a = (i + (way > 0 ? 0 : 1)) * g, b = (i + (way > 0 ? 1 : 0)) * g, y = y0 + j * h, t = (i + 0.5) * g, e = w / r(y), p = [P(a - e, y, 0.12), P(b - e, y + h, 0.12), P(b + e, y + h, 0.12), P(a + e, y, 0.12)]; c.plain.quad(p[0], p[1], p[2], p[3], [Math.cos(t), 0, Math.sin(t)], col);
  }
}
/** A slanting round leg between two points in space, `r0` thick below and `r1` above. */
function leg(c: Carving, p: number[], q: number[], r0: number, r1: number) {
  const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), e = d.map((v) => v / l), k = Math.hypot(e[0], e[2]), u = [-e[2] / k, 0, e[0] / k], v = [e[1] * u[2], e[2] * u[0] - e[0] * u[2], -e[1] * u[0]], n = 20;
  const at = (o: number[], r: number, a: number) => o.map((b, i) => b + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r);
  for (let j = 0; j < 6; j++) { const on = (t: number) => p.map((b, i) => b + d[i] * t), a = on(j / 6), b = on((j + 1) / 6), ra = r0 + ((r1 - r0) * j) / 6, rb = r0 + ((r1 - r0) * (j + 1)) / 6; for (let i = 0; i < n; i++) { const f = (i / n) * Math.PI * 2, g = ((i + 1) / n) * Math.PI * 2, m = (f + g) / 2, N = u.map((w, s) => w * Math.cos(m) + v[s] * Math.sin(m)); c.plain.quad(at(a, ra, g), at(b, rb, g), at(b, rb, f), at(a, ra, f), N, LEG); c.plain.quad(at(b, rb + 0.03, g), at(b.map((w, s) => w + e[s] * 0.25), rb + 0.03, g), at(b.map((w, s) => w + e[s] * 0.25), rb + 0.03, f), at(b, rb + 0.03, f), N, SEAM); } }
}

function tower(c: Carving) {
  const round = (line: [number, number][], col: number[], n = 24) => turned(c, X, Z, line, col, n), ring = (y: number, r: number, h: number, col: number[], n = 24) => round([[0.1, y], [r, y], [r, y + h], [0.1, y + h]], col, n);
  // The lattice shaft with the lifts in it: seen between the legs and again above the lower basket.
  const shaft = (y: number) => (y < 100 ? 5.6 : 5.6 - ((y - 100) / 110) * 0.7); round([[5.6, 4], [5.6, 100], [4.9, 210]], CORE, 12); net(c, 12, 15, 5, 82, shaft, 0.24, NET); net(c, 12, 16, 128, 206, shaft, 0.22, NET); for (let y = 10; y < 206; y += 5.2) if (y < 82 || y > 128) round([[shaft(y) + 0.25, y], [shaft(y) + 0.25, y + 0.35]], NET, 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, P = (r: number, q: number, y: number) => [X + Math.cos(a + q) * r, y, Z + Math.sin(a + q) * r]; for (const [y0, y1] of [[4, 82], [128, 206]]) c.plain.quad(P(shaft(y0) + 0.2, -0.05, y0), P(shaft(y1) + 0.2, -0.05, y1), P(shaft(y1) + 0.2, 0.05, y1), P(shaft(y0) + 0.2, 0.05, y0), [Math.cos(a), 0, Math.sin(a)], NET); }
  // Three legs lean on a white collar that opens like a cup under the basket.
  for (const [x, z] of [[387, -3859], [418, -3795], [470, -3862]]) { const l = Math.hypot(x - X, z - Z), u = (x - X) / l, w = (z - Z) / l; leg(c, [x, 0, z], [X + u * 4.6, 87, Z + w * 4.6], 2.5, 4); turned(c, x, z, [[4.6, 0], [4.6, 5.6], [3, 6.6]], LEG, 16); }
  round([[6.2, 78], [7.6, 82], [7.2, 88], [7.8, 92], [10.8, 98], [11.2, 101], [10.4, 101.2]], LEG, 32); for (const [y, r] of [[86, 7.45], [89.6, 7.45], [94, 8.95]]) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, P = (q: number, h: number) => [X + Math.cos(a + q) * (r + 0.12), h, Z + Math.sin(a + q) * (r + 0.12)]; c.plain.quad(P(-0.045, y), P(-0.045, y + 0.75), P(0.045, y + 0.75), P(0.045, y), [Math.cos(a), 0, Math.sin(a)], HOLE); }
  // The lower basket: the lookout and the turning restaurants behind a net of zigzags; steps above it.
  const pod = (y: number) => (y < 104 ? 11.4 + (y - 101) * 0.6 : y < 117 ? 13.2 : 13.2 - (y - 117) * 0.42); round([[10.4, 100.6], [11.4, 101], [13.2, 104], [13.2, 117], [11.1, 122]], POD, 36); net(c, 36, 6, 104, 117, pod, 0.3, PODNET); for (const y of [103.6, 117]) round([[13.5, y], [13.5, y + 0.6], [13.1, y + 0.9]], PODNET, 36); net(c, 36, 1, 117.8, 122, pod, 0.2, PODNET);
  ring(122, 10.6, 0.5, PODNET, 32); round([[9.2, 122.5], [9.2, 125]], CORE, 24); ring(125, 8.8, 0.5, PODNET, 24); round([[7.4, 125.5], [7.4, 128]], CORE, 24); ring(128, 7.4, 0.5, PODNET, 24);
  // Aerials on arms, then the upper basket.
  for (const [y, a] of [[136, 0.4], [139, 2.6], [150, 4.4], [163, 1.2], [168, 3.4], [181, 0.2], [186, 5.2], [195, 2.2]]) { const u = [Math.cos(a), Math.sin(a)], P = (r: number, s: number, h: number) => [X + u[0] * r - u[1] * s, h, Z + u[1] * r + u[0] * s]; for (const s of [-1, 1]) c.plain.quad(P(5, -0.1 * s, y), P(5, -0.1 * s, y + 0.3), P(9, -0.1 * s, y + 0.3), P(9, -0.1 * s, y), [u[1] * s, 0, -u[0] * s], MAST); turned(c, X + u[0] * 9, Z + u[1] * 9, [[0.05, y - 1.6], [0.35, y - 1.6], [0.35, y + 1.9], [0.05, y + 1.9]], DISH, 8); }
  const top = (y: number) => (y < 209 ? 8.4 + (y - 204) * 0.66 : y < 224 ? 11.7 : 11.7 - (y - 224) * 0.6); round([[5, 203], [8.4, 204], [11.7, 209], [11.7, 224], [8.7, 229], [3, 229.2]], POD, 30); net(c, 30, 5, 209, 224, top, 0.26, PODNET); for (const y of [208.6, 216, 224]) round([[11.95, y], [11.95, y + 0.6], [11.6, y + 0.8]], PODNET, 30); round([[7, 229.2], [7, 230.4], [2.6, 230.6]], PODNET, 24);
  // The mast: tubes that grow thinner, each with a ring at its foot, striped at the very top.
  const parts = [[230, 256, 2.4], [256, 282, 2], [282, 310, 1.5], [310, 342, 1], [342, 366, 0.5]]; parts.forEach(([a, b, r], i) => { round([[r, a], [r, b]], i > 2 ? RED : MAST, 12); if (i > 2) for (let y = a; y + 5 < b; y += 10) round([[r + 0.02, y], [r + 0.02, y + 5]], DISH, 12); if (i) ring(a - 0.4, r + 2.2, 0.5, MAST, 12); for (let y = a + 4; y < b - 2 && i < 3; y += 3.6) round([[r + 0.35, y], [r + 0.35, y + 1.6]], DISH, 6); }); round([[0.22, 366], [0.05, 375]], RED, 6);
}
/** A roof of pale sheets over glass, a round hall under it at the foot of the shaft. */
function hall(c: Carving, ring: number[]) {
  const P: Spot[] = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, ring[i + 1] / 10]); const n = P.length, H = 6.4;
  for (let i = 0; i < n; i++) { const s = c.side(P[i], P[(i + 1) % n]); if (s.l < 0.05) continue; s.face(0, 0, s.l, 1, 0, SEAM); glazed(c, s, 0, s.l, 1, H - 0.9, PANES, { step: 2, floor: 2.3, d: -0.02 }); s.block(-0.4, H - 0.9, s.l + 0.4, H, -0.4, 1.5, LEG); }
  capRing(c.plain, [ring], H, SHEET); turned(c, X, Z, [[27, H], [27, H + 0.5], [25.6, H + 0.5]], RIB, 48); turned(c, X, Z, [[13, H], [13, H + 3.4], [5, H + 4]], LEG, 32); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, R = (r: number, q: number) => [X + Math.cos(a + q / r) * r, H + 0.06, Z + Math.sin(a + q / r) * r]; c.plain.quad(R(13, -0.15), R(27, -0.15), R(27, 0.15), R(13, 0.15), [0, 1, 0], RIB); }
}

/** The map draws the tower as slices of a pile; the first one it hands over raises the whole. */
export function carveTeleminora(_: string, ring: number[], c: Carving) { hall(c, ring); tower(c); }
