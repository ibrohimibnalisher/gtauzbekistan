import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { type Spot } from './hastimom';
import { glazed, turned } from './navoi-street';

/** The Olympic city beside Yangi O'zbekiston street: the white stadium, the velodrome in wooden slats, the water palace, two halls, and the terracotta exhibition centre with its arches. */
export const OLIMPIYA = {
  olympicStadium: { x: 12367.3, z: -1254.7, h: 24, whole: true }, velodrome: { x: 12476, z: -1472.4, h: 21, whole: true }, waterPalace: { x: 12108, z: -1395.3, h: 18, whole: true },
  hallWest: { x: 11815.7, z: -1293.9, h: 10, whole: true }, hallEast: { x: 11976.3, z: -1209.9, h: 10, whole: true }, expo: { x: 11957.6, z: -1808.5, h: 17.2, whole: true },
} as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WHITE = lin(0xe9ebec), PALE = lin(0xd3d7da), LINE = lin(0x8d949a), GREY = lin(0xa3a9ae), DARK = lin(0x23292f), SMOKE = [0x2c3a44, 0x36454f, 0x42525c].map(lin), WOOD = [0xa6764c, 0x9a6c45, 0xb0825a].map(lin), CLAY = lin(0xd0754c), CREAM = lin(0xddd3bd), TRACK = lin(0xa8483a), GRASS = [0x3f7a38, 0x4a8841].map(lin), SEATS = [0xc9d2d8, 0x9fb2c0, 0xdfe4e7].map(lin);

type P3 = [number, number, number];
/** An outline with its corners cut twice, so that it reads as a curve. */
const soft = (ring: number[], times = 2) => { let P: Spot[] = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, ring[i + 1] / 10]); for (let t = 0; t < times; t++) P = P.flatMap((p, i): Spot[] => { const q = P[(i + 1) % P.length]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }); return P; };
const hoop = (P: Spot[], C: Spot, k: number, y: (i: number) => number): P3[] => P.map((p, i) => [C[0] + (p[0] - C[0]) * k, y(i), C[1] + (p[1] - C[1]) * k]);
/** The strip between two hoops, seen from outside and above, or from the middle. */
function strip(c: Carving, A: P3[], B: P3[], col: number[] | ((i: number) => number[]), C: Spot, inner = false) {
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length, [a, b, d, e] = [A[i], B[i], B[j], A[j]], u = d.map((v, q) => v - a[q]), w = e.map((v, q) => v - b[q]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const m = Math.hypot(n[0], n[1], n[2]); if (m < 1e-5) continue; n = n.map((v) => v / m);
    const away = (n[0] * (a[0] - C[0]) + n[2] * (a[2] - C[1])) / (Math.hypot(a[0] - C[0], a[2] - C[1]) || 1); if ((inner ? -away : away) + n[1] * 1.2 < 0) n = n.map((v) => -v); c.side([0, 0], [1, 0]).fan(a, b, d, e, n, typeof col === 'function' ? col(i) : col);
  }
}
const oval = (P: Spot[], C: Spot, O: Spot, rx: number, rz: number, y: number | ((i: number) => number)): P3[] => P.map((p, i) => { const a = Math.atan2(p[1] - C[1], p[0] - C[0]); return [O[0] + Math.cos(a) * rx, typeof y === 'number' ? y : y(i), O[1] + Math.sin(a) * rz]; });
const disc = (c: Carving, R: P3[], y: number, col: number[]) => capRing(c.plain, [R.flatMap((p) => [p[0], p[2]])], y, col, 1);
const slab = (c: Carving, x0: number, z0: number, x1: number, z1: number, y: number, col: number[]) => capRing(c.plain, [[x0, z0, x1, z0, x1, z1, x0, z1]], y, col, 1);

function stadium(c: Carving, ring: number[]) {
  // The bowl is higher in the west; the roof hangs over the seats and leaves the field open to the sky.
  const P = soft(ring, 1), C: Spot = [12367, -1254.7], O: Spot = [12363, -1245], top = P.map((p) => { const a = Math.atan2(p[1] - C[1], p[0] - C[0]); return 25 - 8 * Math.cos(a); });
  const n = 9; strip(c, hoop(P, C, 0.9, () => 0), hoop(P, C, 0.92, () => 5), (i) => SMOKE[i % 3], C);
  for (let j = 0; j < n; j++) { const t = (v: number) => 0.92 + 0.08 * Math.sin((v / n) * Math.PI * 0.62), y = (v: number) => (i: number) => 5 + ((top[i] - 5) * v) / n; strip(c, hoop(P, C, t(j) + 0.012, y(j)), hoop(P, C, t(j + 1) + 0.012, y(j + 0.86)), WHITE, C); strip(c, hoop(P, C, t(j + 1) + 0.012, y(j + 0.86)), hoop(P, C, t(j + 1), y(j + 1)), LINE, C); }
  const edge = oval(P, C, O, 60, 95, (i) => top[i] + 1.5), rim = hoop(P, C, 0.985, (i) => top[i]), m = 8, on = (v: number): P3[] => rim.map((p, i): P3 => [p[0] + (edge[i][0] - p[0]) * v, p[1] + (edge[i][1] - p[1]) * v + Math.sin(v * Math.PI) * 3.4, p[2] + (edge[i][2] - p[2]) * v]);
  for (let j = 0; j < m; j++) { strip(c, on(j / m), on((j + 0.93) / m), j % 2 ? PALE : WHITE, C); strip(c, on((j + 0.93) / m), on((j + 1) / m), GREY, C); }
  strip(c, edge, oval(P, C, O, 60.5, 95.5, (i) => top[i] - 2), GREY, O, true); strip(c, oval(P, C, O, 60.5, 95.5, (i) => top[i] - 2), oval(P, C, O, 64, 99, 15), DARK, O, true);
  for (let j = 0; j < 13; j++) { const q = j / 13, w = (j + 1) / 13, r = (v: number, y: number) => oval(P, C, O, 64 - 17 * v, 99 - 13 * v, y); strip(c, r(q, 15 - 13.4 * q), r(w, 15 - 13.4 * q), PALE, O, true); strip(c, r(w, 15 - 13.4 * q), r(w, 15 - 13.4 * w), (i) => (i % 8 ? SEATS[(j >> 2) % 3] : PALE), O, true); }
  strip(c, oval(P, C, O, 47, 86, 1.7), oval(P, C, O, 47, 86, 0), PALE, O, true); disc(c, oval(P, C, O, 47.2, 86.2, 0.4), 0.4, TRACK);
  const [X, Z] = [12366, -1239]; slab(c, X - 34, Z - 54, X + 34, Z + 54, 0.5, GRASS[0]); for (let k = 0; k < 9; k += 2) slab(c, X - 34, Z - 54 + k * 12, X + 34, Z - 42 + k * 12, 0.56, GRASS[1]);
  const mark = (x0: number, z0: number, x1: number, z1: number) => slab(c, X + x0, Z + z0, X + x1, Z + z1, 0.64, WHITE); for (const s of [-1, 1]) { mark(s * 32 - 0.15, -50, s * 32 + 0.15, 50); mark(-32, s * 50 - 0.15, 32, s * 50 + 0.15); mark(-20, s * 34 - 0.15, 20, s * 34 + 0.15); for (const e of [-1, 1]) mark(e * 20 - 0.15, Math.min(s * 34, s * 50), e * 20 + 0.15, Math.max(s * 34, s * 50)); } mark(-32, -0.15, 32, 0.15);
  for (let k = 0; k < 8; k++) strip(c, oval(P, C, O, 45 - k * 1.15, 84 - k * 1.15, 0.46), oval(P, C, O, 45.12 - k * 1.15, 84.12 - k * 1.15, 0.46), WHITE, C);
  plaza(c);
}
/** The square before the stadium: two rows of flagpoles, the low arch with the cup, and the stone wall towards the street. */
function plaza(c: Carving) {
  const M = 12266.6, pole = lin(0xd9dde0), stone = lin(0xbcb8ae), at = (x0: number, z: number, x1: number) => c.side([x0, z], [x1, z]);
  for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) turned(c, M + s * 46.4, -1622 + i * 4.8, [[0.12, 0], [0.06, 17], [0.01, 17.2]], pole, 6); for (let i = 0; i < 6; i++) turned(c, M + s * (47.5 - i * 1.7), -1554 + i * 3.8, [[0.12, 0], [0.06, 17], [0.01, 17.2]], pole, 6); }
  const w = at(M - 38, -1475, M + 38), N = 24, h = (i: number) => 0.6 + 4.4 * Math.sin((i / N) * Math.PI) ** 0.8; for (let i = 0; i < N; i++) { const u = (i / N) * 76, v = ((i + 1) / N) * 76; for (const d of [-3, 3]) w.fan(w.at(u, 0, d * 1.5), w.at(u, h(i), d * 0.6), w.at(v, h(i + 1), d * 0.6), w.at(v, 0, d * 1.5), [0, 0.3, d > 0 ? -1 : 1], WHITE); w.fan(w.at(u, h(i), -1.8), w.at(u, h(i), 1.8), w.at(v, h(i + 1), 1.8), w.at(v, h(i + 1), -1.8), [0, 1, 0], PALE); }
  turned(c, M, -1475, [[1.6, 5], [0.8, 6.4], [0.7, 8.6], [2.4, 11.6], [2.6, 13.4], [2.2, 13.4]], lin(0xd9cfae), 16);
  const wall = (x0: number, x1: number, lattice: boolean) => { const s = at(Math.min(x0, x1), -1611, Math.max(x0, x1)); if (!lattice) return s.block(0, 0, s.l, 3.4, -0.35, 0.35, stone); for (let u = 0; u < s.l; u += 0.9) s.block(u, 0.2, u + 0.45, 3.2, -0.08, 0.08, DARK); for (const y of [0.2, 0.9, 1.6, 2.3, 3]) s.block(0, y, s.l, y + 0.32, -0.08, 0.08, DARK); };
  for (const s of [-1, 1]) { wall(M + s * 16, M + s * 21, false); wall(M + s * 21, M + s * 36, true); wall(M + s * 36, M + s * 54, false); wall(M + s * 54, M + s * 69, true); wall(M + s * 69, M + s * 76, false); }
}
function velodrome(c: Carving, ring: number[]) {
  // The slats run level; the roof cuts them off in a wave, high in the middle of the long sides.
  const P = soft(ring, 1), C: Spot = [12476, -1472.4], top = P.map((p) => { const a = Math.atan2(p[1] - C[1], p[0] - C[0]) - Math.atan2(-0.64, -0.77); return 9 + 23 * Math.abs(Math.cos(a)) ** 1.6; }), k = (y: number) => 0.955 + 0.045 * Math.min(1, y / 14), at = (y: number, d = 0) => hoop(P, C, k(y) + d, (i) => Math.min(y, top[i]));
  strip(c, at(0, -0.03), at(3, -0.03), (i) => SMOKE[i % 3], C); for (let y = 3; y < 32; y += 1.7) { strip(c, at(y), at(y + 1.25), WOOD[Math.round(y) % 3], C); strip(c, at(y + 1.25, -0.006), at(y + 1.7, -0.006), DARK, C); }
  strip(c, hoop(P, C, 1.004, (i) => top[i] - 0.5), hoop(P, C, 1.004, (i) => top[i] + 0.4), WOOD[1], C); const roof = (v: number) => hoop(P, C, 1.004 * (1 - v), (i) => top[i] + 0.4 + (31 - top[i]) * (1 - (1 - v) ** 2)); for (let j = 0; j < 8; j++) strip(c, roof(j / 8), roof((j + 1) / 8 - (j === 7 ? 0.001 : 0)), j ? WHITE : CREAM, C);
  const y = (x: number, z: number) => { let best = 0, b = 9; const a = Math.atan2(z - C[1], x - C[0]); P.forEach((p, i) => { const q = Math.abs(Math.atan2(Math.sin(a - Math.atan2(p[1] - C[1], p[0] - C[0])), Math.cos(a - Math.atan2(p[1] - C[1], p[0] - C[0])))); if (q < b) { b = q; best = i; } }); const v = 1 - Math.hypot(x - C[0], z - C[1]) / Math.hypot(P[best][0] - C[0], P[best][1] - C[1]); return top[best] + 0.4 + (31 - top[best]) * (1 - (1 - Math.max(0, v)) ** 2); };
  for (const [x0, z0, x1, z1] of [[657, 257, 720, 217], [645, 284, 748, 228], [645, 297, 772, 241], [670, 321, 770, 258], [695, 325, 770, 283]]) { const f = (x: number, z: number): Spot => [12320.7 + (x - 504) * 0.762, -1336.5 + (z - 450) * 0.762], a = f(x0, z0), b = f(x1, z1), s = c.side(a, b), n = 8; for (let i = 0; i < n; i++) { const u = (i / n) * s.l, v = ((i + 1) / n) * s.l, h = (q: number) => { const p = s.at(q, 0, 0); return y(p[0], p[2]) + 0.7; }; s.fan(s.at(u, h(u), -1.1), s.at(u, h(u), 1.1), s.at(v, h(v), 1.1), s.at(v, h(v), -1.1), [0, 1, 0], LINE); for (const d of [-1.1, 1.1]) { const o = s.at(0, 0, d).map((q, w) => q - s.at(0, 0, 0)[w]); s.fan(s.at(u, h(u) - 1, d), s.at(u, h(u), d), s.at(v, h(v), d), s.at(v, h(v) - 1, d), o, DARK); } } }
}
/** A white shell with steps going up to a peak away from the middle, over leaning walls of grey ribs. */
function water(c: Carving, ring: number[]) {
  const P = soft(ring, 2), C: Spot = [12114, -1394], K: Spot = [12140, -1356], low = P.map((p) => 12 + 5 * ((p[0] - 12047) / 133)), n = 8; strip(c, hoop(P, C, 0.9, () => 0), hoop(P, C, 0.92, () => 4), (i) => SMOKE[i % 3], C);
  strip(c, hoop(P, C, 0.92, () => 4), hoop(P, C, 1, (i) => low[i] - 1.5), (i) => (i % 2 ? GREY : PALE), C); strip(c, hoop(P, C, 1, (i) => low[i] - 1.5), hoop(P, C, 1.01, (i) => low[i]), WHITE, C);
  const at = (v: number, up: number): P3[] => P.map((p, i) => { const k = 1.01 * (1 - v), X = C[0] + (K[0] - C[0]) * v, Z = C[1] + (K[1] - C[1]) * v; return [X + (p[0] - C[0]) * k, low[i] + (27 - low[i]) * (1 - (1 - v) ** 1.8) + up, Z + (p[1] - C[1]) * k]; });
  for (let j = 0; j < n; j++) { const v = (j / n) * 0.94, w = ((j + 1) / n) * 0.94; strip(c, at(v, 0), at(w, -0.7), WHITE, C); strip(c, at(w, -0.7), at(w, 0), GREY, C); } disc(c, at(0.94, 0), 27, PALE);
}
function hall(c: Carving, ring: number[], C: Spot) {
  const P = soft(ring, 2), H = 14; strip(c, hoop(P, C, 0.93, () => 0), hoop(P, C, 0.94, () => 4.6), (i) => SMOKE[i % 3], C); for (let j = 0; j < 4; j++) { const k = 0.95 + j * 0.017, y = 4.6 + j * 2.35; strip(c, hoop(P, C, k, () => y), hoop(P, C, k + 0.015, () => y + 2.1), WHITE, C); strip(c, hoop(P, C, k + 0.015, () => y + 2.1), hoop(P, C, k + 0.017, () => y + 2.35), LINE, C); }
  strip(c, hoop(P, C, 1.018, () => H), hoop(P, C, 0.62, () => H + 1.6), WHITE, C); for (let j = 0; j < 4; j++) strip(c, hoop(P, C, 0.62 - j * 0.15, () => H + 1.6 + j * 0.3), hoop(P, C, 0.62 - (j + 1) * 0.15 + 0.012, () => H + 1.9 + j * 0.3), j % 2 ? GREY : lin(0x8796a0), C); disc(c, hoop(P, C, 0.032, () => 0), H + 2.8, PALE);
}
/** A round arch of dark glass in the wall, with a deep edge. */
function archway(c: Carving, s: Side, m: number, r: number, spring: number) {
  const deep = CLAY.map((v) => v * 0.62), n = 14, T = Array.from({ length: n + 1 }, (_, i) => Math.PI - (i * Math.PI) / n), out = s.at(0, 0, 1).map((v, q) => v - s.at(0, 0, 0)[q]); s.face(m - r - 0.5, 0.3, m + r + 0.5, spring, 0.03, deep); glazed(c, s, m - r, m + r, 0.4, spring, SMOKE, { step: 1.6, floor: 3, d: 0.07 });
  for (let i = 0; i < n; i++) { const at = (t: number, R: number, d: number) => s.at(m + Math.cos(t) * R, spring + Math.sin(t) * R, d), O = s.at(m, spring, 0.07); s.fan(at(T[i], r, 0.03), at(T[i], r + 0.5, 0.03), at(T[i + 1], r + 0.5, 0.03), at(T[i + 1], r, 0.03), out, deep); c.tint.tri(O, at(T[i], r, 0.07), at(T[i + 1], r, 0.07), SMOKE[1], out); }
  for (let u = m - r + 2; u < m + r - 1; u += 2) s.face(u - 0.05, 0.4, u + 0.05, spring + Math.sqrt(r * r - (u - m) ** 2), 0.1, DARK);
}
function expo(c: Carving, ring: number[]) {
  const P = soft(ring, 0), H = 17.2, joint = CLAY.map((v) => v * 0.86), wall = (s: Side, h: number) => { s.face(0, 0, s.l, h, 0, CLAY); for (let y = 2.4; y < h; y += 2.4) s.face(0, y, s.l, y + 0.06, 0.015, joint); s.block(-0.05, h - 0.35, s.l + 0.05, h + 0.35, -0.5, 0.1, CLAY); };
  for (let i = 0; i < P.length; i++) {
    const s = c.side(P[i], P[(i + 1) % P.length]), L = s.l; if (L < 0.1) continue; wall(s, H); if (L < 9) continue; const big = L > 60, k = Math.max(1, Math.floor((L - 3) / 10.5)), w = L / k;
    for (let j = 0; j < k; j++) { const m = (j + 0.5) * w; if (big && (Math.abs(m - L / 2) < 15 || m < 12 || m > L - 12)) continue; archway(c, s, m, 3.6, 8); }
    if (!big) continue; // higher blocks stand out in the middle and at the ends
    for (const [a, b, h, r, y] of [[L / 2 - 14, L / 2 + 14, 24, 9, 9.5], [1, 11, 21, 3.4, 12], [L - 11, L - 1, 21, 3.4, 12]]) { const q = (u: number, d: number): Spot => { const p = s.at(u, 0, d); return [p[0], p[2]]; }, f = c.side(q(a, 2.2), q(b, 2.2)); wall(f, h); archway(c, f, (b - a) / 2, r, y); wall(c.side(q(b, 2.2), q(b, -10)), h); wall(c.side(q(b, -10), q(a, -10)), h); wall(c.side(q(a, -10), q(a, 2.2)), h); capRing(c.plain, [[...q(a, 2.2), ...q(b, 2.2), ...q(b, -10), ...q(a, -10)]], h, CREAM, 1); }
  }
  capRing(c.plain, [ring], H, CREAM);
}
export function carveOlimpiya(kind: string, ring: number[], c: Carving) {
  const k = kind as keyof typeof OLIMPIYA, { x, z } = OLIMPIYA[k]; if (k === 'olympicStadium') stadium(c, ring); else if (k === 'velodrome') velodrome(c, ring); else if (k === 'waterPalace') water(c, ring); else if (k === 'expo') expo(c, ring); else hall(c, ring, [x, z]);
}
