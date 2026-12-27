import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { carById } from '../src/car/specs';
import { Career, type CareerState } from '../src/career/career';
import { loadCareer, saveCareer } from '../src/career/save';
import { Sim } from '../src/sim';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
/** A game that continues a career in which these things are so. */
function game(change: Partial<CareerState> = {}) {
  const career = new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState), sim = new Sim(map, rng(7), { career });
  sim.command({ do: 'traffic', count: 0 }); sim.drain(); return { sim, career };
}
const [, YELLOW, GREEN] = carById('tikan').colors, WINE = 0x6b1f24;

describe('painting a car', () => {
  it('takes the price and leaves the car in that colour', () => {
    const { sim } = game({ money: 1400 }); sim.command({ do: 'paint', id: 'tikan', color: YELLOW });
    expect(sim.drain()).toEqual([]); expect(sim.career.state.cars.tikan!.color).toBe(YELLOW);
    expect(sim.career.state.money).toBe(50); // 3% of 45 000
  });
  it('costs more for a dearer car, and the price is known beforehand', () => {
    const { career } = game().sim; expect(career.paintCost('tikan')).toBe(1350); expect(career.paintCost('naqsh')).toBe(2700); expect(career.paintCost('malibor')).toBe(9600);
  });
  it('is refused with the reason, and changes nothing', () => {
    const refused = (sim: Sim, id: 'tikan' | 'naqsh', color: number) => { const before = structuredClone(sim.career.state); sim.command({ do: 'paint', id, color }); expect(sim.career.state).toEqual(before); return sim.drain(); };
    const no = (reason: string) => [{ type: 'refused', command: 'paint', reason }];
    expect(refused(game({ money: 1349 }).sim, 'tikan', YELLOW)).toEqual(no('money'));
    expect(refused(game().sim, 'tikan', 0x123456)).toEqual(no('unknown'));
    expect(refused(game().sim, 'tikan', carById('tikan').colors[0])).toEqual(no('sameColor'));
    expect(refused(game().sim, 'naqsh', WINE)).toEqual(no('notOwned'));
  });
  it('is kept for each car by itself, also after the game was closed', () => {
    const { sim, career } = game({ xp: 300, money: 100_000 }), box = new Map<string, string>(), storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    sim.command({ do: 'paint', id: 'tikan', color: GREEN }); sim.command({ do: 'buy', id: 'naqsh' });
    expect(career.car.color).toBe(carById('naqsh').colors[0]);
    sim.command({ do: 'paint', id: 'naqsh', color: WINE }); saveCareer(storage, career);
    const { cars } = loadCareer(storage, []).career.state; expect(cars.tikan!.color).toBe(GREEN); expect(cars.naqsh!.color).toBe(WINE);
  });
  it('mends nothing', () => {
    const { sim, career } = game(); career.car.marks.front = 0.3; sim.command({ do: 'paint', id: 'tikan', color: YELLOW }); expect(career.car.marks.front).toBe(0.3);
  });
});
