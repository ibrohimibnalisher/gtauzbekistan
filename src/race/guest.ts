import { CarBody, type Controls } from '../car/physics';
import { carById } from '../car/specs';
import type { CarId } from '../career/rules';
import type { Runner } from './racer';
import type { Track } from './track';

/** A friend's place on the grid. */
export interface Seat { who: string; name: string; car: CarId; color: number }
/** What a friend's game tells of their drive: where the car was at `t` seconds of the race. */
export interface Run { no: number; t: number; x: number; z: number; yaw: number; u: number; v: number; r: number; steer: number; brake: boolean; s: number; off: number; splits: number[]; /** Gave the race up. */ quit: boolean }
/** Friends in one race, as the race sees them. */
export interface Field {
  readonly no: number;
  /** Everybody in the order of the grid, and which of them is the player. */
  readonly grid: readonly Seat[]; readonly me: string;
  /** Seconds since the start, below zero before it; null until it is settled. All friends share it. */
  clock(): number | null;
  /** The last word from a friend; null before the first one. */
  run(who: string): Run | null;
  here(who: string): boolean;
  /** Where the player was when their game was closed in the middle of this race. */
  readonly back?: { s: number; splits: readonly number[] };
}
/** The way of a car is guessed for this long after the last word, in seconds. */
const GUESS = 0.4;
/** A wrong guess is made good this fast (1/s), and at once when it is this many metres. */
const MEND = 9, JUMP = 9;
/** Who has said nothing this long after the start is not on the track, in seconds. */
const LATE = 1.5;

/** A friend's car. Their own game drives it; here it only follows. */
export class Guest implements Runner {
  readonly body: CarBody; s = 0; off = 0; splits: number[] = []; roll = 0; /** Not there: nobody sees or touches the car. */ gone = false;
  readonly controls: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false };
  readonly who: string; readonly car: CarId; readonly color: number; private last: Run | null = null; private slip = { x: 0, z: 0, yaw: 0 };
  constructor(readonly seat: Seat, private track: Track) { this.who = seat.name; this.car = seat.car; this.color = seat.color; this.body = new CarBody(carById(seat.car)); }
  put(s: number, off: number) { const p = this.track.at(s, off); this.body.place(p.x, p.z, p.h); this.s = s; this.off = off; }
  follow(dt: number, now: number | null, field: Field, laps: number) {
    const run = field.run(this.seat.who), { body: b, slip } = this; this.gone = !!run?.quit || !field.here(this.seat.who) || !run && (now ?? 0) > LATE; if (!run || now === null) return;
    const age = Math.max(0, Math.min(GUESS, now - run.t)), yaw = run.yaw + run.r * age, mid = run.yaw + (run.r * age) / 2, c = Math.cos(mid), sn = Math.sin(mid), x = run.x + (run.u * c - run.v * sn) * age, z = run.z + (run.u * sn + run.v * c) * age;
    if (run !== this.last) {
      // The new word moves the guess; the car slides over to it instead of jumping.
      const far = !this.last || Math.hypot(b.x - x, b.z - z) > JUMP; slip.x = far ? 0 : b.x - x; slip.z = far ? 0 : b.z - z; slip.yaw = far ? 0 : Math.atan2(Math.sin(b.yaw - yaw), Math.cos(b.yaw - yaw)); this.last = run;
      // A lap once driven stays driven.
      if (run.splits.length >= this.splits.length) this.splits = [...run.splits];
    }
    const k = Math.exp(-dt * MEND); slip.x *= k; slip.z *= k; slip.yaw *= k; b.x = x + slip.x; b.z = z + slip.z; b.yaw = yaw + slip.yaw;
    const rests = now - run.t > 2 * GUESS; b.u = rests ? 0 : run.u; b.v = rests ? 0 : run.v; b.r = rests ? 0 : run.r; b.steer = run.steer; this.controls.brake = run.brake ? 1 : 0; this.controls.handbrake = false; this.roll += (b.u * dt) / 0.3;
    this.s = this.splits.length >= laps ? Math.max(run.s, laps * this.track.len) : run.s + run.u * age; this.off = run.off;
  }
}
