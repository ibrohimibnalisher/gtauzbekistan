import { along, type Arc, type CityMap } from '../world/data';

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
}
export type ReadSignal = (group: number, phase: number) => SignalColor;

/** Did the move from (x0,z0) to (x1,z1) cross the line in the watched direction? */
export function crosses(c: Checkpoint, x0: number, z0: number, x1: number, z1: number): boolean {
  const cos = Math.cos(c.heading), sin = Math.sin(c.heading);
  const before = (x0 - c.x) * cos + (z0 - c.z) * sin, after = (x1 - c.x) * cos + (z1 - c.z) * sin;
  if (before >= 0 || after < 0) return false;
  const t = before / (before - after), x = x0 + (x1 - x0) * t - c.x, z = z0 + (z1 - z0) * t - c.z;
  return Math.abs(-x * sin + z * cos) <= c.halfWidth;
}

/** Smallest distance between two checkpoints of one kind, in metres. */
const CAMERA_GAP = 150, RADAR_GAP = 350;
/** Road classes: 0-2 are the main avenues, 3-4 the busy streets. */
const AVENUE = 2, BUSY = 4;

/** Cameras at traffic lights and radars on open stretches of avenue. The same map always gives the same places. */
export function placeCheckpoints(map: CityMap): Checkpoint[] {
  const out: Checkpoint[] = [];
  const put = (kind: Checkpoint['kind'], arc: Arc, s: number, gap: number) => {
    const { edge } = arc;
    // On a two-way street only the right half belongs to this direction.
    const half = edge.oneway ? edge.width / 2 : edge.width / 4, at = along(arc, s, edge.oneway ? 0 : half);
    // Streets run on past the edge of the drawn city.
    if (Math.max(Math.abs(at.x), Math.abs(at.z)) > map.half) return;
    if (out.some((c) => c.kind === kind && Math.hypot(c.x - at.x, c.z - at.z) < gap)) return;
    out.push({
      id: `${kind}-${edge.id}-${arc.dir}`, kind, x: at.x, z: at.z, heading: at.h, halfWidth: half, limit: edge.speed,
      street: map.raw.names[edge.name] ?? ['', '', ''],
      ...(kind === 'camera' && { signal: { group: arc.signal!.group, phase: arc.signal!.phase } }),
    });
  };
  // Some stop lines sit on the very end of a street; step back so the line is crossed before the turn.
  for (const a of map.arcs) if (a.signal && a.edge.cls <= BUSY) put('camera', a, Math.min(a.signal.s, a.edge.len - 1), CAMERA_GAP);
  for (const a of map.arcs) if (!a.signal && !a.edge.link && a.edge.cls <= AVENUE && a.edge.len > 80) put('radar', a, a.edge.len / 2, RADAR_GAP);
  return out;
}
