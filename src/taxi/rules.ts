import { ROWS, type Row } from '../car/catalog';
import type { CarId } from '../career/rules';

/** Tuning for taxi and delivery work. Numbers here are ours and meant to be adjusted after play. */
export type ServiceId = 'toychoq' | 'yorga' | 'girot' | 'xurjun';
export interface Service {
  /** All of them exist only in this game. */
  brand: string; color: string;
  kind: 'ride' | 'food';
  /** The least class a car needs, see CAR_CLASS. */
  carClass: 1 | 2 | 3;
  /** Pay in soʻm: at the start and for each kilometre with the passenger or the meal. */
  base: number; perKm: number;
  /** Seconds between two offers, from and to. */
  wait: [number, number];
  /** Stars written for giving up an accepted order before the pickup; null when it is free. */
  cancel: number | null;
}
/** In the order of the list the player picks from. */
export const SERVICES: Record<ServiceId, Service> = {
  toychoq: { brand: 'Toychoq', color: '#ffd23f', kind: 'ride', carClass: 1, base: 2500, perKm: 1200, wait: [2, 5], cancel: null },
  yorga: { brand: 'Yoʻrgʻa', color: '#5fd6c2', kind: 'ride', carClass: 2, base: 3500, perKm: 1800, wait: [4, 9], cancel: 3 },
  girot: { brand: 'Gʻirot', color: '#c9a2ff', kind: 'ride', carClass: 3, base: 6000, perKm: 2800, wait: [8, 16], cancel: 2 },
  xurjun: { brand: 'Xurjun', color: '#ff9a62', kind: 'food', carClass: 1, base: 3000, perKm: 1200, wait: [3, 7], cancel: 3 },
};
export const SERVICE_IDS = Object.keys(SERVICES) as ServiceId[];
/** 0: no taxi at all, 1: any car, 2: roomy, 3: large and quick. */
const classOf = ([, , , kind, , , , , , price]: Row): 0 | 1 | 2 | 3 => kind === 'truck' || kind === 'bus' ? 0 : kind === 'sedan' || kind === 'suv' || kind === 'van' ? (price >= 300_000 ? 3 : price >= 85_000 ? 2 : 1) : kind === 'sport' ? 2 : 1;
export const CAR_CLASS: Record<CarId, 0 | 1 | 2 | 3> = Object.fromEntries(ROWS.map((r) => [r[0], classOf(r)]));
export const serves = (service: ServiceId, car: CarId) => CAR_CLASS[car] >= SERVICES[service].carClass;

/** Stars written when the player gives up with the passenger or the meal already in the car. */
export const ABANDONED = 1;
/** An offer waits this many seconds for an answer. */
export const OFFER_SECONDS = 25;

/** Metres: how close to the mark the car must stop, how fast in km/h it may still creep, and seconds to get in or out. */
export const STOP = { reach: 12, still: 1, creep: 4, seconds: 2.4 };
/** As the crow flies, in metres: to the pickup and from there to the destination; `way` limits both by road. */
export const DISTANCES = { work: { pickup: [120, 900], trip: [500, 2300], way: 4200 }, practice: { pickup: [80, 420], trip: [300, 750], way: 1500 } } as const;
/** Seconds allowed: the way at this many metres a second, and some more for lights and stopping. */
export const DEADLINE = { speed: 8, extra: 45 };
/** What a delivery loses of its pay for each second it is late, and the least that is left. */
export const LATE = { perSecond: 0.01, least: 0.4 };

/** What a passenger asks for. `smooth` and `lawful` mind their own causes twice as much, `hurry` watches the clock. */
export type Wish = 'smooth' | 'lawful' | 'hurry';
export const WISHES: Wish[] = ['smooth', 'lawful', 'hurry'];
/** Why a mood gets worse. */
export type Cause = 'hit' | 'crash' | 'brake' | 'turn' | 'drift' | 'nitro' | 'speeding' | 'redLight' | 'patrol' | 'detour' | 'late';
export const MOOD: Record<Cause, { loses: number; twice?: Wish; /** Does it harm a meal, too? */ food?: boolean }> = {
  hit: { loses: 15, food: true }, crash: { loses: 35, food: true },
  brake: { loses: 6, twice: 'smooth', food: true }, turn: { loses: 5, twice: 'smooth', food: true }, drift: { loses: 8, twice: 'smooth', food: true }, nitro: { loses: 6, twice: 'smooth' },
  speeding: { loses: 4, twice: 'lawful' }, redLight: { loses: 12, twice: 'lawful' }, patrol: { loses: 8, twice: 'lawful' },
  detour: { loses: 8 }, late: { loses: 8 },
};
/** Where a cause begins. Accelerations in m/s², speeds in km/h, times in seconds. */
export const NOTICED = {
  /** A hit harder than `soft` in m/s is felt, harder than `hard` is a crash. */
  soft: 2, hard: 6, hitPause: 1,
  /** One hard braking counts once it has taken off this much speed. */
  braking: 6, shed: 55,
  /** A keyboard turns the wheel fully, so a slow corner is not held against the player. */
  turning: 7, turningFrom: 35, turnSeconds: 0.8,
  sliding: 0.62, slideSeconds: 1.2, nitroSeconds: 2.5,
  over: 10, overSeconds: 2.5,
  /** Metres further from the destination than the car has been already. */
  detour: 350,
  lateSeconds: 15,
};
/** Points a second that a passenger calms down by, once nothing has happened for `after` seconds. */
export const CALMING = { rate: 0.25, after: 5 };
/** The first row whose mood is reached gives the stars and the range of the tip, as a share of the fare. */
export const STARS = [
  { mood: 85, stars: 5, tip: [0.1, 0.2] }, { mood: 65, stars: 4, tip: [0, 0.08] }, { mood: 45, stars: 3, tip: [0, 0] }, { mood: 25, stars: 2, tip: [0, 0] }, { mood: 0, stars: 1, tip: [0, 0] },
] as const;
export const TRIP_XP = { base: 10, perKm: 10, fiveStars: 5 };

/** Each service keeps this many of the latest stars. */
export const RATINGS_KEPT = 50;
/** After a review below `stars` a service with an average below `average` in at least `from` reviews sends nothing for a while. */
export const LOW_RATING = { stars: 4, average: 4, from: 5, seconds: 90 };
/** Standing with a service; the last row reached counts. `tip` is added to the share of a five-star tip. */
export const RANKS = [
  { trips: 0, rating: 0, tip: 0 }, { trips: 3, rating: 4, tip: 0.01 }, { trips: 10, rating: 4.5, tip: 0.02 }, { trips: 25, rating: 4.7, tip: 0.03 }, { trips: 50, rating: 4.8, tip: 0.04 },
];
/** Paid once, for the first finished practice order. */
export const PRACTICE_REWARD = { money: 3000, xp: 20 };
