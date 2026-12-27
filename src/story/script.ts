import type { LocalName } from '../career/checkpoints';
import type { CarId } from '../career/rules';
import type { Laps } from '../race/rules';
import type { TrackId } from '../race/track';
import type { Wish } from '../taxi/rules';
import type { CastId } from './cast';

/** What an episode is made of. Episodes are data: src/story/episodes/ holds nothing but these. */
export type Text = LocalName;
/** Who speaks, and the words in Uzbek, Russian and English. `null`: the story tells it itself. */
export type Line = [who: CastId | null, uz: string, ru: string, en: string];
/** A place in the city. The car stops on the nearest street that has room for it. */
export interface Spot { x: number; z: number; name: Text }
/** `wrong` is said after a wrong answer, and the question stays. `right` counts from 0. */
export interface Ask { ask: Line; answers: Text[]; right: number; wrong: Line }
export type Step =
  /** A talk; `with` stands at the kerb, without it the talk is on the phone or in the car. */
  | { do: 'talk'; with?: CastId; lines: Line[] }
  /** Drive there and stop. `hurry`: there is a time limit. `care`: something breakable is on board. `tail`: somebody follows the player, who has to lose them first. `fuel`: the tank holds just the way there and this share more. `car`: this one from here on. */
  | { do: 'drive'; to: Spot; task: Text; hurry?: boolean; care?: Text; tail?: boolean; fuel?: number; car?: CarId }
  /** Go on foot to somebody who stands `off` metres along the pavement from the place. `seconds`: how long they wait. */
  | { do: 'walk'; to: Spot; who: CastId; off: number; task: Text; seconds?: number }
  /** Fetch a passenger and take them where they want to go. They talk on the way. `least`: the mood they have to arrive in. */
  | { do: 'ride'; who: CastId; from: Spot; to: Spot; wish: Wish; fare: number; chat: Line[]; least?: number; car?: CarId }
  /** A race on closed streets, which has to be won. The rivals drive `cars`; afterwards the hero is at `to`. */
  | { do: 'race'; track: TrackId; laps: Laps; cars: CarId[]; to: Spot; car?: CarId }
  /** Mends the car by the roadside: each question has one right answer. */
  | { do: 'fix'; asks: Ask[] }
  /** Money goes into the till or out of it, and the debt changes. */
  | { do: 'books'; till?: number; debt?: number }
  /** A car and its driver join the taxi fleet. */
  | { do: 'hire'; car: CarId; driver: CastId };
export interface Episode {
  title: Text; about: Text;
  /** The light of the day it is set in. */
  time: 'morning' | 'day' | 'evening' | 'night';
  /** Where the car stands at first; `afoot`: the player begins that many metres away from it. */
  start: Spot; afoot?: number;
  steps: Step[];
  /** Given once, for finishing it the first time. */
  reward: { money: number; xp: number; car?: CarId };
}
/** The uncle's old taxi, which the hero drives unless a step says otherwise. */
export const UNCLES_CAR: CarId = 'gaz24';
/** What the uncle owed, in soʻm. */
export const DEBT = 120_000;
/** Seconds on the move that somebody in a hurry allows: the way at this many metres a second, and some more for lights. */
export const HURRY = { speed: 7.5, extra: 45 };
/** Somebody who follows the player: metres of driving before they appear and how far behind, their top speed in m/s, the distance and seconds that lose them, and the distance and seconds of standing still in which they catch up. */
export const TAIL = { after: 120, behind: 50, pace: 10, lost: 130, lostFor: 2, near: 20, nearFor: 8 };
/** Fuel burns faster above `calm` km/h, twice as fast at `twice`, and with every m/s² of speeding up beyond `gentle`; the nitro drinks. */
export const THRIFT = { calm: 65, twice: 100, gentle: 1.5, push: 0.4, nitro: 5 };
/** What one car of the fleet brings in a game day. */
export const FLEET_PAY = 3000;
