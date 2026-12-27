import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { along, SERVICE, type CityMap, type Detail, type Mesh2, type Square } from './data';
import { city, lit } from './light';
import { FACADES, facadeTexture, groundTextures, rng, type Facade } from './textures';

const Std = THREE.MeshStandardMaterial;
/** Collects triangles and hands back one geometry. */
export class Soup {
  p: number[] = []; n: number[] = []; c: number[] = []; uv: number[] = []; s: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], col = [1, 1, 1]) { for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(...n); this.c.push(...col); } }
  tri(a: number[], b: number[], c: number[], col = [1, 1, 1], n?: number[]) {
    if (!n) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l); }
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(...n); this.c.push(...col); }
  }
  /** Coordinates count from `x`, `z`: far from the middle of the city, single precision is too coarse for the graphics chip. */
  geo(x = 0, z = 0) {
    if (x || z) for (let i = 0; i < this.p.length; i += 3) { this.p[i] -= x; this.p[i + 2] -= z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); if (this.s.length) g.setAttribute('seed', new THREE.Float32BufferAttribute(this.s, 1)); return g;
  }
}
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const TINT: Record<Facade, number[]> = {
  house: [0xffffff, 0xf4e3c4, 0xe9d3b4, 0xdfe6e2, 0xf6efe2, 0xd9c2a0], brick: [0xffffff, 0xf7dfb8, 0xecd2b0, 0xf4e9d8, 0xe9c6a4], panel: [0xffffff, 0xf0ead8, 0xe2ecec, 0xf6e6cf],
  shop: [0xffffff, 0xf3e6d2, 0xd9dde0, 0xe9d2bb], glass: [0xffffff, 0xcfe0e6, 0xe6eef0], stone: [0xffffff, 0xf8ecd2, 0xf0dcc0, 0xeef0ea, 0xf3e1d0], hotel: [0xffffff],
};
export const STYLES: Facade[] = ['house', 'brick', 'panel', 'shop', 'glass', 'stone', 'hotel'];
export const CHUNK = 350;

/** Every square shares its materials with the others. */
let shared: ReturnType<typeof makeMaterials> | null = null;
const materials = () => (shared ??= makeMaterials());
function makeMaterials() {
  const T = groundTextures(); city.macro.value = T.macro;
  return {
    road: lit(new Std({ map: T.asphalt, roughness: 0.88 }), { ground: 4, snow: 0.5 }), walk: lit(new Std({ map: T.paver, roughness: 0.85 }), { ground: 3.2 }), park: lit(new Std({ map: T.grass, roughness: 1 }), { ground: 5.5 }),
    yard: lit(new Std({ map: T.dirt, roughness: 0.95 }), { ground: 6 }), pitch: lit(new Std({ map: T.dirt, color: 0xb86a4a, roughness: 0.95 }), { ground: 6 }), water: lit(new Std({ color: 0x2b6a70, roughness: 0.06, metalness: 0.35 })),
    kerb: lit(new Std({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { snow: 0.7 }), roof: lit(new Std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { snow: 0.95 }),
    marks: lit(new Std({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    walls: STYLES.map((k) => lit(new Std({ map: facadeTexture(k), vertexColors: true, roughness: 0.86 }), { facade: true, reach: 11 })),
  };
}
const GROUND: [keyof Detail['ground'], number][] = [['road', 0], ['walk', 0.14], ['park', 0.11], ['yard', 0.1], ['pitch', 0.12], ['water', 0.03]];
/** The plain beyond what is loaded. It goes along with the camera. */
export function plain() { const m = new THREE.Mesh(new THREE.CircleGeometry(6000, 48).rotateX(-Math.PI / 2), lit(new Std({ color: 0x8d8a78, roughness: 1 }), { snow: 0.9 })); m.position.y = -0.3; m.frustumCulled = false; return m; }

/** Builds one piece of the city into `group`, bit by bit: a caller with a picture to draw goes on after any `yield`. */
export function* buildSquare(map: CityMap, q: Square, group: THREE.Group): Generator<void> {
  const raw = q.raw, M = materials(); group.position.set(q.x, 0, q.z);
  const plane = (m: Mesh2, y: number, mat: THREE.Material) => { if (!m.i.length) return; const P = new Float32Array((m.v.length / 2) * 3), N = new Float32Array(P.length); for (let i = 0; i < m.v.length / 2; i++) { P[3 * i] = m.v[2 * i] / 10 - q.x; P[3 * i + 1] = y; P[3 * i + 2] = m.v[2 * i + 1] / 10 - q.z; N[3 * i + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(m.i); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; group.add(o); };
  for (const [k, y] of GROUND) plane(raw.ground[k], y, M[k]);
  yield;
  const kerb = new Soup(), kc = lin(0xbdb8ac);
  for (const k of raw.kerbs) for (let i = 1; i + 3 < k.length; i += 2) {
    const s = k[0] ? 1 : -1, ax = k[i] / 10, az = k[i + 1] / 10, bx = k[i + 2] / 10, bz = k[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue;
    const ox = ((bz - az) / l) * s, oz = (-(bx - ax) / l) * s, w = 0.2, A = [ax, 0, az], B = [bx, 0, bz], C = [bx, 0.165, bz], D = [ax, 0.165, az];
    const face = [-ox, 0, -oz]; if (s > 0) kerb.quad(A, B, C, D, face, kc); else kerb.quad(B, A, D, C, face, kc);
    const E = [bx + ox * w, 0.165, bz + oz * w], F = [ax + ox * w, 0.165, az + oz * w]; if (s > 0) kerb.quad(D, C, E, F, [0, 1, 0], kc); else kerb.quad(C, D, F, E, [0, 1, 0], kc);
  }
  if (kerb.p.length) { const km = new THREE.Mesh(kerb.geo(q.x, q.z), M.kerb); km.receiveShadow = true; group.add(km); }
  yield; markings(map, q, group); yield; yield* buildings(q, group);
  // The rider of Amir Temur stands where the city is measured from.
  const statue = q.x <= 0 && q.z <= 0 && q.x + q.size > 0 && q.z + q.size > 0;
  if (Object.keys(raw.special).length || statue) { const own = new THREE.Group(); own.position.set(-q.x, 0, -q.z); landmarks(raw, own, statue); group.add(own); }
}
const degrees = new WeakMap<CityMap, Uint8Array>();
/** How many streets meet at each node; back yards do not count. */
function degree(map: CityMap): Uint8Array { let d = degrees.get(map); if (!d) { degrees.set(map, (d = new Uint8Array(map.nodes.length / 2))); for (const e of map.edges) if (e.cls !== SERVICE) { d[e.a]++; d[e.b]++; } } return d; }

function markings(map: CityMap, q0: Square, group: THREE.Group) {
  const s = new Soup(), Y = 0.012, white = [0.86, 0.86, 0.83], deg = degree(map), arcs = map.edgesIn(q0.x, q0.z, q0.x + q0.size, q0.z + q0.size).flatMap((e) => map.arcsOf[e.id]);
  /** Every line belongs to the square its middle lies in. */
  const mine = (x: number, z: number) => x >= q0.x && z >= q0.z && x < q0.x + q0.size && z < q0.z + q0.size;
  const bar = (x0: number, z0: number, x1: number, z1: number, w: number) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * w / 2, nz = ((x1 - x0) / l) * w / 2; s.quad([x0 - nx, Y, z0 - nz], [x0 + nx, Y, z0 + nz], [x1 + nx, Y, z1 + nz], [x1 - nx, Y, z1 - nz], [0, 1, 0], white); };
  const free = (x: number, z: number, id: number, a: number, b: number) => { const n = map.nearest(x, z, 11, (o) => o.id !== id && o.cls !== SERVICE && !((deg[a] === 2 && (o.a === a || o.b === a)) || (deg[b] === 2 && (o.a === b || o.b === b)))); return !n || n.d > n.edge.width / 2 + 0.4; };
  for (const a of arcs) {
    const e = a.edge; if (a.dir || e.cls > 5 || e.len < 7 || e.width < 5) continue;
    const t0 = deg[e.a] > 2 ? 6 : 0, t1 = deg[e.b] > 2 ? 6 : 0, n = e.oneway ? e.lanes : Math.max(2, e.lanes), w = Math.min(3.6, e.width / n);
    for (let k = 1; k < n; k++) {
      const off = (k - n / 2) * w, centre = !e.oneway && k === n / 2, solid = centre && n >= 4;
      for (let q = t0 + (solid ? 0 : 1.5); q < e.len - t1 - 1; q += solid ? 3 : 8) {
        const q1 = Math.min(e.len - t1, q + 3), p = along(a, q, off), r = along(a, q1, off); if (!mine((p.x + r.x) / 2, (p.z + r.z) / 2) || !free((p.x + r.x) / 2, (p.z + r.z) / 2, e.id, e.a, e.b)) continue;
        if (solid) for (const d of [-0.14, 0.14]) { const u = along(a, q, off + d), v = along(a, q1, off + d); bar(u.x, u.z, v.x, v.z, 0.12); } else bar(p.x, p.z, r.x, r.z, 0.13);
      }
    }
  }
  for (const a of arcs) if (a.signal && a.signal.s > 3) { const w = a.edge.oneway ? a.edge.width : a.edge.width / 2, c = a.edge.oneway ? 0 : w / 2, q = a.signal.s - 1.4, l = along(a, q, c - w / 2 + 0.3), r = along(a, q, c + w / 2 - 0.3); if (mine((l.x + r.x) / 2, (l.z + r.z) / 2)) bar(l.x, l.z, r.x, r.z, 0.4); }
  for (const [x, z, h, w] of q0.raw.crossings) { const a = (h * Math.PI) / 180, c = Math.cos(a), q = Math.sin(a), W = w / 10; for (let o = -W / 2 + 0.6; o < W / 2 - 0.3; o += 1.05) bar(x / 10 - q * o - c * 2, z / 10 + c * o - q * 2, x / 10 - q * o + c * 2, z / 10 + c * o + q * 2, 0.52); }
  if (!s.p.length) return; const m = new THREE.Mesh(s.geo(q0.x, q0.z), materials().marks); m.receiveShadow = true; group.add(m);
}

export function wallRing(s: Soup, ring: number[], y0: number, y1: number, f: { bay: number; floor: number }, tint: number[], seed: number, scale = 0.1) {
  const n = ring.length / 2, floors = Math.max(1, Math.round((y1 - y0) / f.floor)), base = y0 > 1 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = ring[2 * i] * scale, az = ring[2 * i + 1] * scale, bx = ring[2 * j] * scale, bz = ring[2 * j + 1] * scale, l = Math.hypot(bx - ax, bz - az); if (l < 0.02) continue;
    const bays = l < f.bay * 0.55 ? l / f.bay * 0.12 : Math.max(1, Math.round(l / f.bay)), nx = (bz - az) / l, nz = -(bx - ax) / l, u0 = l < f.bay * 0.55 ? 0.01 : 0;
    s.quad([ax, y0, az], [ax, y1, az], [bx, y1, bz], [bx, y0, bz], [nx, 0, nz], tint);
    const v0 = base, v1 = base + floors, U0 = u0, U1 = u0 + bays; s.uv.push(U0, v0, U0, v1, U1, v1, U0, v0, U1, v1, U1, v0); for (let k = 0; k < 6; k++) s.s.push(seed + i * 0.13);
  }
}
export function capRing(s: Soup, rings: number[][], y: number, col: number[], scale = 0.1) {
  const V = rings.map((r) => { const a: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i] * scale, r[i + 1] * scale)); return a; });
  const all = V.flat(); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) s.tri([all[a].x, y, all[a].y], [all[c].x, y, all[c].y], [all[b].x, y, all[b].y], col, [0, 1, 0]);
}
const ROOFS = [0x7d8a90, 0x8c5a48, 0x5f7a72, 0x9a9288, 0x6e4f42, 0x8f9da3].map(lin), FLAT = [0x8f8a80, 0x7e7a73, 0xa09a8e].map(lin);

function* buildings(q: Square, group: THREE.Group): Generator<void> {
  let n = 0;
  const walls = new Map<string, Soup>(), roofs = new Map<string, Soup>(), get = (m: Map<string, Soup>, k: string) => { let s = m.get(k); if (!s) m.set(k, (s = new Soup())); return s; };
  for (const [h10, m10, st, pitched, , key, rings] of q.raw.buildings) {
    if (++n % 120 === 0) yield;
    const r0 = rings[0], h = h10 / 10, mh = m10 / 10, r = rng(key + 3), kind = STYLES[st], cx = r0[0] / 10, cz = r0[1] / 10, ck = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    const tint = lin(TINT[kind][(r() * TINT[kind].length) | 0]), W = get(walls, `${ck},${st}`), R = get(roofs, ck), seed = Math.floor(r() * 400) + 0.5;
    const flat = !pitched, top = h + (flat && h > 5 ? 0.7 : 0);
    for (const ring of rings) wallRing(W, ring, mh, top, FACADES[kind], tint, seed);
    if (flat) { capRing(R, rings, h, FLAT[key % 3]); if (mh > 1) capRing(R, rings, mh, FLAT[1]);
      if (h > 5) for (const ring of rings) coping(R, ring, top, tint.map((v) => v * 0.8));
      if (h > 9 && !mh && r() > 0.3) { const [ox, oz, ang, hl, hw] = obb(r0); if (hl > 8 && hw > 5) boxOn(R, ox, h, oz, 3 + r() * 3, 2.4, 2.6, ang, tint.map((v) => v * 0.75)); }
    } else hip(R, r0, h, ROOFS[key % ROOFS.length]);
  }
  const { walls: mats, roof } = materials(), put = (s: Soup, mat: THREE.Material) => { const m = new THREE.Mesh(s.geo(q.x, q.z), mat); m.castShadow = m.receiveShadow = true; group.add(m); };
  for (const [k, s] of walls) { put(s, mats[+k.split(',')[2]]); if (s.p.length > 60_000) yield; }
  for (const s of roofs.values()) put(s, roof);
}
function coping(s: Soup, ring: number[], y: number, col: number[]) { const n = ring.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = ring[2 * i] / 10, az = ring[2 * i + 1] / 10, bx = ring[2 * j] / 10, bz = ring[2 * j + 1] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.3) continue; const nx = (bz - az) / l, nz = -(bx - ax) / l, o = 0.12, w = 0.3; const P = (x: number, z: number, d: number, yy: number) => [x + nx * d, yy, z + nz * d]; s.quad(P(ax, az, o, y), P(ax, az, -w, y), P(bx, bz, -w, y), P(bx, bz, o, y), [0, 1, 0], col); s.quad(P(ax, az, o, y - 0.28), P(ax, az, o, y), P(bx, bz, o, y), P(bx, bz, o, y - 0.28), [nx, 0, nz], col); s.quad(P(bx, bz, -w, y - 0.7), P(bx, bz, -w, y), P(ax, az, -w, y), P(ax, az, -w, y - 0.7), [-nx, 0, -nz], col); } }
/** Box aligned with the longest wall: centre, angle, half-length, half-width. */
export function obb(r: number[], scale = 0.1): [number, number, number, number, number] {
  let bl = 0, a = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz); if (l > bl) { bl = l; a = Math.atan2(dz, dx); } }
  const c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < r.length; i += 2) { const u = (r[i] * c + r[i + 1] * s) * scale, v = (-r[i] * s + r[i + 1] * c) * scale; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const U = (u0 + u1) / 2, V = (v0 + v1) / 2; let hl = (u1 - u0) / 2, hw = (v1 - v0) / 2; if (hw > hl) { [hl, hw] = [hw, hl]; return [U * c - V * s, U * s + V * c, a + Math.PI / 2, hl, hw]; } return [U * c - V * s, U * s + V * c, a, hl, hw];
}
function hip(s: Soup, ring: number[], y: number, col: number[]) {
  const [cx, cz, a, hl, hw] = obb(ring), o = 0.4, L = hl + o, W = hw + o, rise = Math.min(W * 0.5, 2.8), rl = Math.max(0, L - W), c = Math.cos(a), q = Math.sin(a), P = (u: number, v: number, yy: number) => [cx + u * c - v * q, yy, cz + u * q + v * c];
  const A = P(-L, -W, y - 0.12), B = P(L, -W, y - 0.12), C = P(L, W, y - 0.12), D = P(-L, W, y - 0.12), E = P(-rl, 0, y + rise), F = P(rl, 0, y + rise);
  s.tri(A, E, F, col); s.tri(A, F, B, col); s.tri(C, F, E, col); s.tri(C, E, D, col); s.tri(B, F, C, col); s.tri(D, E, A, col); s.tri(A, B, C, col.map((v) => v * 0.5)); s.tri(A, C, D, col.map((v) => v * 0.5));
}
function boxOn(s: Soup, x: number, y: number, z: number, l: number, w: number, h: number, a: number, col: number[]) { const c = Math.cos(a), q = Math.sin(a), P = (u: number, v: number, yy: number) => [x + u * c - v * q, yy, z + u * q + v * c]; const R = [P(-l / 2, -w / 2, y), P(l / 2, -w / 2, y), P(l / 2, w / 2, y), P(-l / 2, w / 2, y)]; for (let i = 0; i < 4; i++) { const A = R[i], B = R[(i + 1) % 4], n = [B[2] - A[2], 0, A[0] - B[0]], k = Math.hypot(n[0], n[2]); s.quad(A, [A[0], y + h, A[2]], [B[0], y + h, B[2]], B, n.map((v) => v / k), col); } s.quad([R[0][0], y + h, R[0][2]], [R[3][0], y + h, R[3][2]], [R[2][0], y + h, R[2][2]], [R[1][0], y + h, R[1][2]], [0, 1, 0], col); }

/** The buildings everybody knows, made by hand on their true footprints. */
function landmarks(raw: Detail, group: THREE.Group, statue: boolean) {
  const S = raw.special, bag = new Map<string, THREE.BufferGeometry[]>();
  const M: Record<string, THREE.MeshStandardMaterial> = {
    marble: lit(new Std({ color: 0xe9e4d8, roughness: 0.55 })), stone: lit(new Std({ color: 0xcdbd9f, roughness: 0.8 })), blue: lit(new Std({ color: 0x1fa3b0, roughness: 0.28, metalness: 0.1 }), { reach: 30 }), deep: lit(new Std({ color: 0x17596b, roughness: 0.3, metalness: 0.2 }), { reach: 30 }),
    gold: lit(new Std({ color: 0xd8a63a, roughness: 0.28, metalness: 0.9 })), bronze: lit(new Std({ color: 0x4d5a4c, roughness: 0.45, metalness: 0.75 })), granite: lit(new Std({ color: 0x7a3c34, roughness: 0.35 })),
    glass: lit(new Std({ color: 0x20323a, roughness: 0.08, metalness: 0.7, emissive: 0xffc988, emissiveIntensity: 0 })), face: new Std({ color: 0xf8f2e0, roughness: 0.5, emissive: 0xffe2a8, emissiveIntensity: 0.25 }), dark: lit(new Std({ color: 0x2a2623, roughness: 0.6 })),
  };
  const put = (m: string, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0) => { g.rotateY(ry); g.translate(x, y, z); const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); let a = bag.get(m); if (!a) bag.set(m, (a = [])); a.push(n); };
  const cyl = (r0: number, r1: number, h: number, seg = 24) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), box = (l: number, h: number, w: number) => new THREE.BoxGeometry(l, h, w).translate(0, h / 2, 0);
  const dome = (r: number, h: number, ribs: number, depth: number) => {
    const g = new THREE.SphereGeometry(1, ribs * 6, 40, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + depth * Math.abs(Math.sin((a * ribs) / 2)) * Math.min(1, Math.hypot(x, z) * 1.6); p.setXYZ(i, x * r * k, (y > 0 ? y ** 0.86 * h : y * h * 0.75), z * r * k); }
    g.computeVertexNormals(); return g;
  };
  const centre = (f: number[]) => { let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; } return [x / f.length / 5, z / f.length / 5]; };

  if (S.timurid) { // round hall, colonnade and ribbed dome
    const [x, z] = centre(S.timurid.foot); let R = 0; for (let i = 0; i < S.timurid.foot.length; i += 2) R = Math.max(R, Math.hypot(S.timurid.foot[i] / 10 - x, S.timurid.foot[i + 1] / 10 - z)); const r = R * 0.97, n = 40;
    put('stone', cyl(r + 1.4, r + 1.4, 0.9, 80), x, 0, z); put('marble', cyl(r * 0.86, r * 0.86, 11.5, 80), x, 0.9, z);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a); put('marble', cyl(0.62, 0.5, 9.6, 12), x + c * r, 0.9, z + s * r); put('marble', box(1.7, 0.5, 1.7), x + c * r, 0.9, z + s * r, -a); const b = a + Math.PI / n; put('deep', box(0.3, 7, 2.6), x + Math.cos(b) * r * 0.865, 1.6, z + Math.sin(b) * r * 0.865, -b); put('gold', box(0.34, 0.24, 2.9), x + Math.cos(b) * r * 0.867, 8.7, z + Math.sin(b) * r * 0.867, -b); }
    put('marble', cyl(r + 1.1, r + 1.4, 1.5, 80), x, 10.5, z); put('blue', cyl(r + 1.42, r + 1.42, 0.45, 80), x, 11.2, z); put('marble', cyl(r + 0.8, r + 0.8, 1.1, 80), x, 12, z);
    for (let i = 0; i < 80; i++) { const a = (i / 80) * 6.2832; put('marble', new THREE.ConeGeometry(0.5, 1.5, 6), x + Math.cos(a) * (r + 0.7), 13.8, z + Math.sin(a) * (r + 0.7)); }
    put('marble', cyl(r * 0.5, r * 0.46, 4.4, 64), x, 13, z); put('gold', cyl(r * 0.47, r * 0.47, 0.5, 64), x, 17.3, z); put('blue', dome(r * 0.45, r * 0.42, 36, 0.05), x, 21, z); put('gold', cyl(0.5, 0.1, 4.5, 10), x, 20.6 + r * 0.42, z); put('gold', new THREE.SphereGeometry(0.8, 16, 12), x, 22 + r * 0.42, z);
  }
  if (S.forum) { // white palace with a tall colonnade and a dome carrying storks
    const [x, z, a, hl, hw] = obb(S.forum.ring), c = Math.cos(a), s = Math.sin(a), L = hl * 0.94, W = hw * 0.94, at = (u: number, v: number): [number, number] => [x + u * c - v * s, z + u * s + v * c];
    put('stone', box(L * 2 + 5, 1.2, W * 2 + 5), x, 0, z, -a); put('marble', box(L * 2 - 9, 18, W * 2 - 9), x, 1.2, z, -a); put('glass', box(L * 2 - 8.6, 13, W * 2 - 8.6), x, 2.6, z, -a);
    const col = (u: number, v: number) => { const [X, Z] = at(u, v); put('marble', cyl(0.95, 0.75, 16.6, 14), X, 1.2, Z); put('marble', box(2.2, 0.8, 2.2), X, 1.2, Z, -a); put('gold', cyl(0.8, 1.15, 0.7, 14), X, 17, Z); };
    const nu = Math.round(L / 3.4), nv = Math.round(W / 3.4); for (let i = 0; i <= nu; i++) for (const v of [-W + 1, W - 1]) col(-L + 1 + ((2 * L - 2) * i) / nu, v); for (let i = 1; i < nv; i++) for (const u of [-L + 1, L - 1]) col(u, -W + 1 + ((2 * W - 2) * i) / nv);
    put('marble', box(L * 2 + 1.6, 3.2, W * 2 + 1.6), x, 17.8, z, -a); put('gold', box(L * 2 + 1.9, 0.35, W * 2 + 1.9), x, 19.6, z, -a); put('marble', box(L * 1.1, 4, W * 1.1), x, 21, z, -a);
    const r = Math.min(L, W) * 0.36; put('marble', cyl(r * 1.05, r, 5, 48), x, 25, z); put('blue', dome(r, r * 0.72, 32, 0.035), x, 31, z); put('gold', cyl(0.35, 0.1, 6, 8), x, 31 + r * 0.66, z); for (const q of [-1, 1]) put('gold', new THREE.ConeGeometry(0.5, 4, 6).rotateZ(q * 1.1), x + q * 1.7, 36.4 + r * 0.66, z);
  }
  if (S.chimes) { // the pair of clock towers
    const [x, z, a, hl] = obb(S.chimes.ring), c = Math.cos(a), s = Math.sin(a); put('stone', box(hl * 2, 6, 7), x, 0, z, -a);
    for (const q of [-1, 1]) { const X = x + c * q * (hl - 3), Z = z + s * q * (hl - 3); put('stone', box(6.4, 9, 6.4), X, 0, Z, -a); put('stone', box(5.2, 15, 5.2), X, 9, Z, -a); for (let i = 0; i < 4; i++) { const b = -a + (i * Math.PI) / 2; put('marble', box(0.5, 13, 0.7), X + Math.cos(-b + 0.62) * 3.2, 9.6, Z + Math.sin(-b + 0.62) * 3.2, b); put('face', new THREE.CylinderGeometry(1.7, 1.7, 0.2, 32).rotateZ(Math.PI / 2), X + Math.cos(-b) * 3, 27.2, Z + Math.sin(-b) * 3, b); put('dark', box(0.1, 1.3, 0.16), X + Math.cos(-b) * 3.14, 27.1, Z + Math.sin(-b) * 3.14, b); } put('marble', box(6, 0.7, 6), X, 24, Z, -a); put('stone', box(5.6, 5.4, 5.6), X, 24.6, Z, -a); put('marble', box(6.6, 0.7, 6.6), X, 30, Z, -a); put('stone', cyl(2.5, 2.1, 3, 8), X, 30.6, Z); put('blue', dome(2.3, 3.4, 16, 0.05), X, 34.2, Z); put('gold', cyl(0.12, 0.04, 2.6, 6), X, 37.2, Z); }
  }
  if (statue) { // Amir Temur on horseback, in the middle of the square
    put('stone', cyl(9.5, 9.2, 0.6, 48)); put('stone', cyl(7, 6.8, 0.5, 48), 0, 0.6, 0); put('granite', box(6.4, 1, 4), 0, 1.1, 0); put('granite', box(5.2, 4.6, 2.9), 0, 2.1, 0); put('gold', box(2.8, 0.55, 2.95), 0, 4.2, 0);
    const cap = (r: number, l: number, x: number, y: number, z: number, rz: number, rx = 0) => put('bronze', new THREE.CapsuleGeometry(r, l, 6, 14).rotateX(rx).rotateZ(rz), x, y, z), Y = 6.7;
    cap(0.62, 1.7, 0, Y + 1.95, 0, Math.PI / 2 - 0.08); cap(0.36, 1.05, 1.25, Y + 2.85, 0, -0.62); cap(0.21, 0.6, 1.85, Y + 3.42, 0, -1.95); cap(0.2, 0.9, -0.85, Y + 1.1, 0.3, -0.12); cap(0.2, 0.9, -0.95, Y + 1.1, -0.3, 0.1); cap(0.12, 0.8, -0.95, Y + 0.45, 0.3, 0.15); cap(0.12, 0.8, -0.95, Y + 0.45, -0.3, -0.05); cap(0.19, 0.85, 0.85, Y + 1.15, 0.28, 0.05); cap(0.12, 0.8, 0.88, Y + 0.45, 0.28, 0); cap(0.18, 0.75, 1.2, Y + 1.6, -0.28, -1.0); cap(0.11, 0.6, 1.45, Y + 1.15, -0.28, 0.35); cap(0.13, 1.2, -1.35, Y + 1.6, 0, -0.3);
    cap(0.4, 0.75, -0.05, Y + 3.15, 0, 0.03); put('bronze', new THREE.SphereGeometry(0.27, 16, 12), 0, Y + 4.08, 0); put('bronze', new THREE.ConeGeometry(0.31, 0.5, 14), 0, Y + 4.45, 0); cap(0.14, 0.9, 0.5, Y + 3.5, 0.4, -1.2); cap(0.13, 0.7, 0.35, Y + 3.1, -0.42, -0.9); cap(0.17, 0.9, 0.12, Y + 2.3, 0.62, 0.35); cap(0.17, 0.9, 0.12, Y + 2.3, -0.62, 0.35); put('bronze', new THREE.ConeGeometry(0.95, 2.2, 16, 1, true), -0.45, Y + 2.65, 0);
  }
  for (const [m, g] of bag) { const o = new THREE.Mesh(mergeGeometries(g)!, M[m]); o.castShadow = o.receiveShadow = true; group.add(o); }
  if (S.hotel) { // Hotel Uzbekistan: an open book behind a concrete lattice
    const w = new Soup(), r = new Soup(), f = S.hotel.foot, H = 66; let area = 0; for (let i = 0; i < f.length; i += 2) { const j = (i + 2) % f.length; area += f[i] * f[j + 1] - f[j] * f[i + 1]; } const ring = area > 0 ? f : (() => { const o: number[] = []; for (let i = f.length - 2; i >= 0; i -= 2) o.push(f[i], f[i + 1]); return o; })();
    wallRing(w, ring, 0, H, FACADES.hotel, [1, 1, 1], 7.5); capRing(r, [ring], H, lin(0x8f8a80)); wallRing(r, ring, H, H + 3.2, { bay: 1e9, floor: 10 }, lin(0xe4ddcf), 0); coping(r, ring, H + 3.2, lin(0xd9d2c4)); r.uv = []; r.s = [];
    const a = new THREE.Mesh(w.geo(), lit(new Std({ map: facadeTexture('hotel'), vertexColors: true, roughness: 0.8 }), { facade: true, reach: 11 })), b = new THREE.Mesh(r.geo(), lit(new Std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }))); a.castShadow = b.castShadow = a.receiveShadow = true; group.add(a, b);
  }
}
