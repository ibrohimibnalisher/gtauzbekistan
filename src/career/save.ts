import { Career, type CareerState } from './career';
import type { Checkpoint } from './checkpoints';
import { CAR_COSTS, FUELS } from './rules';

const KEY = 'toshkent-kochalari.career';
const VERSION = 3;
/** Step n turns a version n save into version n + 1. Add one, and a fixture in tests, whenever CareerState changes. */
const MIGRATIONS: Record<number, (state: any) => unknown> = {
  1: (s) => ({ ...s, stop: null }),
  // Where a car was hit was not kept: most hits are frontal.
  2: (s) => ({ ...s, cars: Object.fromEntries(Object.entries<any>(s.cars).map(([id, c]) => [id, { ...c, marks: { front: c.damage, rear: 0, left: 0, right: 0 } }])) }),
};

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/**
 * Returns false when nothing was stored. A save this game cannot read is copied aside before it is
 * replaced, and left untouched when the copy does not fit.
 */
export function saveCareer(storage: Storage, career: Pick<Career, 'state'>): boolean {
  try {
    const old = storage.getItem(KEY);
    if (old !== null && !read(old)) storage.setItem(freeKey(storage), old);
    storage.setItem(KEY, JSON.stringify({ version: VERSION, state: career.state }));
    return true;
  } catch { return false; }
}
function freeKey(storage: Storage) { let n = 1; while (storage.getItem(`${KEY}.unreadable.${n}`) !== null) n++; return `${KEY}.unreadable.${n}`; }

export function loadCareer(storage: Storage, checkpoints: Checkpoint[]): { career: Career; status: 'new' | 'loaded' | 'unreadable' } {
  let text: string | null = null;
  try { text = storage.getItem(KEY); } catch { /* storage is blocked: play without saving */ }
  if (text === null) return { career: new Career(checkpoints), status: 'new' };
  const state = read(text);
  return state ? { career: new Career(checkpoints, state), status: 'loaded' } : { career: new Career(checkpoints), status: 'unreadable' };
}

function read(text: string): CareerState | null {
  try {
    let { version, state } = JSON.parse(text);
    if (!Number.isInteger(version) || version < 1 || version > VERSION) return null;
    for (; version < VERSION; version++) state = MIGRATIONS[version](state);
    return isCareer(state) ? state : null;
  } catch { return null; }
}
const finite = (o: any, keys: string[]) => keys.every((k) => Number.isFinite(o[k]));
/** Checks every field the rules calculate with, so a broken save is refused instead of spreading NaN. */
function isCareer(s: any): s is CareerState {
  return finite(s, ['money', 'xp', 'day', 'penaltyPoints', 'nextFine', 'cleanKm', 'salaryKm'])
    && typeof s.licence === 'boolean' && (s.settledOn === null || Number.isFinite(s.settledOn))
    && Object.entries<any>(s.cars).every(([id, c]) => id in CAR_COSTS && finite(c, ['fuel', 'damage']) && finite(c.marks, ['front', 'rear', 'left', 'right']) && c.fuelKind in FUELS) && !!s.cars[s.current]
    && (s.stop === null || (finite(s.stop, ['kmh', 'limit']) && Array.isArray(s.stop.street) && ['speeding', 'redLight'].includes(s.stop.offence)))
    && s.fines.every((f: any) => finite(f, ['id', 'day', 'amount', 'penaltyPoints', 'kmh', 'limit']) && Array.isArray(f.street) && typeof f.offence === 'string');
}
