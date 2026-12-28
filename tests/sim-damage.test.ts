import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { Career, type CareerState } from '../src/career/career';
import { CLEAN_KM, type CarId } from '../src/career/rules';
import type { Place } from '../src/places';
import { Sim, type SimEvent, type SimOptions } from '../src/sim';
import { CARS } from '../src/car/specs';
import { along, CityMap, laneOffset } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const start = (o: SimOptions = {}) => { const sim = new Sim(map, rng(7), { places: [], ...o }); sim.command({ do: 'traffic', count: 0 }); return sim; };
const run = (sim: Sim, s: number, c: Partial<Controls> = {}, dt = 1 / 30) => { const ev: SimEvent[] = []; for (let i = 0; i < s / dt; i++) { sim.step(dt, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
const owner = ({ damage = 0, id = 'tikan' as CarId, fuel = 30, ...rest }: Partial<CareerState> & { damage?: number; id?: CarId; fuel?: number } = {}) => new Career([], { ...structuredClone(new Career([]).state), current: id, cars: { [id]: { color: 0xf2efe6, fuel, fuelKind: 'petrol', damage, marks: { front: damage, rear: 0, left: 0, right: 0 } } }, ...rest } as CareerState);
const spot = (kind: Place['kind'], d = 6): Place => { const c = start().car; return { id: 'p', kind, x: c.x + Math.cos(c.yaw) * d, z: c.z + Math.sin(c.yaw) * d }; };
const types = (ev: SimEvent[]) => ev.map((e) => e.type);

/** The edge of the map is one long straight wall, 1385 m to the east. The car meets it at this speed and angle. */
function wall(kmh: number, angle: number, { dt = 1 / 60, seconds = 3, c = {}, back = false }: { dt?: number; seconds?: number; c?: Partial<Controls>; back?: boolean } = {}) {
  const sim = start(), v = kmh / 3.6, { length } = sim.car.spec, nose = (length / 2) * Math.sin(angle) + 1;
  sim.car.place(1385 - nose - 0.3, -300, Math.PI / 2 - angle + (back ? Math.PI : 0)); sim.car.u = back ? -v : v;
  return { sim, ev: run(sim, seconds, c, dt), ...sim.career.car, cost: sim.career.repairCost() };
}

describe('damage from a wall', () => {
  it('grows with the speed of the hit, and faster than the speed', () => {
    const [slow, town, fast] = [20, 40, 80].map((v) => wall(v, Math.PI / 2).damage);
    expect(slow).toBeGreaterThan(0); expect(town).toBeGreaterThan(slow * 2); expect(fast).toBeGreaterThan(town * 2); expect(fast).toBeLessThanOrEqual(1);
  });
  it('is nothing for a touch while parking', () => { expect(wall(5, Math.PI / 2).damage).toBe(0); });
  it('stays on the side that was hit', () => {
    const front = wall(50, Math.PI / 2).marks; expect(front.front).toBeGreaterThan(0); expect(front.rear).toBe(0);
    const rear = wall(30, Math.PI / 2, { back: true }).marks; expect(rear.rear).toBeGreaterThan(0); expect(rear.front).toBe(0);
    const left = wall(50, 0.35, { seconds: 1 }).marks; expect(left.left).toBeGreaterThan(0); expect(left.right).toBe(0);
  });
  it('is the same at any frame rate', () => {
    for (const [v, a] of [[50, Math.PI / 2], [54, 0.05]] as const) { const d = [1 / 144, 1 / 60, 1 / 30].map((dt) => wall(v, a, { dt }).damage); expect(Math.max(...d) - Math.min(...d)).toBeLessThan(0.01); }
  });
  it('costs less for a long scrape at town speed than one clean kilometre pays', () => {
    const s = wall(54, 0.05, { seconds: 8, c: { throttle: 0.5, steer: -0.3 } });
    expect(s.sim.car.z).toBeGreaterThan(-250); expect(s.cost).toBeGreaterThan(0); expect(s.cost).toBeLessThan(CLEAN_KM.money);
  });
});

const avenue = map.arcs[5274];
/** One car of the traffic slides into the player, or the player into it, at these speeds in km/h along the avenue. */
function meet(mine: number, theirs: number, bus = false) {
  const sim = start(), t = sim.traffic; sim.command({ do: 'traffic', count: 1 }); while (!t.cars.length) run(sim, 0.1);
  const [c] = t.cars, p = along(avenue, 100, laneOffset(avenue, 0)); if (bus) Object.assign(c, { kind: CARS.findIndex((c) => c.id === 'townbus'), len: 11.4, wid: 2.5, mass: 9000 });
  t.seat(c, avenue, theirs ? 90 : 115); sim.car.place(p.x, p.z, p.h); sim.car.u = mine / 3.6;
  // A shoved car no longer brakes for anybody. Its locked wheels take 5 m/s² off it on the six metres to the player.
  const slide = Math.sqrt((theirs / 3.6) ** 2 + 2 * 5 * 6);
  if (theirs) Object.assign(c, { stun: 9, vx: Math.cos(p.h) * slide, vz: Math.sin(p.h) * slide });
  const ev = run(sim, 4); expect(types(ev)).toContain('crash');
  return { ...sim.career.car, cost: sim.career.repairCost() };
}
describe('damage from traffic', () => {
  it('is less than a wall does at the same speed, because the other car gives way', () => {
    const car = meet(50, 0); expect(car.marks.front).toBeGreaterThan(0); expect(car.damage).toBeLessThan(wall(50, Math.PI / 2).damage / 2);
  });
  it('is worse from a bus than from a car', () => { expect(meet(50, 0, true).damage).toBeGreaterThan(meet(50, 0).damage * 1.5); });
  it('lands behind when someone runs into a standing player, and does not cost a fortune', () => {
    const hit = meet(0, 50); expect(hit.marks.rear).toBeGreaterThan(0); expect(hit.marks.front).toBe(0); expect(hit.cost).toBeLessThan(2 * CLEAN_KM.money);
  });
  it('is nothing for a player who waits in the traffic', () => {
    const sim = start(); sim.command({ do: 'traffic', count: 60 }); const p = along(avenue, 300, laneOffset(avenue, 1)); sim.car.place(p.x, p.z, p.h); run(sim, 120, { handbrake: true });
    expect(sim.career.car.damage).toBe(0);
  }, 30_000);
});

describe('a damaged car', () => {
  /** Seconds to 60 km/h and metres to stop from there, on the open avenue. The driver keeps to the lane by looking 12 m ahead. */
  const feel = (damage: number, id: CarId = 'tikan') => {
    const at = () => { const sim = start({ career: owner({ damage, id }) }), p = along(avenue, 60, laneOffset(avenue, 1)); sim.car.place(p.x, p.z, p.h); return sim; };
    const go = at(), c = go.car; let pull = 0;
    while (c.kmh < 60 && pull < 60) { const to = along(avenue, map.nearest(c.x, c.z, 60, (e) => e === avenue.edge)!.s + 12, laneOffset(avenue, 1)), a = Math.atan2(to.z - c.z, to.x - c.x) - c.yaw; run(go, 1 / 30, { throttle: 1, steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 3)) }); pull += 1 / 30; }
    const stop = at(), from = stop.car.x, fz = stop.car.z; stop.car.u = 60 / 3.6; run(stop, 5, { brake: 1 }, 1 / 120);
    return { pull, stop: Math.hypot(stop.car.x - from, stop.car.z - fz) };
  };
  it('pulls away slower and stops later, the more so the worse it is', () => {
    const whole = feel(0), dented = feel(0.3), wreck = feel(1);
    expect(dented.pull).toBeGreaterThan(whole.pull * 1.08); expect(wreck.pull).toBeGreaterThan(dented.pull * 1.2);
    expect(wreck.stop).toBeGreaterThan(whole.stop * 1.1); expect(dented.stop).toBeGreaterThan(whole.stop); expect(dented.stop).toBeLessThan(wreck.stop);
  });
  it('warns once when it gets badly damaged', () => {
    const sim = start({ career: owner({ damage: 0.55 }) }); sim.car.place(1385 - 4, -300, 0); sim.car.u = 14; expect(types(run(sim, 2)).filter((e) => e === 'badlyDamaged')).toHaveLength(1);
    sim.car.place(1385 - 4, -300, 0); sim.car.u = 14; const again = run(sim, 2); expect(types(again)).toContain('crash'); expect(types(again)).not.toContain('badlyDamaged');
  });
  it('still drives, up to the speed of the city, when it is a wreck and the player has no money', () => {
    for (const id of ['tikan', 'naqsh', 'malibor'] as const) expect(feel(1, id).pull, id).toBeLessThan(40);
  });
});

describe('repair', () => {
  const shop = (o: Parameters<typeof owner>[0], place = spot('workshop')) => { const sim = start({ career: owner(o), places: [place] }); run(sim, 0.2); return sim; };
  it('makes a car standing at a workshop as good as new, for the price told before', () => {
    const sim = shop({ damage: 0.4 }), { money } = sim.career.state, quote = sim.career.repairCost(); expect(quote).toBeGreaterThan(0); expect(sim.career.power).toBeLessThan(1); expect(sim.career.grip).toBeLessThan(1);
    sim.command({ do: 'repair' }); expect(sim.drain()).toEqual([]);
    expect(sim.career.state.money).toBe(money - quote); expect(sim.career.car).toMatchObject({ damage: 0, marks: { front: 0, rear: 0, left: 0, right: 0 } }); expect(sim.career.power).toBe(1); expect(sim.career.grip).toBe(1);
    sim.command({ do: 'repair' }); expect(sim.drain()).toEqual([{ type: 'refused', command: 'repair', reason: 'intact' }]);
  });
  it('tells beforehand what damage takes away and whether a repair would be refused', () => {
    const c = (damage: number, money = 100) => start({ career: owner({ damage, money }) }).career;
    expect(c(0.4).lost.power).toBeCloseTo(0.2); expect(c(0.4).lost.grip).toBeCloseTo(0.08); expect(c(0).lost).toEqual({ power: 0, grip: 0 });
    expect([c(0), c(0.4), c(0.4, 0)].map((x) => x.repairRefusal)).toEqual(['intact', null, 'money']);
  });
  it('is refused away from a workshop, at another kind of place, and while the car rolls', () => {
    const refused = (sim: Sim) => { const { money } = sim.career.state; sim.command({ do: 'repair' }); expect(sim.drain()).toEqual([{ type: 'refused', command: 'repair', reason: 'place' }]); expect(sim.career.car.damage).toBe(0.4); expect(sim.career.state.money).toBe(money); };
    refused(shop({ damage: 0.4 }, spot('workshop', 20))); refused(shop({ damage: 0.4 }, spot('station')));
    const rolls = shop({ damage: 0.4 }); rolls.car.u = 1; run(rolls, 0.05); refused(rolls);
  });
  it('does as much as the money buys, and nothing for an empty wallet', () => {
    const sim = shop({ damage: 0.4, money: 1000 }), left = sim.career.damageAfter; expect(left).toBeGreaterThan(0); expect(left).toBeLessThan(0.4);
    sim.command({ do: 'repair' }); expect(sim.drain()).toEqual([]); expect(sim.career.state.money).toBe(0); expect(sim.career.car.damage).toBeCloseTo(left); expect(sim.career.car.marks.front).toBeCloseTo(left);
    sim.command({ do: 'repair' }); expect(sim.drain()).toEqual([{ type: 'refused', command: 'repair', reason: 'money' }]);
  });
});
