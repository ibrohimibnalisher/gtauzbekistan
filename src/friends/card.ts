import { carById, CARS } from '../car/specs';
import type { CarId } from '../career/rules';
import type { Run, Seat } from '../race/guest';
import { canRace, LAPS, type Laps } from '../race/rules';
import { trackById, type TrackId } from '../race/track';
import { cleanName, MOST } from './rules';

/** Players of different versions cannot race: raise it when a track, the car physics or the card changes. */
export const VERSION = 1;
export interface Choice { track: TrackId; laps: Laps }
/** What the host has set up. `no` counts the races of the room; without a grid the next one is still being chosen. */
export interface Plan { no: number; track: TrackId; laps: Laps; grid: Seat[]; /** The start, on the clock of whoever sends it; null until everybody is ready. */ go: number | null; /** What the race after this one will be. */ next: Choice }
/** Everything one player tells the others. */
export interface Card {
  v: number; /** Stays the same when the connection or the page starts anew. */ who: string; name: string; car: CarId; color: number;
  /** Order of coming; 0 while still finding out. The first one who is here is the host. */
  seat: number;
  /** The sender's clock when this was sent, and how far behind the others' clocks seem to it: the difference, plus the way. */
  beat: number; hears: Record<string, number>;
  /** The last race this player has loaded. */
  ready: number; plan: Plan | null; run: Run | null;
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, most = 1e12): v is number => typeof v === 'number' && Math.abs(v) <= most;
const whole = (v: unknown, most: number): v is number => num(v, most) && Number.isInteger(v) && v >= 0;
const id = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{8,24}$/.test(v);
const car = (v: unknown): v is CarId => typeof v === 'string' && CARS.some((c) => c.id === v) && canRace(v as CarId);

const readSeat = (v: unknown): Seat | null => (obj(v) && id(v.who) && typeof v.name === 'string' && car(v.car) && whole(v.color, 0xffffff) ? { who: v.who, name: cleanName(v.name) || carById(v.car).name, car: v.car, color: v.color } : null);
const readChoice = (v: unknown): Choice | null => (obj(v) && typeof v.track === 'string' && trackById(v.track) && LAPS.includes(v.laps as Laps) ? { track: v.track, laps: v.laps as Laps } : null);
function readPlan(v: unknown): Plan | null {
  const now = readChoice(v), next = obj(v) ? readChoice(v.next) : null; if (!obj(v) || !now || !next || !whole(v.no, 1e6) || !Array.isArray(v.grid) || v.grid.length > MOST || !(v.go === null || num(v.go))) return null;
  const grid = v.grid.map(readSeat); if (grid.some((s) => !s) || grid.length === 1 || new Set(grid.map((s) => s!.who)).size < grid.length) return null;
  return { no: v.no, ...now, grid: grid as Seat[], go: v.go, next };
}
function readRun(v: unknown): Run | null {
  if (!obj(v) || !whole(v.no, 1e6) || !Array.isArray(v.splits) || v.splits.length > Math.max(...LAPS) || !v.splits.every((t, i, a) => num(t, 1e5) && t > (i ? a[i - 1] : 0))) return null;
  const { no, t, x, z, yaw, u, v: side, r, steer, s, off } = v; if (![t, x, z, yaw, s, off].every((n) => num(n, 1e6)) || ![u, side, r, steer].every((n) => num(n, 200))) return null;
  return { no, t, x, z, yaw, u, v: side, r, steer, s, off, brake: v.brake === true, quit: v.quit === true, splits: [...v.splits] } as Run;
}
/** A card from outside, or null when it is not one: nothing in it is trusted before this. */
export function readCard(v: unknown): Card | null {
  if (!obj(v) || v.v !== VERSION || !whole(v.seat, 1e6) || !num(v.beat) || !obj(v.hears) || !whole(v.ready, 1e6)) return null; const seat = readSeat(v); if (!seat) return null;
  return { ...seat, v: VERSION, seat: v.seat, beat: v.beat, ready: v.ready, hears: Object.fromEntries(Object.entries(v.hears).filter((e): e is [string, number] => id(e[0]) && num(e[1])).slice(0, 2 * MOST)), plan: readPlan(v.plan), run: readRun(v.run) };
}
/** A card this version cannot read, because the other game is older or newer. */
export const otherVersion = (v: unknown) => obj(v) && typeof v.v === 'number' && v.v !== VERSION;
