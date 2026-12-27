import type { CareerEvent } from '../career/career';
import { LineWatch, stopLines } from '../career/checkpoints';
import type { Mode, Point, Seen, Shell } from '../modes/mode';
import { review, standing } from './record';
import {
  ABANDONED, CALMING, DEADLINE, DISTANCES, LATE, LOW_RATING, MOOD, NOTICED, OFFER_SECONDS, PRACTICE_REWARD, RANKS, SERVICES, serves, STARS, STOP, TRIP_XP, WISHES, type Cause, type ServiceId, type Wish,
} from './rules';
import { cityStops, type Stop } from './stops';

export interface Order {
  id: number; kind: 'ride' | 'food';
  /** Rows of PEOPLE and MEALS in src/texts/taxi.ts, picked by the remainder. */
  who: number; meal: number;
  /** Meals ask for nothing: they only have to be there in time. */
  wish: Wish | null;
  from: Stop; to: Stop;
  /** Metres by road: from the car to the pickup and from there on. */
  toPickup: number; way: number;
  fare: number;
  /** Seconds from the pickup to the destination; null when nobody minds. */
  seconds: number | null;
}
/**
 * `waiting` for an offer, `offer` on the screen, `pickup` on the way there, `boarding`, `trip` with the passenger or
 * the meal, `leaving` the car; `quit`: the passenger wants out at once; `practised`: the practice order is done.
 */
export type Phase = 'waiting' | 'offer' | 'pickup' | 'boarding' | 'trip' | 'leaving' | 'quit' | 'practised';
export interface Shift {
  /** null: the practice order. */
  service: ServiceId | null;
  phase: Phase; order: Order | null;
  /** Seconds until the next offer or until this one goes. */
  wait: number;
  /** 0 to 100: how the passenger feels, or what is left of the meal. */
  mood: number;
  /** Seconds left; below zero the player is late. null without a deadline. */
  clock: number | null;
  /** How far getting in or out is, 0 to 1. */
  progress: number;
  /** Money and orders since the shift began. */
  earned: number; done: number;
}
export type TaxiCommand = { do: 'taxiStart'; service: ServiceId | null } | { do: 'taxiEnd' | 'taxiAccept' | 'taxiSkip' | 'taxiCancel' };
export type TaxiEvent =
  | { type: 'taxiOffer' | 'taxiAccepted' | 'taxiBoarded' | 'taxiQuit'; order: Order }
  /** `lost`: points of mood, for the reason given. */
  | { type: 'taxiMood'; order: Order; cause: Cause; lost: number }
  | { type: 'taxiPaid'; service: ServiceId; order: Order; stars: number; fare: number; tip: number; late: number; rankUp: number | null }
  /** Over without pay. `stars` is null when no review was written. */
  | { type: 'taxiDropped'; order: Order; stars: number | null; by: 'driver' | 'passenger' }
  /** The service sends nothing for so many seconds because of the player's rating. */
  | { type: 'taxiPaused'; seconds: number }
  | { type: 'taxiPractised'; money: number }
  /** The shift is over because the player changed into a car the service does not take. */
  | { type: 'taxiCarRefused'; service: ServiceId }
  | { type: 'taxiRefused'; reason: 'licence' | 'car' };
const COMMANDS: Record<TaxiCommand['do'], true> = { taxiStart: true, taxiEnd: true, taxiAccept: true, taxiSkip: true, taxiCancel: true };
export const isTaxiCommand = (c: { do: string }): c is TaxiCommand => c.do in COMMANDS;

const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const hundreds = (n: number) => Math.round(n / 100) * 100;
/** Someone or something of the customer's is in the car. */
export const loaded = (phase: Phase) => phase === 'trip' || phase === 'leaving' || phase === 'quit';

/** Taxi and delivery work: offers, passengers, their mood, pay and reviews. */
export class Taxi implements Mode<TaxiCommand> {
  shift: Shift | null = null;
  private nextId = 1; private lines: LineWatch<ReturnType<typeof stopLines>[number]>; private retry = 0; private lastWho = -1;
  /** What the passenger has noticed so far; see NOTICED. */
  private felt = this.calm();
  constructor(private shell: Shell) { this.lines = new LineWatch(stopLines(shell.map)); }
  get on() { return !!this.shift; }
  /** Where the car has to stop next. */
  get goal(): Stop | null {
    const s = this.shift; if (!s?.order) return null;
    return s.phase === 'pickup' || s.phase === 'boarding' ? s.order.from : s.phase === 'trip' || s.phase === 'leaving' ? s.order.to : null;
  }
  /** No offers come while the licence is away. */
  get held(): boolean { return !!this.shift && this.shift.service !== null && !this.shell.career.state.licence; }
  /** Stars that giving up this order now writes; null when it is free. */
  get cancelStars(): number | null {
    const s = this.shift; if (!s?.order || s.service === null || s.phase === 'offer') return null;
    return loaded(s.phase) ? ABANDONED : SERVICES[s.service].cancel;
  }

  command(c: TaxiCommand): (TaxiEvent | CareerEvent)[] {
    const s = this.shift;
    switch (c.do) {
      case 'taxiStart': return this.start(c.service);
      case 'taxiEnd': return s ? this.end() : [];
      case 'taxiAccept': if (s?.phase !== 'offer') return []; s.phase = 'pickup'; this.shell.lead(s.order!.from); return [{ type: 'taxiAccepted', order: s.order! }];
      case 'taxiSkip': if (s?.phase === 'offer') this.rest(s); return [];
      case 'taxiCancel': return s?.order && s.phase !== 'offer' ? this.giveUp(s) : [];
    }
  }
  private start(service: ServiceId | null): (TaxiEvent | CareerEvent)[] {
    const { career } = this.shell;
    if (service !== null && !career.state.licence) return [{ type: 'taxiRefused', reason: 'licence' }];
    if (service !== null && !serves(service, career.state.current)) return [{ type: 'taxiRefused', reason: 'car' }];
    const before = this.shift ? this.end() : [];
    this.shift = { service, phase: 'waiting', order: null, wait: 1, mood: 100, clock: null, progress: 0, earned: 0, done: 0 };
    career.training = service === null; return before;
  }
  private end(): (TaxiEvent | CareerEvent)[] {
    const s = this.shift!, events = s.order && s.phase !== 'offer' ? this.giveUp(s) : [];
    this.shift = null; this.shell.career.training = false; return events;
  }
  moved(): (TaxiEvent | CareerEvent)[] {
    const s = this.shift!, events = s.phase === 'offer' ? (this.rest(s), []) : s.order ? this.giveUp(s) : [];
    if (s.service !== null && !serves(s.service, this.shell.career.state.current)) { events.push(...this.end(), { type: 'taxiCarRefused', service: s.service }); }
    return events;
  }

  step(seen: Seen): (TaxiEvent | CareerEvent)[] {
    const s = this.shift!, { dt } = seen, events: (TaxiEvent | CareerEvent)[] = [];
    // Followed all the time, so that a passenger who gets in at a light does not see the jump.
    const ranRed = this.lines.step(dt, seen, seen.signal).some((l) => l.did === 'ranRed');
    if (s.phase === 'waiting') {
      if (!this.held && (s.wait -= dt) <= 0) { s.order = this.find(seen); if (s.order) { s.phase = 'offer'; s.wait = OFFER_SECONDS; events.push({ type: 'taxiOffer', order: s.order }); } else s.wait = 2; }
      return events;
    }
    if (s.phase === 'offer') { if (this.held || (s.service !== null && (s.wait -= dt) <= 0)) this.rest(s); return events; }
    if (s.phase === 'practised') return events;
    if (s.phase === 'quit') { if (seen.kmh < STOP.still && (s.progress += dt / STOP.seconds) >= 1) events.push(...this.drop(s, ABANDONED, 'passenger')); return events; }

    this.guide(seen);
    const goal = this.goal!, there = away(goal, seen) < STOP.reach, getting = s.phase === 'boarding' || s.phase === 'leaving';
    if (loaded(s.phase)) { if (s.clock !== null && !getting) s.clock -= dt; this.feel(seen, s, ranRed, events); if (this.shift?.phase === 'quit') return events; }
    if (!getting) { if (there && seen.kmh < STOP.still) { s.phase = s.phase === 'pickup' ? 'boarding' : 'leaving'; s.progress = 0; } return events; }
    if (!there || seen.kmh > STOP.creep) { s.phase = s.phase === 'boarding' ? 'pickup' : 'trip'; s.progress = 0; return events; }
    if ((s.progress += dt / STOP.seconds) < 1) return events;
    if (s.phase === 'boarding') { s.phase = 'trip'; s.progress = 0; s.mood = 100; s.clock = s.order!.seconds; this.felt = this.calm(); this.shell.lead(s.order!.to); events.push({ type: 'taxiBoarded', order: s.order! }); } else events.push(...this.arrive(s));
    return events;
  }

  /** Leads back to the goal once a way of the player's own, to a fuel station for example, has ended. */
  private guide(seen: Seen) {
    const goal = this.goal!; this.retry -= seen.dt; if (this.shell.route() || this.retry > 0 || away(goal, seen) < 40) return;
    this.retry = 2; this.shell.lead(goal);
  }
  private calm() { return { hit: 0, shed: 0, last: 0, turn: 0, slide: 0, nitro: 0, over: 0, late: 0, nearest: Infinity, quiet: 0 }; }
  private feel(seen: Seen, s: Shift, ranRed: boolean, events: (TaxiEvent | CareerEvent)[]) {
    const f = this.felt, N = NOTICED, { dt, kmh } = seen, order = s.order!, causes: Cause[] = [];
    f.hit -= dt; if (seen.jolt > N.soft && f.hit <= 0) { causes.push(seen.jolt > N.hard ? 'crash' : 'hit'); f.hit = N.hitPause; }
    // One braking is felt once, when it has taken off enough speed; a hit is not braking.
    if (seen.ax < -N.braking && f.hit <= 0) { const was = f.shed; f.shed += Math.max(0, f.last - kmh); if (was < N.shed && f.shed >= N.shed) causes.push('brake'); } else if (seen.ax > -N.braking / 2) f.shed = 0;
    f.last = kmh;
    const lasts = (now: boolean, key: 'turn' | 'slide' | 'nitro', seconds: number, cause: Cause) => { const was = f[key]; f[key] = now ? was + dt : 0; if (was < seconds && f[key] >= seconds) causes.push(cause); };
    lasts(Math.abs(seen.ay) > N.turning && kmh > N.turningFrom, 'turn', N.turnSeconds, 'turn'); lasts(seen.slip > N.sliding && kmh > 20, 'slide', N.slideSeconds, 'drift'); lasts(seen.nitro, 'nitro', N.nitroSeconds, 'nitro');
    f.over = seen.limit > 0 && kmh > seen.limit + N.over ? f.over + dt : 0; if (f.over >= N.overSeconds) { f.over -= N.overSeconds; causes.push('speeding'); }
    if (ranRed) causes.push('redLight'); if (seen.events.some((e) => e.type === 'patrolSignal')) causes.push('patrol');
    const route = this.shell.route();
    // On the player's own way, to a workshop perhaps, nobody counts metres.
    if (!route || away(route.to, order.to) > 1) f.nearest = Infinity; else if (route.left < f.nearest) f.nearest = route.left; else if (route.left > f.nearest + N.detour) { f.nearest = route.left; causes.push('detour'); }
    if (s.clock !== null && s.clock < 0 && s.phase === 'trip') { if (f.late <= 0) { f.late = N.lateSeconds; causes.push('late'); } f.late -= dt; }

    f.quiet = causes.length ? 0 : f.quiet + dt;
    if (order.kind === 'ride' && f.quiet > CALMING.after && kmh > 5 && (s.clock ?? 0) >= 0) s.mood = Math.min(100, s.mood + CALMING.rate * dt);
    for (const cause of causes) {
      const m = MOOD[cause]; if (order.kind === 'food' && !m.food) continue;
      const lost = Math.min(s.mood, m.loses * (m.twice && m.twice === order.wish ? 2 : 1)); s.mood -= lost; events.push({ type: 'taxiMood', order, cause, lost });
    }
    if (s.mood <= 0 && order.kind === 'ride') { s.phase = 'quit'; s.progress = 0; this.shell.lead(null); events.push({ type: 'taxiQuit', order }); }
  }

  private arrive(s: Shift): (TaxiEvent | CareerEvent)[] {
    const { career, rnd } = this.shell, order = s.order!, late = Math.max(0, -(s.clock ?? 0)), record = career.state.taxi;
    if (s.service === null) {
      const { money, xp } = record.practised ? { money: 0, xp: 0 } : PRACTICE_REWARD; s.phase = 'practised'; s.order = null; career.training = false; record.practised = true;
      return [{ type: 'taxiPractised', money }, ...career.earn({ money, xp })];
    }
    const row = STARS.find((r) => s.mood >= r.mood)!, stars = Math.max(1, row.stars - (order.kind === 'food' && late > 0 ? (late > 60 ? 2 : 1) : 0)), before = standing(record, s.service).rank;
    const fare = order.kind === 'food' ? hundreds(order.fare * Math.max(LATE.least, 1 - LATE.perSecond * late)) : order.fare;
    const { tip: [low, high] } = STARS.find((r) => r.stars === stars)!, tip = hundreds(order.fare * (low + (high - low) * rnd() + (stars === 5 ? RANKS[before].tip : 0)));
    const paused = this.write(s, stars, { km: order.way / 1000, money: fare + tip }), { rank } = standing(record, s.service), xp = Math.round(TRIP_XP.base + (TRIP_XP.perKm * order.way) / 1000 + (stars === 5 ? TRIP_XP.fiveStars : 0));
    s.earned += fare + tip; s.done++; this.rest(s, paused);
    return [{ type: 'taxiPaid', service: s.service, order, stars, fare, tip, late, rankUp: rank > before ? rank : null }, ...career.earn({ money: fare + tip, xp }), ...this.told(paused)];
  }
  /** The driver's own decision, or what comes to the same. */
  private giveUp(s: Shift): (TaxiEvent | CareerEvent)[] {
    if (s.service === null) { const { order } = s; this.rest(s); return order ? [{ type: 'taxiDropped', order, stars: null, by: 'driver' }] : []; }
    return this.drop(s, this.cancelStars, 'driver');
  }
  private drop(s: Shift, stars: number | null, by: 'driver' | 'passenger'): (TaxiEvent | CareerEvent)[] {
    const order = s.order!; if (s.service === null) { this.rest(s); return [{ type: 'taxiDropped', order, stars: null, by }]; }
    const paused = stars === null ? 0 : this.write(s, stars, null); this.rest(s, paused);
    return [{ type: 'taxiDropped', order, stars, by }, ...this.told(paused)];
  }
  /** Writes the review. Returns for how many seconds the service then sends nothing. */
  private write(s: Shift, stars: number, paid: { km: number; money: number } | null): number {
    const { taxi } = this.shell.career.state; review(taxi, s.service!, stars, paid);
    const { rating, reviews } = standing(taxi, s.service!); return stars < LOW_RATING.stars && reviews >= LOW_RATING.from && rating! < LOW_RATING.average ? LOW_RATING.seconds : 0;
  }
  private told(seconds: number): TaxiEvent[] { return seconds ? [{ type: 'taxiPaused', seconds }] : []; }
  /** Back to waiting for the next offer. */
  private rest(s: Shift, pause = 0) {
    const [low, high] = s.service === null ? [1, 1] : SERVICES[s.service].wait, led = this.goal, route = this.shell.route();
    if (led && route && away(route.to, led) < 1) this.shell.lead(null);
    s.phase = 'waiting'; s.order = null; s.clock = null; s.progress = 0; s.mood = 100; s.wait = pause || low + (high - low) * this.shell.rnd();
  }

  /** Looks for an order near the car; null when none was found this time. */
  private find(me: Point & { yaw: number }): Order | null {
    const { map, rnd, way } = this.shell, service = this.shift!.service, tariff = SERVICES[service ?? 'toychoq'], { kind } = tariff, D = DISTANCES[service === null ? 'practice' : 'work'], { stops, cafes } = cityStops(map);
    const within = (all: Stop[], from: Point, [low, high]: readonly [number, number]) => all.filter((s) => { const d = away(s, from); return d >= low && d <= high; }), pick = (all: Stop[]) => all[Math.floor(rnd() * all.length)];
    const starts = within(kind === 'food' ? cafes : stops, me, D.pickup), byDistance = () => [...(kind === 'food' ? cafes : stops)].filter((s) => away(s, me) > 60).sort((a, b) => away(a, me) - away(b, me)).slice(0, 3);
    for (let i = 0; i < 6; i++) {
      const from = pick(starts.length ? starts : byDistance()), ends = from ? within(stops, from, D.trip).filter((s) => s.name !== from.name) : []; if (!ends.length) continue;
      const there = way(me, from); if (!there) continue;
      const to = pick(ends), on = way({ x: from.x, z: from.z, yaw: from.heading }, to); if (!on || on.len > D.way || on.len < 200) continue;
      let who = Math.floor(rnd() * 1000); if (who === this.lastWho) who++; this.lastWho = who;
      const wish = kind === 'food' ? null : service === null ? 'smooth' : WISHES[Math.floor(rnd() * WISHES.length)];
      return { id: this.nextId++, kind, who, meal: Math.floor(rnd() * 1000), wish, from, to, toPickup: there.len, way: on.len, fare: hundreds(tariff.base + (tariff.perKm * on.len) / 1000), seconds: kind === 'food' || wish === 'hurry' ? Math.round(on.len / DEADLINE.speed + DEADLINE.extra) : null };
    }
    return null;
  }
}
/** The taxi as the view and the menus see it. */
export type TaxiView = Pick<Taxi, 'shift' | 'goal' | 'held' | 'cancelStars'>;
