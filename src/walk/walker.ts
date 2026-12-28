import type { CarBody } from '../car/physics';
import type { TrafficCar } from '../traffic';
import type { CityMap } from '../world/data';
import { wrap } from '../world/route';
import { before, type Venue } from '../world/venues';
import { roomOf, type Room } from './room';

/** Where the player wants to go: a direction on the ground, no longer than 1. */
export interface Steps { x: number; z: number; run: boolean }
/** What the key at the door would do now. */
export type Chance = { do: 'leaveCar' | 'getIn' | 'goOut' | 'buy' | 'goUp' | 'goDown' } | { do: 'goIn'; venue: Venue } | /** Into another car than the one they came in; `own` is the player's. */ { do: 'takeCar'; car: TrafficCar };
const WALK = 2.1, RUN = 5.4, GIRTH = 0.3, /** Seconds one can run from full strength, and rests until it is back. */ BREATH = 22, REST = 14;

/** The player on foot, in the street or inside a place. Knows nothing about graphics. */
export class Walker {
  /** In the room's own metres while inside. */
  x = 0; z = 0; /** The height of the roadway underfoot. */ y = 0; yaw = 0; v = 0; breath = 1; inside: { venue: Venue; room: Room } | null = null;
  private near: Venue[] = []; private from = { x: Infinity, z: 0 };
  constructor(private readonly map: CityMap) {}

  /** Steps out beside the car, on the driver's side when there is room. False when both doors are blocked. */
  leave(car: CarBody): boolean {
    for (const side of [-1, 1]) { const o = car.spec.width / 2 + 0.55, x = car.x - Math.sin(car.yaw) * o * side, z = car.z + Math.cos(car.yaw) * o * side; if (this.map.contacts(x, z, GIRTH, car.y).length || !this.map.holds(x, z, 2)) continue; this.x = x; this.z = z; this.y = car.y; this.yaw = car.yaw + (side * Math.PI) / 2; this.v = 0; return true; }
    return false;
  }
  goIn(venue: Venue) { this.inside = { venue, room: roomOf(venue) }; this.x = 0; this.z = 1.9; this.yaw = Math.PI / 2; this.v = 0; }
  goOut() { const v = this.inside!.venue, p = before(v, 1.1); this.inside = null; this.y = 0; this.x = p.x; this.z = p.z; this.yaw = v.heading; this.v = 0; }
  /** By lift between the hall of a hotel and the room upstairs. */
  ride(up: boolean) { const at = this.inside!; at.room = roomOf(at.venue, up); const { lift } = at.room; this.x = lift!.x; this.z = lift!.z + (up ? 0.6 : -0.6); this.yaw = up ? Math.PI / 2 : -Math.PI / 2; this.v = 0; }
  /** Food and drink give strength back. */
  eat(energy: number) { this.breath = Math.min(1, this.breath + energy); }

  chance(car: CarBody): Chance | null {
    if (this.inside) { const { till, lift, suite } = this.inside.room; if (lift && Math.hypot(lift.x - this.x, lift.z - this.z) < 1.2) return { do: suite ? 'goDown' : 'goUp' }; if (suite) return null; return this.z < 2.2 && Math.abs(this.x) < 1.4 ? { do: 'goOut' } : Math.hypot(till.x - this.x, till.z - this.z) < 1.3 ? { do: 'buy' } : null; }
    if (Math.hypot(this.x - this.from.x, this.z - this.from.z) > 20) { this.from = { x: this.x, z: this.z }; this.near = this.map.venues.filter((v) => Math.hypot(v.x - this.x, v.z - this.z) < 30); }
    let best: Venue | null = null, d = 2.3; for (const v of this.near) { const p = before(v, 0.6), e = Math.hypot(p.x - this.x, p.z - this.z); if (e < d) { d = e; best = v; } }
    if (best) return { do: 'goIn', venue: best };
    const dx = this.x - car.x, dz = this.z - car.z, on = Math.abs(dx * Math.cos(car.yaw) + dz * Math.sin(car.yaw)), off = Math.abs(dz * Math.cos(car.yaw) - dx * Math.sin(car.yaw));
    return Math.abs(car.y - this.y) < 1.5 && on < car.spec.length / 2 + 0.8 && off < car.spec.width / 2 + 1.5 ? { do: 'getIn' } : null;
  }
  /** Metres from here to the sides of a car. */
  gap(car: CarBody) { const dx = this.x - car.x, dz = this.z - car.z, c = Math.cos(car.yaw), s = Math.sin(car.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - car.spec.length / 2), Math.max(0, Math.abs(dz * c - dx * s) - car.spec.width / 2)); }
  step(dt: number, to: Steps, cars: readonly TrafficCar[], own: CarBody) {
    const l = Math.min(1, Math.hypot(to.x, to.z)), run = to.run && l > 0.3 && this.breath > 0.02, want = l * (run ? RUN * (this.inside ? 0.6 : 1) : WALK);
    this.breath = run ? Math.max(0, this.breath - dt / BREATH) : Math.min(1, this.breath + dt / REST); this.v += (want - this.v) * Math.min(1, dt * 9); if (l > 0.05) this.yaw = wrap(this.yaw + wrap(Math.atan2(to.z, to.x) - this.yaw) * Math.min(1, dt * 11));
    const n = Math.max(1, Math.ceil((this.v * dt) / 0.15)); for (let i = 0; i < n; i++) { if (l > 0.05) { this.x += (Math.cos(this.yaw) * this.v * dt) / n; this.z += (Math.sin(this.yaw) * this.v * dt) / n; } if (!this.inside) this.y = this.map.level(this.x, this.z, this.y); this.clear(cars, own); }
  }
  /** Moves out of whatever one cannot walk through. */
  private clear(cars: readonly TrafficCar[], own: CarBody) {
    if (this.inside) {
      const { width, depth, blocks, keeper, guests } = this.inside.room, e = GIRTH + 0.08; for (const b of blocks) this.box(b.x, b.z, 0, b.w / 2, b.d / 2); for (const p of [keeper, ...guests]) this.round(p.x, p.z, 0.32);
      this.x = Math.max(-width / 2 + e, Math.min(width / 2 - e, this.x)); this.z = Math.max(e, Math.min(depth - e, this.z)); return;
    }
    for (const h of [...this.map.contacts(this.x, this.z, GIRTH, this.y), ...this.map.limits(this.x, this.z, 3)]) { this.x += h.nx * h.depth; this.z += h.nz * h.depth; }
    if (Math.abs(own.y - this.y) < 2.5) this.box(own.x, own.z, own.yaw, own.spec.length / 2, own.spec.width / 2); for (const c of cars) if (Math.abs((c.y ?? 0) - this.y) < 2.5 && Math.abs(c.x - this.x) < 10 && Math.abs(c.z - this.z) < 10) this.box(c.x, c.z, c.yaw, c.len / 2, c.wid / 2);
  }
  private round(x: number, z: number, r: number) { const dx = this.x - x, dz = this.z - z, d = Math.hypot(dx, dz) || 1e-3, in_ = r + GIRTH - d; if (in_ > 0) { this.x += (dx / d) * in_; this.z += (dz / d) * in_; } }
  private box(x: number, z: number, yaw: number, hl: number, hw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), dx = this.x - x, dz = this.z - z, u = dx * c + dz * s, v = dz * c - dx * s, a = hl + GIRTH - Math.abs(u), b = hw + GIRTH - Math.abs(v); if (a <= 0 || b <= 0) return;
    const [pu, pv] = a < b ? [Math.sign(u || 1) * a, 0] : [0, Math.sign(v || 1) * b]; this.x += pu * c - pv * s; this.z += pu * s + pv * c;
  }
}
