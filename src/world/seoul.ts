import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { GLAZE, outward, spun } from './hastimom';
import { glazed } from './navoi-street';

/** Seoul Mun, the street of cafés on both banks of the canal, and the shopping centre Next beside it. On the map every pavilion is a pile: the gallery of two floors (7 m), the pavilion on it (14 m) and its core (17 m). */
const GALLERY = [[-2875.5, 1335.5, 7.1], [-2841.3, 1399.7, 7], [-2817.6, 1393.6, 7.1], [-2772.1, 1363.9, 7.1], [-2721, 1331.4, 7.1], [-2670.5, 1299.3, 7.1], [-2625.1, 1270.5, 7.1], [-2931.3, 1469.5, 7]];
const UPPER = [[-2645.1, 1283.2], [-2686.9, 1210.3], [-2695.4, 1315.1], [-2738.7, 1241.6], [-2746.2, 1347.4], [-2789.4, 1273.9], [-2797.5, 1379.9], [-2840.4, 1305.5], [-2881.3, 1431.2], [-2924.4, 1360.1], [-2923.3, 1458.3], [-2974.6, 1392.9], [-2987.6, 1500.3], [-3020.7, 1521.6], [-3055.4, 1447.8]];
const CORE = [[-2644.5, 1281.7], [-2685.7, 1209.2], [-2694.6, 1314], [-2738.1, 1240.3], [-2745.6, 1346.2], [-2789, 1272.8], [-2796.5, 1378.8], [-2840, 1304.6], [-2881.4, 1430.8], [-2924.4, 1359.1], [-2923.2, 1457.2], [-2974.2, 1390.8], [-2987.5, 1499.7], [-3020.4, 1520.8], [-3055.2, 1448]];
type Site = { x: number; z: number; whole: boolean; h?: number; open?: true };
const pile = (name: string, of: number[][], h?: number) => Object.fromEntries(of.map(([x, z, own], i) => [`${name}${i}`, { x, z, h: h ?? own, whole: true }]));
export const SEOUL: Record<string, Site> = {
  ...pile('munGallery', GALLERY), ...pile('munUpper', UPPER, 13.6), ...pile('munCore', CORE, 16.8), munSails: { x: -2846, z: 1400, whole: false, open: true },
  clockTower: { x: -2600, z: 1247, h: 30.2, whole: true }, clockTowerNorth: { x: -2544.5, z: 1160.3, h: 3.8, whole: true }, blueOffice: { x: -2718, z: 1197.2, h: 40, whole: true },
  nextMall: { x: -2523.8, z: 1499.8, h: 20.5, whole: true }, iceHall: { x: -2704.8, z: 1630.4, h: 14, whole: true }, whiteDecks: { x: -2683, z: 1435.8, h: 14, whole: true }, oldPalace: { x: -2582.3, z: 1341.3, h: 10.8, whole: true },
  mauveFlats: { x: -2796.6, z: 1420, h: 23.8, whole: true }, mauveFlatsTall: { x: -2886.6, z: 1475.5, h: 33.5, whole: true }, creamHotel: { x: -2639.6, z: 1319.3, h: 20.5, whole: true },
};

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const DARK = lin(0x4c4e52), DEEP = lin(0x2e3438), RAIL = lin(0x2f3134), LIGHT = lin(0xd9d6cd), WHITE = lin(0xe9e8e3), TAN = lin(0xc9a87c), MAUVE = lin(0x9b8078), SMOKE = [lin(0x2c363c), lin(0x37434a), lin(0x465056)];
const BOARDS = [0xb52b35, 0x1f7f86, 0x2c2c2e, 0xd6922e, 0x5a2f6b, 0xe6e2d8, 0x2f5c9a, 0x3f7a45].map(lin);
const walls = (ring: number[], c: Carving) => { const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10]; return Array.from({ length: n }, (_, i) => c.side(P(i), P(i + 1))).filter((s) => s.l > 0.05); };
/** A railing of thin bars under a handrail. */
function rail(s: Side, u0: number, u1: number, y: number, d: number, col = RAIL) { s.block(u0, y + 0.98, u1, y + 1.05, d - 0.03, d + 0.03, col); s.block(u0, y + 0.08, u1, y + 0.12, d - 0.02, d + 0.02, col); const n = Math.max(1, Math.round((u1 - u0) / 0.55)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; s.face(u - 0.02, y, u + 0.02, y + 1, d, col); } }

/** Two floors of shops: dark piers, glass between them, a board of its own over every shop, and a balcony along the upper floor. */
function shops(c: Carving, s: Side, seed: number) {
  glazed(c, s, 0, s.l, 0.2, 7, SMOKE, { step: 1.7, floor: 3.4, d: -0.6 }); const n = Math.max(1, Math.round(s.l / 5.4)), w = s.l / n; for (let i = 0; i <= n; i++) s.block(i * w - 0.35, 0, i * w + 0.35, 7.1, -0.7, 0.1, DARK);
  for (let i = 0; i < n; i++) { const k = (i * 5 + seed * 3) % BOARDS.length; if (w > 2) { s.block(i * w + 0.45, 2.55, (i + 1) * w - 0.45, 3.15, -0.5, 0.05, BOARDS[k]); if ((i + seed) % 3) s.block(i * w + 0.45, 6.05, (i + 1) * w - 0.45, 6.55, -0.5, 0, BOARDS[(k + 3) % BOARDS.length]); } }
  s.block(-0.2, 3.3, s.l + 0.2, 3.65, -0.6, 1.3, DARK); s.block(-0.2, 6.75, s.l + 0.2, 7.15, -0.7, 0.9, DARK); if (s.l > 3) { rail(s, 0, s.l, 3.65, 1.2); rail(s, 0, s.l, 7.15, 0.8); }
}
/** Two more floors with terraces under a wide flat roof that ends in a grille. */
function pavilion(ring: number[], c: Carving) {
  walls(ring, c).forEach((s, i) => {
    shops(c, s, i); glazed(c, s, 0, s.l, 7.2, 13.1, SMOKE, { step: 1.6, floor: 2.95, d: -1.1 }); const n = Math.max(1, Math.round(s.l / 6.5)), w = s.l / n; for (let k = 0; k <= n; k++) s.block(k * w - 0.28, 7.1, k * w + 0.28, 13.2, -1.2, 0, DARK);
    s.block(s.l * 0.12, 10, s.l * 0.88, 10.75, -1.1, 1.1, LIGHT); if (s.l > 5) rail(s, s.l * 0.12, s.l * 0.88, 10.75, 1); if (s.l > 5) s.block(s.l * 0.3, 11.9, s.l * 0.62, 12.5, -1, -0.6, BOARDS[(i * 3 + 1) % BOARDS.length]);
    s.block(-1.8, 13.1, s.l + 1.8, 13.3, -1.4, 1.8, LIGHT); s.block(-1.8, 13.3, s.l + 1.8, 13.65, -1.4, 1.85, DARK); for (const d of [2.3, 2.75, 3.2]) s.block(-2.2, 13.42, s.l + 2.2, 13.52, d, d + 0.12, DARK); s.block(-3.4, 13.38, s.l + 3.4, 13.56, 3.5, 3.65, DARK); for (let u = -1; u < s.l + 1; u += 2.2) s.block(u, 13.36, u + 0.1, 13.44, 1.8, 3.6, DARK);
  }); capRing(c.plain, [ring], 13.62, lin(0x6a6b6c));
}
function sails(c: Carving) { // white cloth stretched between hoops over the stairs to the water
  for (const [x, z, t] of [[-2878, 1340, -0.52], [-3019, 1425, -0.52], [-2845.5, 1406, 2.62]]) {
    const e = [Math.cos(t), Math.sin(t)], f = [-e[1], e[0]], at = (u: number, v: number) => [x + e[0] * u * 11 + f[0] * v * 5.5, 5.4 + 3.2 * u * u + 2.4 * (1 - v * v) * (1 - Math.abs(u) * 0.4), z + e[1] * u * 11 + f[1] * v * 5.5], N = 8;
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const u = (i / N) * 2 - 1, U = ((i + 1) / N) * 2 - 1, v = (j / 4) * 2 - 1, V = ((j + 1) / 4) * 2 - 1, k = (a: number) => Math.sqrt(Math.max(0, 1 - a * a * 0.92)), q = [at(u, v * k(u)), at(u, V * k(u)), at(U, V * k(U)), at(U, v * k(U))]; c.plain.quad(q[0], q[1], q[2], q[3], [f[0] * (v + V) * 0.4, 1, f[1] * (v + V) * 0.4], WHITE); c.plain.quad(q[3], q[2], q[1], q[0], [0, -1, 0], lin(0xc9c8c2)); }
    for (const [u, v] of [[-0.7, 0.6], [-0.7, -0.6], [0.7, 0.6], [0.7, -0.6]]) { const p = at(u, v); spun(c, p[0], p[2], [[0.16, 0], [0.12, p[1]]], WHITE, 6); }
    for (let h = 0; h < 3; h++) for (let i = 0; i < 20; i++) { const P = (k: number) => { const a = (k / 20) * Math.PI * 2, u = Math.cos(a) * 1.08, v = Math.sin(a) * 1.12, p = at(u, v); return [p[0], 7 + h * 0.9 + Math.sin(a * 2 + h * 1.3) * 1.5, p[2]]; }, [p, q] = [P(i), P(i + 1)], up = 0.12; c.plain.quad(p, [p[0], p[1] + up, p[2]], [q[0], q[1] + up, q[2]], q, [q[2] - p[2], 0, p[0] - q[0]], WHITE); c.plain.quad(q, [q[0], q[1] + up, q[2]], [p[0], p[1] + up, p[2]], p, [p[2] - q[2], 0, q[0] - p[0]], WHITE); }
  }
}
function clock(c: Carving, x: number, z: number, k: number) { // a round tower hung with signs, with a deck and two balls on top
  const H = 27 * k, r = 4.2 * k, body = lin(0xaca79c); spun(c, x, z, [[r + 3.4, 4.6], [r + 3.4, 5.2], [r, 5.3]], DARK, 20); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; spun(c, x + Math.cos(a) * (r + 3), z + Math.sin(a) * (r + 3), [[0.12, 0], [0.12, 4.6]], DARK, 5); }
  spun(c, x, z, [[r, 0], [r, H - 1], [r + 0.5, H - 0.8], [r + 0.5, H - 0.2], [r * 0.7, H - 0.2], [r * 0.7, H + 0.6]], body, 24); for (let y = 6; y < H - 2; y += 3.4 * k) spun(c, x, z, [[r + 0.02, y], [r + 0.12, y + 0.12], [r + 0.02, y + 0.24]], lin(0x7f7b73), 24); spun(c, x, z, [[r + 0.45, H + 0.7], [r + 0.5, H + 0.75], [r + 0.45, H + 0.8]], RAIL, 24);
  for (let i = 0; i < 36; i++) { const a = i * 2.4, y = 7 + ((i * 7) % 36) / 36 * (H - 11), col = BOARDS[i % 8], t = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)], R = r + 0.3, q = (0.75 + (i % 3) * 0.25) * k, at = (u: number, v: number, d = 0) => [x + n[0] * (R + d) + t[0] * u, y + v, z + n[1] * (R + d) + t[1] * u]; if (i % 3) for (let j = 0; j < 8; j++) { const [g, h] = [j, j + 1].map((w) => (w / 8) * Math.PI * 2); c.plain.quad(at(0, 0), at(Math.cos(g) * q, Math.sin(g) * q), at(Math.cos(h) * q, Math.sin(h) * q), at(0, 0), [n[0], 0, n[1]], col); } else { c.plain.quad(at(-q, -q), at(-q, q), at(q, q), at(q, -q), [n[0], 0, n[1]], col); c.plain.quad(at(-q * 0.6, -q * 0.2, 0.03), at(-q * 0.6, q * 0.2, 0.03), at(q * 0.6, q * 0.2, 0.03), at(q * 0.6, -q * 0.2, 0.03), [n[0], 0, n[1]], WHITE); } }
  const ball = (y: number, R: number, col: number[]) => spun(c, x, z, Array.from({ length: 9 }, (_, i): [number, number] => { const a = (i / 8 - 0.5) * Math.PI; return [Math.max(0.02, Math.cos(a) * R), y + R + Math.sin(a) * R]; }), col, 16); ball(H + 0.3, 2.3 * k, lin(0x5b4740)); ball(H + 0.3 + 4 * k, 1.9 * k, lin(0x4a4f55));
}

/** The front of Next: white tiles, slate glass in slanting shapes. */
function slants(c: Carving, s: Side, u0: number, u1: number, H: number, turn: boolean) {
  const slate = lin(0x3b4550), L = u1 - u0, at = (t: number, y: number, d: number) => s.at(turn ? u1 - t * L : u0 + t * L, y, d), N = s.at(0, 0, 1).map((v, i) => v - s.at(0, 0, 0)[i]), shape = (p: number[][], d: number, col: number[]) => { const q = p.map(([t, y]) => at(t, y, d)); if (turn) q.reverse(); c.plain.quad(q[0], q[1], q[2], q[3], N, col); };
  s.face(u0, 0, u1, H, 0, WHITE); for (let y = 5; y < H; y += 1.5) s.face(u0, y, u1, y + 0.03, 0.02, lin(0xc4c4bf)); glazed(c, s, u0, u1, 0.4, 4.2, SMOKE, { step: 2, floor: 3.8, d: 0.04 }); s.block(u0, 4.2, u1, 5, 0, 1.4, LIGHT);
  const p = 9 / L, g = 1.6 / L; // a slanting white band leans across the dark field, and three dark stripes run out of it
  shape([[0.03, 5.2], [0.03, H - 1.4], [0.27, H - 1.4], [0.27, 5.2]], 0.05, slate); shape([[0.05, 5.2], [0.05 + p, H - 1.4], [0.05 + p + g * 1.6, H - 1.4], [0.05 + g * 1.6, 5.2]], 0.09, WHITE);
  for (const [y0, y1] of [[H - 4.6, H - 2.6], [H - 8.4, H - 6.4]]) { const a = 0.33 + (p * (y0 - 5)) / (H - 6), b = 0.33 + (p * (y1 - 5)) / (H - 6); shape([[a, y0], [b, y1], [0.97, y1], [0.97, y0]], 0.05, slate); }
  shape([[0.44, 5.2], [0.44 + 3.5 / L, 9.8], [0.86 - 3.5 / L, 9.8], [0.86, 5.2]], 0.05, slate); shape([[0.3, 5], [0.3 + p, H - 0.6], [0.3 + p + g, H - 0.6], [0.3 + g, 5]], 0.12, DARK);
  s.block(u0, H - 0.8, u1, H + 0.3, -0.4, 0.25, TAN);
}
/** A wall picture in glazed tiles: a sun over leaves and waves. */
function picture(c: Carving, s: Side, u0: number, u1: number, y0: number, y1: number) {
  const q = 0.75, nx = Math.round((u1 - u0) / q), ny = Math.round((y1 - y0) / q), w = (u1 - u0) / nx, h = (y1 - y0) / ny, C = [0x1f5fa8, 0x2f8f9a, 0xe0b72e, 0x4d8a3c, 0xd9d3b4, 0xc7702a].map(lin); s.block(u0 - 0.3, y0 - 0.3, u1 + 0.3, y1 + 0.3, 0, 0.1, LIGHT);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i + 0.5) / nx - 0.5, y = (j + 0.5) / ny - 0.56, r = Math.hypot(x, y * 1.1), a = Math.atan2(y, x), v = r < 0.13 ? 5 : r < 0.2 ? 2 : Math.sin(a * 7 + r * 16) > 0.35 ? (r < 0.4 ? 3 : 2) : Math.sin(r * 34) > 0.2 ? 0 : (i + j) % 5 ? 1 : 4; s.face(u0 + i * w, y0 + j * h, u0 + (i + 1) * w, y0 + (j + 1) * h, 0.13, C[v]); }
}
function mall(ring: number[], c: Carving) {
  const H = 20.5, sky = [lin(0x2b6fae), lin(0x3a82c0), lin(0x24609a)], tan = lin(0xd6bd8c); for (const s of walls(ring, c)) {
    const [nx, , nz] = outward(s), east = nx > 0.7, west = nx < -0.7, m = s.at(s.l / 2, 0, 0); s.face(0, 0, s.l, H, 0, tan); s.block(0, H - 0.6, s.l, H + 0.4, -0.4, 0.2, tan.map((v) => v * 0.85)); for (let y = 1.5; y < H; y += 1.5) s.face(0, y, s.l, y + 0.03, 0.015, tan.map((v) => v * 0.8));
    if (east && s.l > 100) { slants(c, s, 3, 88, H, false); for (const [a, b] of [[93, 97.5], [104, 110], [118, 124]]) glazed(c, s, a, b, 5.5, H - 1.6, sky, { step: 1.5, floor: 1.9, d: 0.06 }); glazed(c, s, 90, s.l - 1, 0.6, 4.2, SMOKE, { step: 2.2, floor: 3.6, d: 0.08 }); s.block(99, 4.4, 126, 7, 0, 1.6, WHITE); s.block(99, 4.2, 126, 4.4, 0, 1.7, lin(0xc8202a)); c.plain.quad(s.at(112, 5, 1.65), s.at(112, 6.4, 1.65), s.at(114, 5.7, 1.65), s.at(112, 5, 1.65), [nx, 0, nz], lin(0xc8202a)); for (let k = 0; k < 6; k++) s.block(101, 0, 124, 0.7 - k * 0.11, 1.4 + k * 0.4, 1.8 + k * 0.4, SMOKE[2]); }
    else if (east && s.l > 18) { glazed(c, s, 1.5, s.l - 1.5, 4.5, H - 3, sky, { step: 1.8, floor: 2.4, d: 0.06 }); s.block(0, 3.6, s.l, 4.4, 0, 0.5, WHITE); }
    else if (nz > 0.7 && s.l > 9 && s.l < 16) picture(c, s, 0.8, s.l - 0.8, 4.6, H - 2);
    else if (west && s.l > 40) slants(c, s, 0.5, s.l - 0.5, H, true); else if (west && s.l > 15) slants(c, s, 0.5, s.l - 0.5, H, true); else if (west && s.l > 10) { const L = s.l, dark = lin(0x3b4550), N = [nx, 0, nz]; s.face(0.6, 5, L - 0.6, H - 1.6, 0.05, dark); c.plain.quad(s.at(0.8, H - 1.6, 0.09), s.at(3, H - 1.6, 0.09), s.at(L - 0.8, 5, 0.09), s.at(L - 3, 5, 0.09), N, WHITE); }
    else if (nz < -0.7 && s.l > 25) { s.block(4, H, 18, H + 9, -4, -3.4, lin(0x27303c)); for (let k = 5; k < 18; k += 3) s.block(k, H, k + 0.15, H + 8.6, -6, -4, RAIL); }
    if (west && s.l > 40 && m[2] > 1490 && m[2] < 1512) glazed(c, s, s.l * 0.3, s.l * 0.6, 5, H, sky, { step: 1.8, floor: 2.4, d: 0.3 });
  } capRing(c.plain, [ring], H, lin(0x9b9a96));
}
function ice(ring: number[], c: Carving) {
  const H = 8.6; for (const s of walls(ring, c)) { const front = outward(s)[2] < -0.5; s.face(0, 0, s.l, H, 0, WHITE); s.block(-0.3, H - 1.3, s.l + 0.3, H + 0.3, -0.5, front ? 2.4 : 0.3, lin(0xc5c8ca)); if (front) { glazed(c, s, 0.6, s.l - 0.6, 0.3, 4.6, SMOKE, { step: 2.2, floor: 4.2, d: 0.06 }); s.block(0, 4.6, s.l, 5.2, 0, 1.8, WHITE); if (s.l > 80) s.block(s.l * 0.55, H + 0.4, s.l * 0.7, H + 2.6, 1.8, 2, lin(0x1f63b0)); } else for (let u = 0; u < s.l; u += 6) s.block(u, 0, u + 0.3, H - 1.3, 0, 0.12, lin(0xcfd1d2)); } capRing(c.plain, [ring], H, lin(0xeeeeea));
}
function decks(ring: number[], c: Carving) { // a car park of white concrete bands, two white domes on its roof
  for (const s of walls(ring, c)) { s.face(0, 0, s.l, 14, -1.6, DEEP); for (let f = 0; f < 4; f++) s.block(0, f ? f * 3.5 - 0.6 : 0, s.l, f * 3.5 + 1.15, -1.7, 0, WHITE); s.block(0, 13.4, s.l, 15, -1.7, 0, WHITE); if (s.l > 8) for (let u = 3; u < s.l; u += 7.5) s.block(u, 0, u + 0.5, 14, -1.6, -0.15, LIGHT); }
  capRing(c.plain, [ring], 14, lin(0xb9b8b3)); for (const [x, z] of [[-2682, 1414], [-2668, 1426]]) spun(c, x, z, Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 7) * Math.PI / 2; return [Math.max(0.05, Math.cos(a) * 7.6), 14 + Math.sin(a) * 6.4]; }), WHITE, 24);
}
/** The old house of culture: cream walls, tall columns, windows with round heads. */
function classic(ring: number[], c: Carving, H: number) {
  const cream = lin(0xe3dac4), trim = lin(0xf1ecdf); for (const s of walls(ring, c)) { s.face(0, 0, s.l, H, 0, cream); s.block(0, 0, s.l, 0.9, 0, 0.35, lin(0xa89a88)); s.block(-0.2, H - 1.9, s.l + 0.2, H - 1.3, 0, 0.9, trim); s.block(-0.4, H - 1.3, s.l + 0.4, H - 1, 0, 1.2, trim); s.block(0, H - 1, s.l, H + 0.3, -0.4, 0.1, cream); if (s.l < 5) continue; const n = Math.max(1, Math.round(s.l / 4.4)), w = s.l / n, N = s.at(0, 0, 1).map((v, i) => v - s.at(0, 0, 0)[i]);
    for (let i = 0; i <= n; i++) { const p = s.at(i * w, 0, 0.35); spun(c, p[0], p[2], [[0.62, 0.9], [0.62, 1.3], [0.46, 1.4], [0.4, H - 2.6], [0.62, H - 2.2], [0.62, H - 1.9]], trim, 10); }
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * w, r = w * 0.27, y = H * 0.55; s.block(u - r - 0.25, 1.6, u + r + 0.25, 1.9, 0, 0.25, trim); s.face(u - r, 1.9, u + r, y, 0.05, GLAZE, c.glass()); for (let k = 0; k < 8; k++) { const [g, h] = [k, k + 1].map((v) => (v / 8) * Math.PI), P = (a: number, R: number) => s.at(u - Math.cos(a) * R, y + Math.sin(a) * R, 0.05); c.glass().quad(s.at(u, y, 0.05), P(g, r), P(h, r), s.at(u, y, 0.05), N, GLAZE); const Q = (a: number, R: number) => s.at(u - Math.cos(a) * R, y + Math.sin(a) * R, 0.12); c.plain.quad(Q(g, r), Q(g, r + 0.28), Q(h, r + 0.28), Q(h, r), N, trim); } for (const e of [-0.33, 0.33]) s.face(u + e * r - 0.04, 1.9, u + e * r + 0.04, y, 0.08, trim); if (H > 12) s.face(u - r, y + r + 1.2, u + r, H - 2.8, 0.05, GLAZE, c.glass()); } }
  capRing(c.plain, [ring], H - 0.6, lin(0x9f9a90));
}
/** Flats over two floors of mauve granite with flat arches; bay windows of greenish glass, thin balcony rails, and a tin roof with little gables. */
function mauve(ring: number[], c: Carving, H: number, base: number, wall: number[], roof: number[]) {
  const F = (H - base - 0.4) / Math.round((H - base - 0.4) / 3.1), floors = Math.round((H - base - 0.4) / F), glass = [lin(0x4e6f70), lin(0x5b7c7a), lin(0x3f5d62)];
  for (const s of walls(ring, c)) {
    s.face(0, 0, s.l, H, 0, wall); const n = Math.max(1, Math.round(s.l / 5.2)), w = s.l / n;
    if (base > 1) { s.face(0, 0, s.l, base, 0.3, MAUVE); s.block(0, base - 0.5, s.l, base, 0, 1.1, MAUVE.map((v) => v * 1.12)); if (s.l > 3) rail(s, 0, s.l, base, 1, lin(0xc8c6c0)); for (let i = 0; i < n; i++) { const a = i * w + 0.5, b = (i + 1) * w - 0.5; if (b - a < 1) continue; for (const [y0, y1] of base > 5 ? [[0.3, 3.1], [3.9, 6.4]] : [[0.3, base - 1.2]]) { s.face(a, y0, b, y1 - 0.5, 0.34, GLAZE, c.glass()); s.face(a + (b - a) * 0.14, y1 - 0.5, b - (b - a) * 0.14, y1, 0.34, GLAZE, c.glass()); s.face((a + b) / 2 - 0.05, y0, (a + b) / 2 + 0.05, y1, 0.37, DARK); } if (base > 5) s.block(a, 3.2, b, 3.8, 0.3, 0.7, MAUVE.map((v) => v * 1.1)); } }
    for (let i = 0; i < n && s.l > 2.5; i++) { const a = i * w, bay = (i + Math.round(s.l)) % 2 === 0; if (bay) { s.block(a + 0.6, base + 0.1, a + w - 0.6, H - 0.3, 0, 0.85, wall.map((v) => v * 0.92)); }
      for (let f = 0; f < floors; f++) { const y = base + f * F; if (bay) { for (let k = 0; k < 3; k++) { const u = a + 0.75 + (k * (w - 1.5)) / 3; s.face(u, y + 0.75, u + (w - 1.5) / 3 - 0.08, y + F - 0.35, 0.9, glass[(k + f + i) % 3], c.tint); } } else { s.face(a + w * 0.22, y + 0.5, a + w * 0.78, y + F - 0.55, 0.04, GLAZE, c.glass()); s.face(a + w * 0.5 - 0.04, y + 0.5, a + w * 0.5 + 0.04, y + F - 0.55, 0.07, LIGHT); s.block(a + w * 0.15, y + 0.1, a + w * 0.85, y + 0.22, 0, 0.7, LIGHT); rail(s, a + w * 0.15, a + w * 0.85, y + 0.2, 0.65); if ((i + f) % 3 === 0) s.block(a + 0.1, y + 1.4, a + 0.85, y + 1.95, 0, 0.35, WHITE); } } }
    for (let f = 1; f < floors; f += 2) s.block(0, base + f * F - 0.1, s.l, base + f * F + 0.1, 0, 0.12, LIGHT); s.block(-0.5, H - 0.3, s.l + 0.5, H + 0.1, -0.5, 1.2, LIGHT);
    const slope = (u0: number, u1: number) => c.plain.quad(s.at(u0, H + 0.1, 1.1), s.at(Math.max(u0, 2.4), H + 2.9, -2.4), s.at(Math.min(u1, s.l - 2.4), H + 2.9, -2.4), s.at(u1, H + 0.1, 1.1), s.at(0, 1, 1).map((v, k) => v - s.at(0, 0, 0)[k]), roof); if (s.l > 5) slope(-0.6, s.l + 0.6);
    for (let i = 0; i < n; i += 2) { const u = (i + 0.5) * w; if (s.l < 10) continue; const N = s.at(0, 0, 1).map((v, k) => v - s.at(0, 0, 0)[k]); s.face(u - 1.1, H + 0.4, u + 1.1, H + 1.9, 0.7, wall); s.face(u - 0.7, H + 0.6, u + 0.7, H + 1.8, 0.74, GLAZE, c.glass()); c.plain.quad(s.at(u - 1.4, H + 1.9, 0.72), s.at(u, H + 3, 0.72), s.at(u, H + 3, 0.72), s.at(u + 1.4, H + 1.9, 0.72), N, roof); for (const e of [-1, 1]) c.plain.quad(s.at(u + e * 1.4, H + 1.9, 0.8), s.at(u, H + 3, 0.8), s.at(u, H + 3, -2.4), s.at(u + e * 1.4, H + 1.9, -2.4), s.at(e, 1, 0).map((v, k) => v - s.at(0, 0, 0)[k]), roof); }
  } capRing(c.plain, [ring], H + 0.2, roof);
}
function glassTower(ring: number[], c: Carving) {
  const H = 40, blue = [lin(0x3c6f9c), lin(0x4b82b0), lin(0x5b93bf)], grey = lin(0x55595e); for (const s of walls(ring, c)) { const edge = s.l < 14; s.face(0, 0, s.l, H + 1.5, 0, grey); if (!edge) glazed(c, s, 0.4, s.l - 0.4, 5, H, blue, { step: 1.5, floor: 1.8, d: 0.08 }); else glazed(c, s, s.l * 0.3, s.l * 0.7, 5, H - 2, blue, { step: 1.5, floor: 1.8, d: 0.08 }); glazed(c, s, 0.6, s.l - 0.6, 0.3, 4.4, SMOKE, { step: 2, floor: 4, d: 0.06 }); s.block(0, 4.4, s.l, 5, 0, 0.5, grey); s.block(0, H, s.l, H + 1.6, -0.5, 0.25, grey); } capRing(c.plain, [ring], H + 0.3, grey);
}

export function carveSeoul(kind: string, ring: number[], c: Carving) {
  if (kind.startsWith('munGallery')) { walls(ring, c).forEach((s, i) => shops(c, s, i)); capRing(c.plain, [ring], 7.1, lin(0x8f8a82)); } else if (kind.startsWith('munUpper')) pavilion(ring, c);
  else if (kind.startsWith('munCore')) { for (const s of walls(ring, c)) { s.face(0, 13, s.l, 16.8, 0, DARK); s.block(0, 16.4, s.l, 16.9, -0.4, 0.3, DARK); s.face(s.l * 0.2, 14.4, s.l * 0.8, 15.7, 0.04, DEEP); } capRing(c.plain, [ring], 16.8, lin(0x5e5f61)); }
  else if (kind === 'munSails') sails(c); else if (kind === 'clockTower') clock(c, -2600, 1247, 1); else if (kind === 'clockTowerNorth') clock(c, -2544.5, 1160.3, 1); else if (kind === 'blueOffice') glassTower(ring, c);
  else if (kind === 'nextMall') mall(ring, c); else if (kind === 'iceHall') ice(ring, c); else if (kind === 'whiteDecks') decks(ring, c); else if (kind === 'oldPalace') classic(ring, c, 11.5);
  else if (kind === 'creamHotel') mauve(ring, c, 15.5, 3.6, lin(0xe2cfa6), lin(0x6a3d33)); else mauve(ring, c, kind === 'mauveFlats' ? 22 : 33, 7, kind === 'mauveFlats' ? lin(0xc9b083) : lin(0xb99a78), lin(0x8a4a3c));
}
