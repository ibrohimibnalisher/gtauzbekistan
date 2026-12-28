import * as THREE from 'three';
import { type Carving, type Side, slopes } from './carved';
import { capRing } from './city';
import { outward, type Spot } from './hastimom';
import { glazed, turned } from './navoi-street';

/** Sebzor: the long bent houses of nine floors on both sides of the street, the embassy, the glass office and the new sand-coloured quarter behind them. */
type Site = { x: number; z: number; whole: boolean; h?: number; open?: true };
const LONG = [[-2402.9, -2482.2], [-2453.5, -2112.1], [-2284.2, -2647.8], [-2622.5, -2330.9], [-2710.6, -2175], [-2584.4, -2245.6], [-2623.2, -2195.4], [-2129.8, -2138.2], [-2232.3, -2214.6]];
const SAND = [[-2280.8, -2110.3], [-2298, -2083.9], [-2277.5, -2066], [-2222.8, -2088.3], [-2187, -2139.8], [-2186.2, -2089.9], [-2250.2, -2164.4], [-2270.1, -2144.9], [-2231.2, -2109.9], [-2233.1, -2131.5], [-2209.7, -2035.2], [-2183.6, -2043.8], [-2157.4, -2052.4]];
const many = (name: string, of: number[][], h: number) => Object.fromEntries(of.map(([x, z], i) => [`${name}${i}`, { x, z, h, whole: true }]));
export const SEBZOR: Record<string, Site> = {
  ...many('sebzorLong', LONG, 30.2), ...many('sebzorSand', SAND, 30.2), sebzorSandTall: { x: -2277.5, z: -2196.6, h: 33.5, whole: true }, sebzorSandLow: { x: -2312.9, z: -2030.1, h: 23.8, whole: true }, embassyTj: { x: -2250.6, z: -2377.8, h: 20.5, whole: true }, embassyTjYard: { x: -2262, z: -2404, whole: false, open: true },
  blackGlass: { x: -2522.1, z: -2249.5, h: 14, whole: true }, whitePavilion: { x: -2548.2, z: -2217.5, h: 7, whole: true }, yellowMarket: { x: -2580.4, z: -2180.4, h: 7, whole: true }, paleClinic: { x: -2342.5, z: -2511.7, h: 17.2, whole: true },
};

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const CREAM = lin(0xd8cdb2), OCHRE = lin(0xc9983f), BLUE = lin(0x86b2c4), RIB = 1.06, DARK = lin(0x2a3238), WHITE = lin(0xe4e2dc), PALE = lin(0xd6d3c9), SMOKE = [lin(0x2c363c), lin(0x37434a), lin(0x465056)], IRON = lin(0x222426), GOLD = lin(0xc79a3a);
const BOARDS = [0x2c2c2e, 0xb52b35, 0x1f7f86, 0x3a4a5a, 0xd6922e, 0x2f6b45].map(lin);
const walls = (ring: number[], c: Carving) => { const n = ring.length / 2, P = (i: number) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10]; return Array.from({ length: n }, (_, i) => c.side(P(i), P(i + 1))).filter((s) => s.l > 0.05); };
const mix = (a: number[], k: number) => a.map((v) => Math.min(1, v * k));

/** A panel house: a grid of ribs, in every field a window with cut corners; some stairs ochre or blue, their loggias behind lattices. */
function panels(ring: number[], c: Carving, seed: number) {
  const F = 9, y0 = 3.5, h = 2.95, top = y0 + F * h, ends = [lin(0xb9a745), BLUE, lin(0xc8993f)][seed % 3]; let run = 0;
  for (const s of walls(ring, c)) {
    const L = s.l; if (L < 19) { // the blank end is a picture of tiles in a frame of another colour
      const edge = seed % 3 === 1 ? lin(0x6f9fb3) : lin(0x3f7f86); s.face(0, 0, L, y0, 0, mix(CREAM, 0.8)); s.face(0, y0, L, top + 0.9, 0, ends); for (const u of [0, L * 0.18, L * 0.82 - 0.5, L - 0.5]) s.block(u, y0, u + 0.5, top + 0.9, 0, 0.14, edge); for (let f = 0; f <= F; f++) s.block(0, y0 + f * h - 0.1, L, y0 + f * h + 0.1, 0, 0.12, edge);
      for (let f = 0; f < F; f++) { for (const u of [L * 0.05, L * 0.86]) s.face(u, y0 + f * h + 0.7, u + L * 0.09, y0 + f * h + 2.3, 0.05, f % 2 ? DARK : edge); const m = L / 2, y = y0 + (f + 0.5) * h, tone = f % 2 ? lin(0xc77f62) : lin(0xe0d2a4); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, r = 0.95, q = (t: number, R: number) => s.at(m + Math.cos(t) * R * 1.5, y + Math.sin(t) * R, 0.07); s.fan(q(a, r * 0.4), q(a - 0.3, r), q(a + 0.3, r), q(a, r * 0.4), outward(s), tone); } for (const u of [L * 0.27, L * 0.68]) s.face(u, y - 0.5, u + L * 0.05, y + 0.5, 0.06, tone); }
      s.block(-0.5, top + 0.9, L + 0.5, top + 1.3, -0.4, 0.7, mix(CREAM, 0.9)); run += 3; continue;
    }
    const n = Math.max(1, Math.round(L / 3.3)), w = L / n, street = outward(s); for (let i = 0; i < n; i++) {
      const k = (run + i + seed * 5) % 22, tone = k === 7 || k === 8 || k === 9 || k === 18 ? OCHRE : k === 0 && seed % 2 ? BLUE : CREAM, a = i * w, loggia = k === 4 || k === 8 || k === 13 || k === 18; s.face(a, y0, a + w, top + 0.9, 0, tone); s.block(a - 0.11, y0, a + 0.11, top + 0.6, 0, 0.16, mix(tone, RIB));
      for (let f = 0; f < F; f++) {
        const y = y0 + f * h, wide = loggia ? w * 0.78 : k % 3 === 1 ? 0.95 : 1.5, m = a + w / 2, u = m - wide / 2, v = m + wide / 2, lit = (i * 7 + f * 3 + seed) % 5; s.face(u - 0.32, y + 0.7, v + 0.32, y + 2.45, 0.02, mix(tone, 0.86)); s.face(u, y + 0.95, v, y + 2.25, 0.05, [1, 1, 1], c.glass()); for (const q of loggia ? [u, m, v - 0.09] : [u, v - 0.09]) s.face(q, y + 0.95, q + 0.09, y + 2.25, 0.08, lit ? WHITE : lin(0x7a5a40)); s.face(u, y + 1.75, v, y + 1.82, 0.08, WHITE);
        if (loggia && f % 2 === seed % 2) { for (const t of [0.12, 0.3, 0.48, 0.66]) s.block(a + w * t, y + 0.3, a + w * t + 0.12, y + 0.95, 0, 0.22, mix(tone, 1.1)); s.block(a + 0.25, y + 0.86, a + w - 0.25, y + 0.98, 0, 0.3, mix(tone, 1.1)); } if (lit === 2) s.block(m + wide * 0.1, y + 0.35, m + wide * 0.1 + 0.75, y + 0.85, 0, 0.35, WHITE); if (lit === 4 && !loggia) s.block(u - 0.2, y + 2.35, v + 0.2, y + 2.43, 0, 0.55, lin(0x6d5747));
      }
    }
    for (let f = 0; f <= F; f++) s.block(0, y0 + f * h - 0.09, L, y0 + f * h + 0.09, 0, 0.13, mix(CREAM, RIB)); s.block(-0.6, top + 0.9, L + 0.6, top + 1.3, -0.5, 0.95, mix(CREAM, 0.92));
    // Shops under a tin awning look at the street, flats with porches at the yard.
    if (street[0] * [-1, 1, -1, 1, 1, 1, 1, 1, 1, 1][seed] < 0 || L < 30) { s.face(0, 0, L, y0, 0, mix(CREAM, 0.8)); s.block(0, 0, L, 0.9, 0, 0.1, lin(0x77706a)); for (let i = 0; i < n; i++) if (i % 5 === 2) { s.block(i * w, 0.4, i * w + 1.3, 2.7, 0, 0.12, lin(0x3f4a4a)); s.block(i * w - 0.7, 2.8, i * w + 2, 2.95, 0, 1.5, lin(0x7a4a3c)); } else s.face(i * w + 0.9, 1.5, i * w + 2.2, 2.8, 0.03, [1, 1, 1], c.glass()); }
    else { s.face(0, 0, L, y0, 0, DARK); glazed(c, s, 0.2, L - 0.2, 0.7, 2.7, SMOKE, { step: 1.7, floor: 2, d: 0.08 }); s.block(0, 0, L, 0.7, 0, 0.5, lin(0x6f6a64)); s.block(-0.3, 2.8, L + 0.3, 3.5, 0, 1.6, lin(0xcfae5e)); const k = Math.round(L / 9); for (let i = 0; i < k; i++) { const u = ((i + 0.15) * L) / k; s.block(u, 2.85, u + L / k * 0.7, 3.42, 1.6, 1.66, BOARDS[(i * 5 + seed) % 6]); if (i % 2) for (let q = 0; q < 3; q++) s.block(u, 0, u + 2.4, 0.7 - q * 0.23, 0.5 + q * 0.35, 0.85 + q * 0.35, lin(0x8b8680)); } }
    run += n;
  }
  capRing(c.plain, [ring], top + 0.8, lin(0x8c8a86));
}
/** Eight floors of sand-coloured stone: glazed bays, balconies with iron rails and a great cornice under a red roof. */
function sand(ring: number[], c: Carving) {
  const H = 26, col = lin(0xcdbb93), line = mix(col, 0.86); for (const s of walls(ring, c)) {
    const L = s.l, F = 8, h = H / F; s.face(0, 0, L, H, 0, col); for (let y = 0.65; y < H; y += 0.65) s.face(0, y, L, y + 0.05, 0.015, line); s.block(0, 0, L, 1, 0, 0.15, lin(0x9a8462)); s.block(-1, H - 0.9, L + 1, H - 0.5, -0.5, 0.7, mix(col, 1.08)); s.block(-1.3, H - 0.5, L + 1.3, H, -0.5, 1.2, lin(0xdcd3bd)); if (L < 9) continue;
    if (L < 15) { for (const u of [L * 0.3, L * 0.62]) { s.block(u, 3, u + 1.1, H - 1.4, 0, 0.12, lin(0xe2d8c6)); for (let y = 3.4; y < H - 2; y += 1.1) s.face(u + 0.2, y, u + 0.9, y + 0.7, 0.14, lin(0xb98f78)); } continue; }
    const n = Math.max(1, Math.round(L / 12)), w = L / n; for (let i = 0; i < n; i++) for (let f = 0; f < F; f++) {
      const y = f * h, a = i * w; s.block(a + 0.4, y + 0.2, a + 4.2, y + 1.1, 0, 1.1, col); s.block(a + 0.4, y + 2.7, a + 4.2, y + h, 0, 1.1, col); s.block(a + 0.55, y + 1.1, a + 4.05, y + 2.7, 0, 0.95, SMOKE[(i + f) % 3]); for (let u = a + 0.55; u < a + 4.1; u += 0.7) s.block(u, y + 1.1, u + 0.08, y + 2.7, 0.9, 1, WHITE);
      if (f) { s.block(a + 4.5, y, a + 8.3, y + 0.22, 0, 1.25, col); s.block(a + 4.5, y + 1.05, a + 8.3, y + 1.12, 1.12, 1.2, IRON); for (let u = a + 4.5; u < a + 8.3; u += 0.18) s.face(u, y + 0.22, u + 0.05, y + 1.05, 1.16, IRON); } s.face(a + 5, y + 0.3, a + 6.6, y + 2.6, 0.03, [1, 1, 1], c.glass()); s.face(a + 5.75, y + 0.3, a + 5.83, y + 2.6, 0.05, WHITE); s.face(a + 9.2, y + 1.1, a + w - 0.8, y + 2.6, 0.03, [1, 1, 1], c.glass()); s.block(a + 9.1, y + 0.95, a + w - 0.7, y + 1.1, 0, 0.12, WHITE);
    }
  } slopes(c.plain, ring, H - 0.1, { col: 0xa03a3f, rise: 3.2, pitch: 0.42 });
}
/** The embassy: five floors of pale stone rising in steps, a round porch on columns, a lattice of blue glass over it. */
function embassy(ring: number[], c: Carving) {
  const S = walls(ring, c), front = S.find((s) => s.l > 30 && outward(s)[0] < -0.7)!, blue = [lin(0x2f6ea8), lin(0x3b80bd), lin(0x285f94)], H = 13.6;
  const face = (s: Side, u0: number, u1: number, y1: number, d: number) => { const n = Math.max(1, Math.round((u1 - u0) / 4.4)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const m = u0 + (i + 0.5) * w; s.block(m - 1, 1.4, m + 1, 4.6, d, d + 0.05, blue[i % 3]); for (let y = 5.6; y + 2.4 < y1; y += 3.7) for (const q of [-0.85, 0.85]) { s.block(m + q - 0.6, y - 0.2, m + q + 0.6, y, d, d + 0.18, PALE); s.face(m + q - 0.45, y, m + q + 0.45, y + 2.3, d + 0.05, blue[(i + Math.round(y)) % 3], c.tint); } s.block(u0 + i * w - 0.3, 1.2, u0 + i * w + 0.3, y1 - 1, d, d + 0.25, WHITE); } s.block(u0, 0, u1, 1.2, d, d + 0.2, lin(0x54565a)); };
  for (const s of S) { const L = s.l; s.face(0, 0, L, H, 0, PALE); s.block(-0.4, H - 0.7, L + 0.4, H, -0.4, 0.8, WHITE); s.block(-0.2, H, L + 0.2, H + 0.5, -0.4, 0.2, PALE); if (L > 8) face(s, 0.4, L - 0.4, H - 0.5, 0); } capRing(c.plain, [ring], H, lin(0xa9a9a5));
  const s = front, L = s.l, a = L * 0.17, b = L * 0.83, m = L / 2, P = (u: number, d: number): Spot => { const p = s.at(u, 0, d); return [p[0], p[2]]; };
  const block = (u0: number, u1: number, d: number, back: number, y1: number) => { const q = [P(u0, d), P(u1, d), P(u1, back), P(u0, back)], all = q.map((p, i) => c.side(p, q[(i + 1) % 4])); for (const t of all) { t.face(0, 0, t.l, y1, 0, PALE); t.block(-0.4, y1 - 0.7, t.l + 0.4, y1, -0.4, 0.8, WHITE); } capRing(c.plain, [q.flatMap((p) => [p[0] * 10, p[1] * 10])], y1 - 0.1, lin(0xa9a9a5)); return all; };
  const core = block(a, b, 1.2, -13, 19.6); face(core[0], 0.3, core[0].l - 0.3, 19, 0); for (const t of [core[1], core[3]]) face(t, 0.3, t.l - 0.3, 19, 0); const [t] = block(m - 4.2, m + 4.2, 2.2, -8, 21.6);
  t.block(1.9, 6.4, 6.5, 18.6, 0, 0.08, WHITE); glazed(c, t, 2.1, 6.3, 6.6, 18.4, blue, { step: 1, floor: 1, d: 0.1 }); for (let i = 0; i < 14; i++) { const y = 6.6 + i * 0.85; for (const [p, q] of [[2.1, 6.3], [6.3, 2.1]]) t.fan(t.at(p, y, 0.16), t.at(p, y + 0.16, 0.16), t.at(q, Math.min(18.5, y + 4.36), 0.16), t.at(q, Math.min(18.4, y + 4.2), 0.16), outward(t), WHITE); } for (const u of [0.7, 7]) { t.face(u, 6.4, u + 0.8, 18.6, 0.06, blue[1], c.tint); s.column(m - 4.2 + u + (u < 1 ? -0.4 : 1.2), 6.4, 18.8, 0.45, 2.5, WHITE); } const e = t.at(4.2, 19.7, 0.1); turned(c, e[0], e[2], [[0.01, 19]], GOLD, 6); t.block(3.6, 19.1, 4.8, 20.3, 0, 0.15, GOLD); t.block(3.85, 19.35, 4.55, 20.05, 0.15, 0.2, lin(0x3a7f4a));
  // The porch: a half-round roof on eight columns before golden doors.
  const roof = (y0: number, y1: number, R: number, col: number[]) => { const at = (i: number, r: number, y: number) => { const g = (i / 16) * Math.PI; return s.at(m - Math.cos(g) * r, y, 2.2 + Math.sin(g) * r * 0.62); }; for (let i = 0; i < 16; i++) { const g = ((i + 0.5) / 16) * Math.PI, [p, q] = [s.at(0, 0, 0), s.at(-Math.cos(g), 0, Math.sin(g))], n = [q[0] - p[0], 0, q[2] - p[2]]; s.fan(at(i, R, y0), at(i, R, y1), at(i + 1, R, y1), at(i + 1, R, y0), n, col); s.fan(at(i, 0, y1), at(i, R, y1), at(i + 1, R, y1), at(i, 0, y1), [0, 1, 0], col); s.fan(at(i, 0, y0), at(i, R, y0), at(i + 1, R, y0), at(i, 0, y0), [0, -1, 0], col); } };
  roof(0, 1.2, 9.6, lin(0x5b5d61)); roof(5.4, 6.4, 8.6, PALE); roof(6.4, 6.7, 9, WHITE); for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * Math.PI; s.column(m - Math.cos(g) * 7.9, 1.2, 5.4, 0.42, 2.2 + Math.sin(g) * 7.9 * 0.62, WHITE); } t.block(2.7, 1.2, 5.7, 4.8, 0, 0.15, lin(0xa5672a)); t.face(4.16, 1.2, 4.24, 4.8, 0.18, IRON); glazed(c, t, 0.4, 2.4, 1.3, 5, blue, { step: 1, floor: 1.8, d: 0.1 }); glazed(c, t, 6, 8, 1.3, 5, blue, { step: 1, floor: 1.8, d: 0.1 });
}
/** The fence of the embassy: black iron with gold on a stone foot. */
function embassyFence(c: Carving) {
  const p: Spot[] = [[-2238, -2262], [-2321, -2338.5], [-2252, -2427], [-2205, -2394]]; for (let i = 0; i + 1 < p.length; i++) for (const s of [c.side(p[i], p[i + 1]), c.side(p[i + 1], p[i])]) {
    const L = s.l, n = Math.round(L / 6), w = L / n; s.block(0, 0, L, 0.75, -0.02, 0.22, lin(0x9c9a95)); for (const y of [0.95, 2.5, 3.1]) s.face(0, y, L, y + 0.07, 0.02, IRON); for (let u = 0; u < L; u += 0.22) s.face(u, 0.75, u + 0.05, 3.35, 0.02, IRON); for (let k = 0; k <= n; k++) { const u = k * w; s.block(u - 0.3, 0, u + 0.3, 3.7, -0.02, 0.3, IRON); s.block(u - 0.2, 0.9, u + 0.2, 1.4, 0.3, 0.33, GOLD); s.block(u - 0.36, 3.7, u + 0.36, 3.9, -0.02, 0.36, GOLD); if (k < n) s.face(u + w / 2 - 0.5, 1.3, u + w / 2 + 0.5, 2.1, 0.04, GOLD); }
  }
}
function office(ring: number[], c: Carving) { // black glass, a red awning, and a corner of blue glass a floor higher
  const H = 17.6, black = [lin(0x262b30), lin(0x2f353b), lin(0x1f2327)], sky = [lin(0x6d93ad), lin(0x7ea3bb), lin(0x5c829c)]; for (const s of walls(ring, c)) { const L = s.l; if (L < 1) continue; const street = outward(s)[0] > 0.6 && L > 30; s.face(0, 0, L, H, 0, black[0]); glazed(c, s, 0.1, L - 0.1, 0.2, H - 2, black, { step: 1.7, floor: 1.9, d: 0.06 }); s.block(-0.2, H - 1.9, L + 0.2, H, -0.4, 0.3, lin(0x3a3e43)); if (!street) continue; s.block(L * 0.04, H - 1.4, L * 0.24, H - 0.5, 0.3, 0.36, WHITE); s.block(L * 0.34, H - 1.4, L * 0.52, H - 0.5, 0.3, 0.36, WHITE); s.block(L * 0.3, H - 1.4, L * 0.33, H - 0.5, 0.3, 0.36, lin(0xc8202a)); s.block(0, 4.1, L * 0.76, 5, 0, 1.6, lin(0xc8202a));
    const p = (u: number, d: number): Spot => { const q = s.at(u, 0, d); return [q[0], q[2]]; }, q = [p(L * 0.77, 0.7), p(L + 0.5, 0.7), p(L + 0.5, -12), p(L * 0.77, -12)]; q.forEach((v, i) => { const t = c.side(v, q[(i + 1) % 4]); t.face(0, 0, t.l, 22.4, 0, lin(0x4a5054)); glazed(c, t, 0.2, t.l - 0.2, 3.6, 21.4, sky, { step: 1.5, floor: 3.4, d: 0.05 }); glazed(c, t, 0.2, t.l - 0.2, 0.2, 3.3, black, { step: 1.5, floor: 3, d: 0.05 }); for (let y = 3.5; y < 21; y += 3.55) t.block(0, y - 0.12, t.l, y + 0.12, 0, 0.12, lin(0x4a5054)); t.block(-0.4, 21.4, t.l + 0.4, 22.5, -0.5, 0.5, lin(0x34383c)); }); capRing(c.plain, [q.flatMap((v) => [v[0] * 10, v[1] * 10])], 22.4, lin(0x55585b)); } capRing(c.plain, [ring], H - 0.2, lin(0x55585b));
}
function market(ring: number[], c: Carving) { // low halls of sandstone with round gables, a yellow awning before them
  for (const s of walls(ring, c)) { const L = s.l; s.face(0, 0, L, 6.2, 0, lin(0xcdb98c)); s.block(-0.2, 5.8, L + 0.2, 6.3, -0.3, 0.4, lin(0xb9a375)); if (L < 12 || outward(s)[0] < 0) continue; s.block(0, 3.2, L, 4.4, 0, 2.2, lin(0xe0b51f)); s.block(0, 4.4, L, 4.6, 0, 2.3, lin(0xc23a2a)); glazed(c, s, 0.4, L - 0.4, 0.4, 3, SMOKE, { step: 1.6, floor: 2.6, d: 0.05 }); const n = Math.round(L / 11); for (let i = 0; i < n; i++) { const m = ((i + 0.5) * L) / n; s.block(m - 2.6, 4.6, m + 2.6, 7.2, -0.4, 0.3, lin(0xd9c79c)); s.bow(m - 2.6, m + 2.6, 7.2, 1.6, -0.4, 0.3, lin(0xd9c79c), lin(0xb9a375)); s.face(m - 1.5, 5, m + 1.5, 7, 0.34, SMOKE[1]); } } slopes(c.plain, ring, 6.2, { col: 0x8f9396, rise: 3, pitch: 0.3 });
}
function pavilion(ring: number[], c: Carving) { for (const s of walls(ring, c)) { const L = s.l; s.face(0, 0, L, 4.6, 0, WHITE); if (L > 6) { glazed(c, s, 0.4, L - 0.4, 0.4, 3.2, SMOKE, { step: 2, floor: 2.8, d: 0.06 }); s.block(L * 0.12, 3.8, L * 0.4, 4.7, 0.5, 0.56, lin(0xc8202a)); } s.block(-0.4, 3.5, L + 0.4, 5, -0.4, 0.5, WHITE); } capRing(c.plain, [ring], 4.6, lin(0xb9b9b5)); }
function clinic(ring: number[], c: Carving) { // five pale floors, a blue frame round every window, a red roof
  for (const s of walls(ring, c)) { const L = s.l; s.build({ height: 17, bay: 3.6, smooth: true, wall: 0xc6ced6, trim: 0x5f86a8, frame: 0xe6e8ea, base: { h: 1, col: 0x7c8288 }, openings: Array.from({ length: 5 }, (_, f) => ({ w: 1.8, y0: 1.7 + f * 3.2, y1: 3.4 + f * 3.2, bars: 1, trim: 0.14 })), bands: [{ y: 16.4, h: 0.6, out: 0.5 }] }); if (outward(s)[0] > 0.6 && L > 30) { s.block(L * 0.42, 3.6, L * 0.58, 4, 0, 3, lin(0x4a78a0)); for (const u of [L * 0.44, L * 0.56]) s.column(u, 0, 3.6, 0.22, 2.6, WHITE); } } slopes(c.plain, ring, 17, { col: 0xa03a3f, rise: 3, pitch: 0.4 });
}
export function carveSebzor(kind: string, ring: number[], c: Carving) {
  if (kind.startsWith('sebzorLong')) panels(ring, c, Number(kind.slice(10))); else if (kind.startsWith('sebzorSand')) sand(ring, c); else if (kind === 'embassyTj') embassy(ring, c); else if (kind === 'embassyTjYard') embassyFence(c); else if (kind === 'blackGlass') office(ring, c); else if (kind === 'whitePavilion') pavilion(ring, c); else if (kind === 'yellowMarket') market(ring, c); else if (kind === 'paleClinic') clinic(ring, c);
}
