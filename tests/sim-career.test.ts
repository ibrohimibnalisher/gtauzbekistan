import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career, type CareerState } from '../src/career/career';
import type { Checkpoint } from '../src/career/checkpoints';
import type { Controls } from '../src/car/physics';
import type { Place } from '../src/places';
import { Sim, type SimEvent, type SimOptions } from '../src/sim';
import { CityMap } from '../src/world/data';
import { signalColor } from '../src/world/signals';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const start = (o: SimOptions = {}) => { const sim = new Sim(map, rng(7), o); sim.command({ do: 'traffic', count: 0 }); return sim; };
const run = (sim: Sim, s: number, c: Partial<Controls> = {}, dt = 1 / 30) => { const ev: SimEvent[] = []; for (let i = 0; i < s / dt; i++) { sim.step(dt, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
const saved = (change: Partial<CareerState>) => new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState);
/** A camera 25 m in front of the place where every game starts. */
const camera = (): Checkpoint => { const c = start().car; return { id: 'cam', kind: 'camera', x: c.x + Math.cos(c.yaw) * 25, z: c.z + Math.sin(c.yaw) * 25, heading: c.yaw, halfWidth: 6, post: { x: c.x, z: c.z }, limit: 30, street: ['A', 'B', 'C'], signal: { group: 0, phase: 0 } }; };
/** Passes the camera at about this speed, at a moment when its light shows the colour. */
function pass(kmh: number, color: string) {
  const c = camera(), sim = start({ career: new Career([c]) });
  while ([21, 27].some((d) => signalColor(0, 0, sim.time + d / (kmh / 3.6)) !== color)) sim.time += 0.5;
  const ev: SimEvent[] = []; for (let i = 0; i < 900 && !(Math.hypot(sim.car.x - c.x, sim.car.z - c.z) < 3 && i > 5); i++) { sim.car.u = kmh / 3.6; ev.push(...run(sim, 1 / 30)); }
  for (let i = 0; i < 40; i++) { sim.car.u = kmh / 3.6; ev.push(...run(sim, 1 / 30)); }
  return { sim, ev };
}

describe('career inside the game core', () => {
  it('starts in the one car the player owns', () => { const sim = start(); expect(sim.career.state.current).toBe('mitti'); expect(sim.car.spec.id).toBe('mitti'); });
  it('continues a saved career in its own car', () => {
    const career = saved({ money: 777 }); career.earn({ money: 1e6, xp: 1e5 }); career.buyCar('malibor');
    expect(start({ career }).car.spec.id).toBe('malibor');
  });
  it('drives an owned car on request and refuses one the player does not own', () => {
    const career = saved({}); career.earn({ money: 1e6, xp: 1e5 }); career.buyCar('malibor');
    const sim = start({ career }), { x, z } = sim.car;
    sim.command({ do: 'take', id: 'mitti' }); expect(sim.car.spec.id).toBe('mitti'); expect([sim.car.x, sim.car.z]).toEqual([x, z]); expect(sim.drain()).toEqual([]);
    sim.command({ do: 'take', id: 'naqsh' }); expect(sim.car.spec.id).toBe('mitti'); expect(sim.drain()).toEqual([{ type: 'refused', command: 'take', reason: 'notOwned' }]);
  });
  it('starts where the player left off, or at the usual place when that is nowhere', () => {
    const there = start({ at: { x: -722, z: -427 } }).car; expect(Math.hypot(there.x + 722, there.z + 427)).toBeLessThan(250);
    const usual = start().car, lost = start({ at: { x: 9e9, z: NaN } }).car; expect([lost.x, lost.z]).toEqual([usual.x, usual.z]);
  });
  it('fines a car that speeds past a camera, and leaves a careful one alone', () => {
    const fast = pass(60, 'green'), fines = fast.ev.filter((e) => e.type === 'fined');
    expect(fines).toHaveLength(1); expect(fines[0]).toMatchObject({ checkpoint: 'cam', fine: { offence: 'speeding', limit: 30 } }); expect(fast.sim.career.state.penaltyPoints).toBeGreaterThan(0);
    expect(pass(25, 'green').ev.filter((e) => e.type === 'fined')).toEqual([]);
  });
  it('fines a car that runs the red light the player sees', () => { expect(pass(25, 'red').ev.filter((e) => e.type === 'fined')).toMatchObject([{ fine: { offence: 'redLight' } }]); });
  it('leaves a car alone that brakes for the red light and stops with its nose over the line', () => {
    const c = camera(), sim = start({ career: new Career([c]) }), ev: SimEvent[] = [], ahead = () => (c.x - sim.car.x) * Math.cos(c.heading) + (c.z - sim.car.z) * Math.sin(c.heading);
    while (signalColor(0, 0, sim.time + 6) !== 'red' || signalColor(0, 0, sim.time + 20) !== 'red') sim.time += 0.5;
    while (ahead() > 3) { sim.car.u = 4; ev.push(...run(sim, 1 / 30)); }
    ev.push(...run(sim, 2, { handbrake: true }));
    expect(ahead()).toBeLessThan(sim.car.spec.length / 2); while (signalColor(0, 0, sim.time) !== 'green') ev.push(...run(sim, 0.2, { handbrake: true }));
    for (let i = 0; i < 40; i++) { sim.car.u = 5; ev.push(...run(sim, 1 / 30)); }
    expect(ahead()).toBeLessThan(-2); expect(ev.filter((e) => e.type === 'fined')).toEqual([]);
  });
  it('burns fuel with distance and marks a car that hits a wall', () => {
    const sim = start(), full = sim.career.car.fuel; run(sim, 8, { throttle: 1 }); // the street bends, the car does not
    expect(sim.career.car.fuel).toBeLessThan(full); expect(sim.career.car.damage).toBeGreaterThan(0);
  });
  it('pulls away slower in a wrecked car', () => {
    const go = (damage: number) => { const sim = start({ career: saved({ cars: { mitti: { color: 0xf2efe6, fuel: 30, fuelKind: 'petrol', damage, marks: { front: damage, rear: 0, left: 0, right: 0 } } } }) }); run(sim, 4, { throttle: 1 }); return sim.car.kmh; };
    expect(go(1)).toBeLessThan(go(0) * 0.8);
  });
  it('lets a game day pass in ten minutes of play and keeps counting from the saved day', () => {
    const sim = start({ career: saved({ day: 4.5, salaryKm: 3 }) }), money = sim.career.state.money, ev = run(sim, 301, {}, 0.1);
    expect(sim.career.state.day).toBeCloseTo(5, 1); expect(ev).toContainEqual({ type: 'salary', money: 5000 }); expect(sim.career.state.money).toBe(money + 5000);
  });
});

describe('roadside places', () => {
  const here = (): Place => { const c = start().car; return { id: 's1', kind: 'station', x: c.x + Math.cos(c.yaw) * 15, z: c.z + Math.sin(c.yaw) * 15 }; };
  it('notices a car only once it stops nearby, and when it leaves', () => {
    const place = here(), sim = start({ places: [place] }); expect(sim.near).toBeNull();
    const ev: SimEvent[] = []; while (Math.hypot(sim.car.x - place.x, sim.car.z - place.z) > 4) ev.push(...run(sim, 0.1, { throttle: 0.4 })); expect(ev.filter((e) => e.type === 'placeEntered')).toEqual([]);
    expect(run(sim, 5, { handbrake: true })).toContainEqual({ type: 'placeEntered', place }); expect(sim.near).toBe(place);
    expect(run(sim, 5, { throttle: 0.6 })).toContainEqual({ type: 'placeLeft', place }); expect(sim.near).toBeNull();
  });
});
