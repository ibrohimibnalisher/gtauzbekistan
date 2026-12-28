import type { CarBody } from './car/physics';
import { ROWS } from './car/catalog';
import { CARS } from './car/specs';
import { apart, sideHit, slide, strike, touch, type Body, type Side, type Touch } from './bump';
import { along, SERVICE, type Arc, type CityMap } from './world/data';
import { heightOn } from './world/decks';
import { driven, Lanes, type Movement } from './world/lanes';
import { signalColor } from './world/signals';
import type { OwnedCar } from './career/career';
import { PATROL } from './career/rules';
import { wayTo } from './pursuit';
import { wrap } from './world/route';
import { Parked } from './parked';
import type { Stray } from './walk/boarding';

export interface TrafficCar extends Body { kind: number; v: number;
  /** Seconds it still stands after it was hit; forever for a wreck. While above zero nobody drives it, and it slides by its own speed. */
  stun: number; /** How badly each side was hit, each from 0 to 1. */ marks: Record<Side, number>;
  arcs: Arc[]; lanes: number[]; s: number; /** The street and lane it came from. */ from: { arc: Arc; lane: number } | null;
  color: number; wait: number; brake: boolean; /** Indicators: to the right above zero, to the left below. */ turn: number; cruise: number; roll: number; steer: number;
  /** A patrol car, and whether it is stopping the player with its lights on. */
  patrol: boolean; chase: boolean;
  /** What a patrol does about a player who flees: hangs on behind, or gets past and slows down in front. */
  hunt?: 'follow' | 'block';
  /** It stays where it is while the inspector is out of it. */
  halt?: boolean;
  /** Somebody else who follows the player, no faster than this in m/s. */
  pace?: number;
  /** Nobody sits in it: it stands where it was left. `own`: it is the player's own, who drives another one now. */
  empty?: boolean; own?: boolean; /** The state of a car the player has left. */ kept?: OwnedCar;
  /** Metres to the right of its lane, to give way or to drive round something. */
  shift: number }
/** A hit on the player's car: the closing speed, the speed at which a wall would hit as hard, and where it landed. */
export interface Hit { speed: number; jolt: number; side: Side; x: number; z: number }
/** Metal on metal somewhere in the street, for sound and splinters. */
export interface Bump { x: number; y: number; z: number; speed: number }
const COLORS = [0xf3f3f0, 0xf3f3f0, 0xf3f3f0, 0xdcdedf, 0xb4babd, 0x8b9195, 0x1b1e21, 0x1b1e21, 0x2a4766, 0x6b1f24, 0x7a7566];
/** Buses and lorries: they keep to the wide streets and the right-hand lane, and drive slower. */
const BIG = CARS.map((c) => c.kind === 'bus' || c.kind === 'truck');
/** What the patrols drive, always among the traffic. */
export const PATROL_CAR = CARS.findIndex((c) => c.id === 'naqsh');
const SHARE = ROWS.map((r) => r[12]);
/** One of these kinds of car, the common ones more often; `q` from 0 to 1. */
const pick = (kinds: readonly number[], q: number) => { let left = q * kinds.reduce((sum, k) => sum + SHARE[k], 0); return kinds.find((k) => (left -= SHARE[k]) < 0) ?? kinds[0]; };
/** The kinds of car that are about in one game: a few of the many, because each has to be loaded. */
export function castTraffic(cars: number, rnd: () => number): number[] {
  const cast = [PATROL_CAR], add = (n: number, fits: (k: number) => boolean) => { for (let i = 0; i < n; i++) { const left = CARS.map((_, k) => k).filter((k) => SHARE[k] > 0 && fits(k) && !cast.includes(k)); if (left.length) cast.push(pick(left, rnd())); } };
  add(cars - 1, (k) => !BIG[k]); add(2, (k) => CARS[k].kind === 'bus'); add(2, (k) => CARS[k].kind === 'truck'); return cast;
}
/** At most so many cars stand in the car parks around the player. */
const PARKED = 24;
/** How near somebody on foot has to come for a slow car to stay, in metres from its sides, and for how long it does, in seconds. */
const HOLD = { near: 1.7, seconds: 7 };
/** Cars join within this many metres of the player. */
const JOIN = 330;
/** Without a word about it, the everyday cars. */
const EVERYDAY = ['naqsh', 'gavhar', 'malibor', 'damdor', 'tikan', 'vaz2107', 'niva', 'k5', 'paz', 'townbus', 'kamaz55111', 'dafcf'].map((id) => CARS.findIndex((c) => c.id === id));


/** Metres between two points of the way a car looks along, and the most points of it. */
const STEP = 1.5, POINTS = 60;
/** A junction ahead: how far to its middle and to where one waits for it. `right`: the higher goes first. */
interface Way { m: Movement; d: number; stop: number; right: number }
/** What a driver sees ahead and has made up their mind about. */
interface Mind { x: Float32Array; z: Float32Array; h: Float32Array; n: number; ways: Way[]; /** Metres from the nose to a red light. */ red: number; /** Metres to where the way ends. */ end: number; scale: number; /** Junctions this car may cross now, and how far it has to go until its tail is out of them. */ held: { m: Movement; left: number; age: number }[]; /** Seconds until it looks again whether a junction is free. */ look: number; /** The most it may drive before it is past what stands in its way. */ most: number; /** Too close to what stands in its way to get round it, so it rolls back a little, or stays when somebody stands behind. */ near: '' | 'back' | 'stay'; /** Seconds until a hunter looks for the way again, and whether it has to turn round for it. */ plan: number; turning: boolean; /** It waits at the line for others who are going through. */ turn: boolean; /** How long it has stayed for somebody on foot beside it. */ stayed: number }
/** Something standing or driving near a car, as seen from its lane: metres ahead and metres to the right. */
interface Seen { d: number; off: number }
/** The fastest a car may roll for somebody to open its door, in m/s, and how far from it one may stand, in metres. */
const EASY = 2.5, REACH = 1.5;
/** How far a point is from the sides of a car. */
const beside = (c: TrafficCar, p: { x: number; z: number }) => { const dx = p.x - c.x, dz = p.z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return Math.hypot(Math.max(0, Math.abs(dx * cs + dz * sn) - c.len / 2), Math.max(0, Math.abs(dz * cs - dx * sn) - c.wid / 2)); };
/** Speed in a bend is held to this sideways push, m/s². */
const BEND = 2.3;
/** A hit that changes a car's speed by this much, in m/s, or leaves this much damage ends its drive. */
const WRECK = { jolt: 6.5, damage: 0.45 };

/** Traffic rules and movement. Knows nothing about graphics; see traffic-view.ts. */
export class Traffic {
  readonly cars: TrafficCar[] = []; target = 40; enabled = true; /** The streets are closed for a race. */ closed = false; /** The player stands at the roadside with a patrol: drive round both. */ pass = false; /** The player on foot in the street. */ walker: { x: number; z: number; y?: number } | null = null;
  /** Hits among the others since the last step. */ readonly bumps: Bump[] = []; /** How long the player's car has stood. */ private still = 0;
  /** Drivers who had to get out. */ readonly strays: Stray[] = []; /** Cars in the car parks. They are in nobody's way, so the traffic does not look at them. */ readonly parked: Parked;
  /** An inspector on foot beside a stopped car. */ afoot: { x: number; z: number; y?: number } | null = null; /** Where cars may join: streets near the player, looked up again after some way. */ private streets: Arc[] = []; private from = { x: Infinity, z: 0 };
  private small: number[]; private big: number[]; private minds = new WeakMap<TrafficCar, Mind>(); private readonly lanes: Lanes;
  constructor(private map: CityMap, private rnd: () => number = Math.random, readonly cast: readonly number[] = EVERYDAY) { this.small = cast.filter((k) => !BIG[k]); this.big = cast.filter((k) => BIG[k]); this.lanes = new Lanes(map); this.parked = new Parked(map, PARKED, (kind, shade) => { const k = pick(this.small, kind), own = CARS[k].colors, shades = own.length > 1 ? COLORS : own; return made(k, shades[(shade * shades.length) | 0]); }); }
  private mind(c: TrafficCar): Mind { let m = this.minds.get(c); if (!m) this.minds.set(c, (m = { x: new Float32Array(POINTS), z: new Float32Array(POINTS), h: new Float32Array(POINTS), n: 0, ways: [], red: Infinity, end: Infinity, scale: 1, held: [], look: 0, most: Infinity, near: '', plan: 0, turning: false, turn: false, stayed: 0 })); return m; }
  private lookRound(x: number, z: number) {
    if (Math.hypot(x - this.from.x, z - this.from.z) < 40) return; this.from = { x, z };
    this.streets = this.map.edgesIn(x - JOIN, z - JOIN, x + JOIN, z + JOIN).filter((e) => driven(e) && e.len > 12).flatMap((e) => this.map.arcsOf[e.id]);
  }
  /** The next street and the lane in it. Who turns right does so from the right-hand lane, and left from the left one. */
  private choose(a: Arc, lane: number, big: boolean): { arc: Arc; lane: number } | null {
    const h = along(a, Math.max(0, a.edge.len - 4)).h, n = this.lanes.count(a), all = a.out.filter((b) => driven(b.edge)).map((arc) => ({ arc, t: wrap(along(arc, Math.min(6, arc.edge.len / 2)).h - h) })); if (!all.length) return a.twin ? { arc: a.twin, lane: 0 } : null;
    const forward = all.filter((o) => Math.abs(o.t) < 2.4), some = forward.length ? forward : all, fits = some.filter((o) => Math.abs(o.t) <= 0.6 || (o.t > 0 ? lane === 0 : lane === n - 1)), from = fits.length ? fits : some;
    const w = from.map(({ arc, t }) => (Math.abs(t) < 0.4 ? 5 : 1.5) * (arc.edge.cls <= a.edge.cls ? 2 : 1)); let q = this.rnd() * w.reduce((x, y) => x + y, 0), k = 0; while (k < from.length - 1 && (q -= w[k]) > 0) k++;
    const { arc, t } = from[k], to = this.lanes.count(arc); return { arc, lane: big || t > 0.6 ? 0 : t < -0.6 ? to - 1 : Math.min(to - 1, n < to && lane === n - 1 && this.rnd() < 0.5 ? to - 1 : lane) };
  }
  private spawn(px: number, pz: number, fx: number, fz: number, first: boolean) {
    this.lookRound(px, pz); if (!this.streets.length) return;
    for (let t = 0; t < 30; t++) {
      const a = this.streets[(this.rnd() * this.streets.length) | 0], [b0, b1] = this.lanes.box(a), s = b0 + this.rnd() * (a.edge.len - b0 - b1), lane = (this.rnd() * this.lanes.count(a)) | 0, p = this.lanes.at(a, lane, s), dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      if (d > JOIN || d < (first ? 22 : 90)) continue; if (!first && d < 230 && (dx * fx + dz * fz) / d > 0.35) continue; if (!this.map.holds(p.x, p.z, 20)) continue; if (this.cars.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 13)) continue;
      const big = this.big.length > 0 && a.edge.cls <= 2 && this.rnd() < 0.11 && this.cars.filter((c) => BIG[c.kind]).length < 7, q = this.rnd(), patrol = !big && this.needsPatrol, kind = big ? pick(this.big, q) : patrol ? PATROL_CAR : pick(this.small, q), sp = CARS[kind], shades = sp.colors.length > 1 && !big ? COLORS : sp.colors;
      const c = made(kind, patrol ? (this.rnd(), 0xf4f4f1) : shades[(this.rnd() * shades.length) | 0]); Object.assign(c, { patrol, cruise: 0.78 + this.rnd() * 0.3 }); this.seat(c, a, s, big ? 0 : lane); if (this.cars.some((o) => Math.hypot(c.x - o.x, c.z - o.z) < (c.len + o.len) / 2 + 5)) continue; c.v = first ? 6 : 9; this.cars.push(c); return;
    }
  }
  /** A patrol is only ever the next car to join, so chance alone decides where it drives. */
  private get needsPatrol() { return this.cars.filter((c) => c.patrol).length < Math.max(1, Math.round(this.target / PATROL.carsPerPatrol)); }
  reset() { this.cars.splice(0, Infinity, ...this.cars.filter((c) => c.own)); this.strays.length = 0; this.parked.clear(); this.pass = false; this.afoot = null; }
  /** The cars somebody drives. */
  private get driven() { return this.cars.reduce((n, c) => n + (c.empty ? 0 : 1), 0); }
  /** No more than so many cars are on the way. What stands empty stays. */
  limit(count: number) { this.target = count; this.enabled = count > 0; for (let i = this.cars.length - 1, over = this.driven - count; i >= 0 && over > 0; i--) if (!this.cars[i].empty) { this.cars.splice(i, 1); over--; } }

  // ── cars the player gets out of and into ──
  /** The player's own car, when they have left it for another one. */
  get own(): TrafficCar | null { return this.cars.find((c) => c.own) ?? null; }
  /** Leaves a car standing where the player got out of it. */
  leave(me: CarBody, kept: OwnedCar, own: boolean): TrafficCar {
    const c = made(CARS.indexOf(me.spec), kept.color); Object.assign(c, { x: me.x, z: me.z, y: me.y, tilt: me.tilt, yaw: me.yaw, marks: { ...kept.marks }, kept, empty: true, own, stun: Infinity }); this.cars.push(c); return c;
  }
  /** Takes a car off the street, because the player drives it from now on. */
  take(c: TrafficCar) { if (this.parked.take(c)) return; const i = this.cars.indexOf(c); if (i >= 0) this.cars.splice(i, 1); }
  /** A car near this point that somebody on foot could get into, as high as they are. Patrols and whoever is after the player are not to be had. */
  near(at: { x: number; z: number; y?: number }): { car: TrafficCar; gap: number } | null {
    let best: { car: TrafficCar; gap: number } | null = null;
    for (const c of [...this.cars, ...this.parked.cars]) { if (c.patrol || c.chase || c.halt || Math.abs(c.x - at.x) + Math.abs(c.z - at.z) > 20 || apart(c, at) || (c.stun > 0 ? Math.hypot(c.vx, c.vz) : c.v) > EASY) continue; const gap = beside(c, at); if (gap < REACH && (!best || gap < best.gap)) best = { car: c, gap }; }
    return best;
  }
  private arcAt(at: { x: number; z: number; yaw: number; y?: number }, r: number) {
    const n = this.map.nearest(at.x, at.z, r, (e) => e.cls !== SERVICE, at.y); if (!n) return null; const turned = (a: Arc) => Math.abs(wrap(along(a, a.dir ? a.edge.len - n.s : n.s).h - at.yaw)), arc = [...this.map.arcsOf[n.edge.id]].sort((a, b) => turned(a) - turned(b))[0]; return { arc, s: arc.dir ? n.edge.len - n.s : n.s, turned: turned(arc) };
  }
  /** Puts a new car on the street at `at`, the way that points. Whoever drives there makes room. */
  private join(c: TrafficCar, at: { x: number; z: number; yaw: number; y?: number }): boolean {
    const p = this.arcAt(at, 30); if (!p) return false; this.seat(c, p.arc, p.s); for (let i = this.cars.length - 1; i >= 0; i--) if (!this.cars[i].own && Math.hypot(this.cars[i].x - c.x, this.cars[i].z - c.z) < 12) this.cars.splice(i, 1); this.cars.push(c); return true;
  }
  /** A dark car joins on the street at `at` and follows the player no faster than `pace` until its `pace` and `chase` are taken away. */
  tail(at: { x: number; z: number; yaw: number }, pace: number): TrafficCar | null { const c = made(PATROL_CAR, 0x1b1e21); if (!this.join(c, at)) return null; return Object.assign(c, { chase: true, pace, v: pace }); }
  /** Another patrol joins the hunt from there. */
  backup(at: { x: number; z: number; yaw: number; y?: number }): TrafficCar | null { const c = made(PATROL_CAR, 0xf4f4f1); if (!this.join(c, at)) return null; return Object.assign(c, { patrol: true, chase: true, v: 12 }); }
  /** Puts a car at rest in a lane, the right-hand one unless told otherwise, `s` metres along an arc. */
  seat(c: TrafficCar, arc: Arc, s: number, lane = 0) { const p = this.lanes.at(arc, lane, s); Object.assign(c, { x: p.x, z: p.z, yaw: p.h, v: 0, vx: 0, vz: 0, spin: 0, stun: 0, steer: 0, shift: 0, wait: 0, arcs: [arc], lanes: [lane], s: Math.max(0, s), from: null }); this.lift(c); this.mind(c).held.length = 0; }
  /** The height of the roadway under a car, and its slope. */
  private lift(c: TrafficCar) { const { edge, dir } = c.arcs[0]; if (!edge.h) { c.y = c.tilt = 0; return; } const up = (s: number) => heightOn(edge, dir ? edge.len - s : s); c.y = up(c.s); c.tilt = (up(c.s + 1.5) - up(c.s - 1.5)) / 3; }

  update(dt: number, time: number, me: CarBody) {
    const fx = Math.cos(me.yaw), fz = Math.sin(me.yaw), eye = this.walker ?? me; const open = this.enabled && !this.closed; if (!open && this.cars.length) this.cars.splice(0, Infinity, ...this.cars.filter((c) => c.pace || c.own || (c.empty && !this.closed))); this.bumps.length = 0; this.still = Math.hypot(me.u, me.v) < 1 ? this.still + dt : 0;
    for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i], dx = c.x - eye.x, dz = c.z - eye.z, d = Math.hypot(dx, dz); if (!c.chase && !c.halt && !c.own && (d > 380 || ((c.wait > 40 || (c.stun === Infinity && !c.empty) || (this.mind(c).end < 12 && c.wait > 4)) && d > 70 && (d > 200 || dx * fx + dz * fz < 0)))) this.cars.splice(i, 1); }
    if (open) { const first = this.driven === 0; for (let n = 0; n < (first ? this.target : 1) && this.driven < this.target; n++) this.spawn(eye.x, eye.z, fx, fz, first); }
    if (this.closed) this.parked.clear(); else this.parked.update(dt, eye);
    // Everybody looks first and drives then, so that nobody at a junction acts on what another one meant a moment ago.
    for (const c of this.cars) if (c.stun <= 0) this.think(c, dt, time, me); for (const c of this.cars) if (c.stun > 0) this.skid(c, dt); else this.drive(c, dt, me);
  }
  /** Keeps a chasing patrol's way leading to the player, and turns it round when the player drives the other way. */
  private pursue(c: TrafficCar, me: CarBody) {
    const way = wayTo(this.map, c.arcs[0], c.s, me); this.mind(c).turning = !!way && way[0] !== c.arcs[0]; if (!way) return;
    if (this.mind(c).turning) { if (c.v > 4) return; this.mind(c).turning = false; c.s = c.arcs[0].edge.len - c.s; c.shift = 0; c.from = null; }
    const held = this.mind(c).held; for (let i = held.length - 1; i >= 0; i--) if (way.includes(held[i].m.from)) held.splice(i, 1); c.lanes = way.map((a, i) => Math.min(c.lanes[i] ?? c.lanes[c.lanes.length - 1], this.lanes.count(a) - 1)); c.arcs = way;
  }

  // ── what a driver sees ──
  private think(c: TrafficCar, dt: number, time: number, me: CarBody) {
    if (c.chase && (this.mind(c).plan -= dt) <= 0) { this.mind(c).plan = this.mind(c).turning ? 0.1 : 0.4; this.pursue(c, me); }
    const m = this.mind(c), { arcs, lanes } = c, front = c.len / 2, reach = Math.min((POINTS - 7) * STEP, Math.max(36, 14 + c.v * 2.6)); let left = -c.s; for (const a of arcs) left += a.edge.len;
    while (left < 100) { const next = this.choose(arcs[arcs.length - 1], lanes[lanes.length - 1], BIG[c.kind]); if (!next) break; arcs.push(next.arc); lanes.push(next.lane); left += next.arc.edge.len; }
    m.n = 0; m.ways.length = 0; m.red = Infinity; m.end = Infinity; let i = 0, s = c.s, shut = false, curves = this.lanes.curves(arcs, lanes, 0, c.from);
    for (let d = 0; d <= reach; d += STEP) {
      const p = this.lanes.spot(arcs[i], lanes[i], s, curves), k = m.n++; m.x[k] = p.x; m.z[k] = p.z; m.h[k] = p.h; if (!d) m.scale = p.scale; const on = STEP / p.scale, { signal } = arcs[i];
      if (signal && !c.chase && signal.s > s - (d ? 0 : front) && signal.s <= s + on) { const q = d + signal.s - s - front - 0.8, color = signalColor(signal.group, signal.phase, time); if (q > -0.8 && (color === 'red' || (color === 'amber' && q > (c.v * c.v) / 6))) { m.red = Math.min(m.red, q); shut = true; } }
      for (s += on; s > arcs[i].edge.len; ) { if (i + 1 >= arcs.length) { m.end = d; const h = m.h[m.n - 1]; for (let e = 1; e < 6; e++, m.n++) { m.x[m.n] = m.x[k] + Math.cos(h) * STEP * e; m.z[m.n] = m.z[k] + Math.sin(h) * STEP * e; m.h[m.n] = h; } return; } const w = arcs[i], to = arcs[i + 1], at = d + STEP * (1 - (s - w.edge.len) / on); if (!shut && this.lanes.streets(w.to).length > 2) { const v = this.lanes.movement(w, lanes[i], to, lanes[i + 1]); m.ways.push({ m: v, d: at, stop: at - v.before, right: (w.signal ? 9 : 8 - w.edge.cls) + (c.chase ? 20 : Math.abs(v.turn) < 0.6 ? 0.5 : v.turn > 0 ? 0.3 : 0) }); } s -= w.edge.len; i++; curves = this.lanes.curves(arcs, lanes, i); }
    }
  }
  /** Where something is beside the way a car takes. */
  private place(c: TrafficCar, x: number, z: number): Seen {
    const m = this.mind(c); let k = 0, near = Infinity; for (let i = 0; i < m.n; i++) { const e = (m.x[i] - x) ** 2 + (m.z[i] - z) ** 2; if (e < near) { near = e; k = i; } }
    const cs = Math.cos(m.h[k]), sn = Math.sin(m.h[k]), dx = x - m.x[k], dz = z - m.z[k]; return { d: k * STEP + dx * cs + dz * sn, off: dz * cs - dx * sn };
  }
  /**
   * How far beside the middle of its lane a car should drive. Everybody keeps to it, unless something stands in the way: then
   * they pass on their own side of the road, and over the middle only when nobody comes. A patrol heads for the player.
   */
  private aside(c: TrafficCar, me: CarBody): number {
    const [a] = c.arcs, lane = this.lanes.offset(a, c.lanes[0], c.s), left = Math.min(0, this.lanes.keep(a, c.s) - lane), right = Math.max(0, a.edge.width / 2 - c.wid / 2 - 0.25 - lane), slow = Math.hypot(me.u, me.v) < 1.5, blocks: (Seen & { w: number; l: number })[] = []; let aim = 0;
    const mine = this.place(c, me.x, me.z), close = Math.abs(me.x - c.x) + Math.abs(me.z - c.z) < 120 && (c.chase || !apart(me, c)); if (close && slow && !c.chase && (this.pass || (this.still > 4 && this.mind(c).red > mine.d + 30))) blocks.push({ ...mine, w: (c.wid + me.spec.width) / 2 + 0.5, l: (c.len + me.spec.length) / 2 });
    if (c.chase && close) aim = c.hunt === 'block' ? (mine.d > -9 ? (mine.off - left > 2.6 ? mine.off - 2.4 : mine.off + 2.4) : mine.off) : slow ? right : mine.off;
    else if (close && mine.d > 0 && mine.d < 45 && !slow && Math.cos(me.yaw - c.yaw) < -0.6 && Math.abs(mine.off) < 1.8) aim = right; // the player comes head-on
    if (this.afoot && !c.halt && !apart(this.afoot, c)) { const w = this.place(c, this.afoot.x, this.afoot.z); blocks.push({ ...w, w: c.wid / 2 + 1, l: c.len / 2 + 0.3 }); }
    if (this.walker && c.wait > 3 && !apart(this.walker, c)) { const w = this.place(c, this.walker.x, this.walker.z); blocks.push({ ...w, w: c.wid / 2 + 0.8, l: c.len / 2 }); }
    for (const o of this.cars) { if (o === c || Math.abs(o.x - c.x) + Math.abs(o.z - c.z) > 70 || apart(o, c)) continue; const v = Math.cos(o.yaw - c.yaw);
      if ((o.stun > 0 && Math.hypot(o.vx, o.vz) < 1.5) || (this.pass && (o.chase || o.halt) && o.v < 1) || (c.chase && v > 0.5 && o.v < c.v - 1 && !o.chase)) { const cross = Math.abs(Math.sin(o.yaw - c.yaw)); blocks.push({ ...this.place(c, o.x, o.z), w: (c.wid + o.wid * (1 - cross) + o.len * cross) / 2 + 0.5, l: (c.len + o.len) / 2 }); }
      else if (o.chase && !o.pace && o.v > 3 && !c.chase && v > 0.7) { const p = this.place(c, o.x, o.z); if (p.d < 0 && p.d > -45 && Math.abs(p.off) < 7) aim = Math.min(1, right); } }
    const ahead = blocks.filter((b) => b.d > -b.l - 0.5 && b.d < 45), clear = (to: number) => ahead.every((b) => Math.abs(b.off - to) >= b.w - 0.02); aim = Math.max(left, Math.min(right, aim));
    const m = this.mind(c); // Until it is beside whatever stands there, a car goes no faster than it can stop.
    if (!c.chase) for (const b of ahead) if (Math.abs(b.off - c.shift) < b.w - 0.25) m.most = Math.min(m.most, Math.max(1.5, Math.sqrt(6 * Math.max(0, b.d - b.l - 1.5)))); else if (b.d > -b.l) m.most = Math.min(m.most, 9);
    const wall = c.chase ? undefined : ahead.find((b) => Math.abs(b.off - c.shift) < b.w - 0.25 && b.d > 0 && b.d - b.l < (m.near ? 5 : 3.4) && c.v < 0.4);
    m.near = !wall ? '' : c.s < 1 || this.cars.some((o) => { if (o === c || Math.abs(o.x - c.x) + Math.abs(o.z - c.z) > 16 || apart(o, c)) return false; const x = o.x - c.x, z = o.z - c.z, on = x * Math.cos(c.yaw) + z * Math.sin(c.yaw), off = z * Math.cos(c.yaw) - x * Math.sin(c.yaw); return on < 0 && -on < (c.len + o.len) / 2 + 1.2 && Math.abs(off) < 2; }) ? 'stay' : 'back'; if (wall) return c.shift;
    if (clear(aim)) return aim;
    const others = this.cars.filter((o) => o !== c && o.stun <= 0 && !apart(o, c) && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 170).map((o) => ({ ...this.place(c, o.x, o.z), o, along: Math.cos(o.yaw - c.yaw) }));
    const last = Math.max(...ahead.map((b) => b.d + b.l)), free = (to: number) => (c.shift < left - 0.8 && Math.abs(c.shift - to) < 1.6) || others.every(({ d, off, o, along: v }) => Math.abs(off - to) > (c.wid + o.wid) / 2 + 0.25 || (v < -0.3 ? d < -2 || d > last + 14 + (last + 10) * (0.2 + o.v * 0.22) : d > last + 6 || d < -(c.len + o.len) / 2 - 1.5 - Math.max(0, o.v - c.v) * 2.5 || (Math.abs(c.shift - to) < 0.6 && d < 0)));
    let best = c.shift, cost = Infinity; for (const b of ahead) for (const to of [b.off - b.w, b.off + b.w]) { if (to > right + 0.05 || to < left - 3.4 || !clear(to)) continue; const over = to < left - 0.3, q = Math.abs(to - aim) + (over ? 4 : 0); if (q < cost && (c.chase || free(to))) { cost = q; best = to; } } return cost < Infinity ? best : Math.max(left, Math.min(right, best));
  }
  /** May this car go into the junction now? It has to be free, others may go first, and there must be room behind it. */
  private enter(c: TrafficCar, from: number, me: CarBody): boolean {
    const m = this.mind(c), group = [m.ways[from]]; for (let i = from + 1; i < m.ways.length && m.ways[i].stop - group[group.length - 1].d - group[group.length - 1].m.after < c.len + 1.5; i++) group.push(m.ways[i]);
    const end = group[group.length - 1], out = end.d + end.m.after, pace = Math.max(c.v, 4), mv = Math.hypot(me.u, me.v), [mx, mz] = me.worldVelocity(), take = () => { for (const w of group) if (!m.held.some((x) => x.m === w.m)) m.held.push({ m: w.m, left: w.d + w.m.after + c.len / 2, age: 0 }); m.turn = false; return true; }, yields = () => { m.turn = group[0].stop - c.len / 2 < 3; return false; }; m.turn = false; if (c.chase) return take();
    for (const o of this.cars) {
      if (o === c || apart(o, c)) continue; const q = this.mind(o); if (o.stun <= 0) for (const w of group) {
        if (q.held.some((x) => x.m.node === w.m.node && this.lanes.crosses(w.m, x.m))) return yields(); const v = q.ways.find((x) => x.m.node === w.m.node);
        // Whoever has waited long enough is let in.
        if (v && q.turn && o.wait > c.wait + 7 && this.lanes.crosses(w.m, v.m)) return false; if (o.wait > 1.5 && !o.chase) continue; if (v && v.right > w.right && this.lanes.crosses(w.m, v.m) && v.stop / Math.max(o.v, 3) < Math.max(0.35, 1 - c.wait / 14) * Math.min(6, 1.2 + (w.d + w.m.after + c.len / 2) / pace)) return yields();
      }
      if (Math.hypot(o.vx * Number(o.stun > 0), o.vz * Number(o.stun > 0)) + (o.stun > 0 ? 0 : o.v) < 2 && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 90) { const p = this.place(c, o.x, o.z), back = p.d - o.len / 2; if (Math.abs(p.off) < 1.6 && p.d > group[0].stop && back < out + c.len + 1.5 && Math.cos(o.yaw - c.yaw) > 0) return false; }
    }
    // The player counts as somebody who will not wait.
    if (mv > 2 && c.wait < 9 && !apart(me, c)) for (const w of group) for (let t = 0; t < 3; t += 0.4) { const x = me.x + mx * t, z = me.z + mz * t; for (let i = 0; i < w.m.pts.length; i += 4) if (Math.hypot(w.m.pts[i] - x, w.m.pts[i + 1] - z) < 2.2 && Math.cos(me.yaw - along(w.m.from, w.m.from.edge.len).h) < 0.7) return false; }
    return take();
  }

  // ── driving ──
  private drive(c: TrafficCar, dt: number, me: CarBody) {
    const m = this.mind(c), front = c.len / 2, to = (m.most = Infinity, this.aside(c, me)), [mvx, mvz] = me.worldVelocity(), mine = Math.hypot(mvx, mvz), far = Math.hypot(me.x - c.x, me.z - c.z), /** Metres to the side for each metre ahead. */ steep = c.v < 3 ? 0.5 : 0.28; let gap = Math.max(0.01, Math.min(m.red, m.end - front - 2)), other = 0, room = 2.2;
    let want = (Math.min(c.arcs[0].edge.speed, BIG[c.kind] ? 45 : 62) / 3.6) * c.cruise; if (c.chase) want = this.mind(c).turning ? 2 : Math.min(c.pace ?? (c.hunt ? 42 : 30), mine + Math.max(5, far * 0.35));
    // The way as it will be driven: from where the car is now over to where it should be.
    for (let i = 0; i < m.n; i++) { const o = c.shift + Math.max(-steep * i * STEP, Math.min(steep * i * STEP, to - c.shift)); if (o) { m.x[i] -= Math.sin(m.h[i]) * o; m.z[i] += Math.cos(m.h[i]) * o; } }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < m.n; i++) { const x = m.x[i], z = m.z[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    want = Math.min(want, m.most); if (c.halt) want = 0; for (let i = 1; i + 2 < m.n; i++) { const bend = Math.abs(wrap(m.h[i + 2] - m.h[i - 1])) / (3 * STEP); if (bend > 0.02) want = Math.min(want, Math.sqrt((BEND * (c.chase ? 2.2 : 1)) / bend + 2 * (c.chase ? 3.5 : 1.8) * Math.max(0, i - 1) * STEP)); }
    c.turn = 0; const next = m.ways[0]; if (next && next.d < 38 && Math.abs(next.m.turn) > 0.6) c.turn = Math.sign(next.m.turn); else if (Math.abs(to - c.shift) > 0.8) c.turn = Math.sign(to - c.shift);
    for (let i = 0; i < m.ways.length; i++) {
      const w = m.ways[i], q = w.stop - front - 0.3; const at = m.held.findIndex((x) => x.m === w.m); if (at >= 0) { if (i || q < 0.5 || c.wait < 2 || m.held[at].age < 3 || c.chase || m.held.some((x) => !m.ways.some((y) => y.m === x.m))) continue; m.held.length = 0; m.look = 1; } // whoever cannot get there lets others go
      if (q > (c.v * c.v) / 4 + c.v + 3) break;
      if (q < -1.5) { m.held.push({ m: w.m, left: w.d + w.m.after + front, age: 0 }); continue; } if (m.look > 0 || !this.enter(c, i, me)) { if (m.look <= 0) m.look = 0.15 + this.rnd() * 0.1; gap = Math.min(gap, Math.max(0.01, q)); break; }
    }
    /** Somebody made of `n` circles in a row. Who drives the same way counts only when ahead. */
    const test = (x: number, z: number, yaw: number, vx: number, vz: number, len: number, wid: number, n: number, first: boolean, stand: number) => {
      const reach = len / 2 + c.wid + 1; if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return; const dx = x - c.x, dz = z - c.z; const hx = Math.cos(c.yaw), hz = Math.sin(c.yaw), same = Math.cos(yaw - c.yaw), on = dx * hx + dz * hz; if (on < -front) return; if (same > 0.7) { const q = on + dx * Math.cos(yaw) + dz * Math.sin(yaw); if (q < 0 || (q === 0 && first)) return; }
      const r = wid / 2, wide = (c.wid / 2 + r + (same < -0.7 ? 0 : 0.2)) ** 2, cs = Math.cos(yaw), sn = Math.sin(yaw), { x: X, z: Z } = m;
      // Nothing the way does not come near needs a closer look.
      let from = Math.ceil((front * 0.5) / STEP); const near = (len / 2 + c.wid + 1) ** 2; while (from < m.n && (X[from] - x) ** 2 + (Z[from] - z) ** 2 > near) from++; if (from === m.n) return;
      for (let k = 0; k < n; k++) { const u = n > 1 ? (k / (n - 1) - 0.5) * (len - wid) : 0, ox = x + cs * u, oz = z + sn * u;
        for (let i = from; i < m.n; i++) { if ((X[i] - ox) ** 2 + (Z[i] - oz) ** 2 >= wide) continue; const g = Math.max(0.01, i * STEP - front - r); if (g < gap) { gap = g; other = Math.max(0, vx * Math.cos(m.h[i]) + vz * Math.sin(m.h[i])); room = stand; } break; } }
    };
    m.look -= dt; let first = true; for (const o of this.cars) { if (o === c) { first = false; continue; } if (apart(o, c)) continue; const loose = o.stun > 0, cross = Math.abs(Math.cos(o.yaw - c.yaw)) < 0.7; if (!loose && cross && c.wait > 5 && o.wait > c.wait) continue; test(o.x, o.z, o.yaw, loose ? o.vx : Math.cos(o.yaw) * o.v, loose ? o.vz : Math.sin(o.yaw) * o.v, o.len, o.wid, o.len > 6.5 ? 5 : 3, first, loose ? 5.5 : o.shift < -1.2 && Math.cos(o.yaw - c.yaw) < -0.7 ? 11 : 2.2); }
    if (c.chase && !c.hunt) { // stop a little behind the player wherever on the road that is, and wait when the player is behind
      const b = this.place(c, me.x, me.z), on = (me.x - c.x) * Math.cos(c.yaw) + (me.z - c.z) * Math.sin(c.yaw); if (on < -2 && on > -90 && Math.cos(me.yaw - c.yaw) > 0.5) want = 0; else if (b.d > 0 && Math.abs(b.off) < 6) { const g = Math.max(0.01, b.d - front - me.spec.length / 2 - 3); if (g < gap) { gap = g; other = Math.max(0, me.u); } }
    } else if (c.hunt === 'block' && far < 40) { const b = this.place(c, me.x, me.z); if (b.d < -front) want = Math.min(want, b.d < -5.5 ? Math.max(0, me.u - 6) : me.u + 3); else want = me.u + 9; }
    if (!(c.hunt === 'block' && far < 14) && !apart(me, c)) { test(me.x, me.z, me.yaw, mvx, mvz, me.spec.length, me.spec.width, 3, true, this.still > 4 ? 5.5 : 2.8); if (mine > 3 && c.v > 3 && !c.chase && Math.abs(Math.cos(me.yaw - c.yaw)) < 0.7) for (const t of [0.6, 1.2]) test(me.x + mvx * t, me.z + mvz * t, me.yaw, mvx, mvz, me.spec.length, me.spec.width, 2, true, 2.2); }
    if (this.afoot && !c.halt && !apart(this.afoot, c)) test(this.afoot.x, this.afoot.z, c.yaw, 0, 0, 0.6, 0.7, 1, true, 3);
    for (const p of this.strays) if (!apart(p, c)) test(p.x, p.z, c.yaw, 0, 0, 0.6, 0.7, 1, true, 2);
    if (this.walker && !apart(this.walker, c)) test(this.walker.x, this.walker.z, c.yaw, 0, 0, 0.6, 0.9, 1, true, 2);
    const dv = c.v - other, star = room + Math.max(0, c.v * (c.hunt ? 0.35 : c.chase ? 0.6 : 1.15) + (c.v * dv) / (2 * Math.sqrt(c.chase ? 14 : 1.7 * 2.6))), pull = c.chase ? (c.hunt ? 5 : 3.6) : 1.7; let acc = pull * (1 - Math.pow(c.v / Math.max(0.5, want), 4) - (gap < 900 ? (star / Math.max(0.3, gap)) ** 2 : 0)); acc = Math.max(-8.5, Math.min(pull, acc));
    c.brake = acc < -0.7 || c.v < 0.2; c.v = Math.max(0, c.v + acc * dt); if (gap < 0.5 && c.v < 1.5) c.v = 0; c.wait = c.v < 0.4 ? c.wait + dt : Math.max(0, c.wait - dt * 3);
    // Somebody on foot comes up to the car: its driver waits a while to see what they want.
    const w = this.walker, asked = !!w && !c.chase && !c.patrol && c.v < 3.5 && !apart(w, c) && Math.abs(w.x - c.x) + Math.abs(w.z - c.z) < 20 && beside(c, w) < HOLD.near; m.stayed = asked ? m.stayed + dt : Math.max(0, m.stayed - dt / 2);
    if (c.halt || (asked && m.stayed < HOLD.seconds)) c.v = Math.max(0, c.v - 6 * dt);
    if (m.near) { c.v = m.near === 'back' ? -0.9 : 0; c.brake = c.v === 0; }
    const gone = c.v * dt; if (!m.near) c.shift += Math.max(-steep * gone, Math.min(steep * gone, to - c.shift)); for (let i = m.held.length - 1; i >= 0; i--) if ((m.held[i].age += dt, m.held[i].left -= gone) < 0) m.held.splice(i, 1);
    c.s = Math.max(0, c.s + gone / m.scale); this.goOn(c);
    // Follow the way with a point a little ahead.
    const look = Math.min(7, 2.4 + c.v * 0.34) + (c.len > 6.5 ? 2.5 : 0), k = Math.min(m.n - 2, Math.floor(look / STEP)), f = look / STEP - k, x = m.x[k] + (m.x[k + 1] - m.x[k]) * f, z = m.z[k] + (m.z[k + 1] - m.z[k]) * f, err = wrap(Math.atan2(z - c.z, x - c.x) - c.yaw), dist = Math.hypot(x - c.x, z - c.z), wb = CARS[c.kind].wheelbase;
    const steer = Math.max(-0.75, Math.min(0.75, Math.atan2(2 * wb * Math.sin(err), dist))); c.steer += ((m.near ? 0 : Math.abs(err) > 1.7 ? Math.sign(err) * 0.75 : steer) - c.steer) * Math.min(1, dt * 12); c.yaw += ((c.v * Math.tan(c.steer)) / wb) * dt; c.x += Math.cos(c.yaw) * gone; c.z += Math.sin(c.yaw) * gone;
    // Its place along the way is where the car really is.
    const p = this.lanes.spot(c.arcs[0], c.lanes[0], c.s, this.lanes.curves(c.arcs, c.lanes, 0, c.from)), px = p.x - Math.sin(p.h) * c.shift, pz = p.z + Math.cos(p.h) * c.shift, lag = (c.x - px) * Math.cos(p.h) + (c.z - pz) * Math.sin(p.h); c.s = Math.max(0, c.s + Math.max(-1, Math.min(1, lag)) * Math.min(1, dt * 3)); this.goOn(c); if (Math.hypot(px - c.x, pz - c.z) > 14) { c.x = px; c.z = pz; c.yaw = p.h; }
    this.lift(c); c.roll += gone / 0.3; c.vx = Math.cos(c.yaw) * c.v; c.vz = Math.sin(c.yaw) * c.v; c.spin = 0;
  }
  /** Goes on to the next street of the way once the car has come to the end of one. */
  private goOn(c: TrafficCar) { while (c.arcs.length > 1 && c.s > c.arcs[0].edge.len) { c.s -= c.arcs[0].edge.len; c.from = { arc: c.arcs.shift()!, lane: c.lanes.shift()! }; } }

  // ── hits ──
  /** After a hit nobody steers: the car slides, and stands for a while. Then its driver goes on, if it still drives. */
  private skid(c: TrafficCar, dt: number) {
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) { slide(c, dt / n); for (const o of [-0.33, 0, 0.33]) for (const h of this.map.contacts(c.x + Math.cos(c.yaw) * o * c.len, c.z + Math.sin(c.yaw) * o * c.len, c.wid / 2, c.y)) { c.x += h.nx * h.depth; c.z += h.nz * h.depth; const v = strike(c, null, { nx: -h.nx, nz: -h.nz, depth: 0, x: h.x, z: h.z }); if (v > 1) { this.dent(c, v, sideHit(c.yaw, h.nx, h.nz)); this.bumps.push({ x: h.x, y: c.y ?? 0, z: h.z, speed: v }); } } }
    c.brake = true; c.v = 0; const speed = Math.hypot(c.vx, c.vz); c.roll += ((c.vx * Math.cos(c.yaw) + c.vz * Math.sin(c.yaw)) * dt) / 0.3; if (speed > 0.3 || (c.stun -= dt) > 0) return; const p = this.arcAt(c, 14); c.vx = c.vz = c.spin = c.stun = 0;
    // Somebody who ended up across the street or beside it does not simply drive on.
    if (!p || p.turned > 1 || !driven(p.arc.edge)) { if (!c.chase) c.stun = Infinity; else if (p) this.seat(c, p.arc, p.s); return; }
    let lane = 0, off = Infinity; for (let l = 0; l < this.lanes.count(p.arc); l++) { const q = this.lanes.at(p.arc, l, p.s), o = (c.z - q.z) * Math.cos(q.h) - (c.x - q.x) * Math.sin(q.h); if (Math.abs(o) < Math.abs(off)) { off = o; lane = l; } } if (Math.abs(off) > 7 && !c.chase) { c.stun = Infinity; return; }
    c.arcs = [p.arc]; c.lanes = [lane]; c.s = p.s; c.from = null; c.shift = off; c.wait = 0;
  }
  private dent(c: TrafficCar, jolt: number, side: Side) { c.marks[side] = Math.min(1, c.marks[side] + 0.013 * Math.max(0, jolt - 1) ** 2); if (!c.chase && (jolt > WRECK.jolt || c.marks[side] > WRECK.damage)) c.stun = Infinity; }
  /** Leaves a car to its momentum. */
  private loosen(c: TrafficCar, speed: number) { this.mind(c).held.length = 0; c.stun = Math.max(c.stun, c.chase ? 0.8 : 2 + Math.min(4, speed * 0.6)); }
  /** Contact between the player's car and the traffic, and of cars that were hit with others. Returns the hardest hit on the player, or null. */
  collide(me: CarBody): Hit | null {
    let hard: Hit | null = null; const [vx, vz] = me.worldVelocity(), own: Body = { x: me.x, z: me.z, y: me.y, yaw: me.yaw, vx, vz, spin: me.r, mass: me.spec.mass, len: me.spec.length, wid: me.spec.width };
    // Pushed out of its bay, a car is in the way of the others.
    for (const c of [...this.parked.cars]) if (touch(own, c)) { this.parked.take(c); this.cars.push(c); }
    for (const c of this.cars) {
      const t = touch(own, c); if (!t) continue; const share = c.mass / (c.mass + own.mass), vn = strike(own, c, t); own.x -= t.nx * t.depth * share; own.z -= t.nz * t.depth * share; c.x += t.nx * t.depth * (1 - share); c.z += t.nz * t.depth * (1 - share); if (!vn) continue;
      if (vn > 0.8) { this.loosen(c, vn); this.dent(c, vn * (1 - share), sideHit(c.yaw, t.nx, t.nz)); } else if (c.stun <= 0) c.v = Math.max(0, c.vx * Math.cos(c.yaw) + c.vz * Math.sin(c.yaw));
      if (!hard || vn > hard.speed) hard = { speed: vn, jolt: vn * share, side: sideHit(own.yaw, -t.nx, -t.nz), x: t.x, z: t.z };
    }
    if (hard) me.shove(own.x, own.z, own.vx, own.vz, own.spin);
    for (const c of this.cars) if (c.stun > 0 && (Math.hypot(c.vx, c.vz) > 0.3 || c.stun < Infinity)) for (const o of this.cars) { if (o === c) continue; const t = touch(c, o); if (t) this.clash(c, o, t); }
    return hard;
  }
  private clash(a: TrafficCar, b: TrafficCar, t: Touch) {
    const share = b.mass / (a.mass + b.mass), vn = strike(a, b, t); a.x -= t.nx * t.depth * share; a.z -= t.nz * t.depth * share; b.x += t.nx * t.depth * (1 - share); b.z += t.nz * t.depth * (1 - share); if (vn < 0.8) return;
    this.bumps.push({ x: t.x, y: a.y ?? 0, z: t.z, speed: vn }); this.loosen(a, vn); this.loosen(b, vn); this.dent(a, vn * share, sideHit(a.yaw, -t.nx, -t.nz)); this.dent(b, vn * (1 - share), sideHit(b.yaw, t.nx, t.nz));
  }
}
/** A car of this kind that is nowhere yet. */
export function made(kind: number, color: number): TrafficCar {
  const sp = CARS[kind]; return { kind, color, x: 0, z: 0, yaw: 0, v: 0, vx: 0, vz: 0, spin: 0, stun: 0, marks: { front: 0, rear: 0, left: 0, right: 0 }, arcs: [], lanes: [], s: 0, from: null, wait: 0, brake: false, turn: 0, cruise: 1, roll: 0, len: sp.length, wid: sp.width, mass: sp.mass, steer: 0, patrol: false, chase: false, shift: 0 };
}
