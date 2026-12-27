import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { Career, type CareerState } from '../src/career/career';
import type { CarId, FuelKind } from '../src/career/rules';
import type { Place } from '../src/places';
import { Sim, type SimEvent, type SimOptions } from '../src/sim';
import { along, CityMap, laneOffset } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const start = (o: SimOptions = {}) => { const sim = new Sim(map, rng(7), o); sim.command({ do: 'traffic', count: 0 }); return sim; };
const run = (sim: Sim, s: number, c: Partial<Controls> = {}, dt = 1 / 30) => { const ev: SimEvent[] = []; for (let i = 0; i < s / dt; i++) { sim.step(dt, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
const owner = ({ fuel = 5, fuelKind = 'petrol' as FuelKind, damage = 0, id = 'tikan' as CarId, ...rest }: Partial<CareerState> & { fuel?: number; fuelKind?: FuelKind; damage?: number; id?: CarId } = {}) => new Career([], { ...structuredClone(new Career([]).state), current: id, cars: { [id]: { color: 0xf2efe6, fuel, fuelKind, damage, marks: { front: damage, rear: 0, left: 0, right: 0 } } }, ...rest } as CareerState);
/** A station a few metres in front of the place where every game starts. */
const ahead = (d = 6): Place => { const c = start({ places: [] }).car; return { id: 's1', kind: 'station', x: c.x + Math.cos(c.yaw) * d, z: c.z + Math.sin(c.yaw) * d }; };

describe('refuelling', () => {
  it('fills the tank of a car standing at a station', () => {
    const sim = start({ career: owner(), places: [ahead()] }); run(sim, 0.2);
    const money = sim.career.state.money, quote = sim.career.refuelCost('petrol');
    sim.command({ do: 'refuel', kind: 'petrol' });
    expect(sim.drain()).toEqual([]); expect(sim.career.car.fuel).toBe(30); expect(sim.career.state.money).toBe(money - quote);
  });
  it('refuses away from a station, at another kind of place, and while the car rolls', () => {
    const refused = (sim: Sim) => { sim.command({ do: 'refuel', kind: 'petrol' }); expect(sim.drain()).toEqual([{ type: 'refused', command: 'refuel', reason: 'place' }]); expect(sim.career.car.fuel).toBeLessThan(6); };
    const off = start({ career: owner(), places: [ahead(20)] }); run(off, 0.2); refused(off);
    const shop = start({ career: owner(), places: [{ ...ahead(), kind: 'workshop' }] }); run(shop, 0.2); refused(shop);
    const rolls = start({ career: owner(), places: [ahead()] }); run(rolls, 0.2); rolls.car.u = 1; run(rolls, 0.05); expect(rolls.near).not.toBeNull(); refused(rolls);
  });
  it('tells beforehand what it would refuse, for each kind of fuel', () => {
    const no = (o: Parameters<typeof owner>[0]) => { const c = start({ career: owner(o) }).career; return [c.refuelRefusal('petrol'), c.refuelRefusal('methane')]; };
    expect(no({ fuel: 5 })).toEqual([null, null]); expect(no({ fuel: 35 })).toEqual(['full', null]);
    // Five litres of petrol are worth 300; a tank of methane costs 420.
    expect(no({ fuel: 5, money: 0 })).toEqual(['money', 'money']); expect(no({ fuel: 10, money: 0 })).toEqual(['money', null]); expect(no({ fuel: 5, money: 1 })).toEqual([null, null]);
  });
  it('refuses once the car was put somewhere else, before any time passes', () => {
    const sim = start({ career: owner(), places: [ahead()] }); run(sim, 0.2); sim.command({ do: 'place', x: -722, z: -427 }); sim.drain();
    sim.command({ do: 'refuel', kind: 'petrol' }); expect(sim.career.car.fuel).toBe(5);
  });
});

/** Three lanes one way for 870 m, with nothing that fines or stops the car. */
const avenue = map.arcs[5274];
/** Drives the avenue again and again, `metres` in all, and says what happened. The car is held in its lane at this speed. */
function cruise(sim: Sim, metres: number, kmh: number, c: Partial<Controls> = {}) {
  const ev: SimEvent[] = []; let s = 60; const dt = 1 / 30;
  for (let done = 0; done < metres; done += (kmh / 3.6) * dt) { const p = along(avenue, s, laneOffset(avenue, 1)); sim.car.place(p.x, p.z, p.h); sim.car.u = kmh / 3.6; sim.step(dt, { ...none, ...c }); ev.push(...sim.drain()); if ((s += (kmh / 3.6) * dt) > 800) s = 60; }
  return ev;
}
const types = (ev: SimEvent[]) => ev.map((e) => e.type);

describe('burning fuel', () => {
  const used = (c: Partial<Controls>, id: CarId = 'tikan') => { const sim = start({ career: owner({ fuel: 30, id }), places: [] }); cruise(sim, 500, 50, c); return 30 - sim.career.car.fuel; };
  it('takes more from a driver who floors it than from a gentle one, and most of all with nitro', () => {
    expect(used({ throttle: 0.2 })).toBeGreaterThan(0); expect(used({ throttle: 1 })).toBeGreaterThan(used({ throttle: 0.2 }) * 1.5); expect(used({ throttle: 1, nitro: true })).toBeGreaterThan(used({ throttle: 1 }));
  });
  it('takes more in a thirstier car driven the same way', () => { expect(used({ throttle: 0.5 }, 'malibor')).toBeGreaterThan(used({ throttle: 0.5 }) * 1.4); });
  it('takes nothing from a car that stands', () => { const sim = start({ career: owner({ fuel: 30 }), places: [] }); run(sim, 5, { handbrake: true }); expect(sim.career.car.fuel).toBe(30); });
  it('gives each kind its own distance and its own price for a kilometre', () => {
    const at = (kind: FuelKind) => { const sim = start({ career: owner({ fuel: 0, money: 50_000 }), places: [ahead()] }); run(sim, 0.2); const cost = sim.career.refuelCost(kind); sim.command({ do: 'refuel', kind }); return { km: sim.career.range(kind), perKm: cost / sim.career.range(kind), burnt: (() => { const full = sim.career.car.fuel; cruise(sim, 500, 50, { throttle: 0.5 }); return full - sim.career.car.fuel; })() }; };
    const petrol = at('petrol'), propane = at('propane'), methane = at('methane');
    expect(petrol.km).toBeGreaterThan(propane.km); expect(propane.km).toBeGreaterThan(methane.km);
    expect(petrol.perKm).toBeGreaterThan(propane.perKm); expect(propane.perKm).toBeGreaterThan(methane.perKm);
    expect(propane.burnt).toBeGreaterThan(petrol.burnt * 1.1); expect(methane.burnt).toBeLessThan(petrol.burnt * 0.95);
  });
});

describe('running low', () => {
  it('warns once while there is still fuel to reach a station, and says once that the tank is empty', () => {
    const sim = start({ career: owner({ fuel: 7 }), places: [] }), ev: SimEvent[] = []; let left = 0;
    for (let i = 0; i < 40 && sim.career.car.fuel > 0; i++) { const now = cruise(sim, 250, 60, { throttle: 0.5 }); if (types(now).includes('lowFuel')) left = sim.career.range(); ev.push(...now); }
    ev.push(...cruise(sim, 500, 60, { throttle: 0.5 }));
    expect(types(ev).filter((e) => /uel/.test(e))).toEqual(['lowFuel', 'outOfFuel']); expect(left).toBeGreaterThan(2);
  });
  it('warns again only after the tank was filled', () => {
    const sim = start({ career: owner({ fuel: 7, money: 50_000 }), places: [ahead()] }), low = (ev: SimEvent[]) => types(ev).filter((e) => e === 'lowFuel').length;
    expect(low(cruise(sim, 4000, 60, { throttle: 1 }))).toBe(1); expect(low(cruise(sim, 500, 60, { throttle: 1 }))).toBe(0);
    sim.command({ do: 'place', x: 0, z: 120 }); run(sim, 0.2); sim.command({ do: 'refuel', kind: 'methane' }); expect(sim.career.car.fuelKind).toBe('methane');
    expect(low(cruise(sim, 14_000, 60, { throttle: 1 }))).toBe(1);
  });
});

describe('an empty tank', () => {
  /** Full throttle along the avenue, steered only by keeping the car in its lane. */
  const limp = (sim: Sim, seconds: number) => { const p = along(avenue, 60, laneOffset(avenue, 1)); sim.car.place(p.x, p.z, p.h); const ev = run(sim, seconds, { throttle: 1 }); return { ev, metres: Math.hypot(sim.car.x - p.x, sim.car.z - p.z) }; };
  it('lets even a broke player in a wrecked car get going, forwards and back, in every car', () => {
    for (const id of ['tikan', 'naqsh', 'malibor'] as const) {
      const broke = () => start({ career: owner({ fuel: 0, money: 0, damage: 1, id }), places: [] });
      const sim = broke(); expect(limp(sim, 20).metres).toBeGreaterThan(40); expect(sim.car.kmh).toBeGreaterThan(12);
      const back = broke(), p = along(avenue, 60, laneOffset(avenue, 1)); back.car.place(p.x, p.z, p.h); run(back, 6, { brake: 1 }); expect(back.car.u).toBeLessThan(-0.8);
    }
  });
  it('is a way out: the broke player finishes a clean kilometre, earns money and fills up', () => {
    const sim = start({ career: owner({ fuel: 0, money: 0, damage: 1, cleanKm: 0.3 }), places: [ahead()] }); run(sim, 0.2);
    sim.command({ do: 'refuel', kind: 'petrol' }); expect(sim.drain()).toContainEqual({ type: 'refused', command: 'refuel', reason: 'money' });
    // Only the pedal and the wheel: the driver looks 12 m ahead along the lane and stays below the limit.
    const off = laneOffset(avenue, 1), p = along(avenue, 40, off), ev: SimEvent[] = []; sim.car.place(p.x, p.z, p.h);
    for (let i = 0; i < 30 * 180 && !types(ev).includes('cleanKm'); i++) {
      const c = sim.car, to = along(avenue, map.nearest(c.x, c.z, 60, (e) => e === avenue.edge)!.s + 12, off), a = Math.atan2(to.z - c.z, to.x - c.x) - c.yaw;
      ev.push(...run(sim, 1 / 30, { throttle: c.kmh < 55 ? 1 : 0, steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 3)) }));
    }
    expect(types(ev)).toContain('cleanKm'); expect(types(ev)).not.toContain('fined'); expect(types(ev)).not.toContain('crash');
    sim.command({ do: 'place', x: 0, z: 120 }); run(sim, 0.2); sim.command({ do: 'refuel', kind: 'petrol' }); expect(sim.career.car.fuel).toBeGreaterThan(10);
  });
});
