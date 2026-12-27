import type { CarBody, Controls } from '../car/physics';
import type { Career } from '../career/career';
import type { ReadSignal } from '../career/checkpoints';
import type { CarId } from '../career/rules';
import type { Lamps, SimEvent } from '../sim';
import type { Hit, TrafficCar } from '../traffic';
import type { Walker } from '../walk/walker';
import type { CityMap } from '../world/data';
import type { Route } from '../world/route';

export interface Point { x: number; z: number }
/** What a mode sees of one step of driving. `events` is what the core reported in it, `jolt` the hardest hit in m/s. */
export interface Seen extends Point {
  dt: number; yaw: number; nose: Point; kmh: number; jolt: number;
  /** Acceleration along and across the car in m/s², how much the tyres slide, and whether the nitro burns. */
  ax: number; ay: number; slip: number; nitro: boolean;
  /** The limit on the screen; 0 for none. */
  limit: number; lamps: Readonly<Lamps>; signal: ReadSignal; events: readonly SimEvent[];
}
/** Where the car touches something firm: the point, the way out and how deep it is in. */
export interface Contact extends Point { nx: number; nz: number; depth: number }
/** Ground outside the city that a mode brings along, such as the yard of the driving exam. */
export interface Ground { grip(x: number, z: number): number; height(x: number, z: number): number; /** What a circle there touches. */ contacts(x: number, z: number, r: number): Contact[] }
/** What a mode may use of the core. */
export interface Shell {
  readonly map: CityMap; readonly career: Career; rnd(): number;
  way(from: Point & { yaw: number }, to: Point): Route | null;
  /** Points the navigator there, or switches it off. False when there is no way. */
  lead(to: Point | null): boolean;
  /** The way the navigator shows now, the player's own choice included, and how far it still is. */
  route(): { to: Point; left: number } | null;
  /** The car the player sits in, and where it stands. */
  car(): CarBody; home(): Point & { yaw: number };
  /** Puts the car exactly there, at rest. */
  put(at: Point & { yaw: number }): void;
  /** Lends the player a car in perfect condition, or puts them back into their own. */
  sit(car: CarId | null): void;
  /** The player on foot; null in the car. */
  walker(): Walker | null;
  /** Puts the player on foot there, with the car left where it stands. */
  alight(at: Point & { yaw: number }): void;
  /** Lets a car come up behind the player from there and follow them, no faster than `pace` in m/s. It takes the street like all the others. */
  tail(at: Point & { yaw: number }, pace: number): TrafficCar | null;
  /** Closes the streets to other traffic, and patrols with it, or opens them again. */
  close(closed: boolean): void;
  /** Drives on this ground from now on, or on that of the city again. */
  stand(ground: Ground | null): void;
}
/**
 * A way to play on top of driving: taxi, races, the driving exam and the story. The core runs whichever is on
 * and knows nothing of its rules, so a new mode changes src/modes/modes.ts and not the driving.
 */
export interface Mode<Command> {
  /** Is the player in this mode? */
  readonly on: boolean;
  command(c: Command): SimEvent[];
  step(seen: Seen): SimEvent[];
  /** Nobody moves now, on foot either. */
  readonly still?: boolean;
  /** The car was put somewhere else or exchanged for another one. */
  moved(): SimEvent[];
  /** Has a say in the controls, as on the grid of a race. */
  drive?(c: Controls): Controls;
  /** Moves the mode's own cars and tells how hard one of them hit the player. */
  move?(dt: number, me: CarBody, grip: number): Hit | null;
}
