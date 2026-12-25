import type { SignalColor } from './career';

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
  /** Uzbek, Russian, English. */
  street: [string, string, string];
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
