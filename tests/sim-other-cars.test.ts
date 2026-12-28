import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { CARS } from '../src/car/specs';
import { Sim, type SimEvent } from '../src/sim';
import { made, PATROL_CAR, type TrafficCar } from '../src/traffic';
import type { Steps } from '../src/walk/walker';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const raw = JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')), still: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false }, kind = (id: string) => CARS.findIndex((c) => c.id === id);
const start = (more = {}) => { const sim = new Sim(new CityMap({ ...raw, ...more }), rng(7), { places: [] }); sim.command({ do: 'traffic', count: 0 }); sim.drain(); return sim; };
const go = (sim: Sim, s: number, to: Partial<Steps> = {}, drive: Partial<Controls> = {}) => { const ev: SimEvent[] = []; for (let i = 0; i < s * 30; i++) { sim.step(1 / 30, { ...still, ...drive }, { x: 0, z: 0, run: false, ...to }); ev.push(...sim.drain()); } return ev; };
/** The player on foot, and a car of the traffic `ahead` metres in front of the one they came in. */
const met = (id = 'malibor', change: Partial<TrafficCar> = {}, ahead = 9) => {
  const sim = start(), c = sim.car, street = sim.map.nearest(c.x, c.z, 20)!, arc = sim.map.arcsOf[street.edge.id].reduce((a, b) => (a.dir === b.dir ? a : b)), car = made(kind(id), 0x1b1e21);
  sim.traffic.enabled = true; sim.traffic.target = 0; sim.traffic.seat(car, arc, street.s); Object.assign(car, { x: c.x + Math.cos(c.yaw) * ahead, z: c.z + Math.sin(c.yaw) * ahead, yaw: c.yaw, y: c.y }, change); sim.command({ do: 'door' }); sim.traffic.cars.push(car); return { sim, car };
};
const stand = (sim: Sim, car: TrafficCar, on: number, off: number) => { const w = sim.walker!; w.x = car.x + Math.cos(car.yaw) * on - Math.sin(car.yaw) * off; w.z = car.z + Math.sin(car.yaw) * on + Math.cos(car.yaw) * off; };
const got = (ev: SimEvent[]) => ev.find((e) => e.type === 'tookCar');

describe('getting into other cars', () => {
  it('takes a car of the traffic from either side: its driver gets out and runs off, the own car stays', () => {
    for (const [on, off] of [[0, 1.6], [0, -1.6], [2.9, 0], [-2.9, 0.4]]) {
      const { sim, car } = met(), old = sim.car, at = { x: old.x, z: old.z }; stand(sim, car, on, off); expect(sim.chance).toMatchObject({ do: 'takeCar' }); const { x, z } = car; sim.command({ do: 'door' }); expect(sim.chance).toBeNull();
      expect(got(go(sim, 7)), `${on} ${off}`).toMatchObject({ car: 'malibor', own: false }); expect(sim.walker).toBeNull(); expect(sim.car.spec.id).toBe('malibor'); expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(0.8); expect(sim.traffic.cars).not.toContain(car);
      const own = sim.traffic.own!; expect(CARS[own.kind].id).toBe('tikan'); expect(Math.hypot(own.x - at.x, own.z - at.z)).toBeLessThan(0.1); expect(sim.career.state.current).toBe('tikan'); expect(sim.career.owns('malibor')).toBe(false); expect(sim.career.car.color).toBe(0x1b1e21);
      const [runner] = sim.traffic.strays; expect(runner).toBeDefined(); expect(Math.hypot(runner.x - sim.car.x, runner.z - sim.car.z)).toBeGreaterThan(1.5);
    }
  });
  it('drives it, burning its fuel and not that of the own car', () => {
    const { sim, car } = met(); stand(sim, car, 0, -1.6); sim.command({ do: 'door' }); go(sim, 4); const own = sim.career.state.cars.tikan!.fuel, { fuel } = sim.career.car, { x, z } = sim.car; go(sim, 5, {}, { throttle: 1 });
    expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeGreaterThan(15); expect(sim.career.car.fuel).toBeLessThan(fuel); expect(sim.career.state.cars.tikan!.fuel).toBe(own);
  });
  it('gets back into the own car, and the other one stays as it was left', () => {
    const { sim, car } = met(); stand(sim, car, 0, -1.6); sim.command({ do: 'door' }); go(sim, 4); (sim.career.car.marks as { front: number }).front = 0.3; sim.command({ do: 'door' }); expect(sim.walker).not.toBeNull(); const own = sim.traffic.own!; stand(sim, own, 0, -1.4); expect(sim.chance).toMatchObject({ do: 'takeCar', car: { own: true } });
    sim.command({ do: 'door' }); expect(got(go(sim, 3))).toMatchObject({ car: 'tikan', own: true }); expect(sim.career.borrowed).toBe(false); expect(sim.traffic.own).toBeNull(); const left = sim.traffic.cars.find((c) => c.empty)!; expect(CARS[left.kind].id).toBe('malibor'); expect(left.marks.front).toBe(0.3);
    sim.command({ do: 'door' }); stand(sim, left, 0, -1.6); sim.command({ do: 'door' }); go(sim, 3); expect(sim.career.car.marks.front).toBe(0.3); expect(sim.career.car.damage).toBeCloseTo(0.3);
  });
  it('takes buses too, but no patrol and nothing that drives by', () => {
    const { sim, car } = met('paz', {}, 13); stand(sim, car, -1, 1.9); sim.command({ do: 'door' }); expect(got(go(sim, 12))).toMatchObject({ car: 'paz' });
    const law = met('naqsh', { patrol: true, kind: PATROL_CAR }); stand(law.sim, law.car, 0, -1.5); expect(law.sim.chance?.do).not.toBe('takeCar');
    const fast = met('malibor', { v: 9 }); stand(fast.sim, fast.car, 0, -1.6); expect(fast.sim.chance?.do).not.toBe('takeCar');
  });
  it('has the driver wait for somebody at the door, though not for ever', () => {
    const { sim, car } = met(); const { x, z } = car, away = () => Math.hypot(car.x - x, car.z - z); stand(sim, car, 0, 1.6); go(sim, 4); expect(away()).toBeLessThan(0.5); go(sim, 12); expect(away()).toBeGreaterThan(5);
  });
  it('puts the player back into the own car for a race and from the menu', () => {
    for (const how of ['race', 'menu']) { const { sim, car } = met(); stand(sim, car, 0, -1.6); sim.command({ do: 'door' }); go(sim, 4); if (how === 'menu') sim.command({ do: 'ownCar' }); else { sim.command({ do: 'take', id: 'tikan' }); } expect(sim.career.borrowed).toBe(false); expect(sim.car.spec.id).toBe('tikan'); expect(sim.traffic.own).toBeNull(); }
  });
  it('keeps the own car when the traffic is thinned out or the player jumps across the map', () => {
    const { sim, car } = met(); stand(sim, car, 0, -1.6); sim.command({ do: 'door' }); go(sim, 4); sim.command({ do: 'traffic', count: 0 }); sim.command({ do: 'place', x: 300, z: 300 }); go(sim, 2); expect(sim.traffic.own).not.toBeNull(); expect(sim.car.spec.id).toBe('malibor');
  });
  it('finds cars in the marked bays, the same ones each time, and drives off in one', () => {
    const probe = start(), c = probe.car, n = probe.map.nearest(c.x, c.z, 20)!; void n; const bays = [[Math.round(c.x * 10) - 400, Math.round(c.z * 10) + 60, 0, 33, 1]], place = () => { const sim = start({ bays }); go(sim, 1); return sim; };
    const sim = place(), { cars } = sim.traffic.parked; expect(cars.length).toBeGreaterThan(3); expect(place().traffic.parked.cars.map((p) => [p.kind, p.x])).toEqual(cars.map((p) => [p.kind, p.x]));
    sim.command({ do: 'door' }); const car = cars[0], id = CARS[car.kind].id, many = cars.length; stand(sim, car, car.len / 2 + 0.5, 0); expect(sim.chance).toMatchObject({ do: 'takeCar' }); sim.command({ do: 'door' }); expect(got(go(sim, 8))).toMatchObject({ car: id }); expect(sim.traffic.strays).toHaveLength(0); go(sim, 1); expect(cars.length).toBe(many - 1);
  });
});
