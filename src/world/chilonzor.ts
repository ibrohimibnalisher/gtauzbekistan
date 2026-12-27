import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { type Spot } from './hastimom';
import { glazed, turned } from './navoi-street';

/** The Piramit tower with its mall in Yakkasaroy, and the Bunyodkor stadium in Chilonzor. */
export const CHILONZOR = {
  piramitTower: { x: -2131.1, z: 3371.7, h: 185, whole: true }, piramitMall: { x: -2129.7, z: 3323.6, h: 17.2, whole: true }, piramitLink: { x: -2111.4, z: 3367.2, h: 20, whole: true }, piramitCore: { x: -2130.5, z: 3375.6, h: 192.5, whole: true },
  bunyodkorBowl: { x: -5610.1, z: 3483.5, h: 24, whole: true },
} as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const GLASS = [0x3c6b8f, 0x45789d, 0x356182].map(lin), BEAM = lin(0xb9b3a4), DARK = lin(0x23272c), COLUMN = lin(0x3b3e44), BAND = lin(0x8c7d63), BANDS = lin(0x7a6c55), SCREEN = lin(0x3f74a8), SMOKE = [0x2c363c, 0x37434a, 0x465056].map(lin), ROOF = lin(0xd3d5d4), RIDGE = lin(0x3a4d68);
const MEMBRANE = lin(0xe9eae7), SHADE = lin(0xb9bcbc), MAST = lin(0xd8dadb), SEATS = [0x2a4f9a, 0x325aa8].map(lin), PITCH = [0x3d6b2f, 0x467636].map(lin), CONCRETE = lin(0xa9a9a4), PAVILION = lin(0xd9dbdc), BLUE = [0x2e6fa3, 0x3a7fb4, 0x28618f].map(lin);
const spots = (ring: number[]) => { const P: Spot[] = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, ring[i + 1] / 10]); return P; };
const middle = (P: Spot[]): Spot => [(Math.min(...P.map((p) => p[0])) + Math.max(...P.map((p) => p[0]))) / 2, (Math.min(...P.map((p) => p[1])) + Math.max(...P.map((p) => p[1]))) / 2];
const flat = (P: Spot[]) => P.flatMap((p) => [p[0] * 10, p[1] * 10]);

/** Blue glass that leans a little inwards, wrapped in a net of slanting beams that crosses every floor and every corner. */
function tower(c: Carving, P: Spot[]) {
  const [x, z] = middle(P), foot = 19, top = 184, lean = (y: number) => 1 - (0.17 * Math.max(0, y - foot)) / (top - foot), at = (p: Spot, y: number): Spot => [x + (p[0] - x) * lean(y), z + (p[1] - z) * lean(y)], n = P.length;
  const from: number[] = [0]; for (let i = 0; i < n; i++) from.push(from[i] + Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1])); const around = from[n], cells = 7, wide = around / cells, high = (top - foot) / 5.5;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = from[i + 1] - from[i]; if (l < 0.05) continue; const k = Math.max(1, Math.round(l / 1.7)), floors = 44, F = (top - foot) / floors, on = (u: number, y: number, d = 0) => { const [px, pz] = at([a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l], y); return [px + ((b[1] - a[1]) / l) * d, y, pz - ((b[0] - a[0]) / l) * d]; }, N = [(b[1] - a[1]) / l, 0.02, -(b[0] - a[0]) / l];
    for (let f = 0; f < floors; f++) { const y = foot + f * F, d = [0, 0, 0].map((_, q) => GLASS[(f + 1) % 3][q] * 0.62); c.tint.quad(on(0, y), on(0, y + 0.5), on(l, y + 0.5), on(l, y), N, d); for (let j = 0; j < k; j++) c.tint.quad(on((j * l) / k + 0.04, y + 0.5), on((j * l) / k + 0.04, y + F - 0.05), on(((j + 1) * l) / k - 0.04, y + F - 0.05), on(((j + 1) * l) / k - 0.04, y + 0.5), N, GLASS[(j * 2 + f * 3 + ((j * f) % 5 === 0 ? 1 : 0)) % 3]); }
    c.plain.quad(on(0, foot, -0.12), on(0, top, -0.12), on(l, top, -0.12), on(l, foot, -0.12), N, DARK);
    // Every beam is a straight line on the unrolled wall; here only the stretch that crosses this wall.
    for (const way of [1, -1]) for (let q = -14; q < cells + 14; q++) { const Y = (u: number) => foot + (((from[i] + u) / wide - q) * high * way), y0 = Y(0), y1 = Y(l), cut = (y: number) => Math.min(top, Math.max(foot, y)), ya = cut(y0), yb = cut(y1); if (Math.abs(ya - yb) < 0.05) continue; const U = (y: number) => ((y - y0) / (y1 - y0)) * l, ua = U(ya), ub = U(yb), w = 0.85; c.plain.quad(on(ua, ya - w, 0.4), on(ua, ya + w, 0.4), on(ub, yb + w, 0.4), on(ub, yb - w, 0.4), N, BEAM); c.plain.quad(on(ua, ya + w, 0.4), on(ua, ya + w, 0), on(ub, yb + w, 0), on(ub, yb + w, 0.4), [0, 1, 0], BEAM); }
    const s = c.side(a, b); s.block(-0.1, foot - 2.6, l + 0.1, foot, 0, 0.5, BAND); s.face(0, 0, l, foot - 2.6, -2.5, SMOKE[1], c.tint); for (let u = 3; u < l; u += 8) s.block(u - 0.7, 0, u + 0.7, foot - 2.6, -1.4, 0, COLUMN);
  }
  capRing(c.plain, [flat(P.map((p) => at(p, top - 3)))], top - 3, lin(0x3d4146)); const R = P.map((p) => at(p, top)); for (let i = 0; i < n; i++) { const s = c.side(R[i], R[(i + 1) % n]); if (s.l > 0.05) s.block(-0.1, top - 0.8, s.l + 0.1, top + 0.3, -0.4, 0.3, BEAM); }
  turned(c, x + 2, z, [[0.35, top - 3], [0.12, top + 13]], MAST, 6);
}
/** Dark columns under a wide sand-coloured band with a screen in it, and two terraces set back above. */
function mall(c: Carving, P: Spot[]) {
  const n = P.length, G = 11.5, streets = (s: Side) => s.l > 12; for (let i = 0; i < n; i++) {
    const s = c.side(P[i], P[(i + 1) % n]), L = s.l; if (L < 0.05) continue; if (!streets(s)) { s.face(0, 0, L, 20, 0, BANDS); continue; }
    s.face(0, 0, L, G, -3, SMOKE[1], c.tint); for (let u = 0; u < L; u += 4) s.face(u, 0, u + 0.18, G, -2.95, DARK); s.face(0, 5.6, L, 6, -2.95, DARK); for (let u = 2; u < L; u += 9) s.block(u - 0.6, 0, u + 0.6, G, -1.5, -0.2, COLUMN); s.block(0, 0, L, 0.7, -3, 0.2, lin(0x5b5a58));
    s.block(-0.3, G, L + 0.3, 20, -3, 0.9, BAND); for (let y = G + 1.4; y < 20; y += 1.7) s.face(0, y, L, y + 0.1, 0.93, BANDS); if (L > 60) s.block(L - 26, G + 1.3, L + 0.9, 18.6, 0.9, 1.05, SCREEN); else if (L > 30) s.block(-0.9, G + 1.3, 11, 18.6, 0.9, 1.05, SCREEN);
    for (const [y, back] of [[20, 2.5], [24.6, 5]]) { s.face(0, y, L, y + 3.2, -back, SMOKE[2], c.tint); for (let u = 0; u < L; u += 3) s.face(u, y, u + 0.12, y + 3.2, -back + 0.04, DARK); s.block(back * 0.6, y + 3.1, L - back * 0.6, y + 4.6, -back - 0.5, -back + 1.6, BAND); s.face(back * 0.6, y + 3.8, L - back * 0.6, y + 3.9, -back + 1.63, BANDS); }
  }
  capRing(c.plain, [flat(P)], 20, lin(0x8f8b80)); capRing(c.plain, [flat(P)], 28.4, ROOF); const s = c.side([-2141, 3292], [-2112, 3372]); s.block(4, 28.4, s.l - 6, 31.4, -9, 9, RIDGE);
}

/** The bowl: a roof of white cloth drawn up on a mast in every bay, hanging down between them like the petals of a tulip, over blue seats and grass. */
function stadium(c: Carving, P: Spot[]) {
  const [x, z] = middle(P), n = P.length, from: number[] = [0]; for (let i = 0; i < n; i++) from.push(from[i] + Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]));
  const out = (t: number): Spot => { const d = (((t % 1) + 1) % 1) * from[n]; let i = 0; while (i < n - 1 && from[i + 1] < d) i++; const k = (d - from[i]) / (from[i + 1] - from[i] || 1), a = P[i], b = P[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  // The opening over the pitch: a rectangle with round corners and slightly bent sides.
  const open = (t: number): Spot => { const [px, pz] = out(t), a = Math.atan2((pz - z) / 109, (px - x) / 91), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5; return [x + q(Math.cos(a)) * 47, z + q(Math.sin(a)) * 66]; };
  const bays = 2 * Math.round(from[n] / 19.6), turn = Math.sign(P.reduce((t, a, i) => { const b = P[(i + 1) % n]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) || 1;
  /** `t` runs round the bowl, `k` from the outer edge to the opening. */
  const at = (t: number, k: number, y: number) => { const a = out(t), b = open(t); return [a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k]; };
  const up = (p: number[], q: number[], r: number[], w: number[], col: number[], down = false) => { const u = q.map((v, i) => v - p[i]), v = r.map((e, i) => e - p[i]); let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...m); if (l < 1e-6) { const g = w.map((e, i) => e - p[i]); m = [v[1] * g[2] - v[2] * g[1], v[2] * g[0] - v[0] * g[2], v[0] * g[1] - v[1] * g[0]]; } const L = Math.hypot(...m) || 1; m = m.map((e) => e / L); if (m[1] > 0 === down) { c.plain.quad(w, r, q, p, m.map((e) => -e), col); } else c.plain.quad(p, q, r, w, m, col); };
  /** Both sides of a piece of cloth that stands upright: seen from outside and from within. */
  const cloth = (p: number[], q: number[], r: number[], w: number[], col: number[], inner: number[]) => { const m = [(p[0] + r[0]) / 2 - x, 0, (p[2] + r[2]) / 2 - z], l = Math.hypot(...m), N = m.map((v) => v / l); N[1] = 0.25; if (turn > 0) { c.plain.quad(w, r, q, p, N, col); c.plain.quad(p, q, r, w, N.map((v) => -v), inner); } else { c.plain.quad(p, q, r, w, N, col); c.plain.quad(w, r, q, p, N.map((v) => -v), inner); } };
  for (let i = 0; i < bays; i++) {
    const m = (i + 0.5) / bays, w = 0.5 / bays, S = 10;
    // The outer edge of one petal, from its foot at a strut up to the rim, as wide as the bay there.
    const line = [[9.8, 0.05], [12, 0.12], [15, 0.24], [18, 0.45], [20.2, 0.74], [21.4, 1]] as const; for (let j = 0; j + 1 < line.length; j++) { const [ya, a] = line[j], [yb, b] = line[j + 1]; for (let q = 0; q < 4; q++) { const g = (v: number, k: number) => m + w * k * (v / 2 - 1), bulge = (v: number, k: number) => -0.035 * k * (1 - (v / 2 - 1) ** 2) + 0.03 * (1 - k); cloth(at(g(q, a), bulge(q, a), ya), at(g(q, b), bulge(q, b), yb), at(g(q + 1, b), bulge(q + 1, b), yb), at(g(q + 1, a), bulge(q + 1, a), ya), q % 3 ? MEMBRANE : SHADE.map((v) => v * 1.12), SHADE.map((v) => v * 0.7)); } }
    // Above the rim the cloth rises to the point of its mast and falls away to the opening.
    const ridge = (k: number) => k < 0.1 ? 21.4 + 9.6 * (k / 0.1) ** 1.9 : 24.6 + 6.4 * Math.exp(-(k - 0.1) * 9), low = (k: number) => 21.4 + 3 * k, height = (v: number, k: number) => low(k) + (ridge(k) - low(k)) * (1 - Math.abs(v)) ** 1.7, K = [-0.035, 0, 0.04, 0.075, 0.1, 0.15, 0.24, 0.4, 0.65, 1];
    for (let j = 0; j + 1 < K.length; j++) for (let q = 0; q < 6; q++) { const a = q / 3 - 1, b = (q + 1) / 3 - 1, edge = (k: number, v: number) => (k < 0 ? -0.035 * (1 - v * v) : k), H = (v: number, k: number) => (k < 0 ? 21.4 : height(v, k)); up(at(m + w * a, edge(K[j], a), H(a, K[j])), at(m + w * a, edge(K[j + 1], a), H(a, K[j + 1])), at(m + w * b, edge(K[j + 1], b), H(b, K[j + 1])), at(m + w * b, edge(K[j], b), H(b, K[j])), MEMBRANE); }
    for (const [a, b] of [[0, 0.5], [0.5, 1]]) up(at(m - w, a, 20.6 + 3 * a), at(m - w, b, 20.6 + 3 * b), at(m + w, b, 20.6 + 3 * b), at(m + w, a, 20.6 + 3 * a), SHADE.map((v) => v * 0.55), true);
    const rod = (p: number[], q: number[], r: number) => { const d = q.map((v, e) => v - p[e]), l = Math.hypot(...d), side = [d[2] / l, 0, -d[0] / l], h = Math.hypot(side[0], side[2]) || 1, o = side.map((v) => (v / h) * r); if (Math.hypot(d[0], d[2]) < 0.2) { o[0] = r; o[2] = 0; } for (const s of [1, -1]) { const N = o.map((v) => (v / r) * s), a = p.map((v, e) => v + o[e]), b = q.map((v, e) => v + o[e]), g = q.map((v, e) => v - o[e]), f = p.map((v, e) => v - o[e]); if (s > 0) c.plain.quad(a, b, g, f, [-N[2], 0.3, N[0]], MAST); else c.plain.quad(f, g, b, a, [-N[2], 0.3, N[0]], MAST); } };
    rod(at(m, 0.1, 30.8), at(m, 0.1, 33.5), 0.22); for (const v of [-1, 1]) rod(at(m, 0.1, 33.3), at(m + w * v, 0.16, 22.5), 0.16); rod(at(m, 0.1, 33.3), at(m, 0.42, 25.4), 0.14); rod(at(m, 0.02, 0), at(m, 0.02, 10.2), 0.45);
    // Seats in two tiers, and the wall behind them.
    for (let j = 0; j < S; j++) { const k = (v: number) => 0.97 - 0.86 * (v / S), y = (v: number) => 1.6 + 17 * (v / S) ** 1.15 + (v > 4 ? 1.5 : 0), col = SEATS[(i + j) % 2]; up(at(m - w, k(j), y(j)), at(m - w, k(j + 1), y(j + 1) - (j === 3 ? 0 : 0)), at(m + w, k(j + 1), y(j + 1)), at(m + w, k(j), y(j)), j === 4 ? CONCRETE : col); }
    { const a = out(m - w), b = out(m + w), s = turn > 0 ? c.side(a, b) : c.side(b, a), L = s.l, shop = i % 3 !== 1; s.face(0, 0, L, 5, -4, PAVILION); if (shop) glazed(c, s, 0.5, L - 0.5, 0.5, 4.2, BLUE, { step: 1.6, floor: 3.7, d: -3.9 }); s.block(0, 5, L, 5.7, -4, -0.6, PAVILION); s.face(0, 5.7, L, 7.4, -7, SMOKE[0], c.tint); s.block(0, 7.4, L, 9, -7, -4.6, CONCRETE); s.face(0, 9, L, 14, -9, SMOKE[1], c.tint); s.block(0, 11.4, L, 12, -9, -7.6, CONCRETE); s.face(0, 14, L, 20.6, -11, SHADE.map((v) => v * 0.5)); }
  }
  // Grass in mown strips with its white lines, and the blue floor round it.
  const box = (x0: number, z0: number, x1: number, z1: number, y: number, col: number[]) => c.plain.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], col), line = lin(0xe8eae6); capRing(c.plain, [flat(Array.from({ length: 48 }, (_, i) => open(i / 48)))], 0.35, lin(0x31538f));
  for (let i = 0; i < 14; i++) box(x - 36, z - 55 + i * (110 / 14), x + 36, z - 55 + (i + 1) * (110 / 14), 0.45, PITCH[i % 2]); for (const v of [-52.5, 0, 52.5]) box(x - 34, z + v - 0.1, x + 34, z + v + 0.1, 0.52, line); for (const u of [-34, 34]) box(x + u - 0.1, z - 52.5, x + u + 0.1, z + 52.5, 0.52, line);
  for (const v of [-1, 1]) { const e = z + v * 52.5, f = e - v * 16.5, [a, b] = [Math.min(e, f), Math.max(e, f)]; box(x - 20.2, f - 0.1, x + 20.2, f + 0.1, 0.52, line); for (const u of [-20.2, 20.2]) box(x + u - 0.1, a, x + u + 0.1, b, 0.52, line); }
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, g = ((i + 1) / 24) * Math.PI * 2, R = (q: number, r: number) => [x + Math.cos(q) * r, 0.52, z + Math.sin(q) * r]; up(R(t, 9), R(t, 9.25), R(g, 9.25), R(g, 9), line); }
  // White gates with tall blue panes on the three sides people come from.
  for (const [a, b] of [[[x - 91.5, z - 17], [x - 91.5, z + 17]], [[x + 13, z - 109], [x - 13, z - 109]], [[x + 91.5, z + 13], [x + 91.5, z - 13]]] as [Spot, Spot][]) { const o = c.side(a, b), p = o.at(0, 0, 1), s = (p[0] - a[0]) * (a[0] - x) + (p[2] - a[1]) * (a[1] - z) > 0 ? o : c.side(b, a), L = s.l; s.block(0, 0, L, 9.4, -4, 3, PAVILION); s.block(-0.4, 9.4, L + 0.4, 10, -4, 3.5, PAVILION); for (let i = 0; i < 3; i++) glazed(c, s, (L * (i + 0.12)) / 3, (L * (i + 0.88)) / 3, 0.4, 7.4, BLUE, { step: 1.5, floor: 2.4, d: 3.05 }); s.face(L * 0.12, 8, L * 0.88, 9, 3.05, lin(0x33539c)); }
}

export function carveChilonzor(kind: string, ring: number[], c: Carving) {
  const P = spots(ring), k = kind as keyof typeof CHILONZOR; if (k === 'piramitTower') return tower(c, P); if (k === 'piramitMall') return mall(c, P); if (k === 'bunyodkorBowl') return stadium(c, P); if (k === 'piramitCore') return;
  for (let i = 0; i < P.length; i++) { const s = c.side(P[i], P[(i + 1) % P.length]); if (s.l > 0.05) glazed(c, s, 0, s.l, 0, 22, SMOKE, { step: 2, floor: 4.4, d: 0 }); } capRing(c.plain, [ring], 22, RIDGE);
}
