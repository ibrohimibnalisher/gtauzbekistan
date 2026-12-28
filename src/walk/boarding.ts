import type { CarBody } from '../car/physics';
import { CARS } from '../car/specs';
import type { TrafficCar } from '../traffic';
import type { CityMap } from '../world/data';
import type { Steps, Walker } from './walker';

interface Point { x: number; z: number }
/** Somebody who had to leave their car and runs from the road. `who` is one of the LOOKS. */
export interface Stray extends Point { y: number; yaw: number; who: number; age: number; way: Point[]; /** Which way they go on afterwards. */ on: number }
/** Metres from the side of a car to somebody beside it. */
const BESIDE = 0.5;
/** Seconds from the opened door until the player sits in the car, without and with a driver to get out first. */
const EMPTY = 0.45, DRIVER = 1.3;
/** How far a driver gets by running, and how fast. Metres and seconds. */
const RUN = 3.6, STROLL = 1.4, SCARED = 4;

/** A point beside or before a car: `on` metres ahead of its middle and `off` to the right. */
const at = (c: Point & { yaw: number }, on: number, off: number): Point => ({ x: c.x + Math.cos(c.yaw) * on - Math.sin(c.yaw) * off, z: c.z + Math.sin(c.yaw) * on + Math.cos(c.yaw) * off });
/** How far ahead of the middle the driver's door is. */
const doorOf = (c: TrafficCar) => { const { kind } = CARS[c.kind]; return kind === 'bus' || kind === 'truck' ? c.len / 2 - 1.1 : kind === 'van' ? c.len * 0.18 : 0.1; };

/** The player goes round to the driver's door of a car, whoever drives it gets out, and the player sits down in it. */
export class Boarding {
  private time = 0; private open = 0;
  /** `who` drives the car now; null when it is empty. */
  constructor(readonly car: TrafficCar, readonly who: number | null) { car.halt = true; }
  /** Moves the player. Tells when the driver gets out, when the player sits, and when it came to nothing. */
  step(dt: number, w: Walker, cars: readonly TrafficCar[], own: CarBody): 'out' | 'sit' | 'lost' | null {
    const { car: c } = this, still: Steps = { x: 0, z: 0, run: false }; this.time += dt;
    if (this.open) { w.step(dt, still, cars, own); w.yaw = c.yaw + Math.PI / 2; this.open += dt; return this.open > (this.who === null ? EMPTY : DRIVER) ? 'sit' : null; }
    const dx = w.x - c.x, dz = w.z - c.z, on = dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw), off = dz * Math.cos(c.yaw) - dx * Math.sin(c.yaw), door = doorOf(c) - (this.who === null ? 0 : 0.8), left = -c.wid / 2 - BESIDE, end = c.len / 2 + BESIDE;
    // Round the nearer end of the car, not through it.
    const goal = off < -c.wid / 2 - 0.15 ? at(c, door, left) : Math.abs(on) < end - 0.12 ? at(c, end * (on - door > 0 ? 1 : -1), Math.max(off, c.wid / 2 + BESIDE)) : at(c, end * Math.sign(on), left);
    const gx = goal.x - w.x, gz = goal.z - w.z, d = Math.hypot(gx, gz), there = off < -c.wid / 2 - 0.15 && Math.abs(on - door) < 0.35;
    // Where a wall stands too close to the door one squeezes in all the same.
    if (there || (this.time > 4 + c.len * 0.5 && Math.hypot(dx, dz) < c.len / 2 + 2)) { this.open = dt; return this.who === null ? null : 'out'; }
    if (this.time > 5 + c.len || Math.hypot(dx, dz) > c.len / 2 + 6) return 'lost';
    w.step(dt, d > 0.01 ? { x: gx / d, z: gz / d, run: d > 2.5 } : still, cars, own); return null;
  }
  /** The driver beside the open door, on the way round the front of the car to the pavement on the right. */
  driver(): Stray { const { car: c } = this, u = doorOf(c) + 0.35, end = c.len / 2 + 0.7, side = c.wid / 2 + 0.7; return { ...at(c, u, -c.wid / 2 - BESIDE), y: c.y ?? 0, yaw: c.yaw, who: this.who ?? 0, age: 0, way: [at(c, end, -side), at(c, end, side + 0.4), at(c, end - 1.5, side + 5)], on: c.yaw + Math.PI }; }
}

/** Moves the drivers who had to get out: off the road at a run, then away along it. */
export function stray(all: Stray[], dt: number, map: CityMap, me: CarBody, eye: Point) {
  for (let i = all.length - 1; i >= 0; i--) {
    const s = all[i]; s.age += dt; const far = Math.hypot(s.x - eye.x, s.z - eye.z); if (far > 90 || (s.age > 45 && far > 25) || s.age > 180) { all.splice(i, 1); continue; }
    const to = s.way[0], d = to ? Math.hypot(to.x - s.x, to.z - s.z) : 0; if (to && (d < 0.3 || s.age > 8)) s.way.shift(); s.yaw = to && d > 0.3 ? Math.atan2(to.z - s.z, to.x - s.x) : s.way.length ? s.yaw : s.on;
    const pace = s.age < SCARED ? RUN : STROLL; s.x += Math.cos(s.yaw) * pace * dt; s.z += Math.sin(s.yaw) * pace * dt; s.y = map.level(s.x, s.z, s.y);
    for (const h of map.contacts(s.x, s.z, 0.3, s.y)) { s.x += h.nx * h.depth; s.z += h.nz * h.depth; }
    // They jump out of the way of the player's car.
    if (Math.abs(me.y - s.y) > 2.5) continue; const dx = s.x - me.x, dz = s.z - me.z, c = Math.cos(me.yaw), k = Math.sin(me.yaw), u = dx * c + dz * k, v = dz * c - dx * k, wide = me.spec.width / 2 + 0.35; if (Math.abs(u) < me.spec.length / 2 + 0.3 && Math.abs(v) < wide) { const o = (v < 0 ? -wide : wide) - v; s.x -= k * o; s.z += c * o; }
  }
}
