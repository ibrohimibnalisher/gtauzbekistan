import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career, type CareerState, type Fine } from '../src/career/career';
import { Sim } from '../src/sim';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const fine = (id: number, day: number, amount = 3000): Fine => ({ id, offence: 'speeding', kmh: 90, limit: 60, street: ['A', 'B', 'C'], day, amount, penaltyPoints: 2 });
/** A parked player on day 40 with this record. */
const start = (change: Partial<CareerState>) => {
  const sim = new Sim(map, rng(7), { career: new Career([], { ...structuredClone(new Career([]).state), day: 40, money: 10_000, ...change } as CareerState) });
  sim.command({ do: 'traffic', count: 0 }); return sim;
};
const park = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.step(0.1, { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false }); return sim.drain(); };

describe('paying fines', () => {
  it('takes the discounted price of one fine and leaves the others open', () => {
    const sim = start({ fines: [fine(1, 38), fine(2, 20)] }); sim.command({ do: 'payFine', id: 1 });
    expect(sim.career.state.money).toBe(8500); expect(sim.career.state.fines.map((f) => f.id)).toEqual([2]); expect(sim.drain()).toEqual([]);
  });
  it('pays everything at once, each fine at its own discount', () => {
    const sim = start({ fines: [fine(1, 38), fine(2, 20), fine(3, 1)] }); expect(sim.career.finesDue).toBe(1500 + 2100 + 3000);
    sim.command({ do: 'payFines' }); expect(sim.career.state.money).toBe(3400); expect(sim.career.state.fines).toEqual([]); expect(sim.career.finesDue).toBe(0);
  });
  it('refuses, and takes nothing, when the money does not cover it', () => {
    const sim = start({ money: 2000, fines: [fine(1, 38), fine(2, 38)] }); sim.command({ do: 'payFines' });
    expect(sim.drain()).toEqual([{ type: 'refused', command: 'payFines', reason: 'money' }]); expect(sim.career.state.money).toBe(2000); expect(sim.career.state.fines).toHaveLength(2);
  });
  it('tells which discount holds now and for how many game days more', () => {
    const { career } = start({ fines: [fine(1, 38), fine(2, 20), fine(3, 1)] });
    expect(career.fineDiscount(1)).toEqual({ share: 0.5, daysLeft: 13 });
    expect(career.fineDiscount(2)?.share).toBeCloseTo(0.3); expect(career.fineDiscount(2)?.daysLeft).toBe(10);
    expect(career.fineDiscount(3)).toBeNull();
  });
});

describe('getting the licence back', () => {
  const taken = { licence: false, penaltyPoints: 12 };
  it('starts the wait only when the last fine is paid', () => {
    const sim = start({ ...taken, fines: [fine(1, 38), fine(2, 38)] }); expect(sim.career.licenceBackIn).toBeNull();
    sim.command({ do: 'payFine', id: 1 }); expect(sim.career.licenceBackIn).toBeNull();
    sim.command({ do: 'payFine', id: 2 }); expect(sim.career.licenceBackIn).toBe(1);
  });
  it('returns it with a clean record after one game day, ten minutes of play', () => {
    const sim = start({ ...taken, fines: [fine(1, 38)] }); sim.command({ do: 'payFines' });
    expect(park(sim, 300)).toEqual([]); expect(sim.career.licenceBackIn).toBeCloseTo(0.5, 2); expect(sim.career.state.licence).toBe(false);
    expect(park(sim, 301)).toContainEqual({ type: 'licenceReturned' }); expect(sim.career.state).toMatchObject({ licence: true, penaltyPoints: 0 }); expect(sim.career.licenceBackIn).toBeNull();
  });
  it('lets the player drive without it but pays no salary', () => {
    const sim = start({ ...taken, salaryKm: 5, fines: [fine(1, 38)] }), { x, z } = sim.car;
    for (let i = 0; i < 20; i++) sim.step(0.1, { throttle: 1, brake: 0, steer: 0, handbrake: false, nitro: false });
    expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeGreaterThan(2);
    expect(park(sim, 601).filter((e) => e.type === 'salary')).toEqual([]); expect(sim.career.state.money).toBe(10_000);
  });
});
