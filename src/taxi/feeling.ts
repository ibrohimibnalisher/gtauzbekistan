import type { Seen } from '../modes/mode';
import { CALMING, MOOD, NOTICED, type Cause, type Wish } from './rules';

/** What the passenger or the load can feel right now. */
export interface Trip {
  kind: 'ride' | 'food'; wish: Wish | null;
  /** Seconds left; null when nobody minds the time. */
  clock: number | null;
  /** Is the car still on its way? Nobody is late while getting out. */
  going: boolean;
  /** The player ran a red light in this step. */
  ranRed: boolean;
  /** Metres left on the way to the destination; null on a way of the player's own. */
  left: number | null;
}
export interface Felt { cause: Cause; lost: number }

/** How a passenger feels about the driving, or how a load bears it. Taxi rides and the story share it. */
export class Feeling {
  /** What was noticed so far; see NOTICED. */
  private f = this.calm();
  private calm() { return { hit: 0, shed: 0, last: 0, turn: 0, slide: 0, nitro: 0, over: 0, late: 0, nearest: Infinity, quiet: 0 }; }
  /** Somebody else is in the car now. */
  reset() { this.f = this.calm(); }
  /** The mood after this step, 0 to 100, and what took how much of it. */
  step(seen: Seen, trip: Trip, mood: number): { mood: number; felt: Felt[] } {
    const { f } = this, N = NOTICED, { dt, kmh } = seen, causes: Cause[] = [], felt: Felt[] = [];
    f.hit -= dt; if (seen.jolt > N.soft && f.hit <= 0) { causes.push(seen.jolt > N.hard ? 'crash' : 'hit'); f.hit = N.hitPause; }
    // One braking is felt once, when it has taken off enough speed; a hit is not braking.
    if (seen.ax < -N.braking && f.hit <= 0) { const was = f.shed; f.shed += Math.max(0, f.last - kmh); if (was < N.shed && f.shed >= N.shed) causes.push('brake'); } else if (seen.ax > -N.braking / 2) f.shed = 0;
    f.last = kmh;
    const lasts = (now: boolean, key: 'turn' | 'slide' | 'nitro', seconds: number, cause: Cause) => { const was = f[key]; f[key] = now ? was + dt : 0; if (was < seconds && f[key] >= seconds) causes.push(cause); };
    lasts(Math.abs(seen.ay) > N.turning && kmh > N.turningFrom, 'turn', N.turnSeconds, 'turn'); lasts(seen.slip > N.sliding && kmh > 20, 'slide', N.slideSeconds, 'drift'); lasts(seen.nitro, 'nitro', N.nitroSeconds, 'nitro');
    f.over = seen.limit > 0 && kmh > seen.limit + N.over ? f.over + dt : 0; if (f.over >= N.overSeconds) { f.over -= N.overSeconds; causes.push('speeding'); }
    if (trip.ranRed) causes.push('redLight'); if (seen.events.some((e) => e.type === 'patrolSignal')) causes.push('patrol');
    // On the player's own way, to a workshop perhaps, nobody counts metres.
    if (trip.left === null) f.nearest = Infinity; else if (trip.left < f.nearest) f.nearest = trip.left; else if (trip.left > f.nearest + N.detour) { f.nearest = trip.left; causes.push('detour'); }
    if (trip.clock !== null && trip.clock < 0 && trip.going) { if (f.late <= 0) { f.late = N.lateSeconds; causes.push('late'); } f.late -= dt; }

    f.quiet = causes.length ? 0 : f.quiet + dt;
    if (trip.kind === 'ride' && f.quiet > CALMING.after && kmh > 5 && (trip.clock ?? 0) >= 0) mood = Math.min(100, mood + CALMING.rate * dt);
    for (const cause of causes) {
      const m = MOOD[cause]; if (trip.kind === 'food' && !m.food) continue;
      const lost = Math.min(mood, m.loses * (m.twice && m.twice === trip.wish ? 2 : 1)); mood -= lost; felt.push({ cause, lost });
    }
    return { mood, felt };
  }
}
