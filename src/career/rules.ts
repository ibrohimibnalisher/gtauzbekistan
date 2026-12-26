import type { CarSpec } from '../car/specs';

/** Tuning for money, fines and progress. Numbers here are ours and meant to be adjusted after play. */
export const START_MONEY = 20_000;

export type Offence = 'speeding' | 'redLight';
/** km/h over the limit that nobody is fined for. */
export const SPEED_TOLERANCE = 5;
/** Worst first: the first matching row applies. */
export const SPEEDING = [
  { over: 40, amount: 8000, penaltyPoints: 4 },
  { over: 20, amount: 3000, penaltyPoints: 2 },
  { over: SPEED_TOLERANCE, amount: 1000, penaltyPoints: 1 },
];
export const RED_LIGHT = { amount: 4000, penaltyPoints: 3 };
/** Share of the fine still owed up to and including this many game days; later it is owed in full. */
export const DISCOUNTS = [{ days: 15, owed: 0.5 }, { days: 30, owed: 0.7 }];
export const POINTS_WARNING = 8;
export const POINTS_LIMIT = 12;
/** One checkpoint does not fine the same car twice within this many seconds. */
export const CHECKPOINT_PAUSE = 20;

/** Above this speed in km/h a car that enters on red can no longer stop at the line. */
export const RED_LIGHT_SURE = 30;
/** A slower car is fined for a red light only after rolling this many metres past the line. */
export const RED_LIGHT_ROLL = 6;

export type CarId = CarSpec['id'];
/** What a car costs to own. Its power and speed live in car/specs.ts. */
export const CAR_COSTS: Record<CarId, { price: number; level: number; litresPer100: number; tank: number }> = {
  mitti: { price: 65_000, level: 1, litresPer100: 5.5, tank: 35 },
  naqsh: { price: 90_000, level: 3, litresPer100: 8, tank: 50 },
  malibor: { price: 320_000, level: 8, litresPer100: 9.5, tank: 65 },
};
export const FIRST_CAR: CarId = 'mitti';

export type FuelKind = 'petrol' | 'propane' | 'methane';
/** Prices are per litre of petrol equivalent, so every kind drives equally far on one litre. */
export const FUELS: Record<FuelKind, { price: number; tank: number; power: number }> = {
  petrol: { price: 60, tank: 1, power: 1 },
  propane: { price: 38, tank: 0.8, power: 0.96 },
  methane: { price: 24, tank: 0.5, power: 0.9 },
};
/** The city is small, so tanks empty this many times faster than in life. */
export const FUEL_BURN = 5;
export const EMPTY_TANK_POWER = 0.25;

/** Hits softer than this, in m/s, leave no mark. */
export const SOFT_HIT = 2;
/** Damage from 0 to 1 per (m/s over a soft hit) squared. */
export const DAMAGE_RATE = 0.0015;
/** Share of the power a wrecked car loses. */
export const DAMAGE_POWER_LOSS = 0.5;
/** Share of the car's price that a complete repair costs. */
export const REPAIR_SHARE = 0.15;

/** Experience needed to reach a level: 0, 100, 300, 600, 1000... */
export const xpForLevel = (level: number) => 50 * level * (level - 1);
export const MAX_LEVEL = 20;

/** For each kilometre without a fine or a crash. */
export const CLEAN_KM = { money: 1000, xp: 20 };
/** For each game day on which the player held a licence and drove at least `minKm`. */
export const SALARY = { money: 5000, minKm: 1 };
/** Game days from paying the last fine until a taken licence returns. Stage 6 replaces this with the exam. */
export const LICENCE_RETURN_DAYS = 1;

/** Seconds of driving in one game day. Pauses and menus do not count, and the look of the sky is a separate setting. */
export const DAY_SECONDS = 600;
