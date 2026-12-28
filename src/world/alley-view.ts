import * as THREE from 'three';
import { ALLEY, ALLEY_LAMPS, GATE, KIOSKS, METRO, METROS, onAlley } from '../alley';
import { lin, Soup } from './city';
import { city, lit } from './light';

const Std = THREE.MeshStandardMaterial;
/** An upright prism or cone of `n` sides from radius `r0` at `y0` to `r1` at `y1`. */
const ring = (s: Soup, x: number, z: number, n: number, r0: number, y0: number, r1: number, y1: number, col: number[], turn = 0, squash = 1, ax = 1, az = 0) => {
  const P = (i: number, r: number, y: number) => { const t = turn + (i / n) * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r * squash; return [x + ax * u - az * v, y, z + az * u + ax * v]; }, tilt = (r0 - r1) / Math.max(0.01, y1 - y0);
  for (let i = 0; i < n; i++) { const m = turn + ((i + 0.5) / n) * Math.PI * 2, u = Math.cos(m), v = Math.sin(m), k = 1 / Math.hypot(1, tilt); s.quad(P(i + 1, r0, y0), P(i + 1, r1, y1), P(i, r1, y1), P(i, r0, y0), [(ax * u - az * v) * k, tilt * k, (az * u + ax * v) * k], col); }
};
/** What stands on Sayilgoh street: kiosks with small domes, black lamps with two white globes, strings of lights overhead. */
export function alleyView(): THREE.Object3D[] {
  const cast = new Soup(), globe = new Soup(), glass = new Soup(), out: THREE.Object3D[] = [];
  const top = (s: Soup, x: number, z: number, n: number, r: number, y: number, col: number[], turn: number, squash: number, ax: number, az: number, up = 1) => { const P = (i: number) => { const t = turn + (i / n) * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r * squash; return [x + ax * u - az * v, y, z + az * u + ax * v]; }; for (let i = 0; i < n; i++) s.tri([x, y, z], up > 0 ? P(i + 1) : P(i), up > 0 ? P(i) : P(i + 1), col, [0, up, 0]); };
  const { dx, dz } = ALLEY, cream = lin(0xe9e2d0), stone = lin(0xcfc6b2), dome = lin(0x6b4a3d), black = lin(0x17191b), white = [1, 1, 1], goods = [0xd8433a, 0x3d8fd0, 0xe8a53a, 0x3f9a5c, 0xc94f92].map(lin), eight = Math.PI / 8;
  KIOSKS.forEach(({ x, z }, i) => {
    const o = (s: Soup, r0: number, y0: number, r1: number, y1: number, col: number[]) => ring(s, x, z, 8, r0, y0, r1, y1, col, eight, 0.72, dx, dz);
    o(cast, 2.5, 0, 2.5, 0.3, stone); top(cast, x, z, 8, 2.5, 0.3, stone, eight, 0.72, dx, dz); o(cast, 2.15, 0.3, 2.15, 1, cream); o(glass, 2.1, 1, 2.1, 2.5, white); o(cast, 2.2, 2.5, 2.2, 2.75, cream); o(cast, 2.75, 2.75, 2.8, 3.15, cream); top(cast, x, z, 8, 2.75, 2.75, cream, eight, 0.72, dx, dz, -1); top(cast, x, z, 8, 2.8, 3.15, cream, eight, 0.72, dx, dz);
    o(cast, 1.9, 3.15, 1.65, 3.6, dome); o(cast, 1.65, 3.6, 1.05, 4, dome); o(cast, 1.05, 4, 0.05, 4.2, dome);
    for (let k = 0; k < 8; k++) { const t = eight + (k / 8) * Math.PI * 2, u = Math.cos(t) * 2.35, v = Math.sin(t) * 2.35 * 0.72; ring(cast, x + dx * u - dz * v, z + dz * u + dx * v, 6, 0.08, 0.3, 0.07, 2.75, cream); }
    const a = [x + dx * 2.25 - dz * 0.6, z + dz * 2.25 + dx * 0.6], b = [x + dx * 2.25 + dz * 0.6, z + dz * 2.25 - dx * 0.6]; cast.quad([b[0], 0.6, b[1]], [b[0], 2.4, b[1]], [a[0], 2.4, a[1]], [a[0], 0.6, a[1]], [dx, 0, dz], goods[i % goods.length]);
  });
  for (const { x, z } of ALLEY_LAMPS) {
    ring(cast, x, z, 8, 0.17, 0, 0.12, 0.9, black); ring(cast, x, z, 6, 0.065, 0.9, 0.05, 5.4, black);
    for (const s of [1, -1]) { const X = x - dz * 0.85 * s, Z = z + dx * 0.85 * s, n = [dx, 0, dz]; for (const k of [1, -1]) cast.quad([x, 4.9, z], [x, 5, z], [X, 5.25, Z], [X, 5.15, Z], n.map((v) => v * k), black); for (const [r0, y0, r1, y1] of [[0.02, 4.6, 0.2, 4.7], [0.2, 4.7, 0.27, 4.9], [0.27, 4.9, 0.2, 5.1], [0.2, 5.1, 0.03, 5.18]]) ring(globe, X, Z, 8, r0, y0, r1, y1, white); }
  }
  const roof = new Soup(); shelter(METRO, cast, roof);
  // Strings of small lights hang between wires over the street.
  const line: number[] = []; for (let a = 30; a + 14 <= ALLEY.length; a += 14) { const P = (al: number, side: number, y: number) => { const [x, z] = onAlley(al, side); line.push(x, y, z); }; for (let k = 0; k < 6; k++) { P(a, -9 + k * 3, 7.4 - 0.5 * Math.sin((k / 6) * Math.PI)); P(a, -6 + k * 3, 7.4 - 0.5 * Math.sin(((k + 1) / 6) * Math.PI)); } for (let s = -5; s <= 5; s += 2) for (let k = 0; k < 4; k++) for (const e of [k, k + 1]) P(a + e * 3.5, s, 6.95 - 0.7 * Math.sin((e / 4) * Math.PI)); }
  const g = new THREE.BufferGeometry(), ox = ALLEY.x, oz = ALLEY.z; for (let i = 0; i < line.length; i += 3) { line[i] -= ox; line[i + 2] -= oz; } g.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); const wire = new THREE.LineBasicMaterial({ color: 0x8c8c86 }), strings = new THREE.LineSegments(g, wire); strings.position.set(ox, 0, oz); strings.onBeforeRender = () => { wire.color.setRGB(0.26 + city.night.value * 2.2, 0.26 + city.night.value * 1.5, 0.24 + city.night.value * 0.7); }; out.push(strings);
  const put = (s: Soup, mat: THREE.MeshStandardMaterial, shadow: boolean, glow = 0) => { const o = new THREE.Mesh(s.geo(ox, oz), mat); o.position.set(ox, 0, oz); o.castShadow = shadow; o.receiveShadow = true; if (glow) o.onBeforeRender = () => { mat.emissiveIntensity = city.night.value * glow; }; out.push(o); };
  put(cast, lit(new Std({ vertexColors: true, roughness: 0.7 }), { reach: 5 }), true); put(globe, new Std({ color: 0xf3f1ea, roughness: 0.35, emissive: 0xffe0ad, emissiveIntensity: 0 }), false, 4); put(glass, new Std({ color: 0x4a5f69, roughness: 0.35, metalness: 0.15, emissive: 0xffcf90, emissiveIntensity: 0 }), false, 0.9);
  put(roof, new Std({ color: 0x9fbcc4, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), false); return out;
}

type Way = (typeof METROS)[number];
/** A way down to the metro: a parapet of red granite, and over it a glass roof in two waves on white ribs. */
function shelter(m: Way, cast: Soup, roof: Soup) {
  const black = lin(0x1c1e20);
  const red = lin(0xa35340), At = (u: number, y: number, v: number) => [m.x + m.dx * u - m.dz * v, y, m.z + m.dz * u + m.dx * v], nr = [-m.dz, 0, m.dx], al = [m.dx, 0, m.dz], neg = (n: number[]) => n.map((v) => -v);
  const wall = (u0: number, v0: number, u1: number, v1: number) => { const c = [At(u0, 0, v0), At(u1, 0, v0), At(u1, 0, v1), At(u0, 0, v1)], up = (p: number[]) => [p[0], 1.05, p[2]]; const f = [neg(nr), al, nr, neg(al)]; c.forEach((p, i) => { const q = c[(i + 1) % 4]; cast.quad(p, up(p), up(q), q, f[i], red); }); cast.quad(up(c[0]), up(c[3]), up(c[2]), up(c[1]), [0, 1, 0], red); };
  wall(0, 0, m.length, 0.3); wall(0, m.width - 0.3, m.length, m.width); wall(0, 0.3, 0.3, m.width - 0.3); cast.quad(At(0.3, 0.05, 0.3), At(0.3, 0.05, m.width - 0.3), At(m.length, 0.05, m.width - 0.3), At(m.length, 0.05, 0.3), [0, 1, 0], black);
  const wave = (u: number) => (u < 4.6 ? 1.35 + 0.85 * Math.sin((u / 4.6) * Math.PI * 0.62) : 1.95 + 1.45 * Math.sin(((u - 4.6) / 5.9) * Math.PI * 0.6)), n = 14, rib = lin(0xdfe4e6);
  for (let i = 0; i < n; i++) { const a = (i / n) * (m.length + 0.3), b = ((i + 1) / n) * (m.length + 0.3), ya = wave(a), yb = wave(b - 0.001); for (let k = 0; k < 4; k++) { const v0 = -0.2 + (k * (m.width + 0.4)) / 4, v1 = v0 + (m.width + 0.4) / 4, bend = (v: number) => 0.35 * Math.sin(((v + 0.2) / (m.width + 0.4)) * Math.PI); roof.quad(At(a, ya + bend(v0), v0), At(a, ya + bend(v1), v1), At(b, yb + bend(v1), v1), At(b, yb + bend(v0), v0), [0, 1, 0]); if (i % 3 === 0) cast.quad(At(a, ya + bend(v0) + 0.03, v0), At(a, ya + bend(v1) + 0.03, v1), At(a + 0.08, ya + bend(v1) + 0.03, v1), At(a + 0.08, ya + bend(v0) + 0.03, v0), [0, 1, 0], rib); } }
  for (const u of [0.2, 4.6, m.length - 0.1]) for (const v of [0.12, m.width - 0.12]) { const [x, , z] = At(u, 0, v); ring(cast, x, z, 6, 0.05, 1.05, 0.05, wave(u) + 0.03, rib); }
}
/** What stands on Mustaqillik avenue besides houses: two ways down to the metro, and the arches with the name of the city on the corner of Shahrisabz street. */
export function avenueView(): THREE.Object3D[] {
  const cast = new Soup(), roof = new Soup(), ox = 480, oz = -290, out: THREE.Object3D[] = []; for (const m of METROS.slice(1)) shelter(m, cast, roof);
  const cream = lin(0xe6dcc0), edge = lin(0xcfc3a2), bloom = [0x7a3f9c, 0xd9d2ea, 0xb65aa8, 0xf0ecf4].map(lin), leaf = lin(0x4c7a3a), { x: ax, z: az, dx, dz } = GATE, A = (u: number, y: number, d: number) => [ax + dx * u - dz * d, y, az + dz * u + dx * d];
  const strip = (p: number[][], q: number[][], d0: number, d1: number, col: number[]) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b, c, e] = [p[i], q[i], q[i + 1], p[i + 1]]; for (const [d, k] of [[d1, 1], [d0, -1]]) { const n = [-dz * k, 0, dx * k], F = [A(a[0], a[1], d), A(b[0], b[1], d), A(c[0], c[1], d), A(e[0], e[1], d)]; if (k > 0) F.reverse(); cast.quad(F[0], F[1], F[2], F[3], n, col); } for (const [r, s] of [[b, c], [e, a]]) { const t = Math.hypot(s[0] - r[0], s[1] - r[1]) || 1, nu = -(s[1] - r[1]) / t, ny = (s[0] - r[0]) / t; cast.quad(A(r[0], r[1], d0), A(r[0], r[1], d1), A(s[0], s[1], d1), A(s[0], s[1], d0), [dx * nu, ny, dz * nu], edge); } } };
  let u = 0; for (const [w, h, seed] of [[1.6, 3.2, 1], [1.6, 3.6, 2], [1.8, 4.2, 3], [2.4, 5, 4], [2, 4.4, 5]] as const) {
    const line = (r: number, top: number) => { const o: number[][] = [[u + w / 2 - r, 0]]; for (let i = 0; i <= 12; i++) { const t = (i / 12) * 2 - 1; o.push([u + w / 2 + t * r, top - (top - h * 0.62) * Math.abs(t) ** 1.7]); } o.push([u + w / 2 + r, 0]); return o; };
    strip(line(w / 2 - 0.32, h - 0.42), line(w / 2, h), -0.35, 0.35, cream);
    // Flowers climb one side of every arch and lie on its top.
    for (let k = 0; k < 26; k++) { const q = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453, f = q - Math.floor(q), y = k < 18 ? 0.2 + k * 0.14 * (h / 4) : h - 0.1 + f * 0.25, x = k < 18 ? u + w - 0.15 + f * 0.3 : u + w / 2 + (f - 0.5) * 0.9, r = 0.14 + f * 0.1, d = 0.3 + f * 0.2, col = k % 5 ? bloom[k % 4] : leaf; const C = A(x, y, d); for (let e = 0; e < 4; e++) { const t = (e / 4) * Math.PI * 2, t1 = t + Math.PI / 2, V = (z: number) => [C[0] + Math.cos(z) * r, C[1], C[2] + Math.sin(z) * r]; cast.tri(V(t1), [C[0], C[1] + r, C[2]], V(t), col); cast.tri(V(t), [C[0], C[1] - r, C[2]], V(t1), col); } }
    u += w + 0.35;
  }
  const poles: [number, number][] = [[1, -1.6], [3.5, -1.8], [6, -1.6], [8.5, -1.7]], steel = lin(0xb9bec0), flag = [0x2a9bd0, 0xf4f4f2, 0x2f9a4c].map(lin);
  for (const [p, d] of poles) { const w = 0.05; for (const [s, k] of [[1, 1], [-1, -1]]) { cast.quad(A(p - w * s, 0, d + w * k), A(p - w * s, 9, d + w * k), A(p + w * s, 9, d + w * k), A(p + w * s, 0, d + w * k), [-dz * k, 0, dx * k], steel); cast.quad(A(p + w * k, 0, d + w * s), A(p + w * k, 9, d + w * s), A(p + w * k, 9, d - w * s), A(p + w * k, 0, d - w * s), [dx * k, 0, dz * k], steel); } flag.forEach((col, i) => { for (const k of [1, -1]) cast.quad(A(p, 6.6 + 0, d - i * 0.35 * 1 - 0.02), A(p, 8.8, d - i * 0.35 - 0.02), A(p, 8.8, d - (i + 1) * 0.35), A(p, 6.6, d - (i + 1) * 0.35), [dx * k, 0, dz * k], col); }); }
  const put = (s: Soup, mat: THREE.Material) => { const o = new THREE.Mesh(s.geo(ox, oz), mat); o.position.set(ox, 0, oz); o.castShadow = mat !== glassy; o.receiveShadow = true; out.push(o); }, glassy = new THREE.MeshStandardMaterial({ color: 0x9fbcc4, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  put(cast, lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), { reach: 5 })); put(roof, glassy); return out;
}
