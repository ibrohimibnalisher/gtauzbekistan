import type { Edge, Hit } from './data';

/** Streets that leave the ground: flyovers with their ramps, and roads that dive under others. tools/heights.py works out how high they lie. Knows nothing about graphics. */
export interface Deck { edge: Edge; h: Float32Array; top: number; bottom: number; /** Does it break off at its beginning or its end, with no street going on at that height? */ cut: [boolean, boolean] }
/** How far the roadway reaches beyond its lanes, to the parapet. */
export const RIM = 0.45;
/** Up to this height a ramp is a bank with walls; higher up one can pass under it. */
export const BANK = 3.3;
/** Two roadways side by side at one height leave a gap between them: each is paved this much wider there. */
export const JOIN = 0.5;
const CELL = 40, OUT = 0.5, CLIFF = 0.7;
/** Whoever is up there does not fall as soon as a wheel is past the edge: the parapet pushes back first, or the roadway beside it takes over. */
const HOLD = 3;
export function heightOn(e: Edge, s: number): number { const h = e.h; if (!h) return 0; const q = Math.max(0, Math.min(1, s / e.len)) * (h.length - 1), i = Math.min(h.length - 2, Math.floor(q)); return h[i] + (h[i + 1] - h[i]) * (q - i); }

/** Where a point lies beside an edge: metres along it, to the right of it, and past its end. */
function beside(e: Edge, x: number, z: number) {
  let best = { s: 0, off: 0, d: Infinity, past: 0, nx: 0, nz: 0 };
  for (let i = 0; i < e.cum.length - 1; i++) {
    const ax = e.pts[2 * i], az = e.pts[2 * i + 1], l = e.cum[i + 1] - e.cum[i] || 1, dx = (e.pts[2 * i + 2] - ax) / l, dz = (e.pts[2 * i + 3] - az) / l, q = (x - ax) * dx + (z - az) * dz, t = Math.max(0, Math.min(l, q)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best.d) best = { s: e.cum[i] + t, off: (z - az) * dx - (x - ax) * dz, d, past: i === 0 && q < 0 ? -q : i === e.cum.length - 2 && q > l ? q - l : 0, nx: -dz, nz: dx };
  }
  return best;
}
/** How far outside a roadway a point is, past its edge or its end; 0 on it. */
function beyond(e: Edge, b: ReturnType<typeof beside>): number { return Math.max(0, Math.abs(b.off) - e.width / 2 - RIM - 0.05, b.d - e.width / 2 - RIM - 0.7, b.past - 0.6); }
function point(e: Edge, s: number) { let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const t = (s - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1] || 1); return { x: e.pts[2 * i - 2] + (e.pts[2 * i] - e.pts[2 * i - 2]) * t, z: e.pts[2 * i - 1] + (e.pts[2 * i + 1] - e.pts[2 * i - 1]) * t }; }
export class Decks {
  readonly all: Deck[]; private readonly sunk: Deck[]; private readonly grid = new Map<number, Deck[]>();
  constructor(edges: readonly Edge[]) {
    this.all = edges.filter((e) => e.h).map((edge) => ({ edge, h: edge.h!, top: Math.max(...edge.h!), bottom: Math.min(...edge.h!), cut: [false, false] })); this.sunk = this.all.filter((d) => d.bottom < -1);
    const ends = new Map<number, [Edge, number][]>(); for (const e of edges) for (const [n, s] of [[e.a, 0], [e.b, e.len]]) { const l = ends.get(n); if (l) l.push([e, heightOn(e, s)]); else ends.set(n, [[e, heightOn(e, s)]]); }
    for (const d of this.all) for (const i of [0, 1]) { const e = d.edge, h = heightOn(e, i * e.len); d.cut[i] = Math.abs(h) > CLIFF && !ends.get(i ? e.b : e.a)!.some(([o, y]) => o !== e && Math.abs(y - h) < CLIFF); }
    for (const d of this.all) { const { pts, width } = d.edge, r = width / 2 + 3, seen = new Set<number>(); for (let i = 0; i + 3 < pts.length; i += 2) for (let u = Math.floor((Math.min(pts[i], pts[i + 2]) - r) / CELL); u <= Math.floor((Math.max(pts[i], pts[i + 2]) + r) / CELL); u++) for (let v = Math.floor((Math.min(pts[i + 1], pts[i + 3]) - r) / CELL); v <= Math.floor((Math.max(pts[i + 1], pts[i + 3]) + r) / CELL); v++) { const k = (u + 2048) * 4096 + v + 2048; if (seen.has(k)) continue; seen.add(k); const a = this.grid.get(k); if (a) a.push(d); else this.grid.set(k, [d]); } }
  }
  /** Is there an underpass within `r` metres? */
  pit(x: number, z: number, r: number) { return this.sunk.some(({ edge: { pts } }) => Math.hypot(pts[0] - x, pts[1] - z) < r || Math.hypot(pts[pts.length - 2] - x, pts[pts.length - 1] - z) < r); }
  near(x: number, z: number): readonly Deck[] { return this.grid.get((Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048) ?? []; }
  /** The height of the raised or sunken roadway under someone who is at the height `y`, or null when they stand on the ground. Of two roads one over the other it is the nearer one. */
  at(x: number, z: number, y: number): number | null {
    let best: number | null = null, off = Infinity, solid = false;
    for (const { edge } of this.near(x, z)) { const b = beside(edge, x, z); const h = heightOn(edge, b.s), far = beyond(edge, b); if (far > (Math.abs(h) > 0.8 && Math.abs(h - y) < 0.5 ? HOLD : 0)) continue; if (h < BANK && !(h < -0.06 && this.over(edge, b.s))) solid = true; const miss = Math.abs(h - y) + far; if (miss < off) { off = miss; best = h; } }
    // Under a high bridge, or on the street over an underpass, the ground is a place to stand on as well.
    if (best === null || (!solid && Math.abs(y) < off) || (best > y && off > 1.6)) return null; return best;
  }
  /** Is there a street or the ground over a sunken one here? */
  over(of: Edge, s: number): boolean { const { under } = of; if (under) for (let i = 0; i < under.length; i += 2) if (s >= under[i] && s <= under[i + 1]) return true; return false; }
  /** Is this point on the roadway of another street that lies at about the same height? Then there is no parapet. */
  open(of: Edge, x: number, z: number, y: number, more = 0): boolean {
    for (const { edge } of this.near(x, z)) { if (edge === of) continue; const b = beside(edge, x, z); if (b.past <= 0.8 && Math.abs(b.off) < edge.width / 2 + RIM + more && b.d < edge.width / 2 + RIM + more + 1 && Math.abs(heightOn(edge, b.s) - y) < 1.2) return true; }
    return false;
  }
  /** Parapets for whoever drives up there or down there, and the walls of ramps for whoever is on the ground beside them. */
  contacts(x: number, z: number, r: number, y: number): Hit[] {
    const out: Hit[] = [];
    for (const { edge, cut } of this.near(x, z)) {
      const b = beside(edge, x, z), rim = edge.width / 2 + RIM; if ((cut[0] || cut[1]) && Math.abs(b.off) < rim) this.end(out, edge, cut, b, x, z, r, y); if (b.past > 0.3 || Math.abs(b.off) > rim + OUT + r) continue;
      const h = heightOn(edge, b.s), side = b.off < 0 ? -1 : 1, nx = b.nx * side, nz = b.nz * side; if (Math.abs(h) < 0.45) continue;
      const on = Math.abs(h - y) < 1.3, ax = x - b.nx * b.off, az = z - b.nz * b.off;
      if (on) { const deep = Math.abs(b.off) - (rim - r); if (deep > 0 && deep < 2.5 && !this.open(edge, ax + nx * (rim + 0.7), az + nz * (rim + 0.7), h)) out.push({ x: ax + nx * rim, z: az + nz * rim, nx: -nx, nz: -nz, depth: deep }); }
      else if (Math.abs(y) < 1 && (h < 0 ? !this.over(edge, b.s) : h < BANK)) {
        if (h > 1.6 && Math.abs(b.off) < rim - 0.5) { const up = heightOn(edge, b.s + 2) > heightOn(edge, b.s - 2) ? 1 : -1; out.push({ x, z, nx: b.nz * up, nz: -b.nx * up, depth: 0.2 }); continue; } // from below, where the bridge comes down to its bank
        const wall = rim + OUT * 0.6, deep = wall + r - Math.abs(b.off); if (deep > 0 && deep < 2 + r && !this.open(edge, ax + nx * (rim + 0.7), az + nz * (rim + 0.7), y)) out.push({ x: ax + nx * wall, z: az + nz * wall, nx, nz, depth: deep }); }
    }
    if (Math.abs(y) > 0.8 && !out.length) this.back(out, x, z, y); return out;
  }
  /** At a junction on a bridge no parapet runs round the corners: whoever slips out there is pushed back to the nearest roadway. */
  private back(out: Hit[], x: number, z: number, y: number) {
    let gap = HOLD, to: Hit | null = null;
    for (const { edge } of this.near(x, z)) { const b = beside(edge, x, z), far = beyond(edge, b); if (Math.abs(heightOn(edge, b.s) - y) > 0.5) continue; if (far < 0.4) return; if (far < gap) { const p = point(edge, b.s), l = Math.hypot(p.x - x, p.z - z) || 1; gap = far; to = { x, z, nx: (p.x - x) / l, nz: (p.z - z) / l, depth: far }; } }
    if (to) out.push(to);
  }
  /** The wall across a roadway that breaks off, for either side of it. */
  private end(out: Hit[], edge: Edge, cut: [boolean, boolean], b: ReturnType<typeof beside>, x: number, z: number, r: number, y: number) {
    const late = b.s > edge.len / 2; if (!cut[late ? 1 : 0]) return;
    const h = heightOn(edge, b.s), to = late ? edge.len - b.s - b.past : b.s - b.past, k = late ? -1 : 1, on = Math.abs(h - y) < 1.3, dx = b.nz * k, dz = -b.nx * k; if (!on && !(Math.abs(y) < 1 && h < BANK && !(h < 0 && this.over(edge, b.s)))) return;
    const depth = on ? r - to : r + to; if (depth > 0 && depth < 2.5 && (on || to < 0.5)) out.push({ x: x - dx * to, z: z - dz * to, nx: on ? dx : -dx, nz: on ? dz : -dz, depth });
  }
}
