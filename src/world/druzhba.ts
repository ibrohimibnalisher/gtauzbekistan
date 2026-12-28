import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { GLAZE, outward, spun, type Spot } from './hastimom';
import { glazed } from './navoi-street';

/** Drujba: the palace of the friendship of peoples and its square, the tower of white waves beside it, and the long blocks of flats from the eighties round them. */
export const DRUZHBA = {
  friendship: { x: -3208.1, z: 277.2, whole: true, stack: true }, waves: { x: -3376.5, z: 6.9, whole: true, stack: true }, drumWest: { x: -3221.6, z: 236.3, h: 23, whole: true }, drumMiddle: { x: -3200.3, z: 238.2, h: 23, whole: true }, drumEast: { x: -3179.9, z: 239.6, h: 23, whole: true },
  friendSquare: { x: -3196, z: 100, whole: false, open: true },
  gemWest: { x: -3427.6, z: 142.7, h: 33.5, whole: true }, gemNorth: { x: -2932.4, z: 14.5, h: 33.5, whole: true }, gemTower: { x: -3019.7, z: 7.9, h: 40, whole: true }, gemEast: { x: -3034.3, z: 64.7, h: 33.5, whole: true }, gemMiddle: { x: -3040.3, z: 141.6, h: 33.5, whole: true }, gemSouth: { x: -3026.3, z: 195.3, h: 33.5, whole: true },
  gemShops: { x: -3050.4, z: 105.9, h: 7, whole: true }, whiteOffice: { x: -3278.1, z: -169.4, h: 33.5, whole: true }, creamOffice: { x: -3071.6, z: -157.6, h: 33.5, whole: true }, galleryHouse: { x: -3445, z: -4, h: 14, whole: true },
  clinicRow: { x: -3474.2, z: 6.7, h: 4, whole: true }, tradeMarket: { x: -3450.9, z: 206.2, h: 14, whole: true }, pharmacyMarket: { x: -3412.4, z: 68.6, h: 4, whole: true }, redMarket: { x: -2934.3, z: -9.9, h: 7, whole: true }, eastMarket: { x: -2883, z: -9.3, h: 7, whole: true }, westMarket: { x: -2961.1, z: -12.1, h: 7, whole: true },
} as const;
export type OnDruzhba = keyof typeof DRUZHBA;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WHITE = lin(0xcfcdc6), SHADE = lin(0xa6a49d), GRANITE = lin(0x8f6456), STEP = lin(0xa48f84), DEEP = lin(0x39444a), BRONZE = lin(0x4a4238);

/** What stands on the two feet that the map gives: the hall of the palace, the block of its stage above, and the tower. Decimetres, as on the map. */
const HALL = [-32514, 2217, -31565, 2292, -31647, 3327, -32596, 3252], STAGE = [-31703, 2463, -31759, 3174, -32397, 3124, -32341, 2413], TOWER = [-33817, -237, -33524, 263, -33714, 374, -34007, -125];

/** One side of the palace: tall pylons, between them hanging ribs and panels of stone lattice before the glass, and a crown of rounded shells that leans out over it all. */
function palaceSide(c: Carving, s: Side, gates: boolean) {
  const n = 2 * Math.round(s.l / 17.5 - 0.5) + 1, w = s.l / n, foot = 3, low = 8.4, lip = 17, top = 21.5, out = 3.6, N = s.at(0, 0, 1).map((v, i) => v - s.at(0, 0, 0)[i]);
  glazed(c, s, 0, s.l, foot, lip, [DEEP, lin(0x465257)], { step: w / 4, floor: 2.8, d: -2.6 }); s.block(0, low, s.l, low + 0.45, -2.5, -0.5, SHADE);
  const lattice = (a: number, b: number) => { s.face(a, foot + 0.3, b, low, -0.9, WHITE); const k = Math.max(2, Math.round((b - a) / 0.85)), m = 6, q = (b - a) / k, h = (low - foot - 0.5) / m; for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) { const u = a + (i + 0.5) * q, y = foot + 0.4 + (j + 0.5) * h, r = 0.4 * q, g = 0.42 * h; c.plain.quad(s.at(u - r, y, -0.88), s.at(u, y + g, -0.88), s.at(u + r, y, -0.88), s.at(u, y - g, -0.88), N, DEEP); } };
  for (let i = 0; i <= n; i++) s.block(i * w - 0.65, foot, i * w + 0.65, lip + 0.4, -2.6, 0.9, WHITE);
  for (let i = 0; i < n; i++) {
    const a = i * w + 0.65, b = (i + 1) * w - 0.65, m = (a + b) / 2, gate = gates && Math.abs(i - (n - 1) / 2) % 3 < 0.01 && Math.abs(i - (n - 1) / 2) < 3.5;
    if (gate) { // a door under three rows of glass, a square panel in relief above, held by leaning sides
      s.block(a, low + 0.45, b, lip, -1.6, -0.6, SHADE); s.block(m - 2.1, 11.4, m + 2.1, 15.6, -0.6, -0.1, WHITE); for (const r of [1.6, 1.1, 0.6]) c.plain.quad(s.at(m - r, 13.5, -0.06 + (1.6 - r) * 0.1), s.at(m, 13.5 + r, -0.06 + (1.6 - r) * 0.1), s.at(m + r, 13.5, -0.06 + (1.6 - r) * 0.1), s.at(m, 13.5 - r, -0.06 + (1.6 - r) * 0.1), N, r === 1.1 ? SHADE : WHITE);
      for (const y of [8.9, 9.7, 10.5]) s.face(a + 0.9, y, b - 0.9, y + 0.6, -0.55, DEEP); s.block(m - 2.3, foot, m + 2.3, foot + 3.4, -2.5, -1.4, SHADE); s.face(m - 1.9, foot, m + 1.9, foot + 3, -1.35, GLAZE, c.glass()); for (const u of [-1.9, 0, 1.85]) s.face(m + u, foot, m + u + 0.08, foot + 3, -1.32, WHITE); continue;
    }
    lattice(a + 0.25, m - 0.35); lattice(m + 0.35, b - 0.25);
    for (const k of [1, 2, 3]) { const u = i * w + (k * w) / 4; s.block(u - 0.2, foot, u + 0.2, lip, -1.5, -0.75, WHITE); s.block(u - 0.42, 10.3, u + 0.42, 14.2, -1.6, -0.3, WHITE); s.block(u - 0.3, 9.6, u + 0.3, 10.3, -1.5, -0.4, SHADE); s.block(u - 0.3, 14.2, u + 0.3, 15, -1.5, -0.4, SHADE); }
  }
  c.plain.quad(s.at(-out, lip, out), s.at(-out, lip, -2.6), s.at(s.l + out, lip, -2.6), s.at(s.l + out, lip, out), [0, -1, 0], SHADE);
  const k = Math.round((s.l + 2 * out) / 3.15), q = (s.l + 2 * out) / k, r = q * 0.5, E = s.at(1, 0, 0).map((v, i) => v - s.at(0, 0, 0)[i]);
  for (let i = 0; i < k; i++) { const u = -out + (i + 0.5) * q; for (let j = 0; j < 5; j++) { const [g, h] = [j, j + 1].map((v) => (v / 5 - 0.5) * Math.PI), P = (t: number, y: number, z = 1) => s.at(u + Math.sin(t) * r * z, y, out + Math.cos(t) * 1.35 * z), t = (g + h) / 2, nn = N.map((v, x) => v * Math.cos(t) + E[x] * Math.sin(t)), tone = WHITE.map((v) => v * (0.86 + 0.14 * Math.cos(t))); c.plain.quad(P(g, lip), P(g, top), P(h, top), P(h, lip), nn, tone); c.plain.quad(P(g, lip - 1.5, 0.35), P(g, lip), P(h, lip), P(h, lip - 1.5, 0.35), [nn[0] * 0.7, -0.7, nn[2] * 0.7], SHADE); } }
  s.block(-out, top - 0.5, s.l + out, top - 0.1, -6, out + 0.1, SHADE);
}
function palace(ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], S = Array.from({ length: n }, (_, i) => c.side(P(i), P(i + 1)));
  if (n > 8) { // the terrace of red granite with wide steps towards the square
    for (const s of S) { s.face(0, 0, s.l, 3, 0, GRANITE); s.block(0, 2.75, s.l, 3.05, -0.6, 0.12, STEP); } capRing(c.plain, [ring], 3.02, lin(0xb5aaa0));
    const s = S.reduce((a, b) => (b.l > a.l ? b : a)), k = 14; for (let i = 0; i < k; i++) s.block(16, 0, s.l - 16, 3 * (1 - i / k), i * 0.62, (i + 1) * 0.62, i % 2 ? STEP : STEP.map((v) => v * 0.9)); for (const u of [s.l * 0.32, s.l * 0.68]) { s.block(u - 7, 0, u + 7, 3.4, 0, 5, GRANITE); s.block(u - 7.4, 0, u + 7.4, 1.4, 5, 9.6, GRANITE); } return;
  }
  if (S[0].l < 80) { for (const s of S) { s.block(0, 17.5, s.l, 30, -0.5, 0, WHITE); for (let u = 0; u <= s.l; u += s.l / 20) s.block(u - 0.12, 20, u + 0.12, 30, 0, 0.3, SHADE); s.block(0, 29.6, s.l, 30.1, -0.6, 0.35, SHADE); } capRing(c.plain, [ring], 29.9, lin(0xa9a8a2)); return; }
  for (const s of S) palaceSide(c, s, outward(s)[2] < -0.5); capRing(c.plain, [ring], 20.9, lin(0xb0afa8));
}

/** The corners of an outline made round. */
function rounded(ring: number[], r: number, k = 6) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * ((i + n) % n)] / 10, ring[2 * ((i + n) % n) + 1] / 10], out: { x: number; z: number; nx: number; nz: number }[] = [];
  for (let i = 0; i < n; i++) { const [a, b, d] = [P(i - 1), P(i), P(i + 1)], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]), n0 = [u[1] / lu, -u[0] / lu], n1 = [v[1] / lv, -v[0] / lv], cx = b[0] - ((n0[0] + n1[0]) * r), cz = b[1] - ((n0[1] + n1[1]) * r); for (let j = 0; j <= k; j++) { const t = j / k, x = n0[0] * Math.cos(t * Math.PI / 2) + n1[0] * Math.sin(t * Math.PI / 2), z = n0[1] * Math.cos(t * Math.PI / 2) + n1[1] * Math.sin(t * Math.PI / 2), l = Math.hypot(x, z); out.push({ x: cx + (x / l) * r, z: cz + (z / l) * r, nx: x / l, nz: z / l }); } }
  // Long sides are cut into short pieces so that the bands can swell on them.
  return out.flatMap((p, i) => { const q = out[(i + 1) % out.length], l = Math.hypot(q.x - p.x, q.z - p.z), m = Math.max(1, Math.round(l / 5)); return Array.from({ length: m }, (_, j) => { const t = j / m; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: p.nx + (q.nx - p.nx) * t, nz: p.nz + (q.nz - p.nz) * t }; }); });
}
function tower(ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], blue = [lin(0x44606c), lin(0x557480), lin(0x3b545f)];
  if (n > 8) { // shops behind a net of crossing white arches
    for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)); glazed(c, s, 0, s.l, 0.3, 11, [lin(0x2f3b42), lin(0x3b4a52)], { step: 2.2, floor: 3.6, d: -0.1 }); for (const y of [0, 3.9, 7.5]) s.block(0, y, s.l, y + 0.5, -0.1, 0.15, WHITE); s.block(0, 10.8, s.l, 11.6, -1.5, 0.3, WHITE);
      if (s.l < 20) continue; const k = Math.round(s.l / 5.6), w = s.l / k, H = 17; for (let a = -1; a < k; a++) { const at = (t: number, far = 0) => { const v = Math.abs(t * 2 - 1), x = Math.min(1, Math.max(-1, t * 2 - 1)); return s.at((a + 1 + x) * w, H * Math.pow(1 - v, 0.55), 1.9 + far - (1 - v) * 0.7); };
        for (let j = 0; j < 14; j++) { const g = j / 14, h = (j + 1) / 14, p = at(g), q = at(h), dx = q.map((v, x) => v - p[x]), L = Math.hypot(...dx), e = s.at(1, 0, 0).map((v, x) => v - s.at(0, 0, 0)[x]), run = dx[0] * e[0] + dx[2] * e[2], up = [-(dx[1] / L) * e[0] * 0.62, (run / L) * 0.62, -(dx[1] / L) * e[2] * 0.62], N = s.at(0, 0, 1).map((v, x) => v - s.at(0, 0, 0)[x]), A = (o: number[], sg: number, d: number) => o.map((v, x) => v + up[x] * sg + N[x] * d); c.plain.quad(A(p, -1, 0), A(p, 1, 0), A(q, 1, 0), A(q, -1, 0), N, WHITE); for (const sg of [1, -1]) c.plain.quad(A(p, sg, 0), A(p, sg, -0.7), A(q, sg, -0.7), A(q, sg, 0), up.map((v) => v * 2 * sg), SHADE); } } }
    capRing(c.plain, [ring], 11.2, lin(0x9a9a96)); return;
  }
  const line = rounded(ring, 5), m = line.length, H = 100, F = 3.42, floors = Math.floor((H - 11) / F), at = (p: (typeof line)[0], y: number, d: number) => [p.x + p.nx * d, y, p.z + p.nz * d];
  for (let f = 0; f < floors; f++) { const y = 11 + f * F; for (let i = 0; i < m; i++) {
    const p = line[i], q = line[(i + 1) % m], nn = [p.nx + q.nx, 0, p.nz + q.nz], swell = (j: number) => 0.7 + 1.1 * Math.max(0, Math.sin((j % m) / m * Math.PI * 4 + Math.sin(f * 0.42) * 1.6)), a = swell(i), b = swell(i + 1); c.tint.quad(at(p, y, 0), at(p, y + F, 0), at(q, y + F, 0), at(q, y, 0), nn, blue[(i * 3 + f) % 3]);
    c.plain.quad(at(p, y - 0.55, a), at(p, y + 0.65, a), at(q, y + 0.65, b), at(q, y - 0.55, b), nn, lin(0xeceae6)); c.plain.quad(at(p, y + 0.65, a), at(p, y + 0.65, 0), at(q, y + 0.65, 0), at(q, y + 0.65, b), [0, 1, 0], SHADE); c.plain.quad(at(p, y - 0.55, a), at(p, y - 0.55, 0), at(q, y - 0.55, 0), at(q, y - 0.55, b), [0, -1, 0], SHADE);
  } }
  const crown = line.flatMap((p) => [p.x * 10, p.z * 10]); for (let i = 0; i < m; i++) { const p = line[i], q = line[(i + 1) % m]; c.plain.quad(at(p, 11 + floors * F - 0.5, 0.7), at(p, H + 1.5, 0.7), at(q, H + 1.5, 0.7), at(q, 11 + floors * F - 0.5, 0.7), [p.nx, 0, p.nz], WHITE); } capRing(c.plain, [crown], H, lin(0x8d8d88));
}

/** Flats of the eighties: thin ribs from the ground to the roof, every window under a pointed hood. */
function gems(ring: number[], c: Carving, H: number, from: number, brown: (l: number) => boolean) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], cream = lin(0xdcd3bd), dim = lin(0xc3b99f), brick = lin(0xa4653f), F = (H - from - 1.6) / Math.round((H - from - 1.6) / 3.05), floors = Math.round((H - from - 1.6) / F);
  for (let i = 0; i < n; i++) {
    const s = c.side(P(i), P(i + 1)), dark = brown(s.l), N = s.at(0, 0, 1).map((v, x) => v - s.at(0, 0, 0)[x]); s.face(0, 0, s.l, H, 0, dark ? brick : cream);
    if (dark) { for (let u = 0.2; u < s.l; u += 1.5) s.block(u, H - 2.6, Math.min(s.l, u + 0.9), H + 0.9, -0.3, 0.45, brick); for (let u = 0; u < s.l; u += 1.4) s.block(u, 7, u + 0.3, H - 2.6, 0, 0.2, brick.map((v) => v * 0.85)); if (s.l > 3) for (let f = 0; f < floors; f++) s.face(s.l / 2 - 0.5, from + f * F + 0.9, s.l / 2 + 0.5, from + f * F + 2.3, 0.05, GLAZE, c.glass()); continue; }
    if (from) { glazed(c, s, 0.3, s.l - 0.3, 0.5, from - 1.2, [DEEP, lin(0x4a585f)], { step: 3, floor: 3, d: 0.05 }); s.block(0, from - 1.2, s.l, from - 0.4, 0, 0.5, dim); }
    const k = Math.max(1, Math.round(s.l / 3.3)), w = s.l / k; for (let b = 0; b <= k; b++) s.block(b * w - 0.14, from, b * w + 0.14, H + 0.3, 0, 0.35, dim); s.block(0, H - 0.7, s.l, H + 0.2, -0.3, 0.3, dim); if (s.l < 2.4) continue;
    for (let f = 0; f < floors; f++) for (let b = 0; b < k; b++) {
      const u = (b + 0.5) * w, y = from + f * F + 0.95, hex = (r: number, y0: number, y1: number, d: number, soup: typeof c.plain, col: number[]) => { soup.quad(s.at(u - r, y0, d), s.at(u - r, y1 - 0.5, d), s.at(u + r, y1 - 0.5, d), s.at(u + r, y0, d), N, col); soup.quad(s.at(u - r, y1 - 0.5, d), s.at(u - r * 0.45, y1, d), s.at(u + r * 0.45, y1, d), s.at(u + r, y1 - 0.5, d), N, col); };
      hex(1.12, y - 0.12, y + 1.78, 0.2, c.plain, lin(0xeee8d8)); hex(0.88, y, y + 1.6, 0.23, c.glass(), GLAZE); s.face(u - 0.04, y, u + 0.04, y + 1.6, 0.25, WHITE); s.block(u - 1.2, y - 0.3, u + 1.2, y - 0.12, 0, 0.5, dim); if ((b * 7 + f * 3 + i) % 5 === 0) s.block(u - 1.2, y - 0.95, u - 0.5, y - 0.4, 0.05, 0.4, lin(0xe6e5e0));
    }
  }
  capRing(c.plain, [ring], H - 0.3, lin(0x8b8881));
}

function square(c: Carving) {
  // The red axis from the metro to the palace and the round floor under the mast; two flower beds like four-leaved clovers.
  const red = lin(0xa9786c), rose = lin(0xc39a8d), kerb = lin(0xcfc8bb), flat = (p: number[][], y: number, col: number[]) => c.plain.quad([p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], [p[2][0], y, p[2][1]], [p[3][0], y, p[3][1]], [0, 1, 0], col);
  const [A, B, D, E] = [[-3197.3, -11.8], [-3181.3, -11.8], [-3187.7, 162.7], [-3209.1, 162]], on = (u: number, v: number) => [0, 1].map((k) => (A[k] + (B[k] - A[k]) * u) * (1 - v) + (E[k] + (D[k] - E[k]) * u) * v);
  for (let i = 0; i < 40; i++) flat([on(0, i / 40), on(1, i / 40), on(1, (i + 1) / 40), on(0, (i + 1) / 40)], 0.1, i % 4 ? rose : red);
  spun(c, -3196.1, 119.5, [[26, 0], [26, 0.12], [20.5, 0.12]], red, 40); spun(c, -3196.1, 119.5, [[20.5, 0.12], [18.8, 0.13], [18.8, 0.13]], lin(0x6f4a44), 40); spun(c, -3196.1, 119.5, [[18.8, 0.13], [7, 0.14]], rose, 40);
  for (const [x, z] of [[-3207.2, 8.8], [-3166.8, 10.3]]) for (const [dx, dz] of [[-4.6, -4.6], [4.6, -4.6], [4.6, 4.6], [-4.6, 4.6], [0, 0]]) { spun(c, x + dx, z + dz, [[4.4, 0], [4.4, 0.5], [3.9, 0.5]], kerb, 16); spun(c, x + dx, z + dz, [[3.9, 0.45], [2.6, 0.62]], lin(0xa33a3f), 16); spun(c, x + dx, z + dz, [[2.6, 0.62], [0.05, 0.7]], lin(0xd9b13c), 16); }
  for (const [x, z] of [[-3244.1, 147.5], [-3275.8, 59.9], [-3228.9, 25.6], [-3145.1, 37], [-3101.3, 78.1], [-3150.8, 155.1]]) { spun(c, x, z, [[0.28, 0], [0.12, 17.4], [1.7, 17.5], [1.7, 17.65], [0.05, 17.7]], lin(0xc9cccd), 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; spun(c, x + Math.cos(a) * 1.7, z + Math.sin(a) * 1.7, [[0.05, 17.4], [0.34, 17.45], [0.34, 17.8], [0.05, 17.85]], lin(0x55595b), 6); } }
  // The mast with the flag, the bronze family on its granite, lamps with four globes.
  const X = -3196.4, Z = 119.5, steel = lin(0xd8dadb); spun(c, X, Z, [[7.5, 0], [7.5, 0.45], [5, 0.45], [5, 0.9], [1.6, 0.9], [1.6, 1.4], [0.55, 1.4], [0.42, 30], [0.2, 62], [0.05, 62.3]], steel, 14);
  for (const [y0, y1, col] of [[57.6, 61, 0x1f9ad6], [57.35, 57.6, 0xc8252c], [54, 57.35, 0xffffff], [53.75, 54, 0xc8252c], [50.4, 53.75, 0x1e9a4a]]) for (let i = 0; i < 6; i++) { const at = (j: number, y: number) => [X + 0.3 + j * 2.9, y - j * 0.12, Z + Math.sin(j * 1.1) * 0.8]; c.plain.quad(at(i, y0), at(i, y1), at(i + 1, y1), at(i + 1, y0), [0, 0, 1], lin(col)); c.plain.quad(at(i + 1, y0), at(i + 1, y1), at(i, y1), at(i, y0), [0, 0, -1], lin(col)); }
  const mx = -3191.9, mz = 66.7; spun(c, mx, mz, [[6.4, 0], [6.4, 0.3], [5.4, 0.3], [5.4, 0.7], [0.05, 0.75]], GRANITE, 8);
  const body = (x: number, z: number, h: number, wide = 1, sit = false) => { const y = 0.7, line: Spot[] = sit ? [[h * 0.34 * wide, y], [h * 0.36 * wide, y + h * 0.18], [h * 0.2 * wide, y + h * 0.42], [h * 0.2 * wide, y + h * 0.7], [h * 0.07, y + h * 0.78]] : [[h * 0.13 * wide, y], [h * 0.12 * wide, y + h * 0.42], [h * 0.15 * wide, y + h * 0.62], [h * 0.16 * wide, y + h * 0.8], [h * 0.05, y + h * 0.85]]; spun(c, mx + x, mz + z, line, BRONZE, 10); const t = y + h * (sit ? 0.78 : 0.85), r = h * 0.075; spun(c, mx + x, mz + z, [[0.02, t], [r, t + r * 0.7], [r * 1.05, t + r * 1.4], [r * 0.7, t + r * 2.1], [0.02, t + r * 2.4]], BRONZE, 10); };
  body(-1.7, 0, 6); body(1.1, 0.2, 4.8, 1, true); body(1.6, 1.1, 1.6); body(-2.6, 1.4, 2.4); for (const [x, z, h] of [[3, 0.6, 2.2], [3.4, 1.6, 1.8], [2.6, -1.6, 2], [-3.2, -1.2, 1.7], [-0.6, 2.6, 1.6], [0.4, -2.6, 1.9], [-1.4, -2.8, 1.5]]) body(x, z, h, 1.1, h < 1.9);
  const green = lin(0xcfd0c8), globe = lin(0xf3e2a4); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const x = mx + e * 17, z = 8 + i * 22; spun(c, x, z, [[0.3, 0], [0.24, 0.9], [0.1, 1], [0.07, 5.4], [0.02, 5.5]], green, 8); for (const [dx, dz, y] of [[0.75, 0, 4.4], [-0.75, 0, 4.4], [0, 0.75, 4.4], [0, -0.75, 4.4], [0, 0, 5.4]]) spun(c, x + dx, z + dz, [[0.02, y], [0.24, y + 0.16], [0.26, y + 0.32], [0.14, y + 0.52], [0.02, y + 0.56]], globe, 8); }
}

/** Offices: piers of pale stone, blue glass between them. */
function office(ring: number[], c: Carving, H: number, pale: number[], blue: number[][], pier: number, white = false) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10];
  for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)); s.face(0, 0, s.l, H, 0, pale); if (s.l < 8) continue; if (white) { if (outward(s)[0] > 0.5) { for (let f = 0; f < 7; f++) for (let b = 0; b < 4; b++) if ((f + b) % 3) s.face(4 + b * 4.6, 6 + f * 3.6, 5.6 + b * 4.6, 8.6 + f * 3.6, 0.05, blue[(f + b) % 3], c.tint); } else { glazed(c, s, s.l * 0.2, s.l * 0.6, 5, H - 5.5, blue, { step: 1.5, floor: 1.75, d: 0.08 }); glazed(c, s, s.l * 0.72, s.l * 0.82, 5, H - 3.5, blue, { step: 1.3, floor: 1.75, d: 0.08 }); } glazed(c, s, 2, s.l - 2, 0.4, 3.9, [DEEP], { step: 1.8, floor: 3.5, d: 0.06 }); s.block(-0.2, H - 1, s.l + 0.2, H + 0.4, -0.4, 0.35, pale); s.block(3, H + 1.6, s.l - 3, H + 1.8, -1, -0.8, lin(0xc22a2a)); s.block(3, H + 4, s.l - 3, H + 4.2, -1, -0.8, lin(0xc22a2a)); continue; } const k = 3, w = (s.l - pier) / k; for (let b = 0; b < k; b++) { const mid = b === 1; glazed(c, s, pier + b * w + (mid ? 0 : 1.2), (b + 1) * w - (mid ? 0 : 1.2), 4.5, H - 3.4, blue, { step: 1.5, floor: 1.75, d: mid ? -0.5 : 0.08 }); } glazed(c, s, pier, s.l - pier, 0.4, 3.9, [DEEP], { step: 1.8, floor: 3.5, d: 0.06 }); s.block(0, 3.9, s.l, 4.4, 0, 0.6, pale); s.block(-0.2, H - 1, s.l + 0.2, H + 0.4, -0.4, 0.35, pale); for (let y = 4.4; y < H - 3; y += 3.5) s.block(0, y, pier, y + 0.12, 0, 0.05, pale.map((v) => v * 0.7)); }
  capRing(c.plain, [ring], H, lin(0x8b8b86));
}

/** A dark house of four floors with a gallery along each of them. */
function galleries(ring: number[], c: Carving) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], dark = lin(0x3a3b3d), pale = lin(0x55575a);
  for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)), k = Math.round(s.l / 4.6), w = s.l / k; glazed(c, s, 0, s.l, 0.3, 13.4, [DEEP, lin(0x2c363c)], { step: w / 3, floor: 3.4, d: -1.2 }); for (let f = 1; f <= 4; f++) { s.block(-0.3, f * 3.5 - 0.35, s.l + 0.3, f * 3.5, -1.3, 0.5, dark); if (f < 4) s.block(0, f * 3.5, s.l, f * 3.5 + 0.95, 0.3, 0.42, pale); } for (let b = 0; b <= k; b++) s.block(b * w - 0.3, 0, b * w + 0.3, 14.3, -1.2, 0.5, dark); }
  capRing(c.plain, [ring], 14.1, pale);
}
/** A row of shops under the flats: glass below, a broad coloured board above. */
function market(ring: number[], c: Carving, board: number[]) {
  const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10];
  for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)); glazed(c, s, 0.2, s.l - 0.2, 0.6, 3.7, [DEEP, lin(0x4a585f)], { step: 2.4, floor: 3.1, d: -0.1 }); s.block(0, 0, s.l, 0.6, -0.3, 0.05, SHADE); s.block(0, 3.7, s.l, 5.9, -0.5, 0.35, board); for (let u = 0; u < s.l; u += 7.2) s.block(u, 0, u + 0.4, 3.7, -0.3, 0.12, board); }
  capRing(c.plain, [ring], 5.8, lin(0x97958e));
}

export function carveDruzhba(kind: OnDruzhba, ring: number[], c: Carving) {
  if (kind === 'friendship') for (const r of [ring, HALL, STAGE]) palace(r, c); else if (kind === 'waves') { tower(ring, c); tower(TOWER, c); }
  else if (kind.startsWith('drum')) { const { x, z } = DRUZHBA[kind]; spun(c, x, z, [[4.6, 20.9], [4.6, 22.6], [3.3, 23.6], [0.05, 23.8]], SHADE, 8); }
  else if (kind === 'clinicRow') { const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], tile = lin(0xb9ab98), joint = lin(0x9b8e7c); for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)); s.face(0, 0, s.l, 4, 0, tile); s.block(0, 0, s.l, 0.55, 0, 0.08, DEEP); s.block(0, 3.6, s.l, 5.4, -0.4, 0.3, lin(0xb0a07c)); for (let y = 1.4; y < 3.6; y += 0.85) s.face(0, y, s.l, y + 0.03, 0.02, joint); for (let u = 3; u < s.l - 1; u += 5.2) { s.face(u - 0.65, 0.9, u + 0.65, 3.4, 0.04, lin(0x6b4a2c)); s.face(u - 0.45, 1.1, u + 0.45, 3.2, 0.07, GLAZE, c.glass()); } } capRing(c.plain, [ring], 5.3, lin(0x97958e)); }
  else if (kind === 'galleryHouse') galleries(ring, c); else if (kind.endsWith('Market')) market(ring, c, lin(kind === 'redMarket' ? 0xc8202a : kind === 'pharmacyMarket' || kind === 'tradeMarket' ? 0xe4e2dc : kind === 'eastMarket' ? 0x3a4248 : 0xd98a2b)); else if (kind === 'friendSquare') square(c);
  else if (kind === 'gemWest') gems(ring, c, 33.5, 0, (l) => l < 6 && l > 2); else if (kind === 'gemTower') gems(ring, c, 40, 4.5, () => false); else if (kind === 'gemNorth') gems(ring, c, 31.5, 4.5, () => false); else if (kind.startsWith('gem') && kind !== 'gemShops') gems(ring, c, 31.5, 7.4, () => false);
  else if (kind === 'whiteOffice') office(ring, c, 33.5, lin(0xe9ebec), [lin(0x2f62a8), lin(0x3b72b8), lin(0x27568f)], 3.2, true); else if (kind === 'creamOffice') office(ring, c, 33.5, lin(0xd8c9a6), [lin(0x3d6a8a), lin(0x4a7a99)], 2.4);
  else { const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10]; for (let i = 0; i < n; i++) { const s = c.side(P(i), P(i + 1)); s.face(0, 0, s.l, 7, 0, WHITE); if (s.l > 3) glazed(c, s, 0.4, s.l - 0.4, 0.5, 5.4, [DEEP, lin(0x4a585f)], { step: 2.6, floor: 2.5, d: 0.05 }); s.block(0, 5.6, s.l, 6.9, 0, 0.9, SHADE); } capRing(c.plain, [ring], 7, lin(0x97958e)); }
}
