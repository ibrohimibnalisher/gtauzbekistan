/** The baked map (see tools/bake-map.py). x = east, z = south, metres from the centre of Amir Temur square. */
export type Mesh2 = { v: number[]; i: number[] };
export interface RawMap {
  half: number; source: string; names: [string, string, string][]; nodes: number[];
  /** a, b, class, one-way, lanes, width dm, speed limit, name, is-link, points dm */
  edges: [number, number, number, number, number, number, number, number, number, number[]][];
  ground: Record<'road' | 'walk' | 'park' | 'yard' | 'water' | 'pitch', Mesh2>;
  kerbs: number[][]; signals: [number, number, number, number, number][]; crossings: number[][];
  trees: number[]; lamps: number[]; furniture: Record<string, number[][]>; fountains: number[][]; fences: number[][];
  /** height, base height, style, pitched roof, name, seed, rings */
  buildings: [number, number, number, number, number, number, number[][]][];
  special: Record<string, { ring: number[]; foot: number[]; h: number | null }>;
  places: [string, string, string, number, number, string][];
}
export interface Edge {
  id: number; a: number; b: number; cls: number; oneway: boolean; lanes: number; width: number; speed: number; name: number; link: boolean;
  pts: Float32Array; cum: Float32Array; len: number;
}
/** One direction of travel along an edge. */
export interface Arc { id: number; edge: Edge; dir: 0 | 1; from: number; to: number; lanes: number; signal?: { s: number; group: number; phase: number }; out: Arc[]; twin?: Arc }
export const SERVICE = 7;
export const enum Surf { Yard, Road, Walk, Park, Water, Pitch }
export interface Hit { x: number; z: number; nx: number; nz: number; depth: number }

const CELL = 16;
export class CityMap {
  edges: Edge[]; arcs: Arc[] = []; nodes: Float32Array; half: number;
  /** Surface type per square metre. */
  surf: Uint8Array; size: number;
  private walls = new Map<number, number[]>(); private tall = new Map<number, number[]>(); private posts = new Map<number, number[]>();
  private edgeGrid = new Map<number, number[]>();
  constructor(readonly raw: RawMap) {
    this.half = raw.half; this.size = raw.half * 2;
    this.nodes = Float32Array.from(raw.nodes, (v) => v / 10);
    this.edges = raw.edges.map((e, id) => {
      const pts = Float32Array.from(e[9], (v) => v / 10), cum = new Float32Array(pts.length / 2);
      for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
      return { id, a: e[0], b: e[1], cls: e[2], oneway: !!e[3], lanes: e[4], width: e[5] / 10, speed: e[6], name: e[7], link: !!e[8], pts, cum, len: cum[cum.length - 1] };
    });
    const from = new Map<number, Arc[]>();
    for (const e of this.edges) {
      const fwd: Arc = { id: this.arcs.length, edge: e, dir: 0, from: e.a, to: e.b, lanes: e.oneway ? e.lanes : Math.max(1, e.lanes >> 1), out: [] };
      this.arcs.push(fwd); push(from, e.a, fwd);
      if (!e.oneway) { const back: Arc = { ...fwd, id: this.arcs.length, dir: 1, from: e.b, to: e.a, out: [], twin: fwd }; fwd.twin = back; this.arcs.push(back); push(from, e.b, back); }
      for (let i = 0; i < e.pts.length - 2; i += 2) this.cells(e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3], 0, (k) => push(this.edgeGrid, k, e.id));
    }
    for (const a of this.arcs) a.out = (from.get(a.to) ?? []).filter((o) => o.edge !== a.edge);
    const arcOf = new Map(this.arcs.map((a) => [a.edge.id * 2 + a.dir, a]));
    for (const [e, d, s, group, phase] of raw.signals) { const a = arcOf.get(e * 2 + d); if (a) a.signal = { s: s / 10, group, phase }; }
    this.surf = new Uint8Array(this.size * this.size);
    const order: [keyof RawMap['ground'], Surf][] = [['park', Surf.Park], ['pitch', Surf.Pitch], ['walk', Surf.Walk], ['water', Surf.Water], ['road', Surf.Road]];
    for (const [k, s] of order) this.raster(raw.ground[k], s);
    for (const b of raw.buildings) if (b[1] < 25) for (const r of b[6]) this.addWall(r);
    for (const s of Object.values(raw.special)) this.addWall(s.foot);
    for (const f of raw.fences) { const p = f.slice(0, -1); for (let i = 0; i < p.length - 2; i += 2) this.wall(p[i] / 10, p[i + 1] / 10, p[i + 2] / 10, p[i + 3] / 10); }
    for (let i = 0; i < raw.trees.length; i += 3) this.post(raw.trees[i] / 10, raw.trees[i + 1] / 10, 0.3);
    for (let i = 0; i < raw.lamps.length; i += 4) this.post(raw.lamps[i] / 10, raw.lamps[i + 1] / 10, 0.18);
  }
  private key(x: number, z: number) { return (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048; }
  private cells(x0: number, z0: number, x1: number, z1: number, r: number, f: (k: number) => void) {
    for (let i = Math.floor((Math.min(x0, x1) - r) / CELL); i <= Math.floor((Math.max(x0, x1) + r) / CELL); i++)
      for (let j = Math.floor((Math.min(z0, z1) - r) / CELL); j <= Math.floor((Math.max(z0, z1) + r) / CELL); j++) f((i + 2048) * 4096 + j + 2048);
  }
  private addWall(r: number[]) { for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; this.wall(r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10); this.wall(r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10, this.tall); } }
  wall(x0: number, z0: number, x1: number, z1: number, into = this.walls) { this.cells(x0, z0, x1, z1, 0, (k) => { let a = into.get(k); if (!a) into.set(k, (a = [])); a.push(x0, z0, x1, z1); }); }
  /** Something that ends a sight line but, by itself, stops no car. */
  screen(x0: number, z0: number, x1: number, z1: number) { this.wall(x0, z0, x1, z1, this.tall); }
  post(x: number, z: number, r: number) { const k = this.key(x, z); let a = this.posts.get(k); if (!a) this.posts.set(k, (a = [])); a.push(x, z, r); }
  /** How far a sight line gets before a building stops it, 0..1. Keeps the camera out of walls. */
  sight(x0: number, z0: number, x1: number, z1: number): number {
    const dx = x1 - x0, dz = z1 - z0; let best = 1;
    this.cells(x0, z0, x1, z1, 0, (k) => { const w = this.tall.get(k); if (w) for (let i = 0; i < w.length; i += 4) { const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const qx = w[i] - x0, qz = w[i + 1] - z0, t = (qx * ez - qz * ex) / den, u = (qx * dz - qz * dx) / den; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; } });
    return best;
  }
  /** Contacts of a circle with walls and posts; the normal points towards the circle's centre. */
  contacts(x: number, z: number, r: number): Hit[] {
    const out: Hit[] = [];
    this.cells(x, z, x, z, r + 0.3, (k) => {
      const w = this.walls.get(k);
      if (w) for (let i = 0; i < w.length; i += 4) {
        const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], t = Math.max(0, Math.min(1, ((x - w[i]) * ex + (z - w[i + 1]) * ez) / (ex * ex + ez * ez || 1)));
        hit(w[i] + ex * t, w[i + 1] + ez * t, r);
      }
      const p = this.posts.get(k);
      if (p) for (let i = 0; i < p.length; i += 3) hit(p[i], p[i + 1], r + p[i + 2], p[i + 2]);
    });
    function hit(px: number, pz: number, reach: number, pr = 0) {
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d >= reach || d < 1e-4) return;
      const nx = dx / d, nz = dz / d; if (out.some((h) => h.nx * nx + h.nz * nz > 0.98)) return;
      out.push({ x: px + nx * pr, z: pz + nz * pr, nx, nz, depth: reach - d });
    }
    return out;
  }
  private raster(m: Mesh2, val: Surf) {
    const { v, i } = m, n = this.size, H = this.half, a = this.surf;
    for (let t = 0; t < i.length; t += 3) {
      const P = [0, 1, 2].map((k) => [v[2 * i[t + k]] / 10 + H, v[2 * i[t + k] + 1] / 10 + H]);
      const z0 = Math.max(0, Math.ceil(Math.min(P[0][1], P[1][1], P[2][1]) - 0.5)), z1 = Math.min(n - 1, Math.floor(Math.max(P[0][1], P[1][1], P[2][1]) - 0.5));
      for (let z = z0; z <= z1; z++) {
        const zc = z + 0.5; let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < 3; k++) { const A = P[k], B = P[(k + 1) % 3]; if (A[1] <= zc !== B[1] <= zc) { const x = A[0] + ((B[0] - A[0]) * (zc - A[1])) / (B[1] - A[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); } }
        const x0 = Math.max(0, Math.ceil(lo - 0.5)), x1 = Math.min(n, Math.floor(hi - 0.5) + 1); if (x1 > x0) a.fill(val, z * n + x0, z * n + x1);
      }
    }
  }
  surface(x: number, z: number): Surf { const i = Math.floor(x + this.half), j = Math.floor(z + this.half); return i < 0 || j < 0 || i >= this.size || j >= this.size ? Surf.Yard : this.surf[j * this.size + i]; }
  /** Nearest road within r metres. `s` is measured along the edge's own direction. */
  nearest(x: number, z: number, r = 60, ok: (e: Edge) => boolean = () => true): { edge: Edge; s: number; d: number; x: number; z: number; h: number } | null {
    let best: ReturnType<CityMap['nearest']> = null; const seen = new Set<number>();
    this.cells(x, z, x, z, r, (k) => { for (const id of this.edgeGrid.get(k) ?? []) { if (seen.has(id)) continue; seen.add(id); const e = this.edges[id]; if (!ok(e)) continue;
      for (let i = 0; i < e.cum.length - 1; i++) { const ax = e.pts[2 * i], az = e.pts[2 * i + 1], ex = e.pts[2 * i + 2] - ax, ez = e.pts[2 * i + 3] - az; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (d < r && (!best || d < best.d)) best = { edge: e, s: e.cum[i] + t * (e.cum[i + 1] - e.cum[i]), d, x: px, z: pz, h: Math.atan2(ez, ex) }; } } });
    return best;
  }
}
function push<K, V>(m: Map<K, V[]>, k: K, v: V) { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); }
/** The speed limit the player sees on the street found by `nearest`; 0 away from any street. */
export const shownLimit = (n: ReturnType<CityMap['nearest']>) => (n && n.d < n.edge.width / 2 + 3 ? n.edge.speed : 0);
/** Point and heading at distance s along an arc, moved `off` metres to the right of travel. */
export function along(a: Arc, s: number, off = 0): { x: number; z: number; h: number } {
  const e = a.edge, q = Math.max(0, Math.min(e.len, a.dir ? e.len - s : s)); let i = 0, hi = e.cum.length - 2; while (i < hi && e.cum[i + 1] < q) i++;
  const l = e.cum[i + 1] - e.cum[i] || 1, t = (q - e.cum[i]) / l, dx = (e.pts[2 * i + 2] - e.pts[2 * i]) / l, dz = (e.pts[2 * i + 3] - e.pts[2 * i + 1]) / l, k = a.dir ? -1 : 1;
  return { x: e.pts[2 * i] + dx * l * t - dz * k * off, z: e.pts[2 * i + 1] + dz * l * t + dx * k * off, h: Math.atan2(dz * k, dx * k) };
}
/** Sideways position of a lane's centre; lane 0 is the rightmost. */
export function laneOffset(a: Arc, lane: number): number {
  const e = a.edge, w = Math.min(3.6, e.width / Math.max(1, e.oneway ? e.lanes : a.lanes * 2));
  if (!e.oneway && e.lanes < 2) return e.width * 0.24;
  return e.oneway ? (e.lanes / 2 - 0.5 - lane) * w : (a.lanes - 0.5 - lane) * w;
}
