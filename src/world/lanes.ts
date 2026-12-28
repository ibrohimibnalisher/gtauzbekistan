import { along, laneOffset, SERVICE, type Arc, type CityMap, type Edge } from './data';
import { heightOn } from './decks';
import { wrap } from './route';

export interface Spot { x: number; z: number; h: number }
/** The curve that leads from one lane into the next at a junction, from `r0` metres before it to `r1` metres after it. */
export interface Joint { r0: number; r1: number; p: number[]; /** Metres of curve for each metre of street. */ scale: number }
/** One way through a junction, as the ground a car covers there. */
export interface Movement { id: number; node: number; from: Arc; lane: number; to: Arc; /** How much it turns; to the right above zero. */ turn: number; pts: number[]; /** Metres of the junction before and after its middle. */ before: number; after: number }

/** Metres from the middle of a car to the line in the middle of the road that it keeps to. */
const SIDE = 1.2;
/** Streets are looked at every so many metres for the other roadway. */
const EVERY = 8;
/** Two ways through a junction that come closer than this get in each other's way. */
const APART = 2.1;
/** Streets that traffic uses. */
export const driven = (e: Edge) => e.cls !== SERVICE && e.cls < 6;

/** Where cars drive: the lanes on their own side of the road, and the curves between the lanes at the junctions. Everything is worked out once, when it is first asked for. */
export class Lanes {
  private rooms = new Map<Arc, { count: number; keep: Float32Array }>(); private joints = new Map<number, Joint>(); private moves = new Map<number, Movement>(); private clash = new Map<number, boolean>(); private boxes = new Map<Arc, [number, number]>(); private meets = new Map<number, Edge[]>();
  constructor(private readonly map: CityMap) {}

  /** The lanes of an arc that lie on its own side. Two roadways can be drawn so close together that the left lanes of one lie on the other. */
  count(a: Arc): number { return this.room(a).count; }
  private room(a: Arc) {
    let r = this.rooms.get(a); if (r) return r; const e = a.edge, n = Math.max(1, Math.ceil(e.len / EVERY)), keep = new Float32Array(n + 1), own = e.oneway ? SIDE - e.width / 2 : Math.min(SIDE, e.width * 0.24);
    for (let i = 0; i <= n; i++) {
      const p = along(a, (e.len * i) / n), rx = -Math.sin(p.h), rz = Math.cos(p.h); keep[i] = own; if (!e.oneway) continue;
      for (const o of this.map.edgesIn(p.x - 20, p.z - 20, p.x + 20, p.z + 20)) {
        if (o === e || !driven(o)) continue; const q = this.map.nearest(p.x, p.z, 20, (x) => x === o); if (!q || Math.cos(q.h - p.h) * (o.oneway ? 1 : -Math.sign(Math.cos(q.h - p.h))) > -0.8) continue;
        const left = -((q.x - p.x) * rx + (q.z - p.z) * rz); if (left < 1 || left > (e.width + o.width) / 2 || Math.abs(heightOn(o, q.s) - heightOn(e, a.dir ? e.len - (e.len * i) / n : (e.len * i) / n)) > 2.5) continue; keep[i] = Math.max(keep[i], SIDE - (left * e.width) / (e.width + o.width));
      }
    }
    const inner = keep.slice(Math.floor(n * 0.2), Math.ceil(n * 0.8) + 1), least = Math.max(...inner); let count = a.lanes; while (count > 1 && laneOffset(a, count - 1) < least - 0.35) count--;
    this.rooms.set(a, (r = { count, keep })); return r;
  }
  /** The farthest to the left, in metres to the right of the street's middle, that a car's middle may be there without leaving its own side. */
  keep(a: Arc, s: number): number { const { keep } = this.room(a), q = Math.max(0, Math.min(1, s / a.edge.len)) * (keep.length - 1), i = Math.min(keep.length - 2, Math.floor(q)); return keep[i] + (keep[i + 1] - keep[i]) * (q - i); }
  /** How far to the right of the street's middle a lane runs there; lane 0 is the rightmost. */
  offset(a: Arc, lane: number, s: number): number { const { count } = this.room(a), l = Math.min(lane, count - 1); return Math.max(laneOffset(a, l), Math.min(this.keep(a, s) + (count - 1 - l) * 2.9, Math.max(laneOffset(a, 0), a.edge.width / 2 - 1.1))); }
  /** A point in the middle of a lane, without the corners that the middle of the street has. */
  at(a: Arc, lane: number, s: number): Spot {
    const p = along(a, s), u = along(a, s - 2.5), v = along(a, s + 2.5), dx = v.x - u.x, dz = v.z - u.z, h = dx * dx + dz * dz > 0.01 ? Math.atan2(dz, dx) : p.h, o = this.offset(a, lane, s); return { x: p.x - Math.sin(h) * o, z: p.z + Math.cos(h) * o, h };
  }

  /** The streets for traffic that meet at a node. */
  streets(node: number): Edge[] {
    let l = this.meets.get(node); if (l) return l; const x = this.map.nodes[2 * node], z = this.map.nodes[2 * node + 1];
    this.meets.set(node, (l = this.map.edgesIn(x - 1, z - 1, x + 1, z + 1).filter((e) => driven(e) && (e.a === node || e.b === node)))); return l;
  }
  /** How far the junction reaches into an arc from its beginning and from its end. */
  box(a: Arc): [number, number] {
    let b = this.boxes.get(a); if (b) return b;
    const reach = (node: number, h: number) => { let far = 0; for (const e of this.streets(node)) { if (e === a.edge) continue; const to = this.map.arcsOf[e.id][0], g = e.a === node ? along(to, 1).h : along(to, e.len - 1).h, sin = Math.abs(Math.sin(g - h)); if (sin > 0.35) far = Math.max(far, e.width / 2 / sin + 1); } return Math.min(far, 15, a.edge.len * 0.48); };
    this.boxes.set(a, (b = [reach(a.from, along(a, 1).h), reach(a.to, along(a, a.edge.len - 1).h)])); return b;
  }
  joint(a: Arc, la: number, b: Arc, lb: number): Joint {
    const key = pair(a, la, b, lb); let j = this.joints.get(key); if (j) return j;
    const A = a.edge.len, B = b.edge.len, e = this.at(a, la, A), s = this.at(b, lb, 0), turn = wrap(s.h - e.h), most = [A * 0.5, B * 0.5]; let r0 = 12, r1 = 12;
    if (Math.abs(turn) > 2.5) r0 = r1 = 1; else if (Math.abs(turn) > 0.3) {
      // Where the two lanes would cross, and how long before and after that the turn may be: a left turn stays out of the oncoming lanes on both streets.
      const c0 = Math.cos(e.h), s0 = Math.sin(e.h), c1 = Math.cos(s.h), s1 = Math.sin(s.h), den = c0 * s1 - s0 * c1, dx = s.x - e.x, dz = s.z - e.z, past = (dx * s1 - dz * c1) / den, X = e.x + c0 * past, Z = e.z + s0 * past, late = (s.x - X) * c1 + (s.z - Z) * s1;
      const t = turn > 0 ? 6 : Math.max(5, Math.min(13, Math.min(this.box(a)[1] + past, this.box(b)[0] - late) + 0.5)); r0 = t - past; r1 = t - late;
    }
    r0 = Math.max(Math.min(0.5, most[0]), Math.min(most[0], r0)); r1 = Math.max(Math.min(0.5, most[1]), Math.min(most[1], r1));
    const p = this.at(a, la, A - r0), q = this.at(b, lb, r1), w = Math.abs(wrap(q.h - p.h)), d = Math.hypot(q.x - p.x, q.z - p.z), k = w < 0.1 ? d / 3 : ((4 / 3) * Math.tan(w / 4) * d) / (2 * Math.sin(w / 2));
    j = { r0, r1, p: [p.x, p.z, p.x + Math.cos(p.h) * k, p.z + Math.sin(p.h) * k, q.x - Math.cos(q.h) * k, q.z - Math.sin(q.h) * k, q.x, q.z], scale: 1 };
    let l = 0, was = bend(j, 0); for (let i = 1; i <= 8; i++) { const o = bend(j, i / 8); l += Math.hypot(o.x - was.x, o.z - was.z); was = o; } j.scale = Math.max(0.3, l / (r0 + r1)); this.joints.set(key, j); return j;
  }
  /** The curves a car drives on along the arc `i` of its way: the one it comes from and the one it leaves by. `was` is where it was before that way. */
  curves(arcs: readonly Arc[], lanes: readonly number[], i: number, was?: { arc: Arc; lane: number } | null): [Joint | null, Joint | null] {
    const from = i ? { arc: arcs[i - 1], lane: lanes[i - 1] } : was; return [from ? this.joint(from.arc, from.lane, arcs[i], lanes[i]) : null, i + 1 < arcs.length ? this.joint(arcs[i], lanes[i], arcs[i + 1], lanes[i + 1]) : null];
  }
  /** Where a car is after `s` metres of an arc between two curves, and how many metres it covers there for each metre of street. */
  spot(a: Arc, lane: number, s: number, [last, next]: [Joint | null, Joint | null]): Spot & { scale: number } {
    if (next) { const q = s - a.edge.len + next.r0; if (q > 0) return bend(next, Math.min(1, q / (next.r0 + next.r1))); }
    return last && s < last.r1 ? bend(last, (last.r0 + Math.max(0, s)) / (last.r0 + last.r1)) : { ...this.at(a, lane, s), scale: 1 };
  }

  /** The way from one lane into another through the node between them. */
  movement(a: Arc, la: number, b: Arc, lb: number): Movement {
    const key = pair(a, la, b, lb); let m = this.moves.get(key); if (m) return m; const before = this.box(a)[1], after = this.box(b)[0], pts: number[] = [], j = this.joint(a, la, b, lb);
    for (let q = -before; q <= after + 0.6; q += 1.2) { const p = q < 0 ? this.spot(a, la, a.edge.len + q, [null, j]) : this.spot(b, lb, Math.min(b.edge.len, q), [j, null]); pts.push(p.x, p.z); }
    this.moves.set(key, (m = { id: this.moves.size, node: a.to, from: a, lane: la, to: b, turn: wrap(along(b, Math.min(8, b.edge.len / 2)).h - along(a, Math.max(a.edge.len - 8, a.edge.len / 2)).h), pts, before, after })); return m;
  }
  /** Can two cars not go these ways through the same junction at once? Those from the same lane follow each other. */
  crosses(m: Movement, o: Movement): boolean {
    if (m.from === o.from && m.lane === o.lane) return false; const key = m.id < o.id ? m.id * 1e6 + o.id : o.id * 1e6 + m.id; let c = this.clash.get(key); if (c !== undefined) return c; c = false;
    for (let i = 0; i < m.pts.length && !c; i += 2) for (let j = 0; j < o.pts.length; j += 2) if ((m.pts[i] - o.pts[j]) ** 2 + (m.pts[i + 1] - o.pts[j + 1]) ** 2 < APART * APART) { c = true; break; }
    this.clash.set(key, c); return c;
  }
}
/** Two lanes of two streets as one number. */
const pair = (a: Arc, la: number, b: Arc, lb: number) => (a.id * 8 + la) * 8e6 + b.id * 8 + lb;
function bend({ p, scale }: Joint, t: number): Spot & { scale: number } {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, e = u * u, f = 2 * u * t, g = t * t, dx = e * (p[2] - p[0]) + f * (p[4] - p[2]) + g * (p[6] - p[4]), dz = e * (p[3] - p[1]) + f * (p[5] - p[3]) + g * (p[7] - p[5]);
  return { x: a * p[0] + b * p[2] + c * p[4] + d * p[6], z: a * p[1] + b * p[3] + c * p[5] + d * p[7], h: Math.atan2(dz, dx), scale };
}
