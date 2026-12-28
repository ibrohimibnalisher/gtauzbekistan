import { CARS } from './car/specs';
import type { TrafficCar } from './traffic';
import type { CityMap, Square } from './world/data';

/** A marked bay that somebody has parked in. The numbers from 0 to 1 decide on the car. */
interface Bay { x: number; z: number; yaw: number; kind: number; shade: number }
/** Metres between two lines, and how long they are. */
const WIDE = 2.5, DEEP = 5;
/** Share of the bays that are taken, and metres from the player within which cars stand there, and stay. */
const TAKEN = 0.42, NEAR = 130, STAY = 170;
/** Always the same number from 0 to 1 for the same place, so that a car is still there when the player comes back. */
const chance = (x: number, z: number, n: number) => { const s = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); };

/** The cars that stand in the car parks around the player, with nobody in them. */
export class Parked {
  readonly cars: TrafficCar[] = []; private from = new Map<TrafficCar, Bay>(); private bays = new WeakMap<Square, Bay[]>(); /** Bays whose car has gone. */ private left = new Set<string>(); private wait = 0;
  constructor(private map: CityMap, private most: number, private make: (kind: number, shade: number) => TrafficCar) {}
  private baysOf(q: Square): Bay[] {
    let all = this.bays.get(q); if (all) return all; this.bays.set(q, (all = []));
    for (const [X, Z, deg, lines, right] of q.raw.bays ?? []) {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), side = right ? 1 : -1; for (let i = 0; i < lines - 1; i++) {
        const u = (i + 0.5) * WIDE, x = X / 10 + c * u - s * side * (DEEP / 2), z = Z / 10 + s * u + c * side * (DEEP / 2); if (chance(x, z, 1) > TAKEN) continue;
        // Some have backed in.
        all.push({ x, z, yaw: a + (side * Math.PI) / 2 + (chance(x, z, 2) < 0.3 ? Math.PI : 0) + (chance(x, z, 3) - 0.5) * 0.07, kind: chance(x, z, 4), shade: chance(x, z, 5) });
      }
    }
    return all;
  }
  update(dt: number, eye: { x: number; z: number }) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.4; const far = (b: { x: number; z: number }) => Math.hypot(b.x - eye.x, b.z - eye.z), key = (b: Bay) => `${b.x.toFixed(1)}_${b.z.toFixed(1)}`;
    for (let i = this.cars.length - 1; i >= 0; i--) if (far(this.cars[i]) > STAY) { this.from.delete(this.cars[i]); this.cars.splice(i, 1); } if (this.cars.length >= this.most) return;
    const taken = new Set(this.from.values()), free: Bay[] = [];
    for (const q of this.map.squares.values()) if (eye.x > q.x - NEAR && eye.x < q.x + q.size + NEAR && eye.z > q.z - NEAR && eye.z < q.z + q.size + NEAR) for (const b of this.baysOf(q)) if (!taken.has(b) && far(b) < NEAR && !this.left.has(key(b))) free.push(b);
    for (const b of free.sort((p, q) => far(p) - far(q)).slice(0, this.most - this.cars.length)) {
      const c = this.make(b.kind, b.shade), half = CARS[c.kind].length / 2 - 0.6; if (c.len > DEEP + 0.6 || far(b) < c.len || [-half, 0, half].some((o) => this.map.contacts(b.x + Math.cos(b.yaw) * o, b.z + Math.sin(b.yaw) * o, c.wid / 2).length)) { this.left.add(key(b)); continue; }
      Object.assign(c, { x: b.x, z: b.z, yaw: b.yaw, y: 0, empty: true, stun: Infinity }); this.cars.push(c); this.from.set(c, b);
    }
  }
  /** Somebody drives this car away, or pushes it out of its bay. */
  take(c: TrafficCar): boolean { const i = this.cars.indexOf(c), b = this.from.get(c); if (i < 0) return false; this.cars.splice(i, 1); this.from.delete(c); if (b) this.left.add(`${b.x.toFixed(1)}_${b.z.toFixed(1)}`); return true; }
  clear() { this.cars.length = 0; this.from.clear(); this.wait = 0; }
}
