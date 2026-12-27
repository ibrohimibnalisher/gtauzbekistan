import type { Career } from '../career/career';
import type { ReadSignal } from '../career/checkpoints';
import type { SimEvent } from '../sim';
import type { CityMap } from '../world/data';
import type { Route } from '../world/route';

export interface Point { x: number; z: number }
/** What a mode sees of one step of driving. `events` is what the core reported in it, `jolt` the hardest hit in m/s. */
export interface Seen extends Point {
  dt: number; yaw: number; nose: Point; kmh: number; jolt: number;
  /** Acceleration along and across the car in m/s², how much the tyres slide, and whether the nitro burns. */
  ax: number; ay: number; slip: number; nitro: boolean;
  /** The limit on the screen; 0 for none. */
  limit: number; signal: ReadSignal; events: readonly SimEvent[];
}
/** What a mode may use of the core. */
export interface Shell {
  readonly map: CityMap; readonly career: Career; rnd(): number;
  way(from: Point & { yaw: number }, to: Point): Route | null;
  /** Points the navigator there, or switches it off. False when there is no way. */
  lead(to: Point | null): boolean;
  /** The way the navigator shows now, the player's own choice included, and how far it still is. */
  route(): { to: Point; left: number } | null;
}
/**
 * A way to play on top of driving: taxi now, races and the story later. The core runs whichever is on
 * and knows nothing of its rules, so a new mode changes src/modes/modes.ts and not the driving.
 */
export interface Mode<Command> {
  /** Is the player in this mode? */
  readonly on: boolean;
  command(c: Command): SimEvent[];
  step(seen: Seen): SimEvent[];
  /** The car was put somewhere else or exchanged for another one. */
  moved(): SimEvent[];
}
