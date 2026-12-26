import { describe, expect, it } from 'vitest';
import { Autosave } from '../src/career/autosave';
import { loadCareer } from '../src/career/save';
import { drive } from './career-helpers';

/** localStorage that counts how often it is written, and can be full. */
const storage = () => { const data = new Map<string, string>(), s = { full: false, writes: 0, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { if (s.full) throw new DOMException('full', 'QuotaExceededError'); s.writes++; data.set(k, v); } }; return s; };
const open = (s: ReturnType<typeof storage>) => { const { career } = loadCareer(s, []), said: boolean[] = []; return { career, said, auto: new Autosave(s, career, (ok) => said.push(ok)) }; };

describe('saving by itself', () => {
  it('saves a changed career every few seconds of play', () => {
    const s = storage(), { career, auto } = open(s); drive(career, 0.5);
    auto.tick(1); expect(s.writes).toBe(0);
    for (let i = 0; i < 20; i++) auto.tick(1);
    expect(loadCareer(s, []).career.state).toEqual(career.state);
  });
  it('writes nothing when nothing changed, so an idle tab cannot undo the progress of another', () => {
    const s = storage(), idle = open(s), other = open(s); drive(other.career, 2); other.auto.now(); idle.auto.now();
    expect(loadCareer(s, []).career.state).toEqual(other.career.state);
  });
  it('says once that saving fails, and once that it works again', () => {
    const s = storage(), { career, auto, said } = open(s); s.full = true;
    for (let i = 0; i < 3; i++) { drive(career, 0.1); auto.now(); } expect(said).toEqual([false]);
    s.full = false; auto.now(); auto.now(); expect(said).toEqual([false, true]);
    expect(loadCareer(s, []).career.state).toEqual(career.state);
  });
});
