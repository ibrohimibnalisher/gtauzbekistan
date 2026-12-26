import type { CarSpec } from '../car/specs';

/** Tuning for money, fines and progress. Numbers here are ours and meant to be adjusted after play. */
export const START_MONEY = 20_000;

export type Offence = 'speeding' | 'redLight' | 'ignoredStop';
/** km/h over the limit that nobody is fined for. */
export const SPEED_TOLERANCE = 5;
/** Worst first: the first matching row applies. */
export const SPEEDING = [
  { over: 40, amount: 8000, penaltyPoints: 4 },
  { over: 20, amount: 3000, penaltyPoints: 2 },
  { over: SPEED_TOLERANCE, amount: 1000, penaltyPoints: 1 },
];
export const RED_LIGHT = { amount: 4000, penaltyPoints: 3 };
/** For driving on when a patrol signals to stop, on top of the fine it wanted to write. */
export const IGNORED_STOP = { amount: 10_000, penaltyPoints: 4 };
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

/** How patrols see, stop and give up. Distances in metres, times in seconds. */
export const PATROL = {
  /** One patrol for this many cars of the traffic setting, and at least one. */
  carsPerPatrol: 16,
  /** It sees this far, within this angle to either side of its nose, unless a building is in the way. */
  sight: 80, angle: 1.3,
  /** It leaves a player alone whom it could only reach by driving further than this, as across a divided avenue. */
  detour: 220,
  /** It must watch the player this long, and the player must be over the shown limit this long. */
  watch: 0.6, speeding: 2,
  /** Speeding counts as over once the player has kept to the limit this long. */
  calm: 1.5,
  /** Driving on for this long or this far after the signal counts as refusing to stop. */
  patience: 30, chase: 600,
  /** From this share of that on, a stop broken off by a jump, a reload or an empty road counts as refused, too. */
  refusing: 0.5,
  /** The fine is written once the player has stood this long with the patrol standing within `reach`; if it cannot get there, after `wait`. */
  writing: 3, reach: 25, wait: 18,
  /** No patrol signals again this soon after a stop. */
  pause: 20,
};

export type CarId = CarSpec['id'];
/** What a car costs to own. Its power and speed live in car/specs.ts. */
export const CAR_COSTS: Record<CarId, { price: number; level: number; litresPer100: number; tank: number }> = {
  mitti: { price: 65_000, level: 1, litresPer100: 5.5, tank: 35 },
  naqsh: { price: 90_000, level: 3, litresPer100: 8, tank: 50 },
  damdor: { price: 75_000, level: 2, litresPer100: 6.5, tank: 37 },
  tikan: { price: 45_000, level: 1, litresPer100: 4.8, tank: 30 },
  chaqmoq: { price: 105_000, level: 3, litresPer100: 5.8, tank: 35 },
  gavhar: { price: 130_000, level: 4, litresPer100: 7.6, tank: 60 },
  qobil: { price: 145_000, level: 4, litresPer100: 7, tank: 47 },
  yoqut: { price: 175_000, level: 5, litresPer100: 5.9, tank: 44 },
  chagalay: { price: 190_000, level: 5, litresPer100: 3, tank: 30 },
  izchi: { price: 215_000, level: 6, litresPer100: 6.8, tank: 44 },
  manzil: { price: 225_000, level: 6, litresPer100: 5.8, tank: 45 },
  chaqqon: { price: 250_000, level: 7, litresPer100: 3.8, tank: 48 },
  yulduz: { price: 260_000, level: 7, litresPer100: 4.2, tank: 45 },
  malibor: { price: 320_000, level: 8, litresPer100: 9.5, tank: 65 },
  sarbon: { price: 340_000, level: 9, litresPer100: 4.5, tank: 60 },
  xon: { price: 560_000, level: 12, litresPer100: 5.5, tank: 50 },
};
export const FIRST_CAR: CarId = 'mitti';

export type FuelKind = 'petrol' | 'propane' | 'methane';
/**
 * `price` is for one unit: a litre of petrol or propane, a cubic metre of methane. `tank` is how many units fit
 * for each litre of the petrol tank, `use` how many units go where petrol takes one litre.
 */
export const FUELS: Record<FuelKind, { price: number; tank: number; use: number; power: number }> = {
  petrol: { price: 60, tank: 1, use: 1, power: 1 },
  propane: { price: 38, tank: 0.8, use: 1.2, power: 0.96 },
  methane: { price: 24, tank: 0.5, use: 0.9, power: 0.9 },
};
/** The city is small, so tanks empty this many times faster than in life. */
export const FUEL_BURN = 20;
/** Share of the usual use at no throttle, and what full throttle and nitro add. Half throttle is the usual use. */
export const DRIVING_STYLE = { coasting: 0.5, throttle: 1, nitro: 1.5 };
/** The driver is warned when the fuel lasts for fewer kilometres than this. */
export const LOW_FUEL_KM = 4;
export const EMPTY_TANK_POWER = 0.25;

/** Hits softer than this, in m/s, leave no mark. */
export const SOFT_HIT = 2;
/** Damage from 0 to 1 per (m/s over a soft hit) squared. */
export const DAMAGE_RATE = 0.0015;
/** Touches this close together, in seconds, are one hit: a long scrape costs what its hardest moment does. */
export const HIT_PAUSE = 0.6;
/** Share of the power and of the grip a wrecked car loses. */
export const DAMAGE_POWER_LOSS = 0.5;
export const DAMAGE_GRIP_LOSS = 0.2;
/** From this damage on the car smokes, and the driver is told to have it repaired. */
export const BAD_DAMAGE = 0.6;
/** Share of the car's price that a complete repair costs. */
export const REPAIR_SHARE = 0.15;
/** Share of the car's price that a coat of paint costs. */
export const PAINT_SHARE = 0.03;

/** Experience needed to reach a level: 0, 100, 300, 600, 1000... */
export const xpForLevel = (level: number) => 50 * level * (level - 1);
export const MAX_LEVEL = 20;

/** For each kilometre without a fine or a crash. */
export const CLEAN_KM = { money: 1000, xp: 20 };
/** For each game day on which the player held a licence and drove at least `minKm`. */
export const SALARY = { money: 5000, minKm: 1 };
/** A day with no more driving than this passes without a word about the missing salary. */
export const PARKED_KM = 0.05;
/** Game days from paying the last fine until a taken licence returns. Stage 6 replaces this with the exam. */
export const LICENCE_RETURN_DAYS = 1;

/** Seconds of driving in one game day. Pauses and menus do not count, and the look of the sky is a separate setting. */
export const DAY_SECONDS = 600;
export const DAY_MINUTES = DAY_SECONDS / 60;
