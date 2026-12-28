import * as THREE from 'three';
import { Soup } from './city';
import type { Detail } from './data';
import { lit } from './light';
import { trackTexture } from './textures';

/** Railway tracks on the ground, and the metro on its bridge: the deck, the pillars with their curled brackets, and the vaulted roofs of the stations. tools/railways.py works out where they are. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const STEEL = lin(0x8b8783), RUST = lin(0x6b5747), STONES = lin(0x7d7a75), SHADE = lin(0x5c5c5f), GLASS = [0x86a9be, 0x7a9db4, 0x93b4c6].map(lin), FRAME = lin(0xd3d7d9), DARK = lin(0x2b3238), STONE = lin(0xb5aea2);
/** Bare concrete, the yellow bridge of Sergeli, the turquoise pillars of Yashnobod. */
const TONES = [{ deck: lin(0xb3b3b0), beam: lin(0xa2a2a0), shaft: lin(0xa6a6a3) }, { deck: lin(0xcfae5c), beam: lin(0xb9984a), shaft: lin(0x96958f) }, { deck: lin(0xb9bab8), beam: lin(0xaeb0ae), shaft: lin(0x56aeb1) }];
let bed: THREE.Material | null = null;
const ballast = () => (bed ??= lit(new THREE.MeshStandardMaterial({ map: trackTexture(), roughness: 0.95, side: THREE.DoubleSide }), { snow: 0.8 }));
/** One hidden piece of track, so that `Game.warm()` makes its picture ready before the player reaches a railway. */
export function sample() { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ballast()); m.position.y = -2; m.visible = false; return m; }

type Put = (u: number, v: number, y: number) => number[];
/** A box that may lean: `u` runs along the line, `v` across it. */
function block(s: Soup, at: Put, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, col: number[], open = false) {
  const o = at(0, 0, 0), e = at(1, 0, 0).map((q, i) => q - o[i]), n = at(0, 1, 0).map((q, i) => q - o[i]), back = (v: number[]) => v.map((q) => -q);
  s.quad(at(u0, v1, y0), at(u0, v1, y1), at(u1, v1, y1), at(u1, v1, y0), n, col); s.quad(at(u0, v0, y0), at(u0, v0, y1), at(u1, v0, y1), at(u1, v0, y0), back(n), col); s.quad(at(u0, v0, y1), at(u0, v1, y1), at(u1, v1, y1), at(u1, v0, y1), [0, 1, 0], col); s.quad(at(u0, v0, y0), at(u0, v1, y0), at(u1, v1, y0), at(u1, v0, y0), [0, -1, 0], col);
  if (!open) { s.quad(at(u0, v0, y0), at(u0, v0, y1), at(u0, v1, y1), at(u0, v1, y0), back(e), col); s.quad(at(u1, v0, y0), at(u1, v0, y1), at(u1, v1, y1), at(u1, v1, y0), e, col); }
}
function deck(s: Soup, d: number[]) {
  const [tone, ...p] = d, [ax, az, ah, al, ar, bx, bz, bh, bl, br] = p.map((v) => v / 10), l = Math.hypot(bx - ax, bz - az); if (l < 0.05) return; const ex = (bx - ax) / l, ez = (bz - az) / l, N = [ez, 0, -ex], M = [-ez, 0, ex], { deck: face, beam } = TONES[tone];
  /** `v` across, counted from the middle of the track. */
  const A = (v: number, y: number) => [ax + ez * v, ah + y, az - ex * v], B = (v: number, y: number) => [bx + ez * v, bh + y, bz - ex * v], strip = (a0: number, y0: number, a1: number, y1: number, b0: number, b1: number, n: number[], col: number[]) => s.quad(A(a0, y0), A(a1, y1), B(b1, y1), B(b0, y0), n, col);
  strip(-ar, 0, al, 0, -br, bl, [0, 1, 0], STONES); strip(-ar, -0.45, al, -0.45, -br, bl, [0, -1, 0], SHADE);
  for (const v of [-0.76, 0.76]) { strip(v - 0.04, 0.16, v + 0.04, 0.16, v - 0.04, v + 0.04, [0, 1, 0], STEEL); for (const [q, n] of [[0.04, N], [-0.04, M]] as const) strip(v + q, 0, v + q, 0.16, v + q, v + q, n, RUST); }
  for (const [a, b, k, n] of [[al, bl, 1, N], [-ar, -br, -1, M]] as const) {
    const free = Math.abs(a) > 2.65 || Math.abs(b) > 2.65, g0 = free ? 0.75 : 0.35, g1 = g0 + 0.9; // girders under the edges; between two tracks there is no wall
    strip(a - k * g0, -2, a - k * g0, -0.45, b - k * g0, b - k * g0, n, beam); strip(a - k * g1, -2, a - k * g1, -0.45, b - k * g1, b - k * g1, n === N ? M : N, SHADE); strip(a - k * g0, -2, a - k * g1, -2, b - k * g0, b - k * g1, [0, -1, 0], beam);
    if (!free) continue; strip(a, -0.75, a, 0.35, b, b, n, face); strip(a + k * 0.14, 0.35, a + k * 0.14, 1.15, b + k * 0.14, b + k * 0.14, n, face); strip(a, 0.35, a + k * 0.14, 0.35, b, b + k * 0.14, [0, -1, 0], beam); strip(a, -0.75, a - k * g0, -0.75, b, b - k * g0, [0, -1, 0], beam); strip(a - k * 0.12, 0, a - k * 0.12, 1.15, b - k * 0.12, b - k * 0.12, n === N ? M : N, face); strip(a - k * 0.12, 1.15, a + k * 0.2, 1.15, b - k * 0.12, b + k * 0.2, [0, 1, 0], DARK);
  }
}
function pier(s: Soup, d: number[]) {
  const [x, z] = [d[0] / 10, d[1] / 10], t = (d[2] * Math.PI) / 180, H = d[3] / 10, w = d[4] / 10, { deck: face, shaft } = TONES[d[5]], c = Math.cos(t), q = Math.sin(t), at: Put = (u, v, y) => [x + c * u - q * v, y, z + q * u + c * v], foot = H - 3.1, two = w > 7.5, W = w / 2 + 0.25;
  for (const v of two ? [-w / 2 + 2.3, w / 2 - 2.3] : [0]) {
    block(s, at, -0.75, 0.75, v - 1, v + 1, 0, foot, shaft, false); if (d[5] === 2) { for (const k of [-1, 1]) block(s, at, -0.82, 0.82, v + k * 0.35 - 0.14, v + k * 0.35 + 0.14, 0.4, foot * 0.7, face); // the turquoise ones open upwards like a cup
      for (const k of [-1, 1]) for (const e of [-0.75, 0.75]) s.quad(at(e, v + k, foot * 0.62), at(e, v + k * 2.1, foot), at(e, v, foot), at(e, v, foot * 0.62), [c * Math.sign(e), 0, q * Math.sign(e)], shaft); for (const k of [-1, 1]) s.quad(at(-0.75, v + k, foot * 0.62), at(-0.75, v + k * 2.1, foot), at(0.75, v + k * 2.1, foot), at(0.75, v + k, foot * 0.62), [-q * k, -0.3, c * k], shaft); }
  }
  block(s, at, -0.9, 0.9, -W + 0.7, W - 0.7, foot, H - 2, face);
  // At both ends the beam curls up past the edge of the deck.
  const arc = Array.from({ length: 7 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (Math.min(i, 5) / 5) * (Math.PI / 2); return [W - 1 + Math.cos(a) * 1.5, i === 6 ? H + 1.2 : foot + 1.5 + Math.sin(a) * 1.5]; });
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const [v0, y0] = arc[i], [v1, y1] = arc[i + 1], m = Math.hypot(v1 - v0, y1 - y0), nv = (y1 - y0) / m, ny = -(v1 - v0) / m, P = (e: number, v: number, y: number, r: number) => at(e, k * (v - nv * r), y - ny * r), n = [-q * k * nv, ny, c * k * nv]; s.quad(P(-0.85, v0, y0, 0), P(-0.85, v1, y1, 0), P(0.85, v1, y1, 0), P(0.85, v0, y0, 0), n, face); for (const e of [-0.85, 0.85]) s.quad(P(e, v0, y0, 0), P(e, v1, y1, 0), P(e, v1, y1, 0.5), P(e, v0, y0, 0.5), [c * Math.sign(e), 0, q * Math.sign(e)], face); }
}
function hall(s: Soup, d: number[]) {
  const [x, z] = [d[0] / 10, d[1] / 10], t = (d[2] * Math.PI) / 180, H = d[3] / 10, c = Math.cos(t), q = Math.sin(t), at: Put = (u, v, y) => [x + c * u - q * v, H + y, z + q * u + c * v], R = 10.4, up = 9.2, L = 55, n = 14, bays = 18, w = (2 * L) / bays, { deck: face } = TONES[d[4]];
  const on = (i: number, r: number): [number, number] => { const a = Math.PI - (i / n) * Math.PI; return [Math.cos(a) * r, -0.6 + Math.sin(a) * (up + r - R)]; }, out = (i: number) => { const a = Math.PI - ((i + 0.5) / n) * Math.PI; return [-q * Math.cos(a), Math.sin(a), c * Math.cos(a)]; };
  for (let j = 0; j < bays; j++) for (let i = 0; i < n; i++) { const u0 = -L + j * w, [a, ya] = on(i, R), [b, yb] = on(i + 1, R), solid = i < 1 || i > n - 2; s.quad(at(u0 + 0.12, a, ya), at(u0 + 0.12, b, yb), at(u0 + w - 0.12, b, yb), at(u0 + w - 0.12, a, ya), out(i), solid ? face : GLASS[(i * 2 + j) % 3]); }
  for (let j = 0; j <= bays; j++) for (let i = 0; i < n; i++) { const u = -L + j * w, end = j === 0 || j === bays, e = end ? 0.5 : 0.16, r = R + (end ? 0.45 : 0.16), [a, ya] = on(i, r), [b, yb] = on(i + 1, r), [a1, y1] = on(i, R - 0.25), [b1, z1] = on(i + 1, R - 0.25); s.quad(at(u - e, a, ya), at(u - e, b, yb), at(u + e, b, yb), at(u + e, a, ya), out(i), FRAME); for (const k of [-1, 1]) s.quad(at(u + k * e, a, ya), at(u + k * e, b, yb), at(u + k * e, b1, z1), at(u + k * e, a1, y1), [c * k, 0, q * k], FRAME); }
  // Platforms at both sides of the tracks, and in the middle, below, the hall with the stairs.
  for (const k of [-1, 1]) { const v = k > 0 ? [5.6, 10.2] : [-10.2, -5.6]; block(s, at, -L, L, v[0], v[1], -0.9, 0.95, face); for (let u = -L + 6; u < L; u += 12.2) block(s, at, u - 0.2, u + 0.2, (v[0] + v[1]) / 2 - 0.2, (v[0] + v[1]) / 2 + 0.2, 0.95, 5.4, FRAME); }
  if (!d[5]) return; const low: Put = (u, v, y) => { const p = at(u, v, 0); return [p[0], y, p[2]]; }, h = H - 2.1; block(s, low, -22, 22, -7.5, 7.5, 0, h, STONE); block(s, low, -22.3, 22.3, -7.8, 7.8, h - 0.7, h - 0.3, FRAME);
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const u = -22 + (i + 0.5) * (44 / 9); block(s, low, u - 1.7, u + 1.7, k > 0 ? 7.45 : -7.56, k > 0 ? 7.56 : -7.45, 0.3, h - 1.5, i % 4 ? DARK : GLASS[1]); block(s, low, u - 0.06, u + 0.06, k > 0 ? 7.5 : -7.62, k > 0 ? 7.62 : -7.5, 0.3, h - 1.5, FRAME); }
}
/** Everything of the railway in one square; its corner is at `x`, `z`. `plain` is the material of painted things. */
export function railway(raw: Detail, x: number, z: number, plain: THREE.Material): THREE.Mesh[] {
  const s = new Soup(), g = new Soup(), out: THREE.Mesh[] = [];
  for (const [road, ...p] of raw.tracks ?? []) { let run = 0; for (let i = 0; i + 3 < p.length; i += 2) {
    const ax = p[i] / 10, az = p[i + 1] / 10, bx = p[i + 2] / 10, bz = p[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue; const ex = (bx - ax) / l, ez = (bz - az) / l, P = (w: number, v: number, y: number) => [ax + ex * w + ez * v, y, az + ez * w - ex * v], y = road ? 0.02 : 0.3;
    if (!road) { const W = 1.5; g.quad(P(0, W, 0.29), P(0, -W, 0.29), P(l, -W, 0.29), P(l, W, 0.29), [0, 1, 0]); const a = run / 2.4, b = (run + l) / 2.4; g.uv.push(0.12, a, 0.88, a, 0.88, b, 0.12, a, 0.88, b, 0.12, b); for (const k of [-1, 1]) { g.quad(P(0, k * W, 0.29), P(0, k * 2.1, 0.02), P(l, k * 2.1, 0.02), P(l, k * W, 0.29), [ez * k * 0.4, 0.9, -ex * k * 0.4]); const e = k > 0 ? [0.12, 0] : [0.88, 1]; g.uv.push(e[0], a, e[1], a, e[1], b, e[0], a, e[1], b, e[0], b); } }
    for (const v of [-0.76, 0.76]) { s.quad(P(0, v - 0.04, y + 0.15), P(0, v + 0.04, y + 0.15), P(l, v + 0.04, y + 0.15), P(l, v - 0.04, y + 0.15), [0, 1, 0], STEEL); if (!road) for (const k of [-1, 1]) s.quad(P(0, v + k * 0.04, y), P(0, v + k * 0.04, y + 0.15), P(l, v + k * 0.04, y + 0.15), P(l, v + k * 0.04, y), [ez * k, 0, -ex * k], RUST); }
    run += l;
  } }
  for (const d of raw.decks ?? []) deck(s, d); for (const d of raw.piers ?? []) pier(s, d); for (const d of raw.halls ?? []) hall(s, d);
  if (g.p.length) { const m = new THREE.Mesh(g.geo(x, z), ballast()); m.receiveShadow = true; out.push(m); }
  if (s.p.length) { const m = new THREE.Mesh(s.geo(x, z), plain); m.receiveShadow = true; m.castShadow = !!raw.decks; out.push(m); }
  return out;
}
