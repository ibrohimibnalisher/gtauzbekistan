import type { Career, CareerEvent, StopReason } from './career/career';
import { LineWatch, stopLines, type LocalName, type ReadSignal } from './career/checkpoints';
import { PATROL, SPEED_TOLERANCE } from './career/rules';
import type { Traffic, TrafficCar } from './traffic';
import { along, type CityMap } from './world/data';
import { wayTo } from './pursuit';
import { heightOn } from './world/decks';
import { wrap } from './world/route';

/** A patrol is stopping the player. */
export interface Stop extends StopReason {
  car: TrafficCar;
  /**
   * The player still drives, or refused to stop and is hunted. Once the player stands: until the patrol is there, while the
   * inspector walks to the window, greets and asks for the licence, and while the fine is being written.
   */
  phase: 'signal' | 'hunt' | 'waiting' | 'walking' | 'greeting' | 'writing';
  /** How much of the player's chance to stop is left, 1..0. */
  left: number;
}
/** An inspector on foot, who walks to the driver's window of the player's car and back to the patrol. */
export interface Inspector { x: number; z: number; /** How high the roadway lies. */ y: number; /** Where they look. */ yaw: number; car: TrafficCar; doing: 'come' | 'greet' | 'write' | 'leave' }
/** `patrolDone`: the player stopped and may go on. `patrolHunt`: the player does not stop, so they are after them. `patrolLost`: they got away, and the fines go by the number plate. */
export type PatrolEvent = ({ type: 'patrolSignal' } & Pick<StopReason, 'offence' | 'kmh' | 'limit'>) | { type: 'patrolDone' | 'patrolHunt' | 'patrolLost' };
export interface Driver { x: number; z: number; y?: number; yaw: number; /** Half the length and width of the car. */ half: [number, number]; nose: { x: number; z: number }; kmh: number; /** The limit on the screen; 0 for none. */ limit: number; street: LocalName }

/** The rules of being stopped: what patrols see, how they signal, and how a stop ends. Traffic moves their cars. */
export class Patrol {
  stop: Stop | null = null; inspector: Inspector | null = null;
  private lines: LineWatch<ReturnType<typeof stopLines>[number]>;
  private watched = new Map<TrafficCar, number>();
  /** Speeding goes on from the first moment over the limit until the player has calmed down; it is fined once. */
  private over = 0; private calm = 0; private limit = 0; private cited = false; private flagged = false;
  private redCited = 0; private rest = 0;
  private driven = { seconds: 0, metres: 0 }; private still = 0; private spent = 0;
  /** The second car of a hunt, how long that lasts, and how long nobody has seen the player. */
  private second: TrafficCar | null = null; private hunted = 0; private unseen = 0;
  constructor(private map: CityMap, private traffic: Traffic, private career: Career) { this.lines = new LineWatch(stopLines(map)); }

  /** `booked` is what the cameras and radars reported in the same step. */
  update(dt: number, me: Driver, signal: ReadSignal, booked: readonly CareerEvent[]): (PatrolEvent | CareerEvent)[] {
    this.rest -= dt; this.redCited -= dt;
    const ranRed = this.lines.step(dt, me, signal).find((l) => l.did === 'ranRed')?.line;
    for (const e of booked) if (e.type === 'fined') { if (e.fine.offence === 'speeding') this.cited = true; else this.redCited = 3; }
    this.followSpeed(dt, me);
    const seen = this.look(dt, me);
    this.walk(dt, me);
    if (this.stop) return this.carryOn(dt, me, this.stop, seen);
    if (this.traffic.pass && !this.inspector && (me.kmh > 5 || !this.traffic.cars.some((c) => c.patrol && Math.hypot(c.x - me.x, c.z - me.z) < 40))) this.traffic.pass = false;
    if (!seen.length || this.rest > 0 || this.career.training) return [];
    if (ranRed && this.redCited <= 0) return this.signal(seen, me, { offence: 'redLight', kmh: me.kmh, limit: ranRed.limit, street: ranRed.street });
    if (this.over < PATROL.speeding || this.cited || this.flagged) return [];
    return this.signal(seen.filter((c) => this.watched.get(c)! >= PATROL.watch), me, { offence: 'speeding', kmh: me.kmh, limit: me.limit, street: me.street });
  }
  /** The player is put somewhere else: the fines follow by themselves. */
  leave(): CareerEvent[] { return this.stop ? this.end() : []; }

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
      if (!c.patrol || c.stun > 0 || c.halt) continue;
      const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz);
      if (d > PATROL.sight || Math.abs(wrap(Math.atan2(dz, dx) - c.yaw)) > PATROL.angle || this.map.sight(c.x, c.z, me.x, me.z) < 1) continue;
      watched.set(c, (this.watched.get(c) ?? 0) + dt);
    }
    this.watched = watched;
    const far = (c: TrafficCar) => Math.hypot(c.x - me.x, c.z - me.z);
    return [...watched.keys()].sort((a, b) => far(a) - far(b));
  }
  private signal(seen: TrafficCar[], me: Driver, stop: StopReason): PatrolEvent[] {
    const car = seen.find((c) => wayTo(this.map, c.arcs[0], c.s, me, PATROL.detour)); if (!car) return [];
    if (stop.offence === 'speeding') this.flagged = true;
    this.career.signalStop(stop); this.stop = { ...stop, car, phase: 'signal', left: 1 }; car.chase = true;
    this.driven = { seconds: 0, metres: 0 }; this.still = this.spent = this.hunted = this.unseen = 0;
    return [{ type: 'patrolSignal', offence: stop.offence, kmh: stop.kmh, limit: stop.limit }];
  }
  private carryOn(dt: number, me: Driver, stop: Stop, seen: TrafficCar[]): (PatrolEvent | CareerEvent)[] {
    // The traffic was turned off or thinned out.
    if (!this.traffic.cars.includes(stop.car)) { if (!this.second || !this.traffic.cars.includes(this.second)) return this.end(); stop.car = this.second; this.second = null; }
    const out = this.inspector?.doing !== 'leave' ? this.inspector : null;
    if (me.kmh < (out ? PATROL.bolt : 1)) {
      if (!this.hunted) this.career.refuseStop(false);
      delete stop.car.hunt; if (this.second) delete this.second.hunt;
      // Whoever of the two is nearer sees to it.
      const far = (c: TrafficCar) => Math.hypot(c.x - me.x, c.z - me.z), { second } = this; if (!out && second && second.v < 1 && far(second) < far(stop.car)) { this.second = stop.car; stop.car = second; }
      const near = stop.car.v < 1 && far(stop.car) < PATROL.reach; this.traffic.pass = true; this.still += dt;
      if (this.still >= PATROL.wait) return [...this.end(), { type: 'patrolDone' }];
      if (!out) { if (near && !this.inspector && this.still > 1) this.getOut(stop.car); stop.phase = this.inspector && near ? 'walking' : 'waiting'; return []; }
      if (out.doing === 'come') { stop.phase = 'walking'; return []; }
      this.spent += dt; out.doing = this.spent < PATROL.greeting ? 'greet' : 'write'; stop.phase = this.spent < PATROL.greeting ? 'greeting' : 'writing';
      return this.spent >= PATROL.greeting + PATROL.writing ? [...this.end(), { type: 'patrolDone' }] : [];
    }
    this.traffic.pass = false; this.still = this.spent = 0;
    // Nobody drives away from an inspector at the window by mistake.
    if (out) { out.doing = 'leave'; stop.left = 0; }
    if (this.hunted || stop.left <= 0) return this.hunt(dt, me, stop, seen);
    stop.phase = 'signal'; const d = this.driven; d.seconds += dt; d.metres += (me.kmh / 3.6) * dt;
    stop.left = Math.max(0, 1 - Math.max(d.seconds / PATROL.patience, d.metres / PATROL.chase));
    this.career.refuseStop(1 - stop.left >= PATROL.refusing);
    return stop.left > 0 ? [] : this.hunt(dt, me, stop, seen);
  }
  /** The player does not stop: two cars are after them now, one behind and one that comes from somewhere ahead and gets in the way. */
  private hunt(dt: number, me: Driver, stop: Stop, seen: TrafficCar[]): (PatrolEvent | CareerEvent)[] {
    const first = !this.hunted; this.hunted += dt; stop.phase = 'hunt'; stop.left = 1; this.career.refuseStop(true); const close = this.second && Math.hypot(this.second.x - me.x, this.second.z - me.z) < 60; stop.car.hunt = close ? 'follow' : 'block';
    if (first) { const at = this.ambush(me); this.second = at && this.traffic.backup(at); if (this.second) this.second.hunt = 'block'; this.unseen = 0; }
    else if (this.second) this.second.hunt = 'block';
    const after = [stop.car, this.second].filter((c): c is TrafficCar => !!c && this.traffic.cars.includes(c)), near = after.some((c) => Math.hypot(c.x - me.x, c.z - me.z) < PATROL.far && (seen.includes(c) || Math.hypot(c.x - me.x, c.z - me.z) < 45));
    this.unseen = near ? 0 : this.unseen + dt; const news: PatrolEvent[] = first ? [{ type: 'patrolHunt' }] : [];
    return this.unseen >= PATROL.lost || this.hunted >= PATROL.hunt ? [...news, ...this.end(), { type: 'patrolLost' }] : news;
  }
  /** A street 90 to 190 m from the player, rather ahead and out of sight, and the way along it that leads to them. */
  private ambush(me: Driver) {
    let best: { x: number; y: number; z: number; yaw: number } | null = null, most = -Infinity; const r = 190;
    for (const e of this.map.edgesIn(me.x - r, me.z - r, me.x + r, me.z + r)) {
      if (e.cls > 4 || e.len < 20) continue;
      for (const a of this.map.arcsOf[e.id]) for (let s = 10; s < e.len; s += 50) {
        const p = along(a, s), dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz); if (d < 90 || d > r) continue;
        const towards = (Math.cos(p.h) * dx + Math.sin(p.h) * dz) / d, ahead = -(Math.cos(me.yaw) * dx + Math.sin(me.yaw) * dz) / d, score = towards + ahead * 1.3 - e.cls * 0.1 - (this.map.sight(p.x, p.z, me.x, me.z) < 1 ? 0 : 1);
        if (score > most && wayTo(this.map, a, s, me, 500)) { most = score; best = { x: p.x, y: e.h ? heightOn(e, a.dir ? e.len - s : s) : 0, z: p.z, yaw: p.h }; }
      }
    }
    return best;
  }
  private getOut(car: TrafficCar) { const at = this.door(car, car.yaw, car.wid / 2, 0.25); this.inspector = { ...at, y: car.y ?? 0, yaw: car.yaw, car, doing: 'come' }; car.halt = true; this.spent = 0; }
  /** Beside the driver's door, which is on the left. */
  private door(at: { x: number; z: number }, yaw: number, half: number, on: number) { const c = Math.cos(yaw), s = Math.sin(yaw), off = -half - 0.45; return { x: at.x + c * on - s * off, z: at.z + s * on + c * off }; }
  private walk(dt: number, me: Driver) {
    const i = this.inspector; if (!i) return; const { traffic } = this, back = i.doing === 'leave', c = Math.cos(me.yaw), s = Math.sin(me.yaw), [long, wide] = me.half;
    if (!traffic.cars.includes(i.car)) { this.inspector = traffic.afoot = null; return; }
    // Round the rear corner, not through the car.
    const goal = back ? this.door(i.car, i.car.yaw, i.car.wid / 2, 0.25) : this.door(me, me.yaw, wide, 0.15), on = (i.x - me.x) * c + (i.z - me.z) * s, off = (i.z - me.z) * c - (i.x - me.x) * s;
    const corner = !back && on < -long - 0.2 && off > -wide - 0.3 ? this.door(me, me.yaw, wide + 0.1, -long - 0.5) : back && on > -long && off > -wide - 0.2 && me.kmh < 1 ? this.door(me, me.yaw, wide + 0.2, on) : goal;
    const dx = corner.x - i.x, dz = corner.z - i.z, d = Math.hypot(dx, dz), step = PATROL.walk * (back && this.stop ? 2.6 : 1) * dt;
    if (d > step) { i.x += (dx / d) * step; i.z += (dz / d) * step; i.yaw = Math.atan2(dz, dx); } else if (corner === goal) {
      i.x = goal.x; i.z = goal.z; if (back) { i.car.halt = false; this.inspector = traffic.afoot = null; return; }
      if (i.doing === 'come') i.doing = 'greet'; i.yaw = Math.atan2(me.z - i.z, me.x - i.x);
    } else { i.x = corner.x; i.z = corner.z; }
    // Steps aside when the car moves.
    const px = i.x - me.x, pz = i.z - me.z, u = px * c + pz * s, v = pz * c - px * s, clear = wide + 0.3; if (Math.abs(u) < long + 0.2 && Math.abs(v) < clear) { const to = (v > 0 ? clear : -clear) - v; i.x -= s * to; i.z += c * to; }
    // The road may go up between the two cars.
    const from = Math.hypot(i.x - i.car.x, i.z - i.car.z), to = Math.hypot(i.x - me.x, i.z - me.z), low = i.car.y ?? 0; i.y = low + ((me.y ?? 0) - low) * (from / Math.max(0.1, from + to));
    traffic.afoot = i;
  }
  private end(): CareerEvent[] {
    const { car, offence } = this.stop!; for (const c of [car, this.second]) if (c) { c.chase = false; delete c.hunt; } this.second = null; this.hunted = 0; this.stop = null; this.rest = PATROL.pause; if (this.inspector) this.inspector.doing = 'leave';
    // No patrol stops the player again for speeding that goes on after the stop for it.
    this.flagged = offence === 'speeding' && this.over > 0;
    return this.career.settleStop();
  }
}
