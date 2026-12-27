import { carById } from '../car/specs';
import { Career, type CareerState } from './career';
import type { Checkpoint } from './checkpoints';
import { isExamRecord, newExamRecord } from '../exam/record';
import { newRaceRecord } from '../race/record';
import { isStoryRecord, newStoryRecord } from '../story/record';
import { newTaxiRecord } from '../taxi/record';
import { SERVICES } from '../taxi/rules';
import { CAR_COSTS, FIRST_CAR, FUELS } from './rules';

/** Where the settings are stored. Up to version 3 they held the colours, `{ colors: { mitti: 0xf2efe6 } }`, free to change. They are only read here, never removed: a career is not stored again until something changes. */
export const SETTINGS_KEY = 'toshkent-kochalari';
const KEY = `${SETTINGS_KEY}.career`;
const VERSION = 11;
/** Step n turns a version n save into version n + 1. Add one, and a fixture in tests, whenever CareerState changes. */
const MIGRATIONS: Record<number, (state: any, oldColor: OldColor) => unknown> = {
  1: (s) => ({ ...s, stop: null }),
  // Where a car was hit was not kept: most hits are frontal.
  2: (s) => ({ ...s, cars: Object.fromEntries(Object.entries<any>(s.cars).map(([id, c]) => [id, { ...c, marks: { front: c.damage, rear: 0, left: 0, right: 0 } }])) }),
  3: (s, oldColor) => ({ ...s, cars: Object.fromEntries(Object.entries<any>(s.cars).map(([id, c]) => [id, { ...c, color: oldColor(id) }])) }),
  4: (s) => ({ ...s, stop: s.stop && { ...s.stop, refusing: false } }),
  5: (s) => ({ ...s, taxi: newTaxiRecord() }),
  6: (s) => withoutDrawnCars(s),
  // How far and for how much was not counted before.
  7: (s) => ({ ...s, rent: null, taxi: { ...s.taxi, services: Object.fromEntries(Object.entries<any>(s.taxi.services).map(([id, r]) => [id, { ...r, km: 0, earned: 0 }])) } }),
  8: (s) => ({ ...s, races: newRaceRecord() }),
  // A taken licence used to come back a day after the last fine was paid. Whoever was already waiting has it now; from here on it takes the exams.
  9: ({ settledOn, ...s }) => ({ ...s, exam: newExamRecord(), ...(!s.licence && settledOn !== null && { licence: true, penaltyPoints: 0 }) }),
  10: (s) => ({ ...s, story: newStoryRecord() }),
};

/** Cars that were drawn by hand and have left the game, with what they cost. */
const DRAWN: Record<string, number> = { mitti: 65_000, chaqmoq: 105_000, qobil: 145_000, yoqut: 175_000, chagalay: 190_000, izchi: 215_000, manzil: 225_000, chaqqon: 250_000, yulduz: 260_000, sarbon: 340_000, xon: 560_000 };
/** Their price is paid back, except that the first car, which was a gift, becomes today's first car. */
function withoutDrawnCars(s: any) {
  const cars = { ...s.cars }; let { money, current } = s;
  if (cars.mitti && !cars[FIRST_CAR]) { const tank = CAR_COSTS[FIRST_CAR].tank * FUELS[cars.mitti.fuelKind as keyof typeof FUELS].tank; cars[FIRST_CAR] = { ...cars.mitti, color: carById(FIRST_CAR).colors[0], fuel: Math.min(cars.mitti.fuel, tank) }; delete cars.mitti; }
  for (const [id, price] of Object.entries(DRAWN)) if (cars[id]) { delete cars[id]; money += price; }
  if (!cars[current]) current = cars[FIRST_CAR] ? FIRST_CAR : Object.keys(cars)[0];
  return { ...s, cars, money, current };
}

type OldColor = (id: string) => number;
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/**
 * Returns false when nothing was stored. A save this game cannot read is copied aside before it is
 * replaced, and left untouched when the copy does not fit.
 */
export function saveCareer(storage: Storage, career: Pick<Career, 'state'>): boolean {
  try {
    const old = storage.getItem(KEY);
    if (old !== null && !read(old, oldColors(storage))) storage.setItem(freeKey(storage), old);
    storage.setItem(KEY, JSON.stringify({ version: VERSION, state: career.state }));
    return true;
  } catch { return false; }
}
/** The colour a car had in the settings, or its factory colour when there is none that it can have. */
function oldColors(storage: Storage): OldColor {
  let old: any; try { old = JSON.parse(storage.getItem(SETTINGS_KEY) ?? 'null')?.colors; } catch { /* unreadable: factory colours */ }
  return (id) => { const { colors } = carById(id), c = old?.[id]; return colors.includes(c) ? c : colors[0]; };
}
function freeKey(storage: Storage) { let n = 1; while (storage.getItem(`${KEY}.unreadable.${n}`) !== null) n++; return `${KEY}.unreadable.${n}`; }

export function loadCareer(storage: Storage, checkpoints: Checkpoint[]): { career: Career; status: 'new' | 'loaded' | 'unreadable' } {
  let text: string | null = null; const oldColor = oldColors(storage);
  const fresh = () => { const c = new Career(checkpoints); for (const [id, car] of Object.entries(c.state.cars)) car!.color = oldColor(id); return c; };
  try { text = storage.getItem(KEY); } catch { /* storage is blocked: play without saving */ }
  if (text === null) return { career: fresh(), status: 'new' };
  const state = read(text, oldColor);
  return state ? { career: new Career(checkpoints, state), status: 'loaded' } : { career: fresh(), status: 'unreadable' };
}

function read(text: string, oldColor: OldColor): CareerState | null {
  try {
    let { version, state } = JSON.parse(text);
    if (!Number.isInteger(version) || version < 1 || version > VERSION) return null;
    for (; version < VERSION; version++) state = MIGRATIONS[version](state, oldColor);
    return isCareer(state) ? state : null;
  } catch { return null; }
}
const finite = (o: any, keys: string[]) => keys.every((k) => Number.isFinite(o[k]));
/** Checks every field the rules calculate with, so a broken save is refused instead of spreading NaN. */
function isCareer(s: any): s is CareerState {
  return finite(s, ['money', 'xp', 'day', 'penaltyPoints', 'nextFine', 'cleanKm', 'salaryKm'])
    && typeof s.licence === 'boolean'
    && Object.entries<any>(s.cars).every(([id, c]) => id in CAR_COSTS && finite(c, ['color', 'fuel', 'damage']) && finite(c.marks, ['front', 'rear', 'left', 'right']) && c.fuelKind in FUELS) && !!s.cars[s.current]
    && (s.rent === null || (Number.isFinite(s.rent.until) && !!s.cars[s.rent.id] && Object.keys(s.cars).length > 1))
    && (s.stop === null || (finite(s.stop, ['kmh', 'limit']) && Array.isArray(s.stop.street) && typeof s.stop.refusing === 'boolean' && ['speeding', 'redLight'].includes(s.stop.offence)))
    && s.fines.every((f: any) => finite(f, ['id', 'day', 'amount', 'penaltyPoints', 'kmh', 'limit']) && Array.isArray(f.street) && typeof f.offence === 'string')
    && typeof s.taxi.practised === 'boolean' && Object.entries<any>(s.taxi.services).every(([id, r]) => id in SERVICES && Number.isInteger(r.trips) && finite(r, ['km', 'earned']) && r.ratings.every((n: any) => n >= 1 && n <= 5))
    && Object.values<any>(s.races).every((r) => Number.isInteger(r.runs) && Number.isInteger(r.wins) && r.bestLap > 0)
    && isExamRecord(s.exam) && isStoryRecord(s.story);
}
