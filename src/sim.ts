import { CarBody, G, type Controls } from './car/physics';
import { carById, CARS } from './car/specs';
import { Career, type CareerEvent } from './career/career';
import { placeCheckpoints } from './career/checkpoints';
import { DONE_AT, isCareerCommand, runCareerCommand, type CareerCommand, type CareerView, type Refusal } from './career/commands';
import { DAY_SECONDS, type CarId } from './career/rules';
import { WEATHER, type Weather } from './weather';
import { buildAlley } from './alley';
import { buildPlaces, placeNear, placesOn, type Place, type PlaceEvent, type PlaceKind } from './places';
import type { Ground } from './modes/mode';
import { isModeCommand, Modes, type ModeCommand, type ModeEvent } from './modes/modes';
import { Patrol, type PatrolEvent } from './patrol';
import { Traffic, type Hit, type TrafficCar } from './traffic';
import { heightOn } from './world/decks';
import { along, laneOffset, SERVICE, shownLimit, Surf, type CityMap, type Edge } from './world/data';
import { GOODS, type Good } from './walk/goods';
import { Boarding, stray } from './walk/boarding';
import { Walker, type Chance, type Steps } from './walk/walker';
import { signalColor } from './world/signals';
import { before, type Venue } from './world/venues';
import { findRoute, progress, wrap, type Route } from './world/route';

/**
 * The game core. It runs without a screen: controls, commands and elapsed time go in,
 * state and events come out. Graphics, sound and menus only read it.
 */
export type SimCommand =
  | CareerCommand
  | ModeCommand
  | { do: 'place'; x: number; z: number }
  | { do: 'route'; x: number; z: number }
  | { do: 'routeTo'; kind: PlaceKind }
  | { do: 'traffic'; count: number }
  | { do: 'weather'; is: Weather }
  | { do: 'purchase'; good: string }
  | { do: 'door' | 'clearRoute' | 'left' | 'right' | 'hazard' | 'lights' | 'high' | 'cruise' | 'reset' | 'halt' | /** Back into the player's own car, wherever it stands. */ 'ownCar' };
export type SimEvent = { type: 'crash'; speed: number; /** Where the two touched. */ x: number; z: number } | { type: 'arrived' | 'rerouted' | 'noRoute' | 'backOnRoad' } | { type: 'leftCar' | 'gotIn' | 'doorsBlocked' | 'tooFast' | 'carGone' } | { /** The player sits in another car than before; `own`: in their own again. */ type: 'tookCar'; car: CarId; own: boolean } | { type: 'wentIn' | 'wentOut' | 'tookLift'; venue: Venue } | { type: 'bought'; good: Good } | CareerEvent | PlaceEvent | PatrolEvent | ModeEvent | Refusal;
/** `at` is where the car stood when the player left. */
export interface SimOptions { career?: Career; places?: Place[]; at?: { x: number; z: number }; /** The kinds of car in the traffic, see castTraffic. */ cast?: number[] }
export interface Lamps { on: boolean; high: boolean; left: boolean; right: boolean; hazard: boolean }

const GRIP: Record<Surf, number> = { [Surf.Yard]: 0.8, [Surf.Road]: 1, [Surf.Walk]: 0.95, [Surf.Park]: 0.62, [Surf.Water]: 0.45, [Surf.Pitch]: 0.8, [Surf.Lot]: 1 };
const HEIGHT: Record<Surf, number> = { [Surf.Yard]: 0.1, [Surf.Road]: 0, [Surf.Walk]: 0.14, [Surf.Park]: 0.11, [Surf.Water]: -0.02, [Surf.Pitch]: 0.12, [Surf.Lot]: 0 };
/** The car cannot get closer than this to the edge of the map, in metres. */
const EDGE = 15;
/** So many people drive the cars of the others, see LOOKS in src/person.ts. */
export const DRIVERS = 10;
/** Ways are worked out to this many places of a kind, the nearest as the crow flies. */
const TRIED = 6;

export class Sim {
  car: CarBody; readonly traffic: Traffic; readonly patrol: Patrol; readonly modes: Modes; time = 0;
  route: Route | null = null;
  /** Distance covered along the route, and the next turn. */
  at = 0; turn: { dist: number; angle: number } | null = null;
  readonly lamps: Lamps = { on: false, high: false, left: false, right: false, hazard: false };
  weather: Weather = 'clear'; cruise: number | null = null; street = -1; limit = 0; controls: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
  /** Ground height under each wheel: front left, front right, rear left, rear right. */
  readonly ground = [0, 0, 0, 0];
  /** The player on foot; null in the car. */
  walker: Walker | null = null; private breath = 1;
  /** The player is getting into another car. */
  boarding: Boarding | null = null;
  /** A car a mode has lent the player: always in perfect condition, and none of the career's business. */
  loan: CarId | null = null;
  /** Ground outside the city that the car stands on, for a mode that brings its own. */
  private field: Ground | null = null;
  /** The roadside place the car has stopped at. */
  near: Place | null = null; readonly places: readonly Place[]; private readonly record: Career; private hit: Hit | null = null;
  private events: SimEvent[] = []; private slow = 0; private off = 0; private turned = 0; private crashWait = 0;
  constructor(readonly map: CityMap, private rnd: () => number = Math.random, { career, places = placesOn(map), at, cast }: SimOptions = {}) {
    this.record = career ?? new Career(placeCheckpoints(map)); this.places = places; buildPlaces(map, places); if (map.city) buildAlley(map);
    this.car = new CarBody(carById(this.record.state.current)); this.traffic = new Traffic(map, rnd, cast); this.patrol = new Patrol(map, this.traffic, this.record); this.place(0, 120);
    this.modes = new Modes({ map, career: this.record, rnd, way: (from, to) => findRoute(map, from.x, from.z, from.yaw, to.x, to.z), lead: (to) => this.lead(to), route: () => this.route && { to: { x: this.route.tx, z: this.route.tz }, left: this.route.len - this.at },
      car: () => this.car, home: () => ({ x: this.car.x, z: this.car.z, yaw: this.car.yaw }), put: (p) => { this.sitDown(); this.car.place(p.x, p.z, p.yaw); this.car.y = this.field ? 0 : this.map.deckAt(p.x, p.z); this.cruise = null; }, sit: (car) => { this.loan = car; this.changeCar(); }, walker: () => this.walker, alight: (p) => { const w = new Walker(map); w.breath = this.breath; w.x = p.x; w.z = p.z; w.yaw = p.yaw; this.walker = w; }, tail: (p, pace) => this.traffic.tail(p, pace), close: (closed) => { this.traffic.closed = closed; }, stand: (ground) => { this.field = ground; } });
    // Closing the game during a stop ended it, but not the fines.
    this.events.push(...this.record.settleStop());
    if (at && map.holds(at.x, at.z, EDGE)) this.place(at.x, at.z);
  }
  /** Money, level, fines and garage. */
  get career(): CareerView { return this.record; }

  command(c: SimCommand) {
    if (isCareerCommand(c)) return this.business(c);
    if (isModeCommand(c)) return this.play(c);
    const l = this.lamps, { away, race, yard, story } = this.modes;
    // A race is driven on its track and the exam on its yard, and both on wheels. The story leads the way itself.
    if (away) { if (c.do === 'reset' && (race.on || !story.on)) { if (race.on) race.recover(); else this.events.push(...yard.recover()); this.events.push({ type: 'backOnRoad' }); return; } if (c.do === 'place' || c.do === 'route' || c.do === 'routeTo' || c.do === 'clearRoute' || c.do === 'door' && (!story.on || race.on || story.still) || c.do === 'reset' && story.still) return; }
    switch (c.do) {
      case 'door': this.door(); break;
      case 'purchase': this.purchase(c.good); break;
      case 'place': this.events.push(...this.patrol.leave()); this.place(c.x, c.z); this.route = null; this.traffic.reset(); this.events.push(...this.modes.moved()); break;
      case 'route': this.follow(this.wayTo(c)); break;
      case 'routeTo': this.follow(this.places.filter((p) => p.kind === c.kind).sort((a, b) => this.away(a) - this.away(b)).slice(0, TRIED).map((p) => this.wayTo(p)).reduce((best, r) => (r && (!best || r.len < best.len) ? r : best), null)); break;
      case 'traffic': this.traffic.limit(c.count); break;
      case 'weather': this.weather = c.is; break;
      case 'clearRoute': this.route = null; this.turn = null; break;
      case 'left': l.left = !l.left; l.right = false; this.turned = 0; break;
      case 'right': l.right = !l.right; l.left = false; this.turned = 0; break;
      case 'hazard': l.hazard = !l.hazard; break;
      case 'lights': l.on = !l.on; if (!l.on) l.high = false; break;
      case 'high': l.high = !l.high; if (l.high) l.on = true; break;
      case 'cruise': this.cruise = this.cruise === null && this.car.gear > 0 && this.car.kmh > 15 ? Math.round(this.car.kmh) : null; break;
      case 'ownCar': this.sitDown(); this.returnOwn(); break;
      case 'halt': this.car.u = this.car.v = this.car.r = 0; this.cruise = null; break;
      case 'reset': this.place(this.car.x, this.car.z); this.events.push({ type: 'backOnRoad' }); break;
    }
  }
  private play(c: ModeCommand) {
    const { race, story } = this.modes, was = this.modes.away; if (this.modes.leaves(c) && !was) { this.events.push(...this.patrol.leave()); this.sitDown(); this.returnOwn(); }
    this.events.push(...this.modes.command(c)); const { away } = this.modes; if (!was && !away) return;
    // The story is played in the open city and shows the way by itself.
    if (away === story) { if (c.do === 'storyStart' || c.do === 'storyRetry') { this.traffic.reset(); this.near = null; const l = this.lamps; l.left = l.right = l.hazard = false; } return; }
    this.route = race.route; this.turn = null; this.at = race.standing?.at ?? 0; if (away !== was) { const l = this.lamps; l.left = l.right = l.hazard = false; } if (!away) this.traffic.reset();
  }
  /** Where the player is in the city: in the car, on foot, or at the door of the place they are inside of. */
  get standing(): { x: number; z: number } { const w = this.walker; return w ? w.inside ? before(w.inside.venue, 1) : w : this.car; }
  /** How high the ground is under the player's feet. */
  get footing() { const p = this.standing, y = this.walker ? this.walker.inside ? 0 : this.walker.y : this.car.y; return y + HEIGHT[this.map.surface(p.x, p.z, y)]; }
  /** What `door` would do now, if anything. */
  get chance(): Chance | null {
    const w = this.walker; if (!w) return this.mayLeave ? { do: 'leaveCar' } : null; if (this.boarding) return null;
    const near = w.chance(this.car); if (w.inside || near?.do === 'goIn' || this.modes.away) return near;
    // Of two cars side by side, the nearer one.
    const other = this.traffic.near(w); return other && (!near || other.gap < w.gap(this.car)) ? { do: 'takeCar', car: other.car } : near;
  }
  private get mayLeave() { return this.car.kmh < 4 && !this.patrol.stop && (!this.modes.away || this.modes.story.on && !this.modes.race.on && !this.modes.story.still); }
  private door() {
    const w = this.walker, c = this.chance; if (!w) { if (!c) { this.events.push({ type: 'tooFast' }); return; } const out = new Walker(this.map); out.breath = this.breath; if (!out.leave(this.car)) { this.events.push({ type: 'doorsBlocked' }); return; } this.car.u = this.car.v = this.car.r = 0; this.cruise = null; this.walker = out; this.events.push({ type: 'leftCar' }); return; }
    if (c?.do === 'takeCar') this.boarding = new Boarding(c.car, c.car.empty ? null : Math.floor(this.rnd() * DRIVERS)); else if (c?.do === 'getIn') this.sitDown(); else if (c?.do === 'goIn') { w.goIn(c.venue); this.events.push({ type: 'wentIn', venue: c.venue }); } else if (c?.do === 'goUp' || c?.do === 'goDown') { w.ride(c.do === 'goUp'); this.events.push({ type: 'tookLift', venue: w.inside!.venue }); } else if (c?.do === 'goOut') { const { venue } = w.inside!; w.goOut(); this.events.push({ type: 'wentOut', venue }); }
  }
  /** Goes on with getting into another car. */
  private board(dt: number, w: Walker) {
    const b = this.boarding!, { traffic } = this, here = traffic.cars.includes(b.car) || traffic.parked.cars.includes(b.car), did = here ? b.step(dt, w, this.around, this.car) : 'lost';
    if (did === 'out') traffic.strays.push(b.driver()); else if (did === 'lost') { b.car.halt = false; this.boarding = null; this.events.push({ type: 'carGone' }); } else if (did === 'sit') this.take(b.car);
  }
  private get around() { return [...this.traffic.cars, ...this.traffic.parked.cars]; }
  /** The player drives this car from now on, and leaves the one they came in where it stands. */
  private take(c: TrafficCar) {
    const { traffic, record } = this, id = CARS[c.kind].id, old = this.car, was = record.car, own = !record.borrowed; traffic.take(c); traffic.leave(old, was, own);
    if (c.own) record.giveBack(c.marks); else record.borrow(id, c.kept ?? { color: c.color, tank: 0.25 + this.rnd() * 0.6 }, c.marks);
    this.sitDown(); this.sitIn(id, c); this.events.push({ type: 'tookCar', car: id, own: !record.borrowed }, ...this.modes.moved());
  }
  /** Puts the player's own car where they are, instead of one that belongs to somebody else. */
  private returnOwn() { if (!this.record.borrowed) return; this.record.giveBack(this.traffic.own?.marks); this.changeCar(); }
  private sitIn(id: CarId, at: { x: number; z: number; y?: number; yaw: number }) { this.car = new CarBody(carById(id)); this.car.place(at.x, at.z, at.yaw); this.car.y = at.y ?? 0; this.cruise = null; const l = this.lamps; l.left = l.right = l.hazard = false; }
  private sitDown() { if (this.boarding) { this.boarding.car.halt = false; this.boarding = null; } if (!this.walker) return; this.breath = this.walker.breath; this.walker = null; this.events.push({ type: 'gotIn' }); }
  private purchase(id: string) {
    const place = this.walker?.inside, good = place && GOODS[place.venue.kind]?.find((g) => g.id === id); if (!good) return;
    const r = this.record.spend(good.price); if (!r.ok) { this.events.push({ type: 'refused', command: 'spend', reason: r.reason }); return; } if (good.energy) this.walker!.eat(good.energy); this.events.push({ type: 'bought', good });
  }
  private wayTo(to: { x: number; z: number }) { return findRoute(this.map, this.car.x, this.car.z, this.car.yaw, to.x, to.z, this.car.y); }
  private away(p: { x: number; z: number }) { return Math.hypot(p.x - this.car.x, p.z - this.car.z); }
  private follow(r: Route | null) { if (r) { this.route = r; this.off = 0; this.navigate(); } else this.events.push({ type: 'noRoute' }); }
  /** A mode shows the way: without a word when there is none. */
  private lead(to: { x: number; z: number } | null) { const r = to && this.wayTo(to); this.route = r; this.turn = null; this.off = this.at = 0; if (r) this.navigate(); return !!r; }
  private business(c: CareerCommand) {
    // Asked anew: `near` still holds while the car creeps, and knows nothing of a jump across the map.
    const needs = DONE_AT[c.do], { x, z, u, v } = this.car;
    if (needs && placeNear(this.places, null, x, z, Math.hypot(u, v) * 3.6)?.kind !== needs) { this.events.push({ type: 'refused', command: c.do, reason: 'place' }); return; }
    const r = runCareerCommand(this.record, c);
    if (!r.ok) this.events.push({ type: 'refused', command: c.do, reason: r.reason }); else if (r.events) this.events.push(...r.events);
    this.changeCar();
  }
  /** Puts the car the career says the player is in where the old one stood. */
  private changeCar() {
    const o = this.car, { record, traffic } = this, { own } = traffic, id = this.loan ?? record.carId;
    // The one in the street is the player's own of now: a rented one may have gone back.
    if (own) { if (!record.borrowed || CARS[own.kind].id !== record.state.current) traffic.take(own); if (record.borrowed && !traffic.own) { const b = new CarBody(carById(record.state.current)); b.place(own.x, own.z, own.yaw); b.y = own.y ?? 0; traffic.leave(b, record.state.cars[record.state.current]!, true); } }
    if (id === o.spec.id && (record.borrowed || !own)) return;
    this.sitIn(id, o); this.events.push(...this.modes.moved());
  }
  /** Everything that happened since the last call. */
  drain(): SimEvent[] { const e = this.events; this.events = []; return e; }

  /** Puts the car on the nearest street, in the right-hand lane, facing along it. */
  private place(x: number, z: number) {
    this.sitDown();
    // Who already stands in the right-hand lane of a wide street stays there, even if the middle of another one is nearer.
    const lane = (e: Edge) => { const q = this.map.nearest(x, z, 20, (o) => o === e); return !!q && this.map.arcsOf[e.id].some((a) => { const o = along(a, a.dir ? e.len - q.s : q.s, laneOffset(a, 0)); return Math.hypot(o.x - x, o.z - z) < 0.6; }); };
    const n = this.map.nearest(x, z, 20, (e) => e.cls < 6 && e.len > 14 && lane(e)) ?? this.map.nearest(x, z, 250, (e) => e.cls < 6 && e.len > 14) ?? this.map.nearest(x, z, 900, (e) => e.cls !== SERVICE); if (!n) return;
    const arc = [...this.map.arcsOf[n.edge.id]].sort((a, b) => Math.abs(wrap(along(a, 1).h - this.car.yaw)) - Math.abs(wrap(along(b, 1).h - this.car.yaw)))[0];
    const s = arc.dir ? n.edge.len - n.s : n.s, m = Math.min(6, n.edge.len / 2), p = along(arc, Math.max(m, Math.min(n.edge.len - m, s)), laneOffset(arc, 0));
    this.car.place(p.x, p.z, p.h); this.car.y = heightOn(n.edge, n.s); this.ground.fill(this.car.y); this.cruise = null;
    for (let i = this.traffic.cars.length - 1; i >= 0; i--) {
      const o = this.traffic.cars[i]; if (o.own || Math.hypot(o.x - p.x, o.z - p.z) >= 14) continue;
      // The patrol that stops the player stays, and moves back to make room.
      if (o === this.patrol.stop?.car) this.traffic.seat(o, arc, Math.max(0, s - 14)); else this.traffic.cars.splice(i, 1);
    }
  }

  /** Time in the menu: traffic lights go on, but nobody drives and no game day passes. */
  idle(dt: number) { this.time += dt; this.events.push(...this.modes.idle(dt)); }
  /** On foot, `steps` says where the player goes and the car stands with its handbrake on. */
  step(dt: number, input: Controls, steps?: Steps) {
    dt = Math.min(dt, 0.1); this.time += dt; if (this.walker && this.boarding) this.board(dt, this.walker);
    const c = this.car, w = this.walker, asked = w ? { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false } : { ...input };
    this.traffic.walker = w && this.standing; if (w && steps && !this.boarding) w.step(dt, this.modes.still ? { x: 0, z: 0, run: false } : steps, this.around, c); stray(this.traffic.strays, dt, this.map, c, this.standing);
    if (this.cruise !== null) { if (asked.brake > 0 || asked.handbrake || c.gear < 0) this.cruise = null; else if (!asked.throttle) asked.throttle = Math.max(0, Math.min(1, (this.cruise + 1.5 - c.kmh) * 0.25)); }
    const k = (this.controls = this.modes.drive(asked));
    // Short steps, so that a fast car cannot pass through a wall between two checks.
    const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, { power, grip } = this.loan ? { power: 1, grip: 1 } : this.record, wet = WEATHER[this.weather].grip; this.hit = null;
    for (let i = 0; i < n; i++) { c.slope = this.slope(); if (!this.field) c.y = this.map.level(c.x, c.z, c.y); c.update(h, k, (this.field?.grip(c.x, c.z) ?? GRIP[this.map.surface(c.x, c.z, c.y)]) * grip * wet, power); this.walls(); }
    this.traffic.update(dt, this.time, c); this.crash(this.traffic.collide(c)); this.crash(this.modes.move(dt, c, wet)); this.lift(); this.crashWait -= dt;
    this.live(dt); this.wheels(dt);
    // Indicators cancel themselves once the turn is over.
    const l = this.lamps; if (l.left || l.right) { const w = l.right ? c.r : -c.r; if (w > 0.12) this.turned += w * dt; else if (this.turned > 0.5 && Math.abs(c.steer) < 0.05) { l.left = l.right = false; this.turned = 0; } }
    if ((this.slow -= dt) <= 0) { this.slow = 0.2; const e = this.map.nearest(c.x, c.z, 30, (q) => q.cls !== SERVICE, c.y); this.street = e && e.edge.name >= 0 ? e.edge.name : this.street; this.limit = shownLimit(e); this.navigate(); }
  }
  /** Keeps the rivals of a race on the bridges and in the underpasses they drive through. */
  private lift() {
    if (this.field) return;
    for (const { body: b } of this.modes.race.racers) if (this.map.decks.near(b.x, b.z).length) { const x = Math.cos(b.yaw) * 1.4, z = Math.sin(b.yaw) * 1.4; b.y = this.map.level(b.x, b.z, b.y); b.tilt = (this.map.level(b.x + x, b.z + z, b.y) - this.map.level(b.x - x, b.z - z, b.y)) / 2.8; } else b.y = b.tilt = 0;
  }
  /** Lets the career see this step, then looks for a place to do business. */
  private live(dt: number) {
    const c = this.car, kmh = Math.hypot(c.u, c.v) * 3.6, half = c.spec.length / 2, nose = { x: c.x + Math.cos(c.yaw) * half, z: c.z + Math.sin(c.yaw) * half };
    const light = (group: number, phase: number) => signalColor(group, phase, this.time);
    const booked = this.record.advance({ seconds: dt, days: dt / DAY_SECONDS }, { x: c.x, z: c.z, nose, kmh, impact: this.hit?.jolt ?? 0, side: this.hit?.side, effort: { throttle: c.gear < 0 ? this.controls.brake : this.controls.throttle, nitro: c.nitroOn } }, light);
    const news: SimEvent[] = [...booked, ...this.patrol.update(dt, { x: c.x, z: c.z, y: c.y, yaw: c.yaw, half: [c.spec.length / 2, c.spec.width / 2], nose, kmh, limit: this.limit, street: this.map.raw.names[this.street] ?? ['', '', ''] }, light, booked)];
    this.events.push(...news, ...this.modes.step({ dt, x: c.x, z: c.z, yaw: c.yaw, nose, kmh, jolt: this.hit?.jolt ?? 0, ax: c.ax, ay: c.ay, slip: c.slip, nitro: c.nitroOn, limit: this.limit, lamps: this.lamps, signal: light, events: news }));
    // The rent ran out and the car went back.
    this.changeCar();
    const near = this.modes.away ? null : placeNear(this.places, this.near, c.x, c.z, kmh); if (near === this.near) return;
    if (this.near) this.events.push({ type: 'placeLeft', place: this.near });
    if (near) this.events.push({ type: 'placeEntered', place: near });
    this.near = near;
  }
  private crash(hit: Hit | null) { if (!hit) return; const { speed } = hit; if (!this.hit || hit.jolt > this.hit.jolt) this.hit = hit; if (speed > 1 && this.crashWait <= 0) { this.events.push({ type: 'crash', speed, x: hit.x, z: hit.z }); this.crashWait = 0.25; if (speed > 3) this.cruise = null; } }
  /** How the ground under the axles speeds the car up or holds it back. */
  private slope() { const f = this.field ?? (this.map.decks.near(this.car.x, this.car.z).length ? { height: (x: number, z: number) => this.map.level(x, z, this.car.y) } : null), c = this.car; if (!f) return 0; const a = c.spec.wheelbase / 2, x = Math.cos(c.yaw) * a, z = Math.sin(c.yaw) * a; return (-G * Math.max(-0.4, Math.min(0.4, f.height(c.x + x, c.z + z) - f.height(c.x - x, c.z - z)))) / c.spec.wheelbase; }
  private walls() {
    const c = this.car, R = c.spec.width * 0.46, half = c.spec.length / 2 - R; let hard: Hit | null = null;
    const push = (x: number, z: number, nx: number, nz: number, depth: number) => { const side = c.sideHit(nx, nz), speed = c.collide(x, z, nx, nz, depth); if (speed > (hard?.speed ?? 0)) hard = { speed, jolt: speed, side, x, z }; };
    for (const q of [half, 0, -half]) {
      const x = c.x + Math.cos(c.yaw) * q, z = c.z + Math.sin(c.yaw) * q;
      if (this.field) { for (const w of this.field.contacts(x, z, R)) push(w.x, w.z, w.nx, w.nz, w.depth); continue; }
      for (const w of this.map.contacts(x, z, R, c.y)) push(w.x, w.z, w.nx, w.nz, w.depth);
      for (const w of this.map.limits(x, z, EDGE)) push(w.x, w.z, w.nx, w.nz, w.depth);
    }
    this.crash(hard);
  }
  private wheels(dt: number) {
    const c = this.car, s = c.spec, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), k = Math.min(1, dt * (6 + Math.abs(c.u) * 2)); let i = 0;
    for (const f of [1, -1]) for (const r of [-1, 1]) { const x = (f * s.wheelbase) / 2, y = (r * s.track) / 2, px = c.x + cs * x - sn * y, pz = c.z + sn * x + cs * y, g = this.field?.height(px, pz) ?? this.map.level(px, pz, c.y) + HEIGHT[this.map.surface(px, pz, c.y)]; this.ground[i] += (g - this.ground[i]) * k; i++; }
  }
  private navigate() {
    const r = this.route, c = this.car, { race } = this.modes; if (race.on) { this.route = race.route; this.turn = null; this.at = race.standing!.at; return; } if (!r) return; const p = progress(r, c.x, c.z); this.at = p.s; this.turn = p.turn;
    if (r.len - p.s < 14 && p.d < 25) { this.route = null; this.turn = null; this.events.push({ type: 'arrived' }); return; }
    this.off = p.d > 24 ? this.off + 0.2 : 0;
    if (this.off > 1.5) { this.off = 0; const n = findRoute(this.map, c.x, c.z, c.yaw, r.tx, r.tz, c.y); if (n) { this.route = n; this.events.push({ type: 'rerouted' }); } }
  }
}
