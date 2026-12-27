import { RED_LIGHT_ROLL, RED_LIGHT_SURE } from './rules';
import { along, laneOffset, SERVICE, shownLimit, Surf, type Arc, type CityMap } from '../world/data';

export type SignalColor = 'red' | 'amber' | 'green';
/** Uzbek, Russian, English. */
export type LocalName = [string, string, string];

/** A line across one direction of a street that records whoever drives over it. */
export interface Checkpoint {
  id: string;
  /** A radar measures speed; a camera also watches its traffic light. */
  kind: 'camera' | 'radar';
  x: number; z: number;
  /** Direction of the traffic it watches: 0 = east, clockwise from above, like CarBody.yaw. */
  heading: number;
  halfWidth: number;
  /** km/h. */
  limit: number;
  street: LocalName;
  signal?: { group: number; phase: number };
  /** Where its post stands, beside the road. */
  post: { x: number; z: number };
}
export type ReadSignal = (group: number, phase: number) => SignalColor;

/** How far past the line a point is, in metres; below zero it is still in front. */
export const past = (c: Pick<Checkpoint, 'x' | 'z' | 'heading'>, x: number, z: number) => (x - c.x) * Math.cos(c.heading) + (z - c.z) * Math.sin(c.heading);
/** Did the move from (x0,z0) to (x1,z1) cross the line in the watched direction? */
export function crosses(c: Line, x0: number, z0: number, x1: number, z1: number): boolean {
  const cos = Math.cos(c.heading), sin = Math.sin(c.heading), before = past(c, x0, z0), after = past(c, x1, z1);
  if (before >= 0 || after < 0) return false;
  const t = before / (before - after), x = x0 + (x1 - x0) * t - c.x, z = z0 + (z1 - z0) * t - c.z;
  return Math.abs(-x * sin + z * cos) <= c.halfWidth;
}

/** Which lines a car passes, and which it runs on red. */
export class LineWatch<T extends Line> {
  private last: { x: number; z: number; nose: { x: number; z: number } } | null = null;
  /** Stop lines the car is rolling over: where it was then and whether it set off on red. */
  private entering = new Map<T, { x: number; z: number; onRed: boolean }>();
  /** The lines near the car, looked up again after some way: a city has thousands. */
  private close: readonly T[] = []; private from = { x: Infinity, z: 0 };
  constructor(private lines: readonly T[]) {}
  private lookRound(x: number, z: number) { if (Math.hypot(x - this.from.x, z - this.from.z) < 100) return; this.from = { x, z }; this.close = this.lines.filter((l) => Math.abs(l.x - x) < 250 && Math.abs(l.z - z) < 250); }
  /** `skip` names lines that do not count now. */
  step(seconds: number, m: { x: number; z: number; nose?: { x: number; z: number }; kmh: number }, signal: ReadSignal, skip: (line: T) => boolean = () => false): { line: T; did: 'passed' | 'ranRed' }[] {
    const out: { line: T; did: 'passed' | 'ranRed' }[] = [], from = this.last, nose = m.nose ?? m, moved = from ? Math.hypot(m.x - from.x, m.z - from.z) : 0;
    this.last = { x: m.x, z: m.z, nose };
    // A jump longer than the car could drive means it was placed there, not driven.
    if (!from || moved > (m.kmh / 3.6) * seconds * 2 + 1) { this.entering.clear(); return out; }
    const isRed = (c: T) => !!c.signal && signal(c.signal.group, c.signal.phase) === 'red';
    for (const [c, entry] of this.entering) {
      // Whoever stops past the line sets off anew, on whatever the light shows then.
      if (m.kmh < 1) entry.onRed = isRed(c);
      const backedOut = past(c, nose.x, nose.z) < 0, rolledOn = Math.hypot(m.x - entry.x, m.z - entry.z) >= RED_LIGHT_ROLL;
      if (backedOut || rolledOn) this.entering.delete(c);
      if (entry.onRed && rolledOn && !backedOut) out.push({ line: c, did: 'ranRed' });
    }
    this.lookRound(m.x, m.z);
    for (const c of this.close) {
      if (!crosses(c, from.nose.x, from.nose.z, nose.x, nose.z) || skip(c)) continue;
      const onRed = isRed(c); out.push({ line: c, did: 'passed' });
      if (onRed && m.kmh > RED_LIGHT_SURE) out.push({ line: c, did: 'ranRed' });
      else if (c.signal) this.entering.set(c, { x: m.x, z: m.z, onRed });
    }
    return out;
  }
}

/** Smallest distance between two checkpoints of one kind, in metres. */
const CAMERA_GAP = 150, RADAR_GAP = 350, /** In a whole city, where the player covers far more ground. */ CITY_RADAR_GAP = 900;
/** Road classes: 0-2 are the main avenues, 3-4 the busy streets. */
const AVENUE = 2, BUSY = 4;
/** The car cannot get closer than this to the edge of the map, in metres. */
const MARGIN = 40;
/** The limit must have been on the screen for this many metres before it is enforced. */
const NOTICE = 30;

/** Cameras at traffic lights and radars on open stretches of avenue. The same map always gives the same places. */
export function placeCheckpoints(map: CityMap): Checkpoint[] {
  if (map.city?.checkpoints) return map.city.checkpoints; const out: Checkpoint[] = [];
  const put = (kind: Checkpoint['kind'], arc: Arc, s: number, gap: number) => {
    const line = lineAcross(map, kind, arc, s), at = line;
    // Streets run on past the edge of the drawn city.
    if (!map.holds(at.x, at.z, MARGIN)) return;
    if (out.some((c) => c.kind === kind && Math.hypot(c.x - at.x, c.z - at.z) < gap)) return;
    if (!limitWasShown(map, arc, s) || othersCross(map, arc, line)) return;
    const post = findPost(map, arc, s, line);
    if (post) out.push({ ...line, post });
  };
  for (const a of map.arcs) if (a.signal && a.edge.cls <= BUSY) put('camera', a, stopAt(a), CAMERA_GAP);
  for (const a of map.arcs) if (!a.signal && !a.edge.link && a.edge.cls <= AVENUE && a.edge.len > 80) put('radar', a, a.edge.len / 2, map.city ? CITY_RADAR_GAP : RADAR_GAP);
  return out;
}

export type Line = Omit<Checkpoint, 'post'>;
/** Some stop lines sit on the very end of a street; step back so the line is crossed before the turn. */
const stopAt = (a: Arc) => Math.min(a.signal!.s, a.edge.len - 1);
function lineAcross(map: CityMap, kind: Checkpoint['kind'], arc: Arc, s: number): Line {
  const { edge } = arc;
  // On a two-way street only the right half belongs to this direction.
  const half = edge.oneway ? edge.width / 2 : edge.width / 4, at = along(arc, s, edge.oneway ? 0 : half);
  return {
    id: `${kind}-${edge.id}-${arc.dir}`, kind, x: at.x, z: at.z, heading: at.h, halfWidth: half, limit: edge.speed,
    street: map.raw.names[edge.name] ?? ['', '', ''],
    ...(kind === 'camera' && { signal: { group: arc.signal!.group, phase: arc.signal!.phase } }),
  };
}
const known = new WeakMap<CityMap, Line[]>();
/** The line of every traffic light that only its own street drives over, with a camera or without. */
export function stopLines(map: CityMap): Line[] {
  if (map.city?.lines) return map.city.lines; let all = known.get(map);
  if (!all) known.set(map, (all = map.arcs.filter((a) => a.signal && a.edge.cls !== SERVICE).map((arc) => ({ arc, line: lineAcross(map, 'camera', arc, stopAt(arc)) })).filter(({ arc, line }) => !othersCross(map, arc, line)).map(({ line }) => line)));
  return all;
}
const arcsNear = (map: CityMap, { x, z }: { x: number; z: number }, r: number) => map.edgesIn(x - r, z - r, x + r, z + r).flatMap((e) => map.arcsOf[e.id]);
const lanes = (arc: Arc) => Array.from({ length: arc.lanes }, (_, lane) => laneOffset(arc, lane));
/** Near a junction the screen may still show the limit of another street. */
function limitWasShown(map: CityMap, arc: Arc, s: number): boolean {
  for (const off of lanes(arc)) for (let q = s; q >= Math.max(0, s - NOTICE); q--) {
    const p = along(arc, q, off);
    if (shownLimit(map.nearest(p.x, p.z, 30, (e) => e.cls !== SERVICE)) > arc.edge.speed) return false;
  }
  return true;
}
/** Do cars of another street, who obey another light and limit, drive over this line? */
function othersCross(map: CityMap, own: Arc, line: Line): boolean {
  return arcsNear(map, line, line.halfWidth + 40).some((arc) => {
    if (arc === own || arc.edge.cls === SERVICE) return false;
    const { pts } = arc.edge, r = line.halfWidth + arc.edge.width;
    let close = false;
    for (let i = 0; i + 3 < pts.length && !close; i += 2) close = Math.min(pts[i], pts[i + 2]) < line.x + r && Math.max(pts[i], pts[i + 2]) > line.x - r && Math.min(pts[i + 1], pts[i + 3]) < line.z + r && Math.max(pts[i + 1], pts[i + 3]) > line.z - r;
    return close && lanes(arc).some((off) => {
      for (let s = 0, a = along(arc, 0, off); s < arc.edge.len; s++) { const b = along(arc, s + 1, off); if (crosses(line, a.x, a.z, b.x, b.z)) return true; a = b; }
      return false;
    });
  });
}
/** A free spot beside the road, best a little past the line on the right, where the driver sees the flash. */
function findPost(map: CityMap, arc: Arc, s: number, line: Line): { x: number; z: number } | null {
  const cos = Math.cos(line.heading), sin = Math.sin(line.heading), near = arc.edge.width / 2 + 0.9;
  const masts = arcsNear(map, line, 60).filter((a) => a.signal && Math.hypot(along(a, a.signal.s).x - line.x, along(a, a.signal.s).z - line.z) < 60).map((a) => along(a, a.signal!.s, a.edge.width / 2 + 0.7));
  const middle = along(arc, s);
  const free = (x: number, z: number) => {
    for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const g = map.surface(x + dx, z + dz); if (g === Surf.Road || g === Surf.Water) return false; }
    if (map.contacts(x, z, 0.6).length || masts.some((m) => Math.hypot(m.x - x, m.z - z) < 1.2)) return false;
    return [0, 15, 30].every((d) => map.sight(x, z, line.x - cos * d, line.z - sin * d) === 1);
  };
  for (const side of arc.edge.oneway ? [1, -1] : [1]) for (let out = 0; out <= 5; out += 0.5) for (const ahead of [8, 10, 6, 12, 4, 14, 2, -2, -5, -8]) {
    const off = side * (near + out), x = middle.x + cos * ahead - sin * off, z = middle.z + sin * ahead + cos * off;
    if (free(x, z)) return { x, z };
  }
  return null;
}
