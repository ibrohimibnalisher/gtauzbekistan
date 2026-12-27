import { G } from '../car/physics';
import type { Route } from '../world/route';
import DATA from './tracks.json';

export type TrackId = string;
interface Raw { id: TrackId; points: number[] }
/** A place on the track: metres from the line along the middle, and to the right of it. */
export interface Spot { s: number; off: number }

/** The racing line keeps this far from the edge of the free road, in metres. */
const MARGIN = 1.7;
/** Drivers of the game brake no harder than this, in m/s². */
const BRAKING = 4.2;

/**
 * A closed way through real streets. The points come from tools/bake-tracks.mjs, about 5 m apart in the direction of
 * the race; the first one is on the line. A new track is a new row there and needs no code.
 */
export class Track {
  readonly id: TrackId; readonly n: number;
  readonly x: Float64Array; readonly z: Float64Array;
  /** Metres from the line to each point, and once round. */
  readonly cum: Float64Array; readonly len: number;
  /** Free road to the left and to the right of the middle at each point. */
  readonly left: Float64Array; readonly right: Float64Array;
  /** The way a good driver takes, in metres to the right of the middle, and how sharply it bends (1/m). */
  readonly line: Float64Array; readonly bend: Float64Array;
  constructor({ id, points }: Raw) {
    const n = (this.n = points.length / 4), row = (k: number) => Float64Array.from({ length: n }, (_, i) => points[4 * i + k] / 10);
    this.id = id; this.x = row(0); this.z = row(1); this.left = row(2); this.right = row(3); this.cum = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.cum[i + 1] = this.cum[i] + Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]); }
    this.len = this.cum[n]; this.line = this.relax(); this.bend = this.bends();
  }
  private wrapS(s: number) { return ((s % this.len) + this.len) % this.len; }
  /** The point before `s`, and how far on towards the next one it is, 0 to 1. */
  private find(s: number): [number, number] {
    const q = this.wrapS(s); let a = 0, b = this.n; while (b - a > 1) { const m = (a + b) >> 1; if (this.cum[m] <= q) a = m; else b = m; }
    return [a, (q - this.cum[a]) / (this.cum[a + 1] - this.cum[a])];
  }
  private blend(list: Float64Array, s: number) { const [i, t] = this.find(s); return list[i] * (1 - t) + list[(i + 1) % this.n] * t; }
  /** The way right of point `i`, square to the track there. */
  private side(i: number): [number, number] { const { x, z, n } = this, a = (i + n - 1) % n, b = (i + 1) % n, dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; }
  /** A place on the track and the way the track leads there. */
  at(s: number, off = 0): { x: number; z: number; h: number } {
    const [i, t] = this.find(s), j = (i + 1) % this.n, [ax, az] = this.side(i), [bx, bz] = this.side(j), nx = ax * (1 - t) + bx * t, nz = az * (1 - t) + bz * t;
    return { x: this.x[i] * (1 - t) + this.x[j] * t + nx * off, z: this.z[i] * (1 - t) + this.z[j] * t + nz * off, h: Math.atan2(-nx, nz) };
  }
  room(s: number) { return { left: this.blend(this.left, s), right: this.blend(this.right, s) }; }
  /** Where a good driver would be. */
  lineAt(s: number) { return this.blend(this.line, s); }
  /** The closest place on the track no more than `back` metres behind and `ahead` metres past `from`. `s` is not wrapped. */
  spot(x: number, z: number, from: number, back = 30, ahead = 45): Spot & { away: number } {
    let best = { s: from, off: 0, away: Infinity }; const [first] = this.find(from - back), lap = Math.floor((from - back) / this.len) * this.len;
    for (let k = 0, i = first, base = lap; base + this.cum[i] < from + ahead && k < this.n; k++) {
      const j = (i + 1) % this.n, ex = this.x[j] - this.x[i], ez = this.z[j] - this.z[i], l2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - this.x[i]) * ex + (z - this.z[i]) * ez) / l2)), dx = x - this.x[i] - ex * t, dz = z - this.z[i] - ez * t, away = Math.hypot(dx, dz);
      if (away < best.away) { const [nx, nz] = this.side(i), [mx, mz] = this.side(j); best = { s: base + this.cum[i] + Math.sqrt(l2) * t, off: dx * (nx * (1 - t) + mx * t) + dz * (nz * (1 - t) + mz * t), away }; }
      i = j; if (!i) base += this.len;
    }
    return best;
  }
  /** Pulls the line tight inside the free road, like a rubber band. */
  private relax() {
    const { n, x, z } = this, off = new Float64Array(n), side = Array.from({ length: n }, (_, i) => this.side(i)); let px = 0, pz = 0;
    for (const step of [8, 4, 2, 1]) for (let round = 0; round < 60; round++) for (let i = 0; i < n; i++) {
      const a = (i + n - step) % n, b = (i + step) % n, [nx, nz] = side[i]; px = (x[a] + side[a][0] * off[a] + x[b] + side[b][0] * off[b]) / 2; pz = (z[a] + side[a][1] * off[a] + z[b] + side[b][1] * off[b]) / 2;
      const lo = Math.min(0, MARGIN - this.left[i]), hi = Math.max(0, this.right[i] - MARGIN); off[i] = Math.max(lo, Math.min(hi, (px - x[i]) * nx + (pz - z[i]) * nz));
    }
    return off;
  }
  private bends() {
    const { n } = this, P = Array.from({ length: n }, (_, i) => { const [nx, nz] = this.side(i); return [this.x[i] + nx * this.line[i], this.z[i] + nz * this.line[i]]; });
    return Float64Array.from({ length: n }, (_, i) => { const [ax, az] = P[(i + n - 2) % n], [bx, bz] = P[i], [cx, cz] = P[(i + 2) % n], u = Math.hypot(bx - ax, bz - az), v = Math.hypot(cx - bx, cz - bz), w = Math.hypot(cx - ax, cz - az) || 1; return (2 * Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax))) / (u * v * w || 1); });
  }
  /** The speed in m/s a car with this grip can carry at each point, braking for the bends ahead included. */
  pace(grip: number): Float64Array {
    const { n } = this, v = Float64Array.from(this.bend, (k) => Math.min(90, Math.sqrt((0.6 * grip * G) / Math.max(1e-4, k))));
    for (let i = 2 * n - 1; i >= 0; i--) { const a = i % n, b = (a + 1) % n; v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * BRAKING * Math.min(1, grip) * (this.cum[a + 1] - this.cum[a]))); }
    return v;
  }
  paceAt(pace: Float64Array, s: number) { return this.blend(pace, s); }
  /** The lap as the navigator draws it, and some of the next one, so that the way does not end at the line. */
  route(): Route {
    const more = Math.min(this.n, 60), total = this.n + more, pts = new Float32Array(2 * total), cum = new Float32Array(total);
    for (let i = 0; i < total; i++) { const s = this.cum[i % this.n] + (i >= this.n ? this.len : 0), p = this.at(s, this.line[i % this.n]); pts[2 * i] = p.x; pts[2 * i + 1] = p.z; cum[i] = s; }
    return { pts, cum, len: cum[total - 1], arcs: [], tx: this.x[0], tz: this.z[0] };
  }
}
export const TRACKS: readonly Track[] = (DATA as Raw[]).map((r) => new Track(r));
export const trackById = (id: TrackId) => TRACKS.find((t) => t.id === id);
