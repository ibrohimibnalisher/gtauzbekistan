import { Rail } from '../yards';
import * as THREE from 'three';
import { along, SERVICE, Surf, type CityMap, type Detail, type Mesh2, type Square } from './data';
import { landmarks, SITES, type Known } from './landmarks';
import { city, lit } from './light';
import { railway } from './railway';
import { viaducts } from './viaduct';
import { SURVEY, type Seen } from './survey';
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
export const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
/** Plaster of the mahallas: clay brown, burnt orange, ochre, bare cement, cream, white. */
const CLAY = [0xc9a684, 0xd9a77c, 0xe6c78e, 0xb9b4ab, 0xefe0c2, 0xf6f1e6, 0xd8bd98, 0xc6b7a4];
const TINT: Record<Facade, number[]> = {
  house: CLAY, brick: [0xffffff, 0xf7dfb8, 0xecd2b0, 0xf4e9d8, 0xe9c6a4], panel: [0xffffff, 0xf0ead8, 0xe2ecec, 0xf6e6cf],
  shop: [0xffffff, 0xf3e6d2, 0xd9dde0, 0xe9d2bb], glass: [0xffffff, 0xcfe0e6, 0xe6eef0], stone: [0xffffff, 0xf8ecd2, 0xf0dcc0, 0xeef0ea, 0xf3e1d0], hotel: [0xffffff],
  plaster: [0xf6e4b8, 0xf3d9b0, 0xf7ecd4, 0xeccfae, 0xf4f0e4, 0xe6dcc6], arcade: [0xf4e2b8, 0xf1d9a6, 0xf6ead0], white: [0xffffff, 0xf1e9da], ribs: [0xffffff, 0xeeeade, 0xd9dcda], blue: [0xffffff, 0xeee6d6, 0xd5dde0],
  hall: [0xffffff, 0xf1ead8, 0xc9d6e0, 0xe9ddc2, 0xd8d8d4, 0xb9cbdc], film: [0xffffff], school: [0xffffff, 0xf7f0e2, 0xf3dfc4, 0xf6f6f2],
};
export const STYLES: Facade[] = ['house', 'brick', 'panel', 'shop', 'glass', 'stone', 'hotel', 'plaster', 'arcade', 'white', 'ribs', 'blue', 'hall', 'film', 'school'];
/** The front of a building nobody has looked at yet: the map only tells public buildings and towers apart, and Tashkent has several sorts of each. */
export function frontOf(style: number, height: number, key: number): Facade {
  const k = STYLES[style], n = (key * 7919) % 100;
  if (k === 'stone') return height < 12 ? (n < 74 ? 'plaster' : n < 88 ? 'arcade' : 'stone') : n < 52 ? 'plaster' : n < 84 ? 'ribs' : 'stone';
  if (k === 'brick' && height > 11) return n < 42 ? 'brick' : 'panel'; // blocks of flats: ochre brick, or pale panels and plaster
  return k === 'glass' && n < 60 ? 'blue' : k;
}
/** Walls of one kind and all roofs are drawn in pieces of this size. Smaller ones cost more draw calls than they save. */
export const CHUNK = 700;

/** Every square shares its materials with the others. */
let shared: ReturnType<typeof makeMaterials> | null = null;
export const materials = () => (shared ??= makeMaterials());
function makeMaterials() {
  const T = groundTextures(); city.macro.value = T.macro;
  return {
    road: lit(new Std({ map: T.asphalt, roughness: 0.88 }), { ground: 4, snow: 0.5 }), walk: lit(new Std({ map: T.paver, roughness: 0.85 }), { ground: 3.2 }), park: lit(new Std({ map: T.grass, roughness: 1 }), { ground: 5.5 }),
    verge: lit(new Std({ map: T.grass, roughness: 1, side: THREE.DoubleSide }), { ground: 5.5 }), yard: lit(new Std({ map: T.dirt, roughness: 0.95 }), { ground: 6, lawn: true }), court: lit(new Std({ map: T.asphalt, color: new THREE.Color(2.6, 2.5, 2.3), roughness: 0.95 }), { ground: 6 }), pitch: lit(new Std({ map: T.dirt, color: 0xb86a4a, roughness: 0.95 }), { ground: 6 }), water: lit(new Std({ color: 0x2b6a70, roughness: 0.06, metalness: 0.35 })),
    kerb: lit(new Std({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { snow: 0.7 }), roof: lit(new Std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { snow: 0.95 }),
    /** Bridges: seen from one side only, so that their undersides lie in the shade. */ span: lit(new Std({ vertexColors: true, roughness: 0.85 }), { snow: 0.6 }),
    marks: lit(new Std({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    walls: STYLES.map((k) => lit(new Std({ map: facadeTexture(k), vertexColors: true, roughness: 0.86 }), { facade: true, reach: 11 })),
  };
}
const GROUND: [Exclude<keyof Detail['ground'], 'lot'>, number][] = [['road', 0], ['court', 0.06], ['walk', 0.14], ['park', 0.11], ['yard', 0.1], ['pitch', 0.12], ['water', 0.03]];
/** The plain beyond what is loaded. It goes along with the camera. */
export function plain() { const m = new THREE.Mesh(new THREE.CircleGeometry(6000, 48).rotateX(-Math.PI / 2), lit(new Std({ color: 0x8d8a78, roughness: 1 }), { snow: 0.9 })); m.position.y = -0.3; m.frustumCulled = false; return m; }

/** Builds one piece of the city into `group`, bit by bit: a caller with a picture to draw goes on after any `yield`. */
export function* buildSquare(map: CityMap, q: Square, group: THREE.Group): Generator<void> {
  const raw = q.raw, M = materials(); group.position.set(q.x, 0, q.z);
  const plane = (m: Mesh2, y: number, mat: THREE.Material) => { if (!m.i.length) return; const P = new Float32Array((m.v.length / 2) * 3), N = new Float32Array(P.length); for (let i = 0; i < m.v.length / 2; i++) { P[3 * i] = m.v[2 * i] / 10 - q.x; P[3 * i + 1] = y; P[3 * i + 2] = m.v[2 * i + 1] / 10 - q.z; N[3 * i + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(m.i); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; group.add(o); };
  // Car parks are of the same asphalt as the road, so they are drawn with it.
  const { road, lot } = raw.ground, base = road.v.length / 2, paved = lot?.i.length ? { v: [...road.v, ...lot.v], i: [...road.i, ...lot.i.map((i) => i + base)] } : road;
  for (const [k, y] of GROUND) { const m = k === 'road' ? paved : raw.ground[k]; if (m) plane(m, y, M[k]); }
  yield;
  const kerb = new Soup(), kc = lin(0xbdb8ac);
  for (const k of raw.kerbs) for (let i = 1; i + 3 < k.length; i += 2) {
    const s = k[0] ? 1 : -1, ax = k[i] / 10, az = k[i + 1] / 10, bx = k[i + 2] / 10, bz = k[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue;
    const ox = ((bz - az) / l) * s, oz = (-(bx - ax) / l) * s, w = 0.2, A = [ax, 0, az], B = [bx, 0, bz], C = [bx, 0.165, bz], D = [ax, 0.165, az];
    const face = [-ox, 0, -oz]; if (s > 0) kerb.quad(A, B, C, D, face, kc); else kerb.quad(B, A, D, C, face, kc);
    const E = [bx + ox * w, 0.165, bz + oz * w], F = [ax + ox * w, 0.165, az + oz * w]; if (s > 0) kerb.quad(D, C, E, F, [0, 1, 0], kc); else kerb.quad(C, D, F, E, [0, 1, 0], kc);
  }
  if (kerb.p.length) { const km = new THREE.Mesh(kerb.geo(q.x, q.z), M.kerb); km.receiveShadow = true; group.add(km); }
  yield; for (const m of railway(raw, q.x, q.z, M.roof ?? materials().roof)) group.add(m); for (const m of viaducts(map, q, { road: materials().road, solid: materials().span, marks: materials().marks })) group.add(m); yield; markings(map, q, group); yield; dividers(q, group); yield; yield* verges(map, q, group); yield* buildings(q, group);
  // The rider of Amir Temur stands where the city is measured from.
  const statue = q.holds(0, 0), known: Known = Object.fromEntries(Object.entries(raw.special).map(([k, v]) => [k, v.foot])); for (const [k, foot] of sites(q)) known[k] = foot;
  if (Object.keys(known).length || statue) { const own = new THREE.Group(); own.position.set(-q.x, 0, -q.z); landmarks(known, own, statue); group.add(own); }
}
const degrees = new WeakMap<CityMap, Uint8Array>();
/** How many streets meet at each node; back yards do not count. */
function degree(map: CityMap): Uint8Array { let d = degrees.get(map); if (!d) { degrees.set(map, (d = new Uint8Array(map.nodes.length / 2))); for (const e of map.edges) if (e.cls !== SERVICE) { d[e.a]++; d[e.b]++; } } return d; }

const YELLOW = lin(0xe6a81e);
function markings(map: CityMap, q0: Square, group: THREE.Group) {
  const s = new Soup(), Y = 0.012, white = [0.86, 0.86, 0.83], deg = degree(map), arcs = map.edgesIn(q0.x, q0.z, q0.x + q0.size, q0.z + q0.size).flatMap((e) => map.arcsOf[e.id]);
  /** Every line belongs to the square its middle lies in. */
  const mine = (x: number, z: number) => x >= q0.x && z >= q0.z && x < q0.x + q0.size && z < q0.z + q0.size;
  const bar = (x0: number, z0: number, x1: number, z1: number, w: number) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * w / 2, nz = ((x1 - x0) / l) * w / 2; s.quad([x0 - nx, Y, z0 - nz], [x0 + nx, Y, z0 + nz], [x1 + nx, Y, z1 + nz], [x1 - nx, Y, z1 - nz], [0, 1, 0], col); }; let col = white;
  const free = (x: number, z: number, id: number, a: number, b: number) => { const n = map.nearest(x, z, 11, (o) => o.id !== id && o.cls !== SERVICE && !((deg[a] === 2 && (o.a === a || o.b === a)) || (deg[b] === 2 && (o.a === b || o.b === b)))); return !n || n.d > n.edge.width / 2 + 0.4; };
  for (const a of arcs) {
    const e = a.edge; if (a.dir || e.h || e.cls > 5 || e.len < 7 || e.width < 5) continue;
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
  for (const [x, z, h, w] of q0.raw.crossings) { const a = (h * Math.PI) / 180, c = Math.cos(a), q = Math.sin(a), W = w / 10; for (let o = -W / 2 + 0.6, k = 0; o < W / 2 - 0.3; o += 0.78) { col = k++ % 2 ? YELLOW : white; bar(x / 10 - q * o - c * 2, z / 10 + c * o - q * 2, x / 10 - q * o + c * 2, z / 10 + c * o + q * 2, 0.5); } } col = white;
  const paint = (q0.raw.medians ?? []).filter((m) => !m[0]), painted = ({ x, z }: { x: number; z: number }) => paint.some(([, ...p]) => { for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i] / 10, az = p[i + 1] / 10, ex = p[i + 2] / 10 - ax, ez = p[i + 3] / 10 - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < 4) return true; } return false; });
  // A yellow line along the kerb of the main streets, a white one along the others.
  for (const a of arcs) {
    const e = a.edge; if (e.h || e.cls > 5 || e.link || e.len < 12 || e.width < 6) continue; const off = e.width / 2 - 0.45, t0 = deg[a.from] > 2 ? 7 : 0, t1 = deg[a.to] > 2 ? 7 : 0; col = e.cls <= 4 ? YELLOW : white;
    for (let q = t0; q < e.len - t1 - 1; q += 6) { const q1 = Math.min(e.len - t1, q + 6), p = along(a, q, off), r = along(a, q1, off), x = (p.x + r.x) / 2, z = (p.z + r.z) / 2; if (mine(x, z) && free(x, z, e.id, e.a, e.b)) bar(p.x, p.z, r.x, r.z, 0.12); if (e.oneway && a.dir === 0 && !painted(along(a, (q + q1) / 2, -off))) { const own = col; col = e.cls <= 2 ? YELLOW : white; const u = along(a, q, -off), v = along(a, q1, -off), X = (u.x + v.x) / 2, Z = (u.z + v.z) / 2; if (mine(X, Z) && free(X, Z, e.id, e.a, e.b)) bar(u.x, u.z, v.x, v.z, 0.12); col = own; } }
  }
  col = white; for (const [x, z, deg, n, right] of q0.raw.bays ?? []) { const a = (deg * Math.PI) / 180, c = Math.cos(a), k = Math.sin(a), d = right ? 5 : -5; for (let i = 0; i < n; i++) { const X = x / 10 + c * i * 2.5, Z = z / 10 + k * i * 2.5; bar(X, Z, X - k * d, Z + c * d, 0.12); } }
  // Where nothing but paint parts the two directions, it is a double white line.
  col = white; for (const [w, ...p] of q0.raw.medians ?? []) if (!w) for (let i = 0; i + 3 < p.length; i += 2) { const [ax, az, bx, bz] = p.slice(i, i + 4).map((v) => v / 10), l = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / l) * 0.15, nz = ((bx - ax) / l) * 0.15; for (const k of [-1, 1]) bar(ax + nx * k, az + nz * k, bx + nx * k, bz + nz * k, 0.13); }
  if (!s.p.length) return; const m = new THREE.Mesh(s.geo(q0.x, q0.z), materials().marks); m.receiveShadow = true; group.add(m);
}

/** The low white divider between two directions; where there is room, a strip of grass between two kerbs. */
function dividers(q: Square, group: THREE.Group) {
  const s = new Soup(), H = 0.34, concrete = lin(0xe4e1d8), worn = lin(0xcfcbc0), grass = [0.13, 0.25, 0.055];
  for (const [w10, ...p] of q.raw.medians ?? []) if (w10) {
    const n = p.length / 2, w = w10 / 20, at: number[][] = [], side: number[][] = [];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p[2 * b] - p[2 * a], dz = p[2 * b + 1] - p[2 * a + 1], l = Math.hypot(dx, dz) || 1; at.push([p[2 * i] / 10, p[2 * i + 1] / 10]); side.push([-dz / l, dx / l]); }
    const P = (i: number, o: number, y: number) => [at[i][0] + side[i][0] * o, y, at[i][1] + side[i][1] * o], wide = w > 0.6, k = wide ? w - 0.25 : 0;
    for (let i = 0; i + 1 < n; i++) {
      const m = side[i]; s.quad(P(i, w, 0), P(i, w, H), P(i + 1, w, H), P(i + 1, w, 0), [m[0], 0, m[1]], worn); s.quad(P(i + 1, -w, 0), P(i + 1, -w, H), P(i, -w, H), P(i, -w, 0), [-m[0], 0, -m[1]], worn);
      if (wide) { s.quad(P(i, w, H), P(i, k, H), P(i + 1, k, H), P(i + 1, w, H), [0, 1, 0], concrete); s.quad(P(i, -k, H), P(i, -w, H), P(i + 1, -w, H), P(i + 1, -k, H), [0, 1, 0], concrete); s.quad(P(i, k, H - 0.03), P(i, -k, H - 0.03), P(i + 1, -k, H - 0.03), P(i + 1, k, H - 0.03), [0, 1, 0], grass); } else s.quad(P(i, w, H), P(i, -w, H), P(i + 1, -w, H), P(i + 1, w, H), [0, 1, 0], concrete);
    }
    for (const [i, d] of [[0, -1], [n - 1, 1]]) s.quad(P(i, -w, 0), P(i, -w, H), P(i, w, H), P(i, w, 0), [side[i][1] * d, 0, -side[i][0] * d], concrete);
  }
  if (!s.p.length) return; const m = new THREE.Mesh(s.geo(q.x, q.z), materials().kerb); m.receiveShadow = true; group.add(m);
}

/** How deep the lawn between the kerb and the pavement is, by the class of the street. */
const VERGE = [3.4, 3.4, 2.6];
/** Grass between the kerb and the pavement, as along most streets of Tashkent. */
function* verges(map: CityMap, q: Square, group: THREE.Group): Generator<void> {
  const s = new Soup(), Y = 0.172, near = q.raw.crossings.map(([x, z]) => [x / 10, z / 10]), one = [1, 1, 1]; let n = 0;
  for (const k of q.raw.kerbs) for (let i = 1; i + 3 < k.length; i += 2) {
    const side = k[0] ? 1 : -1, ax = k[i] / 10, az = k[i + 1] / 10, bx = k[i + 2] / 10, bz = k[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.4) continue;
    const ox = ((bz - az) / l) * side, oz = (-(bx - ax) / l) * side;
    // Only where the pavement behind it stays wide enough to walk on, and not where people cross.
    const parts = Math.ceil(l / 5); for (let p = 0; p < parts; p++) {
      if (++n % 200 === 0) yield;
      const u = p / parts, v = (p + 1) / parts, x0 = ax + (bx - ax) * u, z0 = az + (bz - az) * u, x1 = ax + (bx - ax) * v, z1 = az + (bz - az) * v, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (q.at(cx + ox, cz + oz) !== Surf.Walk) continue; const e = map.nearest(cx, cz, 16, (o) => o.cls !== SERVICE); if (!e || e.edge.cls > 5 || e.d < e.edge.width / 2 - 1.2) continue; const deep = VERGE[e.edge.cls] ?? 1.9;
      if (q.at(cx + ox * deep, cz + oz * deep) !== Surf.Walk || q.at(cx + ox * (deep + 1.3), cz + oz * (deep + 1.3)) === Surf.Road || near.some(([a, b]) => Math.hypot(a - cx, b - cz) < e.edge.width / 2 + 3.5 + l / parts / 2)) continue;
      const A = [x0 + ox * 0.2, Y, z0 + oz * 0.2], B = [x1 + ox * 0.2, Y, z1 + oz * 0.2], C = [x1 + ox * deep, Y, z1 + oz * deep], D = [x0 + ox * deep, Y, z0 + oz * deep]; if (side > 0) s.quad(A, B, C, D, [0, 1, 0], one); else s.quad(B, A, D, C, [0, 1, 0], one);
    }
  }
  if (!s.p.length) return; const g = s.geo(q.x, q.z); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((s.p.length / 3) * 2), 2)); const m = new THREE.Mesh(g, materials().verge); m.receiveShadow = true; group.add(m);
}

export function wallRing(s: Soup, ring: number[], y0: number, y1: number, f: { bay: number; floor: number }, tint: number[], seed: number, scale = 0.1, /** Number of a low house: not every side of it has a gate or windows. */ low = -1) {
  const n = ring.length / 2, floors = Math.max(1, Math.round((y1 - y0) / f.floor)), base = y0 > 1 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = ring[2 * i] * scale, az = ring[2 * i + 1] * scale, bx = ring[2 * j] * scale, bz = ring[2 * j + 1] * scale, l = Math.hypot(bx - ax, bz - az); if (l < 0.02) continue;
    const bays = l < f.bay * 0.55 ? l / f.bay * 0.12 : Math.max(1, Math.round(l / f.bay)), nx = (bz - az) / l, nz = -(bx - ax) / l, u0 = l < f.bay * 0.55 ? 0.01 : 0;
    s.quad([ax, y0, az], [ax, y1, az], [bx, y1, bz], [bx, y0, bz], [nx, 0, nz], tint);
    const side = (low + i * 37) % 11, v0 = low < 0 || side < 4 ? base : side < 7 ? 1 : 2, v1 = v0 + floors, U0 = u0, U1 = u0 + bays; s.uv.push(U0, v0, U0, v1, U1, v1, U0, v0, U1, v1, U1, v0); for (let k = 0; k < 6; k++) s.s.push(seed + i * 0.13);
  }
}
export function capRing(s: Soup, rings: number[][], y: number, col: number[], scale = 0.1) {
  const V = rings.map((r) => { const a: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i] * scale, r[i + 1] * scale)); return a; });
  const all = V.flat(); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) s.tri([all[a].x, y, all[a].y], [all[c].x, y, all[c].y], [all[b].x, y, all[b].y], col, [0, 1, 0]);
}
/** Seen from above, most of the low houses have light sheet metal on them; red, green and brown ones stand between. */
const ROOFS = [0xb9bfc2, 0xc9cbca, 0xa9b1b5, 0x8c5a48, 0xbdbab2, 0x9aa5ab, 0x6f8f86, 0xd0d1ce, 0xb2b9bc, 0x9c4b43, 0x7d8a90].map(lin), FLAT = [0x8f8a80, 0x7e7a73, 0xa09a8e].map(lin);

const inside = (r: number[], x: number, z: number) => { let odd = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd; return odd; };
const found = new WeakMap<Square, [string, number[], number[][]][]>();
/** Houses of a square that are known by sight, with their outlines. */
function sites(q: Square) {
  let out = found.get(q); if (out) return out; found.set(q, (out = []));
  for (const [k, { x, z, open, h, stack, round = 0 }] of Object.entries(SITES)) if (x > q.x - 150 && z > q.z - 150 && x < q.x + q.size + 150 && z < q.z + q.size + 150) { // parts of one great building all lie in the square of its middle
    if (open && !q.holds(x, z)) continue;
    if (open) { out.push([k, [], []]); continue; }
    // The foot of a mast comes last, because the last outline is the one that is drawn on.
    if (stack) { for (const b of q.raw.buildings.filter((o) => inside(o[6][0], x * 10, z * 10) || (o[1] > 0 && Math.hypot(o[6][0][0] / 10 - x, o[6][0][1] / 10 - z) < round)).sort((a, b) => b[0] - a[0])) out.push([k, b[6][0], b[6]]); continue; }
    const b = q.raw.buildings.find((o) => !o[1] && (!h || Math.abs(o[0] - h * 10) < 1) && inside(o[6][0], x * 10, z * 10)); if (b) out.push([k, b[6][0], b[6]]);
  }
  return out;
}
const BEAM = lin(0xe9e4d8);
const looks = new WeakMap<Square, Map<number[][], Seen>>();
/** The buildings of a square that were compared with the real ones. */
function surveyed(q: Square) {
  let out = looks.get(q); if (out) return out; looks.set(q, (out = new Map()));
  // A house belongs to the square its middle lies in, so its wall may be seen from the next one.
  for (const s of SURVEY) if (s[0] > q.x - 200 && s[1] > q.z - 200 && s[0] < q.x + q.size + 200 && s[1] < q.z + q.size + 200) for (const b of q.raw.buildings) if (inside(b[6][0], s[0] * 10, s[1] * 10)) out.set(b[6], s);
  return out;
}
const WALLS = CLAY.map((c) => lin(c).map((v) => v * 0.86)), GATES = [0x4a2a1a, 0x6f4022, 0x2b2c2e, 0x7d5230, 0x39503f, 0x5b3a2a].map(lin), COPING = [0x8f9aa0, 0x8a8278, 0x7a4a3a].map(lin), GAS = lin(0xe0a21c);
/** One stretch of the wall round a yard: plaster under a tin coping, here and there a carved gate with a lintel, and the yellow gas pipe that runs along the lanes. */
function yardWall(s: Soup, f: number[]) {
  const ax = f[0] / 10, az = f[1] / 10, l = Math.hypot(f[2] / 10 - ax, f[3] / 10 - az); if (l < 0.1) return; const dx = (f[2] / 10 - ax) / l, dz = (f[3] / 10 - az) / l;
  // Stretches of about seventeen metres belong to one yard and look the same.
  const yard = Math.abs(Math.floor(ax / 17) * 73 + Math.floor(az / 17) * 151), own = Math.abs(Math.round(ax * 7 + az * 13)), h = 2.35 + (yard % 5) * 0.17, col = WALLS[yard % WALLS.length], tin = COPING[yard % 3];
  const box = (u0: number, u1: number, y0: number, y1: number, d: number, c: number[]) => { const P = (u: number, y: number, k: number) => [ax + dx * u + dz * d * k, y, az + dz * u - dx * d * k]; for (const k of [1, -1]) s.quad(P(u0, y0, k), P(u0, y1, k), P(u1, y1, k), P(u1, y0, k), [dz * k, 0, -dx * k], c); s.quad(P(u0, y1, 1), P(u0, y1, -1), P(u1, y1, -1), P(u1, y1, 1), [0, 1, 0], c); for (const [u, k] of [[u0, -1], [u1, 1]]) s.quad(P(u, y0, 1), P(u, y1, 1), P(u, y1, -1), P(u, y0, -1), [dx * k, 0, dz * k], c); };
  box(0, l, 0, h, 0.12, col); box(0, l, h, h + 0.08, 0.24, tin); box(0, l, 0, 0.35, 0.15, col.map((v) => v * 0.7));
  if (yard % 5 < 2 && l > 4.5) { const b = lin(0xcdb283); box(0, l, 0, 0.75, 0.2, b); box(0, l, h - 0.25, h + 0.05, 0.22, b); for (const u of [0, l - 0.5]) box(u, u + 0.5, 0.75, h - 0.25, 0.2, b); } // panels of plaster framed in brick
  if (l > 4.5 && own % 5 < 2) { const m = l / 2, c = GATES[own % GATES.length], hi = Math.max(h, 2.7) + 0.25; box(m - 1.85, m + 1.85, 0, hi, 0.2, col.map((v) => Math.min(1, v * 1.12))); box(m - 2, m + 2, hi, hi + 0.12, 0.4, tin); for (let k = 0; k < 4; k++) { const u = m - 1.5 + k * 0.76; box(u, u + 0.72, 0.05, 2.45, 0.23, c); for (const [y0, y1] of [[0.25, 0.95], [1.15, 2.25]]) box(u + 0.13, u + 0.59, y0, y1, 0.25, c.map((v) => v * 1.5)); } }
  else if (yard % 3 && l > 3) { box(0, l, h + 0.45, h + 0.53, 0.04, GAS); box(l / 2 - 0.04, l / 2 + 0.04, h, h + 0.45, 0.04, GAS); }
}
function* buildings(q: Square, group: THREE.Group): Generator<void> {
  let n = 0; const known = surveyed(q), own = new Set(sites(q).filter(([k]) => SITES[k].whole).map(([, , rings]) => rings));
  const walls = new Map<string, Soup>(), roofs = new Map<string, Soup>(), get = (m: Map<string, Soup>, k: string) => { let s = m.get(k); if (!s) m.set(k, (s = new Soup())); return s; };
  for (const [h10, m10, style, slope, , key, rings] of q.raw.buildings) {
    if (++n % 120 === 0) yield; if (own.has(rings)) continue;
    const as = known.get(rings), pitched = slope && !as, r0 = rings[0], h = as?.[4] ?? h10 / 10, mh = m10 / 10, r = rng(key + 3), kind = as?.[2] ?? frontOf(style, h, key), st = STYLES.indexOf(kind), cx = r0[0] / 10, cz = r0[1] / 10, ck = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    const any = r(), tint = lin(as?.[3] ?? TINT[kind][(any * TINT[kind].length) | 0]), W = get(walls, `${ck},${st}`), R = get(roofs, ck), seed = Math.floor(r() * 400) + 0.5;
    const flat = !pitched, top = h + (flat && h > 5 && kind !== 'hall' ? 0.7 : 0);
    // A beam or canopy held up by posts has no windows.
    if (mh > 4 && h - mh < 5) { for (const ring of rings) for (let i = 0, n = ring.length; i < n; i += 2) { const j = (i + 2) % n, ax = ring[i] / 10, az = ring[i + 1] / 10, bx = ring[j] / 10, bz = ring[j + 1] / 10, l = Math.hypot(bx - ax, bz - az); if (l > 0.05) R.quad([ax, mh, az], [ax, top, az], [bx, top, bz], [bx, mh, bz], [(bz - az) / l, 0, -(bx - ax) / l], BEAM); } } else
    for (const ring of rings) wallRing(W, ring, mh, top, FACADES[kind], tint, seed, 0.1, kind === 'house' && top < 5.2 ? key : -1);
    if (kind === 'hall' || kind === 'film') spans(R, rings, h, kind === 'film' ? FILM : SHEET[key % SHEET.length], kind === 'film' ? 9 : 24);
    else if (flat) { capRing(R, rings, h, FLAT[key % 3]); if (mh > 1) capRing(R, rings, mh, FLAT[1]);
      if (h > 5) for (const ring of rings) coping(R, ring, top, tint.map((v) => v * 0.8));
      if (h > 9 && !mh && r() > 0.3) { const [ox, oz, ang, hl, hw] = obb(r0); if (hl > 8 && hw > 5) boxOn(R, ox, h, oz, 3 + r() * 3, 2.4, 2.6, ang, tint.map((v) => v * 0.75)); }
    } else hip(R, r0, h, ROOFS[key % ROOFS.length]);
  }
  let w = 0; for (const f of q.raw.fences) if (f[f.length - 1] === Rail.Clay) { if (++w % 200 === 0) yield; yardWall(get(roofs, `${Math.floor(f[0] / 10 / CHUNK)},${Math.floor(f[1] / 10 / CHUNK)}`), f); }
  const { walls: mats, roof } = materials(), put = (s: Soup, mat: THREE.Material) => { const m = new THREE.Mesh(s.geo(q.x, q.z), mat); m.castShadow = m.receiveShadow = true; group.add(m); };
  for (const [k, s] of walls) { put(s, mats[+k.split(',')[2]]); if (s.p.length > 60_000) yield; }
  for (const s of roofs.values()) put(s, roof);
}
export function coping(s: Soup, ring: number[], y: number, col: number[]) { const n = ring.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = ring[2 * i] / 10, az = ring[2 * i + 1] / 10, bx = ring[2 * j] / 10, bz = ring[2 * j + 1] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.3) continue; const nx = (bz - az) / l, nz = -(bx - ax) / l, o = 0.12, w = 0.3; const P = (x: number, z: number, d: number, yy: number) => [x + nx * d, yy, z + nz * d]; s.quad(P(ax, az, o, y), P(ax, az, -w, y), P(bx, bz, -w, y), P(bx, bz, o, y), [0, 1, 0], col); s.quad(P(ax, az, o, y - 0.28), P(ax, az, o, y), P(bx, bz, o, y), P(bx, bz, o, y - 0.28), [nx, 0, nz], col); s.quad(P(bx, bz, -w, y - 0.7), P(bx, bz, -w, y), P(ax, az, -w, y), P(ax, az, -w, y - 0.7), [-nx, 0, -nz], col); } }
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
/** Long skylights in rows on a great flat roof, wherever there is roof under them. */
function lanterns(s: Soup, rings: number[][], y: number, [cx, cz, a, hl, hw]: number[], col: number[]) {
  const c = Math.cos(a), q = Math.sin(a), at = (u: number, v: number) => [cx + u * c - v * q, cz + u * q + v * c], roof = (u: number, v: number) => { const [x, z] = at(u, v); return inside(rings[0], x * 10, z * 10) && !rings.slice(1).some((h) => inside(h, x * 10, z * 10)); }, pane = lin(0x6f8796), side = [-q, 0, c];
  for (let v = -hw + 11; v < hw - 8; v += 24) for (let u = -hl + 6; u + 36 < hl; u += 42) { if (![0, 18, 36].every((d) => roof(u + d, v - 3) && roof(u + d, v + 3))) continue; const P = (d: number, w: number, h: number) => { const [x, z] = at(u + d, v + w); return [x, y + h, z]; }; for (const k of [-1, 1]) { const N = side.map((e) => e * k); s.quad(P(k > 0 ? 0 : 36, 2 * k, 0), P(k > 0 ? 0 : 36, 1.7 * k, 1.7), P(k > 0 ? 36 : 0, 1.7 * k, 1.7), P(k > 0 ? 36 : 0, 2 * k, 0), N, pane); s.tri(P(k > 0 ? 36 : 0, 2, 0), P(k > 0 ? 36 : 0, 0, 2.2), P(k > 0 ? 36 : 0, -2, 0), col, [c * k, 0, q * k]); } s.quad(P(0, -1.9, 1.7), P(0, 1.9, 1.7), P(36, 1.9, 1.7), P(36, -1.9, 1.7), [0, 1, 0], col.map((e) => e * 0.9)); }
}
/** The roof of a workshop or a market hall: low gables side by side along the longer walls, or one flat sheet over an outline with corners. */
function spans(s: Soup, rings: number[][], y: number, col: number[], wide: number) {
  const r = rings[0], [cx, cz, a, hl, hw] = obb(r), n = r.length; let area = 0; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; area += (r[i] * r[j + 1] - r[j] * r[i + 1]) / 200; }
  if (rings.length > 1 || Math.abs(area) < hl * hw * 4 * 0.94) { capRing(s, rings, y + 0.15, col); for (const g of rings) coping(s, g, y + 0.3, col.map((v) => v * 0.8)); if (Math.abs(area) > 2500) lanterns(s, rings, y + 0.15, [cx, cz, a, hl, hw], col); return; }
  const c = Math.cos(a), q = Math.sin(a), P = (u: number, v: number, h: number) => [cx + u * c - v * q, h, cz + u * q + v * c], k = Math.max(1, Math.round((2 * hw) / wide)), w = (2 * hw + 0.8) / k, up = Math.min(w * 0.13, 2.6), L = hl + 0.5, m = Math.hypot(up, w / 2), N = (t: number) => [(-q * t * up) / m, w / 2 / m, (c * t * up) / m];
  for (let i = 0; i < k; i++) { const v0 = -hw - 0.4 + i * w, v1 = v0 + w / 2, v2 = v0 + w, lit = col.map((v) => v * (i % 3 === 1 ? 0.93 : 1)); s.quad(P(-L, v0, y), P(-L, v1, y + up), P(L, v1, y + up), P(L, v0, y), N(-1), lit); s.quad(P(L, v2, y), P(L, v1, y + up), P(-L, v1, y + up), P(-L, v2, y), N(1), lit); for (const e of [1, -1]) { const A = P(e * L, v0, y), B = P(e * L, v2, y), T = P(e * L, v1, y + up); if (e > 0) s.tri(A, T, B, lit); else s.tri(B, T, A, lit); } }
}
const SHEET = [0xc3c8ca, 0xaeb7bc, 0xd3d4d0, 0x8fa6b8, 0xb9b3a6, 0x5f86ad, 0xc3c8ca, 0x9b5a50].map(lin), FILM = lin(0xdde4e0);
function boxOn(s: Soup, x: number, y: number, z: number, l: number, w: number, h: number, a: number, col: number[]) { const c = Math.cos(a), q = Math.sin(a), P = (u: number, v: number, yy: number) => [x + u * c - v * q, yy, z + u * q + v * c]; const R = [P(-l / 2, -w / 2, y), P(l / 2, -w / 2, y), P(l / 2, w / 2, y), P(-l / 2, w / 2, y)]; for (let i = 0; i < 4; i++) { const A = R[i], B = R[(i + 1) % 4], n = [B[2] - A[2], 0, A[0] - B[0]], k = Math.hypot(n[0], n[2]); s.quad(A, [A[0], y + h, A[2]], [B[0], y + h, B[2]], B, n.map((v) => v / k), col); } s.quad([R[0][0], y + h, R[0][2]], [R[3][0], y + h, R[3][2]], [R[2][0], y + h, R[2][2]], [R[1][0], y + h, R[1][2]], [0, 1, 0], col); }

