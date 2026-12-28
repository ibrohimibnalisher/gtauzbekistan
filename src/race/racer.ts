import { CarBody, type Controls } from '../car/physics';
import { carById } from '../car/specs';
import type { CarId } from '../career/rules';
import { wrap } from '../world/route';
import { BAND, STUCK } from './rules';
import type { Track } from './track';

/** Anybody in the race. `s` is how far they have come since the line: below zero on the grid, and growing over the laps. */
export interface Runner {
  readonly body: CarBody; s: number; off: number;
  /** When each lap ended, in seconds since the start; the last one is the finish. */
  splits: number[];
}
/** Metres between the middles of two cars side by side. */
const ABREAST = 2.35;
/** A driver keeps the middle of the car this far from the edge of the free road. */
const EDGE = 0.7;

/** A driver of the game: sits in a car like the player's and has only its pedals and wheel. */
export class Racer implements Runner {
  readonly body: CarBody; s = 0; off = 0; splits: number[] = []; private aim = 0; private still = 0; /** Seconds left of backing away from a wall. */ private backing = 0; private pace: Float64Array; private grip = 0;
  readonly controls: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false };
  /** How far the wheels have rolled, as the traffic counts it, for the picture. */
  roll = 0;
  /** `who` is a row of RACERS in src/texts/race.ts, `skill` the share of the best pace this driver finds. */
  constructor(readonly who: number, readonly car: CarId, readonly color: number, readonly skill: number, private track: Track) { this.body = new CarBody(carById(car)); this.pace = track.pace(this.body.spec.grip); }
  /** Stands at a place on the track. */
  put(s: number, off: number) { const p = this.track.at(s, off); const { y } = this.body; this.body.place(p.x, p.z, p.h); this.body.y = y; this.s = s; this.off = this.aim = off; this.still = this.backing = 0; }
  hold() { Object.assign(this.controls, { throttle: 0, brake: 0, steer: 0, handbrake: true }); }
  /** Decides what to do with the pedals and the wheel. `me` is the player, `grip` what the weather leaves; with `over`, the race is done and the car rolls on slowly. */
  think(dt: number, all: readonly Runner[], me: Runner, grip: number, over: boolean) {
    const { track, body: c } = this, v = Math.max(0, c.u), L = track.len; if (grip !== this.grip) { this.grip = grip; this.pace = track.pace(c.spec.grip * grip); }
    const spot = track.spot(c.x, c.z, this.s, 25, 40); this.s = spot.s; this.off = spot.off;
    const band = 1 - BAND.share * Math.max(-1, Math.min(1, (this.s - me.s) / BAND.metres)), look = 5 + v * 0.45, room = track.room(this.s + look), lo = EDGE - room.left, hi = room.right - EDGE;
    let to = track.lineAt(this.s + look), want = track.paceAt(this.pace, this.s + v * 0.12) * this.skill * band; if (Math.abs(this.off - to) > 1.8) want *= 0.95; if (over) want = Math.min(want, 11);
    for (const o of all) {
      if (o === this) continue; let ds = (o.s - this.s) % L; if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      const both = (c.spec.length + o.body.spec.length) / 2, gap = ds - both, ov = Math.max(0, o.body.u);
      if (ds < -both - 1 || gap > 9 + Math.max(0, v - ov) * 2.2) continue;
      if (gap < 0.5) { if (Math.abs(to - o.off) < ABREAST) to = o.off + (this.off >= o.off ? ABREAST : -ABREAST); }
      else if (Math.abs(to - o.off) < ABREAST) {
        // Round the car in front, on the side with room that is closer to the way this driver wants.
        const sides = [o.off + ABREAST, o.off - ABREAST].filter((q) => q >= lo && q <= hi).sort((a, b) => Math.abs(a - this.off) + 0.5 * Math.abs(a - to) - Math.abs(b - this.off) - 0.5 * Math.abs(b - to)); if (sides.length) to = sides[0];
        if (!sides.length || Math.abs(this.off - o.off) < ABREAST - 0.5) want = Math.min(want, ov + Math.max(0, gap - 0.8) * (sides.length ? 1.1 : 0.6));
      }
    }
    to = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), to)); const step = (0.8 + v * 0.13) * dt; this.aim += Math.max(-step, Math.min(step, to - this.aim));
    const p = track.at(this.s + look, this.aim), err = wrap(Math.atan2(p.z - c.z, p.x - c.x) - c.yaw), angle = Math.atan2(2 * c.spec.wheelbase * Math.sin(err), Math.hypot(p.x - c.x, p.z - c.z)), k = this.controls;
    k.steer = Math.max(-1, Math.min(1, (Math.abs(err) > 1.6 ? Math.sign(err) : angle / c.lock) * 1.15)); k.handbrake = false; k.throttle = v < want - 0.3 ? Math.min(1, 0.35 + (want - v) * 0.4) : 0; k.brake = v > want + 0.8 ? Math.min(1, (v - want) * 0.22) : 0;
    // Sliding, the foot comes off; with the nose against a wall, back off and turn.
    if (Math.abs(c.v) > 1.6) k.throttle *= 0.3;
    if (c.kmh < 4 && this.still > 0.5 && this.backing <= 0 && Math.abs(err) > 0.45) this.backing = 1.3;
    if (this.backing > 0) { this.backing -= dt; k.throttle = 0; k.brake = 0.8; k.steer = -Math.sign(err); }
    this.still = c.kmh < 4 ? this.still + dt : this.backing > 0 ? this.still : 0; if (this.still > STUCK) this.free(all);
    this.roll += (c.u * dt) / 0.3;
  }
  /** Back on the track where nobody stands. */
  private free(all: readonly Runner[]) { for (const back of [0, 8, 16, 24]) { const s = this.s - back, off = this.track.lineAt(s), p = this.track.at(s, off); if (back === 24 || all.every((o) => o === this || Math.hypot(o.body.x - p.x, o.body.z - p.z) > 6)) { this.put(s, off); return; } } }
  /** Keeps the car inside the free road: the houses there may not be loaded when the player is far away. */
  fence() {
    const { track, body: c } = this, { s, off } = track.spot(c.x, c.z, this.s, 12, 25), { left, right } = track.room(s), out = off > right + 0.3 ? off - right - 0.3 : off < -left - 0.3 ? off + left + 0.3 : 0; if (!out) return;
    const { h } = track.at(s), sg = Math.sign(out), nx = Math.sin(h) * sg, nz = -Math.cos(h) * sg, r = c.spec.width / 2; c.collide(c.x - nx * r, c.z - nz * r, nx, nz, Math.min(1, Math.abs(out)));
  }
}
