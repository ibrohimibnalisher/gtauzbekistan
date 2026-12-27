import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { Career, type CareerState } from '../src/career/career';
import { loadCareer, saveCareer } from '../src/career/save';
import { PLACES } from '../src/places';
import { Sim } from '../src/sim';
import { along, CityMap, laneOffset } from '../src/world/data';
import { findRoute } from '../src/world/route';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
/** A game that continues a career in which these things are so. */
function game(change: Partial<CareerState> = {}) {
  const career = new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState), sim = new Sim(map, rng(7), { career });
  sim.command({ do: 'traffic', count: 0 }); sim.drain(); return { sim, career };
}

describe('what a car still asks for', () => {
  it('is told in levels and in money, both at once', () => {
    const { sim } = game(); // 20 000 at level 1
    expect(sim.career.lacks('naqsh')).toEqual({ level: 2, money: 70_000 });
    expect(sim.career.lacks('malibor')).toEqual({ level: 7, money: 300_000 });
  });
  it('is nothing once there is enough of both', () => {
    expect(game({ xp: 300, money: 89_999 }).sim.career.lacks('naqsh')).toEqual({ level: 0, money: 1 });
    expect(game({ xp: 300, money: 90_000 }).sim.career.lacks('naqsh')).toEqual({ level: 0, money: 0 });
  });
});

describe('buying a car', () => {
  it('takes the price and puts the player into it where the old one stood', () => {
    const { sim } = game({ xp: 300, money: 95_000 }), { x, z } = sim.car;
    sim.command({ do: 'buy', id: 'naqsh' });
    expect(sim.drain()).toEqual([]); expect(sim.career.state.money).toBe(5000);
    expect(sim.car.spec.id).toBe('naqsh'); expect(sim.car).toMatchObject({ x, z, u: 0 });
    const from = sim.car.odometer; for (let i = 0; i < 60; i++) sim.step(1 / 30, { ...none, throttle: 1 }); expect(sim.car.odometer - from).toBeGreaterThan(2);
  });
  it('is refused with the reason, and changes nothing', () => {
    const poor = game({ xp: 300 }).sim; poor.command({ do: 'buy', id: 'naqsh' }); expect(poor.drain()).toEqual([{ type: 'refused', command: 'buy', reason: 'money' }]);
    const green = game({ money: 1e6 }).sim; green.command({ do: 'buy', id: 'naqsh' }); expect(green.drain()).toEqual([{ type: 'refused', command: 'buy', reason: 'level' }]);
    for (const sim of [poor, green]) { expect(sim.car.spec.id).toBe('tikan'); expect(sim.career.owns('naqsh')).toBe(false); }
    expect(green.career.state.money).toBe(1e6);
  });
  it('lasts: the car is there after the game was closed, and so is the old one', () => {
    const { sim, career } = game({ xp: 300, money: 95_000 }), box = new Map<string, string>(), storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
    sim.command({ do: 'buy', id: 'naqsh' }); saveCareer(storage, career);
    const again = new Sim(map, rng(7), { career: loadCareer(storage, []).career });
    expect(again.car.spec.id).toBe('naqsh'); again.command({ do: 'take', id: 'tikan' }); expect(again.car.spec.id).toBe('tikan'); expect(again.career.owns('naqsh')).toBe(true);
  });
});

describe('the fuel use on show', () => {
  it.each(['tikan', 'naqsh', 'malibor'] as const)('is what %s really takes in usual driving', (id) => {
    const { sim, career } = game({ xp: 1e5, money: 1e6 }); if (id !== 'tikan') sim.command({ do: 'buy', id });
    // A long, straight avenue without lights.
    const arc = map.arcs[5274], p = along(arc, 40, laneOffset(arc, 0)); sim.car.place(p.x, p.z, p.h);
    const { odometer } = sim.car, { fuel } = career.car; for (let i = 0; i < 300; i++) sim.step(1 / 30, { ...none, throttle: 0.5 });
    const km = (sim.car.odometer - odometer) / 1000; expect(km).toBeGreaterThan(0.05);
    expect((fuel - career.car.fuel) / km / sim.career.fuelPerKm(id)).toBeCloseTo(1, 1);
  });
});

describe('showrooms in the city', () => {
  it('can be found from anywhere', () => {
    const { sim } = game(), shops = PLACES.filter((p) => p.kind === 'showroom'); expect(shops.length).toBeGreaterThan(0);
    sim.command({ do: 'routeTo', kind: 'showroom' });
    expect(sim.route!.len).toBe(Math.min(...shops.map((p) => findRoute(map, sim.car.x, sim.car.z, sim.car.yaw, p.x, p.z)!.len)));
  });
});
