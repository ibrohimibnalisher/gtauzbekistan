import { CARS, type CarSpec } from '../car/specs';
import { CAR_COSTS, type CarId } from '../career/rules';

/** Tuning for races. Numbers here are ours and meant to be adjusted after play. */
export const MAX_RIVALS = 9;
export const LAPS = [1, 3, 4, 5] as const;
export type Laps = (typeof LAPS)[number];
export const USUAL = { rivals: 5, laps: 1 as Laps };

/** Seconds from standing on the grid to the start; the last three are counted aloud. */
export const COUNTDOWN = 4;
/** Metres between two rows of cars on the grid, at least, and from the middle of the road to each column. */
export const GRID = { row: 7, gap: 3, column: 1.9, line: 5 };
/** The player starts in the last row but one car: `behind` rivals stand behind. */
export const BEHIND = 1;

/** Farther than this outside the free road nothing counts: the way has to be driven, not cut. In metres. */
export const OFF_TRACK = 6;
/** Seconds of driving the wrong way or off the track before the driver is told. */
export const PATIENCE = 1.2;
/** Seconds from that word until a car off the track is put back on it. */
export const FETCH = 5;
/** Seconds after which a driver of the game that cannot move is put back on the track. */
export const STUCK = 4;

/** Seconds after the player's finish until the place among friends is settled. */
export const SETTLE = 1;

/** How much of the best pace each driver of the game finds: the first of the field and the last. */
export const SKILL = { best: 0.985, worst: 0.86 };
/** Drivers far ahead of the player ease off and those far behind push, by this share at most, reached this many metres away. */
export const BAND = { share: 0.06, metres: 150 };

/** What a race brings: for each kilometre of it, and for each rival beaten per kilometre. Money is rounded to hundreds. */
export const PRIZE = { money: 300, beaten: 160, xp: 6, xpBeaten: 2 };
export function prize(km: number, beaten: number) {
  return { money: Math.max(100, Math.round((km * (PRIZE.money + PRIZE.beaten * beaten)) / 100) * 100), xp: Math.max(1, Math.round(km * (PRIZE.xp + PRIZE.xpBeaten * beaten))) };
}

/** Anything that is not a lorry or a bus may race; nobody has to own it. */
export const canRace = (id: CarId) => { const s = CARS.find((c) => c.id === id); return !!s && s.kind !== 'truck' && s.kind !== 'bus'; };
/** How fast a car is round a track of streets: mostly how hard it pulls, a little how well it holds the road. */
const might = (s: CarSpec) => Math.log(s.powerHp / s.mass) + s.grip * 0.8;
/** Cars that make an even race against this one: `kinds` of them, picked among the closest. */
export function fieldFor(id: CarId, kinds: number, rnd: () => number): CarId[] {
  const me = CARS.find((c) => c.id === id)!, near = CARS.filter((c) => c.id !== id && canRace(c.id) && c.id in CAR_COSTS).sort((a, b) => Math.abs(might(a) - might(me)) - Math.abs(might(b) - might(me))).slice(0, 10), out: CarId[] = [];
  while (out.length < kinds && near.length) out.push(near.splice(Math.floor(rnd() * near.length), 1)[0].id);
  return out;
}
