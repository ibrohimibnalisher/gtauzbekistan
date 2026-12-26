import type { Career, CareerEvent, PendingStop } from './career/career';
import { LineWatch, stopLines, type LocalName, type ReadSignal } from './career/checkpoints';
import { PATROL, SPEED_TOLERANCE } from './career/rules';
import type { Traffic, TrafficCar } from './traffic';
import type { CityMap } from './world/data';
import { wayTo } from './pursuit';
import { wrap } from './world/route';

/** A patrol is stopping the player. */
export interface Stop extends PendingStop {
  car: TrafficCar;
  /** The player still drives, stands until the patrol is there, or stands while the fine is being written. */
  phase: 'signal' | 'waiting' | 'writing';
  /** How much of the player's chance to stop is left, 1..0. */
  left: number;
}
/** `patrolDone`: the player stopped and may go on. After a refusal the fines speak for themselves. */
export type PatrolEvent = ({ type: 'patrolSignal' } & Pick<PendingStop, 'offence' | 'kmh' | 'limit'>) | { type: 'patrolDone' };
export interface Driver { x: number; z: number; yaw: number; nose: { x: number; z: number }; kmh: number; /** The limit on the screen; 0 for none. */ limit: number; street: LocalName }

/** The rules of being stopped: what patrols see, how they signal, and how a stop ends. Traffic moves their cars. */
export class Patrol {
  stop: Stop | null = null;
  private lines: LineWatch<ReturnType<typeof stopLines>[number]>;
  private watched = new Map<TrafficCar, number>();
  /** Speeding goes on from the first moment over the limit until the player has calmed down; it is fined once. */
  private over = 0; private calm = 0; private limit = 0; private cited = false; private flagged = false;
  private redCited = 0; private rest = 0;
  private driven = { seconds: 0, metres: 0 }; private still = 0; private written = 0;
  constructor(private map: CityMap, private traffic: Traffic, private career: Career) { this.lines = new LineWatch(stopLines(map)); }
  /** A patrol already deals with the speeding going on now. */
  get hasSpeeding() { return this.flagged; }

  /** `booked` is what the cameras and radars reported in the same step. */
  update(dt: number, me: Driver, signal: ReadSignal, booked: readonly CareerEvent[]): (PatrolEvent | CareerEvent)[] {
    this.rest -= dt; this.redCited -= dt;
    const ranRed = this.lines.step(dt, me, signal).find((l) => l.did === 'ranRed')?.line;
    for (const e of booked) if (e.type === 'fined') { if (e.fine.offence === 'speeding') this.cited = true; else this.redCited = 3; }
    this.followSpeed(dt, me);
    const seen = this.look(dt, me);
    if (this.stop) return this.carryOn(dt, me, this.stop);
    if (this.traffic.pass && (me.kmh > 5 || !this.traffic.cars.some((c) => c.patrol && Math.hypot(c.x - me.x, c.z - me.z) < 40))) this.traffic.pass = false;
    if (!seen.length || this.rest > 0) return [];
    if (ranRed && this.redCited <= 0) return this.signal(seen, me, { offence: 'redLight', kmh: Math.round(me.kmh), limit: ranRed.limit, street: ranRed.street });
    if (this.over < PATROL.speeding || this.cited || this.flagged) return [];
    return this.signal(seen.filter((c) => this.watched.get(c)! >= PATROL.watch), me, { offence: 'speeding', kmh: Math.round(me.kmh), limit: me.limit, street: me.street });
  }
  /** The player is put somewhere else: the fine follows by itself, without the one for driving on. */
  leave(): CareerEvent[] { return this.stop ? this.end(false) : []; }

  private followSpeed(dt: number, me: Driver) {
    // A new limit gives the driver time to slow down to it.
    if (me.limit !== this.limit) { this.limit = me.limit; this.over = 0; }
    if (me.limit > 0 && me.kmh > me.limit + SPEED_TOLERANCE) { this.over += dt; this.calm = 0; return; }
    this.over = 0; this.calm += dt;
    if (this.calm >= PATROL.calm) this.cited = this.flagged = false;
  }
  /** The patrols that see the player now, nearest first. */
  private look(dt: number, me: Driver): TrafficCar[] {
    const watched = new Map<TrafficCar, number>();
    for (const c of this.traffic.cars) {
      if (!c.patrol || c.stun > 0) continue;
      const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz);
      if (d > PATROL.sight || Math.abs(wrap(Math.atan2(dz, dx) - c.yaw)) > PATROL.angle || this.map.sight(c.x, c.z, me.x, me.z) < 1) continue;
      watched.set(c, (this.watched.get(c) ?? 0) + dt);
    }
    this.watched = watched;
    const far = (c: TrafficCar) => Math.hypot(c.x - me.x, c.z - me.z);
    return [...watched.keys()].sort((a, b) => far(a) - far(b));
  }
  private signal(seen: TrafficCar[], me: Driver, stop: PendingStop): PatrolEvent[] {
    const car = seen.find((c) => wayTo(this.map, c.arcs[0], c.s, me, PATROL.detour)); if (!car) return [];
    if (stop.offence === 'speeding') this.flagged = true;
    this.career.signalStop(stop); this.stop = { ...stop, car, phase: 'signal', left: 1 }; car.chase = true;
    this.driven = { seconds: 0, metres: 0 }; this.still = this.written = 0;
    return [{ type: 'patrolSignal', offence: stop.offence, kmh: stop.kmh, limit: stop.limit }];
  }
  private carryOn(dt: number, me: Driver, stop: Stop): (PatrolEvent | CareerEvent)[] {
    // The traffic was turned off or thinned out.
    if (!this.traffic.cars.includes(stop.car)) return this.end(false);
    if (me.kmh < 1) {
      const near = stop.car.v < 1 && Math.hypot(stop.car.x - me.x, stop.car.z - me.z) < PATROL.reach;
      this.traffic.pass = true; this.still += dt; this.written = near ? this.written + dt : 0; stop.phase = near ? 'writing' : 'waiting';
      return this.written >= PATROL.writing || this.still >= PATROL.wait ? [...this.end(false), { type: 'patrolDone' }] : [];
    }
    this.traffic.pass = false; this.still = this.written = 0; stop.phase = 'signal';
    const d = this.driven; d.seconds += dt; d.metres += (me.kmh / 3.6) * dt;
    stop.left = Math.max(0, 1 - Math.max(d.seconds / PATROL.patience, d.metres / PATROL.chase));
    return stop.left > 0 ? [] : this.end(true);
  }
  private end(ignored: boolean): CareerEvent[] {
    this.stop!.car.chase = false; this.stop = null; this.rest = PATROL.pause;
    // Whoever is still speeding as the chase ends has paid for this speeding.
    this.flagged = this.over > 0;
    return this.career.settleStop(ignored);
  }
}
