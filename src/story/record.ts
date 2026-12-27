import type { CarId } from '../career/rules';
import type { CastId } from './cast';
import { EPISODES } from './episodes';
import { DEBT, FLEET_PAY, UNCLES_CAR, type Spot, type Step } from './script';

/** How far the player is in the story. Debt, till and fleet follow from it, so that they can never disagree with it. */
export interface StoryRecord {
  /** Episodes finished. */
  done: number;
  /** The step reached in the next one. */
  step: number;
}
export const newStoryRecord = (): StoryRecord => ({ done: 0, step: 0 });
export const isStoryRecord = (r: any): r is StoryRecord => [r?.done, r?.step].every((n) => Number.isInteger(n) && n >= 0);

export interface Books { debt: number; till: number; fleet: { car: CarId; driver: CastId }[] }
/** What is owed, what is in the till and which cars drive for the player when this step of this episode begins. */
export function booksAt(episode: number, step: number): Books {
  const b: Books = { debt: DEBT, till: 0, fleet: [] };
  const all = [...EPISODES.slice(0, episode).flatMap((e) => e.steps), ...(EPISODES[episode]?.steps.slice(0, step) ?? [])];
  for (const s of all) if (s.do === 'books') { b.debt += s.debt ?? 0; b.till += s.till ?? 0; } else if (s.do === 'hire') b.fleet.push({ car: s.car, driver: s.driver });
  return b;
}
/** What the fleet of a player who is this far brings in a game day. */
export const fleetPay = (r: StoryRecord) => booksAt(r.done, 0).fleet.length * FLEET_PAY;

/** Steps that take no time. */
export const instant = (s: Step) => s.do === 'books' || s.do === 'hire';
/** The car the hero drives in this step. */
export function carAt(episode: number, step: number): CarId {
  return EPISODES[episode].steps.slice(0, step + 1).reduce<CarId>((car, s) => ('car' in s && s.do !== 'hire' && s.car) || car, UNCLES_CAR);
}
/** Where the car stands when this step begins. */
export function placeAt(episode: number, step: number): Spot {
  const e = EPISODES[episode]; return e.steps.slice(0, step).reduce<Spot>((at, s) => ('to' in s ? s.to : at), e.start);
}
