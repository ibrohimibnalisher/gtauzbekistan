import type { CarBody } from './car/physics';
import { ROWS } from './car/catalog';
import { CARS } from './car/specs';
import { along, laneOffset, SERVICE, type Arc, type CityMap } from './world/data';
import { signalColor } from './world/signals';
import type { Side } from './career/career';
import { PATROL } from './career/rules';
import { wayTo } from './pursuit';
import { wrap } from './world/route';

export interface TrafficCar { kind: number; x: number; z: number; yaw: number; v: number; vx: number; vz: number; spin: number; stun: number; arcs: Arc[]; lanes: number[]; s: number; color: number; wait: number; brake: boolean; turn: number; cruise: number; roll: number; len: number; wid: number; mass: number; steer: number;
  /** A patrol car, and whether it is stopping the player with its lights on. */
  patrol: boolean; chase: boolean;
  /** Somebody else who follows the player, no faster than this in m/s. */
  pace?: number;
  /** Metres to the right of its lane, to give way or to drive round something. */
  shift: number }
/** A hit on the player's car: the closing speed, the speed at which a wall would hit as hard, and where it landed. */
export interface Hit { speed: number; jolt: number; side: Side }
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
/** Cars join within this many metres of the player. */
const JOIN = 330;
/** Without a word about it, the everyday cars. */
const EVERYDAY = ['naqsh', 'gavhar', 'malibor', 'damdor', 'tikan', 'vaz2107', 'niva', 'k5', 'paz', 'townbus', 'kamaz55111', 'dafcf'].map((id) => CARS.findIndex((c) => c.id === id));

/** Traffic rules and movement. Knows nothing about graphics; see traffic-view.ts. */
export class Traffic {
  readonly cars: TrafficCar[] = []; target = 40; enabled = true; /** The streets are closed for a race. */ closed = false; /** The player stands at the roadside with a patrol: drive round both. */ pass = false; /** The player on foot in the street. */ walker: { x: number; z: number } | null = null; private plan = 0; private turning = false; /** Where cars may join: streets near the player, looked up again after some way. */ private streets: Arc[] = []; private from = { x: Infinity, z: 0 };
  private small: number[]; private big: number[];
  constructor(private map: CityMap, private rnd: () => number = Math.random, readonly cast: readonly number[] = EVERYDAY) { this.small = cast.filter((k) => !BIG[k]); this.big = cast.filter((k) => BIG[k]); }
  private lookRound(x: number, z: number) {
    if (Math.hypot(x - this.from.x, z - this.from.z) < 40) return; this.from = { x, z };
    this.streets = this.map.edgesIn(x - JOIN, z - JOIN, x + JOIN, z + JOIN).filter((e) => e.cls < 6 && e.len > 12).flatMap((e) => this.map.arcsOf[e.id]);
  }
  private choose(a: Arc): Arc | null {
    const h = along(a, a.edge.len).h, o = a.out.filter((b) => b.edge.cls !== SERVICE && b.edge.cls < 6); if (!o.length) return null;
    const w = o.map((b) => { const t = Math.abs(wrap(along(b, 1).h - h)); return (t > 2.2 ? 0.02 : t < 0.4 ? 5 : 1.5) * (b.edge.cls <= a.edge.cls ? 2 : 1); }); let q = this.rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < o.length; i++) if ((q -= w[i]) <= 0) return o[i]; return o[0];
  }
  private spawn(px: number, pz: number, fx: number, fz: number, first: boolean) {
    this.lookRound(px, pz); if (!this.streets.length) return;
    for (let t = 0; t < 30; t++) {
      const a = this.streets[(this.rnd() * this.streets.length) | 0], s = this.rnd() * a.edge.len, lane = (this.rnd() * a.lanes) | 0, p = along(a, s, laneOffset(a, lane)), dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      if (d > JOIN || d < (first ? 22 : 90)) continue; if (!first && d < 230 && (dx * fx + dz * fz) / d > 0.35) continue; if (!this.map.holds(p.x, p.z, 20)) continue; if (this.cars.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 13)) continue;
      const big = this.big.length > 0 && a.edge.cls <= 2 && this.rnd() < 0.11 && this.cars.filter((c) => BIG[c.kind]).length < 7, q = this.rnd(), patrol = !big && this.needsPatrol, kind = big ? pick(this.big, q) : patrol ? PATROL_CAR : pick(this.small, q), sp = CARS[kind], shades = sp.colors.length > 1 && !big ? COLORS : sp.colors;
      this.cars.push({ kind, x: p.x, z: p.z, yaw: p.h, v: first ? 6 : 9, vx: 0, vz: 0, spin: 0, stun: 0, arcs: [a], lanes: [big ? 0 : lane], s, color: patrol ? (this.rnd(), 0xf4f4f1) : shades[(this.rnd() * shades.length) | 0], wait: 0, brake: false, turn: 0, cruise: 0.78 + this.rnd() * 0.3, roll: 0, len: sp.length, wid: sp.width, mass: sp.mass, steer: 0, patrol, chase: false, shift: 0 }); return;
    }
  }
  /** A patrol is only ever the next car to join, so chance alone decides where it drives. */
  private get needsPatrol() { return this.cars.filter((c) => c.patrol).length < Math.max(1, Math.round(this.target / PATROL.carsPerPatrol)); }
  reset() { this.cars.length = 0; this.pass = false; }
  /** A dark car joins on the street at `at`, the way that points, and follows the player no faster than `pace` until its `pace` and `chase` are taken away. */
  tail(at: { x: number; z: number; yaw: number }, pace: number): TrafficCar | null {
    const n = this.map.nearest(at.x, at.z, 30, (e) => e.cls !== SERVICE); if (!n) return null; const turned = (a: Arc) => Math.abs(wrap(along(a, a.dir ? a.edge.len - n.s : n.s).h - at.yaw)), arc = [...this.map.arcsOf[n.edge.id]].sort((a, b) => turned(a) - turned(b))[0], sp = CARS[PATROL_CAR];
    const c: TrafficCar = { kind: PATROL_CAR, x: 0, z: 0, yaw: 0, v: 0, vx: 0, vz: 0, spin: 0, stun: 0, arcs: [], lanes: [], s: 0, color: 0x1b1e21, wait: 0, brake: false, turn: 0, cruise: 1, roll: 0, len: sp.length, wid: sp.width, mass: sp.mass, steer: 0, patrol: false, chase: true, pace, shift: 0 };
    this.seat(c, arc, arc.dir ? n.edge.len - n.s : n.s); c.v = pace; for (let i = this.cars.length - 1; i >= 0; i--) if (Math.hypot(this.cars[i].x - c.x, this.cars[i].z - c.z) < 12) this.cars.splice(i, 1); this.cars.push(c); return c;
  }
  /** Puts a car at rest in the right-hand lane, `s` metres along an arc. */
  seat(c: TrafficCar, arc: Arc, s: number) { const p = along(arc, s, laneOffset(arc, 0)); Object.assign(c, { x: p.x, z: p.z, yaw: p.h, v: 0, vx: 0, vz: 0, spin: 0, stun: 0, steer: 0, shift: 0, wait: 0, arcs: [arc], lanes: [0], s: Math.max(0, s) }); }

  update(dt: number, time: number, me: CarBody) {
    const fx = Math.cos(me.yaw), fz = Math.sin(me.yaw), eye = this.walker ?? me; const open = this.enabled && !this.closed; if (!open && this.cars.length) this.cars.splice(0, Infinity, ...this.cars.filter((c) => c.pace));
    for (let i = this.cars.length - 1; i >= 0; i--) if (!this.cars[i].chase && Math.hypot(this.cars[i].x - eye.x, this.cars[i].z - eye.z) > 380) this.cars.splice(i, 1);
    if (open) { const first = this.cars.length === 0; for (let n = 0; n < (first ? this.target : 1) && this.cars.length < this.target; n++) this.spawn(eye.x, eye.z, fx, fz, first); }
    for (const c of this.cars) this.drive(c, dt, time, me);
  }
  /** Point on the planned path, `d` metres ahead of the car. */
  private ahead(c: TrafficCar, d: number, shift = c.shift) { let s = c.s + d, i = 0; while (i < c.arcs.length - 1 && s > c.arcs[i].edge.len) { s -= c.arcs[i].edge.len; i++; } return along(c.arcs[i], s, laneOffset(c.arcs[i], c.lanes[i]) + shift); }
  /** Where the car's lane, up to `reach` metres on, passes closest to a point, and how far to the right of the lane that point lies. */
  private beside(c: TrafficCar, x: number, z: number, reach: number): { d: number; off: number } | null {
    if (Math.hypot(x - c.x, z - c.z) > reach + 6) return null;
    let best: { d: number; off: number } | null = null, near = 6;
    for (let d = -6; d < reach; d += 1.5) { const p = this.ahead(c, d, 0), e = Math.hypot(p.x - x, p.z - z); if (e < near) { near = e; best = { d, off: (z - p.z) * Math.cos(p.h) - (x - p.x) * Math.sin(p.h) }; } }
    return best;
  }
  /** Leaves the middle of the lane to pass a patrol's stop, to let a siren through, or as a patrol to get to the player. */
  private steerAside(c: TrafficCar, dt: number, reach: number, me: CarBody) {
    const kerb = Math.max(0, c.arcs[0].edge.width / 2 - laneOffset(c.arcs[0], c.lanes[0]) - c.wid / 2 - 0.1), slow = Math.hypot(me.u, me.v) < 3; let to = 0;
    const round = (x: number, z: number) => { const b = this.beside(c, x, z, reach); if (!b || Math.abs(b.off) > 2.3) return; to = b.off < -0.8 && b.off + 2.3 <= kerb ? Math.max(to, b.off + 2.3) : Math.min(to, b.off - 2.3); };
    if (c.chase) { const b = this.beside(c, me.x, me.z, reach); if (b) to = slow ? kerb : Math.min(kerb, b.off); }
    else if (this.pass) round(me.x, me.z);
    for (const o of this.cars) { if (o === c || BIG[o.kind]) continue;
      if (c.chase ? o.v < c.v - 1 || o.v < 1 : this.pass && o.chase) { round(o.x, o.z); continue; }
      if (!o.chase || o.v < 3) continue; const dx = c.x - o.x, dz = c.z - o.z, cs = Math.cos(o.yaw), sn = Math.sin(o.yaw), on = dx * cs + dz * sn;
      if (on > 0 && on < 40 && Math.abs(dz * cs - dx * sn) < 6 && Math.cos(o.yaw - c.yaw) > 0.7) to = Math.max(to, Math.min(1, kerb)); }
    const step = (0.5 + c.v * 0.2) * dt; c.shift += Math.max(-step, Math.min(step, Math.max(-3.6, to) - c.shift));
  }
  /** Keeps a chasing patrol's way leading to the player, and turns it round when the player drives the other way. */
  private pursue(c: TrafficCar, me: CarBody) {
    const way = wayTo(this.map, c.arcs[0], c.s, me); this.turning = !!way && way[0] !== c.arcs[0]; if (!way) return;
    if (this.turning) { if (c.v > 4) return; this.turning = false; c.s = c.arcs[0].edge.len - c.s; c.shift = 0; }
    c.lanes = way.map((a, i) => Math.min(c.lanes[i] ?? c.lanes[c.lanes.length - 1], a.lanes - 1)); c.arcs = way;
  }
  private drive(c: TrafficCar, dt: number, time: number, me: CarBody) {
    if (c.stun > 0) { // shoved: slide to rest, then rejoin
      c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.spin * dt; const k = Math.exp(-dt * 2.2); c.vx *= k; c.vz *= k; c.spin *= k; c.stun -= dt; c.brake = true; c.v = 0; for (const h of this.map.contacts(c.x, c.z, 1)) { c.x += h.nx * h.depth; c.z += h.nz * h.depth; } return;
    }
    if (c.chase && (this.plan -= dt) <= 0) { this.plan = this.turning ? 0.1 : 0.4; this.pursue(c, me); }
    let left = -c.s; for (const a of c.arcs) left += a.edge.len;
    while (left < 70) { const n = this.choose(c.arcs[c.arcs.length - 1]); if (!n) break; const pl = c.lanes[c.lanes.length - 1], pa = c.arcs[c.arcs.length - 1], t = wrap(along(n, 1).h - along(pa, pa.edge.len).h); c.arcs.push(n); c.lanes.push(BIG[c.kind] || t > 0.6 ? 0 : t < -0.6 ? n.lanes - 1 : Math.min(n.lanes - 1, Math.round((pl / Math.max(1, pa.lanes - 1)) * (n.lanes - 1)) || Math.min(pl, n.lanes - 1))); left += n.edge.len; }
    // Desired speed: limit, bends, red lights, whatever stands in the way.
    let want = (Math.min(c.arcs[0].edge.speed, BIG[c.kind] ? 45 : 62) / 3.6) * c.cruise, gap = 1e3, other = 0; const reach = 10 + c.v * 2.4, [mvx, mvz] = me.worldVelocity(); if (c.chase) want = this.turning ? 2 : Math.min(c.pace ?? 30, Math.hypot(mvx, mvz) + Math.max(5, Math.hypot(me.x - c.x, me.z - c.z) * 0.35)); this.steerAside(c, dt, Math.max(24, reach), me); const h0 = this.ahead(c, 1).h; c.turn = 0;
    for (let d = 6; d < Math.max(20, reach); d += 5) { const t = wrap(this.ahead(c, d).h - h0); if (Math.abs(t) > 0.3) { want = Math.min(want, Math.max(3.2, 13 - Math.abs(t) * 8) * (c.chase ? 1.4 : 1) + d * (c.chase ? 0.3 : 0.16)); if (Math.abs(t) > 0.5 && d < 34) c.turn = Math.sign(t); } }
    { let q = -c.s; for (const a of c.arcs) { if (a.signal && !c.chase) { const d = q + a.signal.s - c.len / 2 - 1.6; if (d > -1.5 && d < reach + 12) { const col = signalColor(a.signal.group, a.signal.phase, time); if (col === 'red' || (col === 'amber' && d > c.v * 1.3)) gap = Math.min(gap, Math.max(0.01, d)); } } q += a.edge.len; if (q > reach) break; } if (left < 8) gap = Math.min(gap, left); }
    const front = c.len / 2, patience = c.wait > 7;
    const test = (x: number, z: number, vx: number, vz: number, r: number, half: number, isMe: boolean) => {
      const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > (reach + 12) ** 2) return; const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); if (dx * cy + dz * sy < front * 0.4) return;
      for (let d = 2; d < reach + front; d += 2.2) { const p = this.ahead(c, d), e = Math.hypot(p.x - x, p.z - z); if (e < r) { const al = vx * Math.cos(p.h) + vz * Math.sin(p.h), cross = Math.abs(-vx * Math.sin(p.h) + vz * Math.cos(p.h)); if (patience && !isMe && (al < 1 || cross > 1)) return; const g = Math.max(0.01, d - front - half - (isMe ? 0.6 : 0)); if (g < gap) { gap = g; other = Math.max(0, al); } return; } }
    };
    for (const o of this.cars) if (o !== c) { const L = o.len / 2; test(o.x, o.z, Math.cos(o.yaw) * o.v, Math.sin(o.yaw) * o.v, 1.75, L, false); if (o.len > 6.5) for (const k of [-0.35, 0.35]) test(o.x + Math.cos(o.yaw) * o.len * k, o.z + Math.sin(o.yaw) * o.len * k, Math.cos(o.yaw) * o.v, Math.sin(o.yaw) * o.v, 1.9, o.len * 0.15, false); }
    if (c.chase) { // stop a little behind the player wherever on the road that is, and wait when the player is behind
      const b = this.beside(c, me.x, me.z, reach), on = (me.x - c.x) * Math.cos(c.yaw) + (me.z - c.z) * Math.sin(c.yaw);
      if (on < -2 && on > -60 && Math.cos(me.yaw - c.yaw) > 0.5) want = 0; else if (b && b.d > 0) { const g = Math.max(0.01, b.d - front - me.spec.length / 2 - 3); if (g < gap) { gap = g; other = Math.max(0, me.u); } }
    }
    test(me.x, me.z, mvx, mvz, 2.0, me.spec.length / 2, true); if (this.walker) test(this.walker.x, this.walker.z, 0, 0, 1.7, 0.5, true);
    const dv = c.v - other, s0 = 2.2, star = s0 + Math.max(0, c.v * (c.chase ? 0.6 : 1.15) + (c.v * dv) / (2 * Math.sqrt(c.chase ? 14 : 1.7 * 2.6))); const pull = c.chase ? 3.6 : 1.7; let acc = pull * (1 - Math.pow(c.v / Math.max(0.5, want), 4) - (gap < 900 ? (star / Math.max(0.3, gap)) ** 2 : 0)); acc = Math.max(-8, Math.min(pull, acc));
    c.brake = acc < -0.7 || c.v < 0.2; c.v = Math.max(0, c.v + acc * dt); if (gap < 0.5) c.v = 0; c.wait = c.v < 0.4 ? c.wait + dt : Math.max(0, c.wait - dt * 3);
    c.s += c.v * dt; while (c.arcs.length > 1 && c.s > c.arcs[0].edge.len) { c.s -= c.arcs[0].edge.len; c.arcs.shift(); c.lanes.shift(); }
    // Follow the path with a pursuit point, which rounds the corners.
    const look = Math.min(9, 3.4 + c.v * 0.42) + (c.len > 6.5 ? 3 : 0), p = this.ahead(c, look), want2 = Math.atan2(p.z - c.z, p.x - c.x), err = wrap(want2 - c.yaw), dist = Math.hypot(p.x - c.x, p.z - c.z), wb = CARS[c.kind].wheelbase;
    const steer = Math.max(-0.75, Math.min(0.75, Math.atan2(2 * wb * Math.sin(err), dist))); c.steer += ((Math.abs(err) > 1.7 ? Math.sign(err) * 0.75 : steer) - c.steer) * Math.min(1, dt * 9); c.yaw += ((c.v * Math.tan(c.steer)) / wb) * dt; c.x += Math.cos(c.yaw) * c.v * dt; c.z += Math.sin(c.yaw) * c.v * dt;
    const q = this.ahead(c, 0), lag = (c.x - q.x) * Math.cos(q.h) + (c.z - q.z) * Math.sin(q.h); c.s = Math.max(0, c.s + Math.max(-1, Math.min(1, lag)) * dt * 1.2); if (Math.hypot(q.x - c.x, q.z - c.z) > 14) { c.x = q.x; c.z = q.z; c.yaw = q.h; }
    c.roll += (c.v * dt) / 0.3;
  }
  /** Bumper contact between the player's car and the traffic. Returns the hardest hit, or null. */
  collide(me: CarBody): Hit | null {
    let hard: Hit | null = null; const R = 0.92, mine = [-1, 0, 1].map((k) => k * (me.spec.length / 2 - R * 0.9));
    for (const c of this.cars) {
      const reach = (me.spec.length + c.len) / 2 + 1; if (Math.abs(c.x - me.x) > reach || Math.abs(c.z - me.z) > reach) continue; const r = c.wid / 2, n = c.len > 6.5 ? 5 : 3;
      for (let j = 0; j < n; j++) { const o = (j / (n - 1) - 0.5) * (c.len - 2 * r * 0.95), ox = c.x + Math.cos(c.yaw) * o, oz = c.z + Math.sin(c.yaw) * o;
        for (const q of mine) { const x = me.x + Math.cos(me.yaw) * q, z = me.z + Math.sin(me.yaw) * q, dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz), sum = r + R * me.spec.width / 1.84; if (d >= sum || d < 1e-3) continue;
          const nx = dx / d, nz = dz / d, cvx = c.stun > 0 ? c.vx : Math.cos(c.yaw) * c.v, cvz = c.stun > 0 ? c.vz : Math.sin(c.yaw) * c.v, hit = me.collide(ox + nx * r, oz + nz * r, nx, nz, sum - d, cvx, cvz, c.mass);
          c.x -= nx * (sum - d) * 0.4; c.z -= nz * (sum - d) * 0.4; if (hit > 0.8) { const j2 = (hit * 1.18 * me.spec.mass) / (me.spec.mass + c.mass); c.vx = cvx - nx * j2; c.vz = cvz - nz * j2; c.spin = Math.max(-2.2, Math.min(2.2, ((ox - c.x) * -nz - (oz - c.z) * -nx) * -j2 * 0.28)); c.stun = 1.6 + hit * 0.25; if (!hard || hit > hard.speed) hard = { speed: hit, jolt: (hit * c.mass) / (c.mass + me.spec.mass), side: me.sideHit(nx, nz) }; } } }
    }
    return hard;
  }
}
