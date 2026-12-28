import * as THREE from 'three';
import { type Carving, type Side } from './carved';
import { capRing } from './city';
import { sign } from './citypark';
import { type Spot } from './hastimom';
import { glazed } from './navoi-street';

/** Mega Planet in Yunusobod, at the corner of Ahmad Donish and Yangishahar streets: dark panels that bend over into the roof above a belt of shops, and red ribs at the corner. */
export const MEGA = { megaPlanet: { x: 950, z: -6241, whole: true } } as const;

/** The same as `lin` of city.ts, which is not there yet while this file is being read. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const PANEL = [0x2d3035, 0x292c31].map(lin), SEAM = lin(0x43474d), RED = lin(0xc8241f), RUST = lin(0xc4502c), BELT = lin(0x3a3c40), GREY = lin(0x8d9195), ROOF = lin(0x9aa3a8), GLASS = [0x2a3a44, 0x31444f].map(lin), WHITE = lin(0xe9e9e6);
const BOARDS = [0xe8e6e0, 0xb7652c, 0xdfe3ea, 0x1e2126, 0x5fae2e, 0x23262b].map(lin);
const TOP = 23, FOOT = 6.4;
/** How the big panels bend: height, and how far out of the wall. */
const BEND = [[FOOT, 0.3], [16.5, 1.5], [19.6, 1.35], [21.6, 0.4], [22.7, -1.2], [TOP, -3.4]] as const;
function panels(s: Side, u0: number, u1: number, o: { step?: number; cols?: number[][]; d?: number } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / (o.step ?? 2.4))), w = (u1 - u0) / n, cols = o.cols ?? PANEL, d = o.d ?? 0, origin = s.at(0, 0), axis = s.at(1, 0).map((v, i) => v - origin[i]), out = s.at(0, 0, 1).map((v, i) => v - origin[i]);
  BEND.slice(1).forEach(([yb, db], j) => {
    const [ya, da] = BEND[j], N = out.map((v) => v * (yb - ya)); N[1] = da - db; const l = Math.hypot(...N); N.forEach((v, i) => (N[i] = v / l));
    for (let i = 0; i < n; i++) { const a = u0 + i * w, b = a + w, g = o.cols ? 0 : 0.04; if (g) s.fan(s.at(a, ya, da + d - 0.03), s.at(a, yb, db + d - 0.03), s.at(b, yb, db + d - 0.03), s.at(b, ya, da + d - 0.03), N, SEAM); s.fan(s.at(a + g, ya, da + d), s.at(a + g, yb, db + d), s.at(b - g, yb, db + d), s.at(b - g, ya, da + d), N, cols[(i + j) % cols.length]); }
    for (const [u, k] of [[u0, -1], [u1, 1]]) s.fan(s.at(u, ya, -4), s.at(u, yb, -4), s.at(u, yb, db + d), s.at(u, ya, da + d), axis.map((v) => v * k), PANEL[1]);
  });
}
/** The belt of shops under the panels. */
function shops(c: Carving, s: Side, u0: number, u1: number, back = 0) {
  glazed(c, s, u0, u1, 0.5, 4.3, GLASS, { step: 2.2, floor: 3.8, d: back + 0.05 }); s.face(u0, 0, u1, FOOT, back, BELT); s.block(u0, 4.4, u1, 6.1, back, back + 0.5, BELT); for (let u = u0 + 2; u < u1; u += 6.6) s.block(u - 0.3, 0, u + 0.3, 4.4, back, back + 0.3, GREY);
}
/** A picture made of slabs of colour, where in truth an advertisement hangs. */
const board = (s: Side, u0: number, u1: number, y0: number, y1: number, d: number, back: number[], bits: number[]) => { s.block(u0, y0, u1, y1, 0, d, back); const w = u1 - u0, h = y1 - y0; for (let i = 0; i < 3; i++) s.face(u0 + w * 0.1, y0 + h * (0.62 - i * 0.16), u0 + w * (0.62 - i * 0.12), y0 + h * (0.7 - i * 0.16), d + 0.02, bits); };

export function carveMega(ring: number[], c: Carving) {
  let area = 0; for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; area += ring[i] * ring[j + 1] - ring[j] * ring[i + 1]; }
  const all: Spot[] = []; for (let i = 0; i < ring.length; i += 2) all.push([ring[i] / 10, ring[i + 1] / 10]); if (area < 0) all.reverse();
  // Its four corners, from the north-east on.
  const far = (f: (p: Spot) => number) => all.reduce((a, b) => (f(b) > f(a) ? b : a)), T = 0.24, ex = Math.cos(T), ez = -Math.sin(T), U = (p: Spot) => p[0] * ex + p[1] * ez, V = (p: Spot) => -p[0] * ez + p[1] * ex;
  const NE = far((p) => U(p) - V(p)), NW = far((p) => -U(p) - V(p)), SW = far((p) => V(p) - U(p)), SE = far((p) => U(p) + V(p));
  const north = c.side(NW, NE), east = c.side(NE, SE), south = c.side(SE, SW), west = c.side(SW, NW);
  for (const s of [north, west]) { s.face(0, 0, s.l, 21, 0, GREY); for (let y = 3; y < 21; y += 3) s.face(0, y, s.l, y + 0.05, 0.02, BELT); for (let u = 6; u < s.l; u += 6) s.face(u, 0, u + 0.05, 21, 0.02, BELT); s.block(0, 21, s.l, 22, -0.4, 0.1, BELT); }
  capRing(c.plain, [[NE, SE, SW, NW].flatMap((p) => [p[0] * 10, p[1] * 10])], 21, ROOF);
  // To Yangishahar street: a stack of boards, the great panel, and the wing at the corner.
  const L = south.l; south.face(0, FOOT, L, 21, 0, PANEL[1]); shops(c, south, 0, L); south.block(1, 4.6, 21, 6.2, 0.5, 0.75, RED); south.block(23, 5.6, 46, 6.1, 0.5, 2.6, GREY);
  panels(south, 24, 45); board(south, 28, 41, 8.5, 16, 1.55, lin(0x20303d), lin(0x9fc4d8)); for (let i = 0; i < 5; i++) south.block(46 + i * 0.8, FOOT, 46.3 + i * 0.8, 22.5, 0, 0.7, GREY);
  for (let i = 0; i < 6; i++) south.block(50.6, 7 + i * 2.5, 58.6, 9.3 + i * 2.5, 0, 0.6, BOARDS[i]); panels(south, 60, L - 1, { d: -0.4 });
  // The wing stands out over the pavement of the square, red ribs at its corner.
  const w0 = 9, out = 12, a = east.at(w0, 0, out), b = east.at(east.l, 0, out), d = east.at(east.l, 0, -8), e = east.at(w0, 0, -8), xz = (p: number[]): Spot => [p[0], p[2]], long = c.side(xz(a), xz(b)), front = c.side(xz(b), xz(d)), rear = c.side(xz(e), xz(a));
  shops(c, long, 0, long.l, -1.6); shops(c, front, 0, 19, -0.8); rear.face(0, 0, rear.l, TOP - 1, -0.05, GREY); long.block(0, FOOT - 0.3, long.l, FOOT, -4, 0.4, RED); front.block(0, FOOT - 0.3, 20, FOOT, -4, 0.4, RED);
  const ribs = [RED, PANEL[0]]; panels(long, 0, long.l - 9); panels(long, long.l - 9, long.l, { step: 0.9, cols: ribs }); board(long, 6, 18, 8.5, 16, 1.6, lin(0x1c1f24), lin(0xd98a3c)); board(long, 22, 36, 8.5, 16, 1.6, lin(0x3a2b1c), WHITE);
  panels(front, 0, 3, { step: 0.75, cols: ribs }); panels(front, 3, 20); front.block(4, 8, 18.5, 18.5, 0, 1.7, RUST); front.face(6, 14.5, 16.5, 15.3, 1.72, WHITE); front.face(8, 13, 16.5, 13.8, 1.72, WHITE); front.block(11.5, 9.3, 15.5, 12.3, 1.7, 1.75, WHITE);
  capRing(c.plain, [[a, b, d, e].flatMap((p) => [p[0] * 10, p[2] * 10])], TOP - 0.3, PANEL[1]); long.block(3.2, TOP - 0.35, long.l - 3.2, TOP, -16, -3.3, PANEL[1]);
}
/** Names on the roof, in plain letters. */
export function megaSigns(): THREE.Object3D[] {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12).translate(986, TOP + 3, -6212), new THREE.MeshStandardMaterial({ color: 0xc8241f, roughness: 0.4 })); ball.castShadow = true;
  return [ball, sign('Korzinka', 17, 990, TOP + 2.8, -6219, 0.24 + Math.PI / 3, '#e0322c'), sign('MEGA PLANET', 17, 932, 24, -6213.5, 0.24, '#e6e8ea')];
}
