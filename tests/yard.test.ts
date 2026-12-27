import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Career, type CareerState } from '../src/career/career';
import type { Controls } from '../src/car/physics';
import { onLane, planOf } from '../src/exam/course';
import { EXERCISE_IDS, type ExerciseId } from '../src/exam/ids';
import { YARD } from '../src/exam/rules';
import { Sim, type SimEvent } from '../src/sim';
import { CityMap } from '../src/world/data';
import { driveYard } from './exam-helpers';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8'))), none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const game = (change: Partial<CareerState> = {}, seed = 7) => { const sim = new Sim(map, rng(seed), { career: new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState), places: [] }); sim.command({ do: 'traffic', count: 10 }); sim.drain(); return sim; };
const exam = (o = {}) => ({ ...new Career([]).state.exam, theory: true, ...o });
const practice = (exercise: ExerciseId, seed = 7) => { const sim = game({}, seed); sim.command({ do: 'yardPractice', exercise }); sim.drain(); return sim; };
const run = (sim: Sim, s: number, c: Partial<Controls> = {}) => { const ev: SimEvent[] = []; for (let i = 0; i < s * 60; i++) { sim.step(1 / 60, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
const faults = (sim: Sim) => sim.modes.yard.test!.marks.map((m) => m.fault);

describe('the yard', () => {
  it('leads through fifteen exercises, each starting on the lane where the one before ends', () => {
    expect(EXERCISE_IDS).toHaveLength(15);
    for (const id of EXERCISE_IDS) { const { start, legs } = planOf(id); expect(onLane(start.x, start.z), id).toBe(true); for (const { way } of legs) for (const [x, z] of way) expect(onLane(x, z), `${id} ${x} ${z}`).toBe(true); }
  });
  it.each(EXERCISE_IDS.map((id) => [id]))('lets a good driver do %s without a mistake', (id) => {
    const sim = practice(id); expect(sim.car.spec.id).toBe('naqsh'); const events = driveYard(sim, {}, 120); expect(faults(sim)).toEqual([]); expect(events).toContainEqual({ type: 'exerciseEnded', exercise: id, points: 0 }); expect(sim.modes.yard.test!.outcome).toMatchObject({ passed: true, points: 0 }); expect(sim.career.state.exam.practised).toEqual([id]);
  });
  it.each<[string, ExerciseId, Parameters<typeof driveYard>[1], string]>([
    ['no indicator at the start', 'start', { signals: false }, 'noSignal'], ['driving at a walker', 'crossing', { stops: false }, 'noStop'], ['no stop on the hill', 'hill', { stops: false }, 'noStop'], ['red lights', 'lights', { stops: false }, 'redLight'], ['no indicator at the lights', 'lights', { signals: false }, 'noSignal'],
    ['passing a stop sign', 'junction', { stops: false }, 'noStop'], ['leaving the garage out', 'garage', { parks: false }, 'notInBay'], ['a closed barrier', 'railway', { stops: false }, 'redLight'], ['no hazard lights', 'emergency', { hazards: false }, 'noHazard'], ['leaving the bay out', 'parallel', { parks: false }, 'notInBay'], ['too much speed', 'railway', { kmh: 34, stops: false }, 'overLimit'],
  ])('notices %s', (_, id, habits, fault) => { const sim = practice(id); driveYard(sim, habits, 60); expect(faults(sim)).toContain(fault); });
  it('counts a wheel over the line once, not every moment of it', () => {
    const sim = practice('crossing'); for (let i = 0; i < 240 && !faults(sim).length; i++) run(sim, 1 / 60, { throttle: 1, steer: -1 }); expect(faults(sim)).toEqual(['line']); run(sim, 0.5, { brake: 1 }); expect(faults(sim)).toEqual(['line']);
  });
  it('knocks a cone over and counts it', () => { const sim = practice('slalom'), { origin } = sim.modes.yard; sim.car.place(origin.x + 48.5, origin.z + 22, Math.PI / 2); run(sim, 2, { throttle: 0.6 }); expect(faults(sim)).toContain('hit'); expect(sim.modes.yard.test!.fallen.has(0)).toBe(true); });
  it('minds cones passed twice on the same side', () => { const sim = practice('slalom'), { origin } = sim.modes.yard; for (const z of [27, 37]) { sim.car.place(origin.x + 46, origin.z + z, Math.PI / 2); run(sim, 0.05); } expect(faults(sim)).toEqual(['wrongSide']); });
  it('lets the car roll back on the hill, and counts it', () => {
    const sim = practice('hill'); driveYard(sim, { until: () => sim.modes.yard.test!.going.stood }); const { z } = sim.car; run(sim, 2.5); expect(sim.car.z).toBeGreaterThan(z + 0.5); expect(faults(sim)).toContain('rollback');
    const held = practice('hill'); driveYard(held, { until: () => held.modes.yard.test!.going.stood }); const at = held.car.z; run(held, 3, { brake: 1 }); expect(Math.abs(held.car.z - at)).toBeLessThan(0.1); expect(faults(held)).toEqual([]);
  });
  it('keeps the brake a brake until it is pressed anew', () => {
    const sim = practice('garage'); run(sim, 1.5, { throttle: 1 }); run(sim, 3, { brake: 1 }); expect(Math.abs(sim.car.u)).toBeLessThan(0.05); run(sim, 0.1); run(sim, 1, { brake: 1 }); expect(sim.car.u).toBeLessThan(-0.3);
  });
  it('ends at the fence', () => { const sim = practice('finish'), { origin } = sim.modes.yard; sim.car.place(origin.x + 160, origin.z + 50, 0); run(sim, 6, { throttle: 1 }); expect(sim.car.x - origin.x).toBeLessThan(168); });
});

describe('the driving exam', () => {
  it('comes after the theory', () => { const sim = game(); sim.command({ do: 'yardExam' }); expect(sim.drain()).toEqual([{ type: 'yardRefused', reason: 'theory' }]); expect(sim.modes.yard.on).toBe(false); expect(sim.car.spec.id).toBe('tikan'); });
  it.each([[7], [21], [3]])('is driven from the first exercise to the last without a break, and gives the licence (luck %i)', (seed) => {
    const sim = game({ exam: exam(), licence: false, penaltyPoints: 12 }, seed), home = { x: sim.car.x, z: sim.car.z }, { money } = sim.career.state; sim.command({ do: 'yardExam' }); const events = driveYard(sim);
    expect(events.filter((e) => e.type === 'exerciseEnded').map((e) => e.exercise)).toEqual([...EXERCISE_IDS]); expect(faults(sim)).toEqual([]); const { outcome } = sim.modes.yard.test!; expect(outcome).toMatchObject({ passed: true, points: 0, reason: null }); expect(outcome!.time).toBeLessThan((YARD.minutes * 60) / 2);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['licenceReturned', 'licenceEarned'])); expect(sim.career.state).toMatchObject({ licence: true, penaltyPoints: 0 }); expect(sim.career.state.money).toBeGreaterThan(money);
    sim.command({ do: 'yardLeave' }); expect(sim.car.spec.id).toBe('tikan'); expect(Math.hypot(sim.car.x - home.x, sim.car.z - home.z)).toBeLessThan(0.1); expect(sim.modes.yard.on).toBe(false);
  });
  it('ends at a hundred penalty points', () => { const sim = game({ exam: exam() }); sim.command({ do: 'yardExam' }); sim.command({ do: 'yardSkip' }); expect(sim.modes.yard.test).toMatchObject({ exercise: 'crossing', points: 50, outcome: null }); sim.command({ do: 'yardSkip' }); expect(sim.modes.yard.test!.outcome).toMatchObject({ passed: false, points: 100, reason: 'points' }); expect(sim.career.state.exam.yard).toBe(false); });
  it('ends when the time is up', () => { const sim = game({ exam: exam() }); sim.command({ do: 'yardExam' }); for (let i = 0; i < YARD.minutes * 600 + 10; i++) sim.step(0.1, { ...none, handbrake: true }); expect(sim.modes.yard.test!.outcome).toMatchObject({ passed: false, reason: 'time' }); });
  it('costs points to go back to the start of an exercise, but not in practice', () => {
    const sim = game({ exam: exam() }); sim.command({ do: 'yardExam' }); sim.command({ do: 'reset' }); expect(faults(sim)).toEqual(['returned']); const free = practice('corners'); run(free, 2, { throttle: 1 }); free.command({ do: 'reset' }); expect(free.modes.yard.test!.points).toBe(0); expect(free.car.u).toBe(0);
  });
  it('touches nothing of the career', () => {
    const sim = game({ exam: exam() }), before = structuredClone(sim.career.state); sim.command({ do: 'yardExam' }); run(sim, 5, { throttle: 1 }); sim.command({ do: 'yardLeave' }); expect(sim.career.state).toEqual(before);
    run(sim, 1); expect(sim.career.state.day).toBeGreaterThan(before.day);
  });
  it('closes the streets, and shuts out the taxi, the map and the race', () => {
    const sim = game(); sim.command({ do: 'taxiStart', service: null }); sim.command({ do: 'yardPractice', exercise: 'hill' }); expect(sim.modes.taxi.shift).toBeNull(); run(sim, 1); expect(sim.traffic.cars).toHaveLength(0); const { x } = sim.car;
    sim.command({ do: 'taxiStart', service: null }); expect(sim.modes.taxi.shift).toBeNull(); sim.command({ do: 'raceStart', track: 'square', car: 'naqsh', rivals: 1, laps: 1 }); expect(sim.modes.race.on).toBe(false); sim.command({ do: 'place', x: 0, z: 0 }); expect(sim.car.x).toBe(x); expect(sim.chance).toBeNull();
  });
});
beforeAll(() => { expect(map.half).toBeGreaterThan(0); });
