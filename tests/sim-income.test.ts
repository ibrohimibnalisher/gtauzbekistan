import { opened } from './career-helpers';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career, type CareerState, type StopReason } from '../src/career/career';
import type { Controls } from '../src/car/physics';
import { Sim, type SimEvent } from '../src/sim';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const stop: StopReason = { offence: 'speeding', kmh: 90, limit: 60, street: ['', '', ''] };
/** A game that continues a career in which these things are so. */
function game(change: Partial<CareerState> = {}) {
  const career = new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState), sim = new Sim(map, rng(7), { career, places: [] });
  sim.command({ do: 'traffic', count: 0 }); sim.drain(); return { sim, career };
}
const run = (sim: Sim, s: number, c: Partial<Controls> = {}) => { const ev: SimEvent[] = []; for (let i = 0; i < s * 30; i++) { sim.step(1 / 30, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
/** About 20 m at 36 km/h: the street at the start stays straight that long. */
const roll = (sim: Sim) => { sim.car.u = 10; return run(sim, 2, { throttle: 0.3 }); };
const money = (sim: Sim) => sim.career.state.money;
const types = (ev: SimEvent[]) => ev.map((e) => e.type);

describe('the salary', () => {
  it('shows how far the player is from today\'s salary and when it comes', () => {
    const { sim } = game({ day: 2.4, salaryKm: 0.3 });
    expect(sim.career.salary).toMatchObject({ km: 0.3, enoughKm: false, licence: 'held' }); expect(sim.career.salary.daysLeft).toBeCloseTo(0.6, 5);
    expect(game({ salaryKm: 1.2 }).sim.career.salary.enoughKm).toBe(true);
  });
  it('says whether a licence that is away returns in time for it', () => {
    const away = { licence: false, penaltyPoints: 12, salaryKm: 2 };
    expect(game({ ...away, day: 5.5 }).sim.career.salary.licence).toBe('away');
    expect(game({ ...away, day: 5.5, settledOn: 5.2 }).sim.career.salary.licence).toBe('away');
    expect(game({ ...away, day: 5.5, settledOn: 4.8 }).sim.career.salary.licence).toBe('returning');
  });
  it('keeps the promise that a returning licence is back in time', () => {
    const { sim } = game({ licence: false, penaltyPoints: 12, salaryKm: 2, day: 5.995, settledOn: 4.997 }); expect(sim.career.salary.licence).toBe('returning');
    expect(types(run(sim, 5))).toEqual(['licenceReturned', 'salary']);
  });
  it('tells why a day ended without it, and starts the next day from zero', () => {
    const lazy = game({ day: 1.999, salaryKm: 0.4 }).sim, before = money(lazy);
    expect(run(lazy, 2)).toEqual([{ type: 'noSalary', reason: 'distance' }]); expect(money(lazy)).toBe(before); expect(lazy.career.salary.km).toBe(0);
    expect(run(game({ day: 1.999, salaryKm: 4, licence: false, penaltyPoints: 12 }).sim, 2)).toEqual([{ type: 'noSalary', reason: 'licence' }]);
  });
  it('says nothing about a day on which the car did not move', () => { expect(run(game({ day: 1.999 }).sim, 2)).toEqual([]); });
});

describe('a salary that comes at a bad moment', () => {
  it('is paid once in the middle of a stop, and the fine still follows', () => {
    const { sim, career } = game({ day: 1.999, salaryKm: 2 }), before = money(sim); career.signalStop(stop);
    expect(types(run(sim, 2))).toEqual(['salary']); expect(money(sim)).toBe(before + 5000); expect(sim.career.state.stop).toMatchObject(stop);
    // The player closes the game here and comes back.
    const again = game(structuredClone(sim.career.state)).sim;
    expect(money(again)).toBe(before + 5000); expect(again.career.state.fines).toMatchObject([{ offence: 'speeding', amount: 3000 }]); expect(again.career.salary.km).toBeLessThan(0.01); expect(run(again, 2)).toEqual([]);
  });
  it('is paid in full when the car crashes at that very moment, which only spoils the clean kilometre', () => {
    const { sim } = game({ day: 1.9999, salaryKm: 2, cleanKm: 0.9 }), before = money(sim); sim.car.place(1380, 0, 0); sim.car.u = 20;
    const ev = run(sim, 1); expect(types(ev)).toContain('crash'); expect(ev).toContainEqual({ type: 'salary', money: 5000 });
    expect(money(sim)).toBe(before + 5000); expect(sim.career.state.cleanKm).toBeLessThan(0.1); expect(sim.career.car.damage).toBeGreaterThan(0);
  });
});

describe('the reward for clean driving', () => {
  it('does not count a kilometre while a patrol waits for the player to stop', () => {
    const { sim, career } = game({ cleanKm: 0.995 }); career.signalStop(stop);
    expect(types(roll(sim))).toEqual([]); expect(sim.career.state.cleanKm).toBe(0.995);
  });
  it('is explained the first time only', () => {
    expect(roll(game({ cleanKm: 0.995 }).sim)).toEqual([{ type: 'cleanKm', money: 1000, xp: 20, first: true }]);
    expect(roll(game({ cleanKm: 0.995, xp: 40 }).sim)).toEqual([{ type: 'cleanKm', money: 1000, xp: 20, first: false }]);
  });
});

describe('levels', () => {
  it('show how far the next one is', () => {
    expect(game({ xp: 140 }).sim.career.levelProgress).toEqual({ xp: 140, from: 100, next: 300 });
    expect(game({ xp: 19_500 }).sim.career.levelProgress).toEqual({ xp: 19_500, from: 19_000, next: null });
  });
  it('tell which car a new one opens', () => {
    expect(roll(game({ xp: 290, cleanKm: 0.995 }).sim)).toContainEqual({ type: 'levelUp', level: 3, opens: opened(3) });
    expect(roll(game({ xp: 90, cleanKm: 0.995 }).sim)).toContainEqual({ type: 'levelUp', level: 2, opens: opened(2) });
  });
  it('are announced one by one when a big reward passes several', () => {
    expect(game().career.earn({ money: 0, xp: 300 })).toEqual([{ type: 'levelUp', level: 2, opens: opened(2) }, { type: 'levelUp', level: 3, opens: opened(3) }]);
  });
});
