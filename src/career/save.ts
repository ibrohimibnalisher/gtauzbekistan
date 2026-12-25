import { Career, newCareer, type CareerState } from './career';
import type { Checkpoint } from './checkpoints';
import { CAR_COSTS } from './rules';

const KEY = 'toshkent-kochalari.career';
const VERSION = 1;
/** Step n turns a version n save into version n + 1. Add one, and a fixture in tests, whenever CareerState changes. */
const MIGRATIONS: Record<number, (state: any) => unknown> = {};

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/** Returns false when the browser refuses to store. */
export function saveCareer(storage: Storage, career: Career): boolean {
  try { storage.setItem(KEY, JSON.stringify({ version: VERSION, state: career.state })); return true; } catch { return false; }
}

/** An unreadable save is copied aside before a new career starts, so nothing is lost. */
export function loadCareer(storage: Storage, checkpoints: Checkpoint[]): { career: Career; status: 'new' | 'loaded' | 'unreadable' } {
  let text: string | null = null;
  try { text = storage.getItem(KEY); } catch { /* storage is blocked: play without saving */ }
  if (text === null) return { career: new Career(checkpoints), status: 'new' };
  const state = read(text);
  if (state) return { career: new Career(checkpoints, state), status: 'loaded' };
  try { storage.setItem(`${KEY}.unreadable`, text); } catch { /* no room for the copy */ }
  return { career: new Career(checkpoints), status: 'unreadable' };
}

function read(text: string): CareerState | null {
  try {
    let { version, state } = JSON.parse(text);
    if (!Number.isInteger(version) || version < 1 || version > VERSION) return null;
    for (; version < VERSION; version++) state = MIGRATIONS[version](state);
    return isCareer(state) ? state : null;
  } catch { return null; }
}
function isCareer(s: any): s is CareerState {
  const sample = newCareer() as unknown as Record<string, unknown>;
  const numbers = Object.keys(sample).filter((k) => typeof sample[k] === 'number');
  return numbers.every((k) => Number.isFinite(s[k])) && typeof s.licence === 'boolean' && Array.isArray(s.fines)
    && Object.keys(s.cars).every((id) => id in CAR_COSTS) && !!s.cars[s.current];
}
