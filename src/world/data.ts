import type { Checkpoint, Line } from '../career/checkpoints';
import type { Place } from '../places';
import type { Stop } from '../taxi/stops';
import { Decks, heightOn } from './decks';
import { readVenues, type RawVenue, type Venue } from './venues';

export type Mesh2 = { v: number[]; i: number[] };
/** What stands and lies in one piece of the city. x = east, z = south, decimetres from the centre of Amir Temur square. */
export interface Detail {
  ground: Record<'road' | 'walk' | 'park' | 'yard' | 'water' | 'pitch', Mesh2> & { /** Car parks. */ lot?: Mesh2; /** Trodden ground between the houses of a mahalla. */ court?: Mesh2 }; /** Rows of marked bays in them: where each begins, its direction in degrees, how many lines, and 1 if the bays lie to the right of it. */ bays?: number[][];
  kerbs: number[][]; crossings: number[][]; trees: number[]; lamps: number[]; furniture: Record<string, number[][]>; fountains: number[][]; fences: number[][]; /** Yard walls of the mahallas as they are stored: x, z, and the way to the other end, four numbers each. They become fences when the square is read. */ walls?: number[];
  /** Dividers between two carriageways: width in decimetres, or 0 where it is only paint, then points. */
  medians?: number[][];
  /** height, base height, style, pitched roof, name, seed, rings */
  buildings: [number, number, number, number, number, number, number[][]][];
  special: Record<string, { ring: number[]; foot: number[]; h: number | null }>;
  /** Railway tracks: 1 where they cross a street, then points. */
  tracks?: number[][];
  /** The bridge of the metro: colour, then for both ends x, z, height and how far the deck reaches to either side of the track. Its pillars: x, z, degrees, height, width of the bridge, colour. Its stations: x, z, degrees, height, colour, 1 if there is a hall below. */
  decks?: number[][]; piers?: number[][]; halls?: number[][];
}
/** The streets and names of the whole map, see tools/bake-city.py. */
export interface Streets {
  half: number; source: string; names: [string, string, string][]; nodes: number[];
  /** a, b, class, one-way, lanes, width dm, speed limit, name, is-link, points dm, and for a street that leaves the ground its height in dm at even steps from end to end */
  edges: [number, number, number, number, number, number, number, number, number, number[], number[]?][];
  signals: [number, number, number, number, number][];
  places: [string, string, string, number, number, string][];
}
/** A city whose detail comes in squares while the player drives. What would need the detail of every square is worked out beforehand by tools/bake-roadside.mjs. */
export interface Squares {
  /** Side of a square in metres, and the column and row of each square there is. */
  tile: number; tiles: number[];
  /** Kilometres of street one can drive on. */
  drivable: number;
  lots: Place[];
  /** Outlines for the map on the screen, coarser than the ground itself. */
  cover: { park: number[][]; water: number[][] };
  /** Real shops, cafés and other public places, from tools/bake-venues.py. */
  venues: RawVenue[];
  checkpoints: Checkpoint[]; lines: Line[]; stops: Stop[]; cafes: Stop[];
}
export type RawMap = Streets & (Detail | Squares);
export interface Edge {
  id: number; a: number; b: number; cls: number; oneway: boolean; lanes: number; width: number; speed: number; name: number; link: boolean;
  pts: Float32Array; cum: Float32Array; len: number; /** Its height above the ground at even steps, on a bridge or an underpass. */ h?: Float32Array;
}
/** One direction of travel along an edge. */
export interface Arc { id: number; edge: Edge; dir: 0 | 1; from: number; to: number; lanes: number; signal?: { s: number; group: number; phase: number }; out: Arc[]; twin?: Arc }
export const SERVICE = 7;
export const enum Surf { Yard, Road, Walk, Park, Water, Pitch, Lot }
export interface Hit { x: number; z: number; nx: number; nz: number; depth: number }

const CELL = 16, STREET_CELL = 40;
/** Calls `f` with every cell that a box around two points, `r` metres larger on each side, touches. */
function cells(x0: number, z0: number, x1: number, z1: number, r: number, f: (k: number) => void) {
  for (let i = Math.floor((Math.min(x0, x1) - r) / CELL); i <= Math.floor((Math.max(x0, x1) + r) / CELL); i++)
    for (let j = Math.floor((Math.min(z0, z1) - r) / CELL); j <= Math.floor((Math.max(z0, z1) + r) / CELL); j++) f((i + 2048) * 4096 + j + 2048);
}
/** Things a car or a look runs into. */
class Solids {
  readonly walls = new Map<number, number[]>(); readonly tall = new Map<number, number[]>(); readonly posts = new Map<number, number[]>();
  private x0 = Infinity; private z0 = Infinity; private x1 = -Infinity; private z1 = -Infinity;
  private reach(x: number, z: number) { this.x0 = Math.min(this.x0, x - 1); this.z0 = Math.min(this.z0, z - 1); this.x1 = Math.max(this.x1, x + 1); this.z1 = Math.max(this.z1, z + 1); }
  near(x0: number, z0: number, x1: number, z1: number, r: number) { return Math.min(x0, x1) - r < this.x1 && Math.max(x0, x1) + r > this.x0 && Math.min(z0, z1) - r < this.z1 && Math.max(z0, z1) + r > this.z0; }
  wall(x0: number, z0: number, x1: number, z1: number, into = this.walls) { this.reach(x0, z0); this.reach(x1, z1); cells(x0, z0, x1, z1, 0, (k) => { let a = into.get(k); if (!a) into.set(k, (a = [])); a.push(x0, z0, x1, z1); }); }
  post(x: number, z: number, r: number) { this.reach(x, z); cells(x, z, x, z, 0, (k) => { let a = this.posts.get(k); if (!a) this.posts.set(k, (a = [])); a.push(x, z, r); }); }
}
/** One piece of the city as the rules see it. A small map is a single piece. */
export class Square extends Solids {
  /** Surface type per square metre. */
  readonly surf: Uint8Array;
  constructor(readonly raw: Detail, /** Its north-western corner. */ readonly x: number, readonly z: number, readonly size: number) {
    super(); this.surf = new Uint8Array(size * size);
    const order: [keyof Detail['ground'], Surf][] = [['park', Surf.Park], ['pitch', Surf.Pitch], ['lot', Surf.Lot], ['walk', Surf.Walk], ['water', Surf.Water], ['road', Surf.Road]];
    for (const [k, s] of order) { const m = raw.ground[k]; if (m) this.raster(m, s); }
    for (const b of raw.buildings) if (b[1] < 25) for (const r of b[6]) this.house(r);
    for (const s of Object.values(raw.special)) this.house(s.foot);
    for (const f of raw.fences) { const p = f.slice(0, -1); for (let i = 0; i < p.length - 2; i += 2) this.wall(p[i] / 10, p[i + 1] / 10, p[i + 2] / 10, p[i + 3] / 10); }
    for (const [w, ...p] of raw.medians ?? []) if (w) for (const o of w > 12 ? [-w / 2, w / 2] : [0]) for (let i = 0; i < p.length - 2; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) || 1, nx = (-(p[i + 3] - p[i + 1]) / l) * o, nz = ((p[i + 2] - p[i]) / l) * o; this.wall((p[i] + nx) / 10, (p[i + 1] + nz) / 10, (p[i + 2] + nx) / 10, (p[i + 3] + nz) / 10); }
    for (let i = 0; i < raw.trees.length; i += 3) this.post(raw.trees[i] / 10, raw.trees[i + 1] / 10, raw.trees[i + 2] === 2 ? 0.45 : 0.3);
    for (let i = 0; i < raw.lamps.length; i += 4) this.post(raw.lamps[i] / 10, raw.lamps[i + 1] / 10, 0.18);
    for (const [x, z, a, , w] of raw.piers ?? []) for (const v of w > 75 ? [23 - w / 2, w / 2 - 23] : [0]) this.post((x - Math.sin((a * Math.PI) / 180) * v) / 10, (z + Math.cos((a * Math.PI) / 180) * v) / 10, 1.1);
    for (const [x, z, a, , , room] of raw.halls ?? []) if (room) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); this.house([[-220, -75], [220, -75], [220, 75], [-220, 75]].flatMap(([u, v]) => [x + c * u - s * v, z + s * u + c * v])); }
  }
  holds(x: number, z: number) { return x >= this.x && z >= this.z && x < this.x + this.size && z < this.z + this.size; }
  at(x: number, z: number): Surf { return this.holds(x, z) ? this.surf[Math.floor(z - this.z) * this.size + Math.floor(x - this.x)] : Surf.Yard; }
  private house(r: number[]) { for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; this.wall(r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10); this.wall(r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10, this.tall); } }
  private raster(m: Mesh2, val: Surf) {
    const { v, i } = m, n = this.size, a = this.surf;
    for (let t = 0; t < i.length; t += 3) {
      const P = [0, 1, 2].map((k) => [v[2 * i[t + k]] / 10 - this.x, v[2 * i[t + k] + 1] / 10 - this.z]);
      const z0 = Math.max(0, Math.ceil(Math.min(P[0][1], P[1][1], P[2][1]) - 0.5)), z1 = Math.min(n - 1, Math.floor(Math.max(P[0][1], P[1][1], P[2][1]) - 0.5));
      for (let z = z0; z <= z1; z++) {
        const zc = z + 0.5; let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < 3; k++) { const A = P[k], B = P[(k + 1) % 3]; if (A[1] <= zc !== B[1] <= zc) { const x = A[0] + ((B[0] - A[0]) * (zc - A[1])) / (B[1] - A[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); } }
        const x0 = Math.max(0, Math.ceil(lo - 0.5)), x1 = Math.min(n, Math.floor(hi - 0.5) + 1); if (x1 > x0) a.fill(val, z * n + x0, z * n + x1);
      }
    }
  }
}
export class CityMap {
  readonly edges: Edge[]; readonly arcs: Arc[] = []; readonly nodes: Float32Array; readonly half: number;
  /** The directions of each edge, by its number. */
  readonly arcsOf: Arc[][];
  /** The bridges and underpasses. */
  readonly decks: Decks;
  /** The pieces that are there now. */
  readonly squares = new Map<number, Square>();
  /** Set when the detail comes in squares. */
  readonly city: Squares | null; readonly venues: readonly Venue[]; private readonly known = new Set<number>();
  private readonly extra = new Solids(); private readonly streets: { x: number; z: number; w: number; h: number; from: Uint32Array; ids: Uint32Array };
  constructor(readonly raw: RawMap) {
    this.half = raw.half; this.nodes = Float32Array.from(raw.nodes, (v) => v / 10);
    this.edges = raw.edges.map((e, id) => {
      const pts = Float32Array.from(e[9], (v) => v / 10), cum = new Float32Array(pts.length / 2);
      for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
      return { id, a: e[0], b: e[1], cls: e[2], oneway: !!e[3], lanes: e[4], width: e[5] / 10, speed: e[6], name: e[7], link: !!e[8], pts, cum, len: cum[cum.length - 1], ...(e[10] && { h: Float32Array.from(e[10], (v) => v / 10) }) };
    });
    const from: Arc[][] = Array.from({ length: this.nodes.length / 2 }, () => []);
    this.arcsOf = this.edges.map((e) => {
      const fwd: Arc = { id: this.arcs.length, edge: e, dir: 0, from: e.a, to: e.b, lanes: e.oneway ? e.lanes : Math.max(1, e.lanes >> 1), out: [] }; this.arcs.push(fwd); from[e.a].push(fwd); if (e.oneway) return [fwd];
      const back: Arc = { ...fwd, id: this.arcs.length, dir: 1, from: e.b, to: e.a, out: [], twin: fwd }; fwd.twin = back; this.arcs.push(back); from[e.b].push(back); return [fwd, back];
    });
    for (const a of this.arcs) a.out = from[a.to].filter((o) => o.edge !== a.edge);
    for (const [e, d, s, group, phase] of raw.signals) { const a = this.arcsOf[e]?.[d]; if (a) a.signal = { s: s / 10, group, phase }; }
    this.streets = this.index(); this.decks = new Decks(this.edges); this.decks.over = (of, x, z) => this.edgesIn(x - 1, z - 1, x + 1, z + 1).some((e) => e !== of && e.a !== of.a && e.b !== of.a && e.a !== of.b && e.b !== of.b && e.cls !== SERVICE && (() => { const n = this.nearest(x, z, e.width / 2 + 1, (o) => o === e); return !!n && heightOn(e, n.s) > -1; })()); this.venues = 'venues' in raw ? readVenues(raw.venues) : [];
    if ('tile' in raw) { this.city = raw; for (let i = 0; i < raw.tiles.length; i += 2) this.known.add(slot(raw.tiles[i], raw.tiles[i + 1])); }
    else { this.city = null; this.squares.set(0, new Square(raw, -raw.half, -raw.half, raw.half * 2)); }
  }
  /** Puts the detail of a square of the city in its place. */
  attach(i: number, j: number, raw: Detail): Square { const T = this.city!.tile, q = new Square(raw, i * T, j * T, T); this.squares.set(slot(i, j), q); return q; }
  detach(i: number, j: number) { this.squares.delete(slot(i, j)); }
  /** Is there a square of the city here, loaded or not? */
  exists(i: number, j: number) { return this.known.has(slot(i, j)); }
  private squareAt(x: number, z: number): Square | undefined { if (!this.city) return this.squares.get(0); const T = this.city.tile; return this.squares.get(slot(Math.floor(x / T), Math.floor(z / T))); }

  /** Which edges pass through each cell, packed into two arrays: a city has too many cells for a list each. */
  private index() {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; const C = STREET_CELL;
    for (const { pts } of this.edges) for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    const x = Math.floor(x0 / C), z = Math.floor(z0 / C), w = Math.floor(x1 / C) - x + 1, h = Math.floor(z1 / C) - z + 1, from = new Uint32Array(w * h + 1), last = new Int32Array(w * h).fill(-1);
    const each = (f: (cell: number, id: number) => void) => { last.fill(-1); for (const { id, pts } of this.edges) for (let i = 0; i < pts.length - 2; i += 2) {
      const a = Math.floor(Math.min(pts[i], pts[i + 2]) / C) - x, b = Math.floor(Math.max(pts[i], pts[i + 2]) / C) - x, c = Math.floor(Math.min(pts[i + 1], pts[i + 3]) / C) - z, d = Math.floor(Math.max(pts[i + 1], pts[i + 3]) / C) - z;
      for (let u = a; u <= b; u++) for (let v = c; v <= d; v++) { const k = u * h + v; if (last[k] !== id) { last[k] = id; f(k, id); } } } };
    each((k) => from[k + 1]++); for (let i = 0; i < w * h; i++) from[i + 1] += from[i];
    const ids = new Uint32Array(from[w * h]), next = from.slice(); each((k, id) => { ids[next[k]++] = id; }); return { x, z, w, h, from, ids };
  }
  /** Every edge that may come into this box, each once. */
  edgesIn(x0: number, z0: number, x1: number, z1: number): Edge[] {
    const { x, z, w, h, from, ids } = this.streets, C = STREET_CELL, seen = new Set<number>(), out: Edge[] = [];
    for (let u = Math.max(0, Math.floor(x0 / C) - x); u <= Math.min(w - 1, Math.floor(x1 / C) - x); u++) for (let v = Math.max(0, Math.floor(z0 / C) - z); v <= Math.min(h - 1, Math.floor(z1 / C) - z); v++)
      for (let k = from[u * h + v]; k < from[u * h + v + 1]; k++) if (!seen.has(ids[k])) { seen.add(ids[k]); out.push(this.edges[ids[k]]); }
    return out;
  }
  wall(x0: number, z0: number, x1: number, z1: number) { this.extra.wall(x0, z0, x1, z1); }
  /** Something that ends a sight line but, by itself, stops no car. */
  screen(x0: number, z0: number, x1: number, z1: number) { this.extra.wall(x0, z0, x1, z1, this.extra.tall); }
  post(x: number, z: number, r: number) { this.extra.post(x, z, r); }
  private around(x0: number, z0: number, x1: number, z1: number, r: number): Solids[] { return [...this.squares.values(), this.extra].filter((s) => s.near(x0, z0, x1, z1, r)); }
  /** How far a sight line gets before a building stops it, 0..1. Keeps the camera out of walls. */
  sight(x0: number, z0: number, x1: number, z1: number): number {
    const dx = x1 - x0, dz = z1 - z0; let best = 1;
    for (const { tall } of this.around(x0, z0, x1, z1, 0)) cells(x0, z0, x1, z1, 0, (k) => { const w = tall.get(k); if (w) for (let i = 0; i < w.length; i += 4) { const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const qx = w[i] - x0, qz = w[i + 1] - z0, t = (qx * ez - qz * ex) / den, u = (qx * dz - qz * dx) / den; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; } });
    return best;
  }
  /** Contacts of a circle with walls and posts; the normal points towards the circle's centre. `y` is how high whoever moves there is: up on a bridge nothing of the ground is in the way. */
  contacts(x: number, z: number, r: number, y = 0): Hit[] {
    const out: Hit[] = this.decks.near(x, z).length ? this.decks.contacts(x, z, r, y) : []; if (Math.abs(y) > 1.2) return out;
    for (const { walls, posts } of this.around(x, z, x, z, r + 0.3)) cells(x, z, x, z, r + 0.3, (k) => {
      const w = walls.get(k);
      if (w) for (let i = 0; i < w.length; i += 4) {
        const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], t = Math.max(0, Math.min(1, ((x - w[i]) * ex + (z - w[i + 1]) * ez) / (ex * ex + ez * ez || 1)));
        hit(w[i] + ex * t, w[i + 1] + ez * t, r);
      }
      const p = posts.get(k);
      if (p) for (let i = 0; i < p.length; i += 3) hit(p[i], p[i + 1], r + p[i + 2], p[i + 2]);
    });
    function hit(px: number, pz: number, reach: number, pr = 0) {
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d >= reach || d < 1e-4) return;
      const nx = dx / d, nz = dz / d; if (out.some((h) => h.nx * nx + h.nz * nz > 0.98)) return;
      out.push({ x: px + nx * pr, z: pz + nz * pr, nx, nz, depth: reach - d });
    }
    return out;
  }
  /** Contacts with the edge of the city for a point that has come closer than `gap` metres to it. */
  limits(x: number, z: number, gap: number): Hit[] {
    const out: Hit[] = [], put = (nx: number, nz: number, depth: number) => { if (depth > 0) out.push({ x, z, nx, nz, depth }); };
    if (!this.city) { const H = this.half - gap; put(-1, 0, x - H); put(1, 0, -H - x); put(0, -1, z - H); put(0, 1, -H - z); return out; }
    const T = this.city.tile, i = Math.floor(x / T), j = Math.floor(z / T);
    if (!this.exists(i + 1, j)) put(-1, 0, x - (i + 1) * T + gap); if (!this.exists(i - 1, j)) put(1, 0, i * T + gap - x);
    if (!this.exists(i, j + 1)) put(0, -1, z - (j + 1) * T + gap); if (!this.exists(i, j - 1)) put(0, 1, j * T + gap - z);
    return out;
  }
  /** Is this point in the city and at least `gap` metres from its edge? */
  holds(x: number, z: number, gap = 0) { return (!this.city || this.exists(Math.floor(x / this.city.tile), Math.floor(z / this.city.tile))) && !this.limits(x, z, gap).length; }
  /** The height of the street nearest to a point, for someone who is set down there. */
  deckAt(x: number, z: number): number { if (!this.decks.near(x, z).length) return 0; const n = this.nearest(x, z, 20); return n ? heightOn(n.edge, n.s) : 0; }
  /** How high the roadway is that someone at the height `y` stands on: 0 on the ground. */
  level(x: number, z: number, y: number): number { return this.decks.near(x, z).length ? this.decks.at(x, z, y) ?? 0 : 0; }
  /** Where the ground has not been loaded yet, the streets still tell road from yard. */
  surface(x: number, z: number, y = 0): Surf {
    if (this.decks.near(x, z).length && this.decks.at(x, z, y) !== null) return Surf.Road;
    const q = this.squareAt(x, z);
    if (q) return q.at(x, z);
    const n = this.nearest(x, z, 20); return n && n.d < n.edge.width / 2 ? Surf.Road : Surf.Yard;
  }
  /** Nearest road within r metres. `s` is measured along the edge's own direction. */
  nearest(x: number, z: number, r = 60, ok: (e: Edge) => boolean = () => true, /** Leaves out streets that pass far above or below this height. */ y?: number): { edge: Edge; s: number; d: number; x: number; z: number; h: number } | null {
    let best: ReturnType<CityMap['nearest']> = null;
    for (const e of this.edgesIn(x - r, z - r, x + r, z + r)) { if (!ok(e)) continue;
      for (let i = 0; i < e.cum.length - 1; i++) { const ax = e.pts[2 * i], az = e.pts[2 * i + 1], ex = e.pts[2 * i + 2] - ax, ez = e.pts[2 * i + 3] - az; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(x - px, z - pz); if (d < r && (!best || d < best.d) && (y === undefined || !e.h && Math.abs(y) < 3 || Math.abs(heightOn(e, e.cum[i] + t * (e.cum[i + 1] - e.cum[i])) - y) < 3)) best = { edge: e, s: e.cum[i] + t * (e.cum[i + 1] - e.cum[i]), d, x: px, z: pz, h: Math.atan2(ez, ex) }; } }
    return best;
  }
}
/** Column and row of a square as one number. */
const slot = (i: number, j: number) => (i + 512) * 1024 + j + 512;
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
