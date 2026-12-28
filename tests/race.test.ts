import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { CARS } from '../src/car/specs';
import type { RaceSetup } from '../src/race/race';
import { canRace, COUNTDOWN, fieldFor, MAX_RIVALS, prize } from '../src/race/rules';
import { TRACKS } from '../src/race/track';
import { Sim, type SimEvent } from '../src/sim';
import { Surf, type CityMap } from '../src/world/data';
import { cityAlong, pilot } from './race-helpers';
import { rng } from './rng';

const REST = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false }, GAS = { ...REST, throttle: 1 }, DT = 1 / 30;
let map: CityMap; beforeAll(async () => { map = await cityAlong(TRACKS); }, 30_000);
let sim: Sim, career: Career, log: SimEvent[];
beforeEach(() => { career = new Career([]); sim = new Sim(map, rng(5), { career, places: [] }); log = []; });
const race = () => sim.modes.race, of = <T extends SimEvent['type']>(type: T) => log.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);
const begin = (more: Partial<RaceSetup> = {}) => { sim.command({ do: 'raceStart', track: 'square', car: 'tikan', rivals: 3, laps: 1, ...more }); log.push(...sim.drain()); };
const step = (input = REST) => { sim.step(DT, input); log.push(...sim.drain()); };
const run = (seconds: number, input = REST) => { for (let i = 0; i < seconds / DT; i++) step(input); };
const finish = (skill: number, seconds = 400) => { const drive = pilot(sim, skill); for (let i = 0; i < seconds / DT && race().heat!.phase !== 'finished'; i++) step(drive(DT)); expect(race().heat!.phase).toBe('finished'); };

describe('the tracks', () => {
  it('are three or more, each on real asphalt all the way round and wide enough to overtake', () => {
    expect(TRACKS.length).toBeGreaterThanOrEqual(3);
    // Room is where the middle of a car may be: from 2 m on, two cars fit side by side. A divider between the directions leaves 3.5 m at its narrowest.
    for (const t of TRACKS) { expect(t.len, t.id).toBeGreaterThan(900); let off = 0; for (let s = 0; s < t.len; s += 5) { const p = t.at(s), q = t.at(s, t.lineAt(s)), { left, right } = t.room(s); for (const o of [p, q]) if (map.surface(o.x, o.z) !== Surf.Road) off++; expect(left + right, `${t.id} ${s}`).toBeGreaterThan(3); } expect(off, t.id).toBeLessThan((t.len / 5) * 0.02); }
  });
  it('find a car again where it was put', () => { for (const t of TRACKS) for (const s of [3, t.len / 3, t.len - 4]) { const p = t.at(s, 2), q = t.spot(p.x, p.z, s + 6); expect(q.s).toBeCloseTo(s, 0); expect(q.off).toBeCloseTo(2, 0); } });
});

describe('the start', () => {
  it('holds everybody on the grid until the countdown is over', () => {
    begin({ rivals: 9 }); const { x, z } = sim.car, stood = race().racers.map((r) => r.s); run(COUNTDOWN - 0.2, GAS);
    expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(0.1); race().racers.forEach((r, i) => expect(r.s).toBeCloseTo(stood[i], 1)); expect(of('raceCount').map((e) => e.left)).toEqual([4, 3, 2, 1]);
    run(3, GAS); expect(of('raceGo')).toHaveLength(1); expect(sim.car.kmh).toBeGreaterThan(15); expect(race().racers.every((r) => r.body.kmh > 15)).toBe(true);
  });
  it('puts nobody into anybody, whatever the field', () => {
    for (const { id } of TRACKS) for (const rivals of [1, 5, 9]) { begin({ track: id, rivals, car: 'sprintervan' }); const all = [sim.car, ...race().racers.map((r) => r.body)]; expect(all).toHaveLength(rivals + 1); all.forEach((a, i) => { expect(map.surface(a.x, a.z), id).toBe(Surf.Road); for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(3.2); }); expect(race().standing!.place).toBe(rivals > 1 ? rivals : 2); }
  });
  it('closes the streets to other traffic and opens them afterwards', () => { sim.command({ do: 'traffic', count: 30 }); run(1); expect(sim.traffic.cars.length).toBeGreaterThan(5); begin(); run(1); expect(sim.traffic.cars).toHaveLength(0); sim.command({ do: 'raceEnd' }); run(1); expect(sim.traffic.cars.length).toBeGreaterThan(5); });
  it('refuses what is no race', () => { for (const bad of [{ rivals: 0 }, { rivals: MAX_RIVALS + 1 }, { laps: 2 as never }, { track: 'moon' }, { car: 'townbus' }]) { begin(bad); expect(race().on).toBe(false); } expect(of('raceRefused')).toHaveLength(5); });
});

describe('a race', () => {
  it.each(TRACKS.map((t) => t.id))('reaches the end on %s with nine rivals, who overtake on the way', (track) => {
    // Who gets past the player is a matter of luck in a single race, so up to three are driven.
    let passed = 0; for (const seed of [5, 6, 7]) { if (passed) break; sim = new Sim(map, rng(seed), { career, places: [] }); log = [];
    begin({ track, rivals: 9, car: 'naqsh' }); const drive = pilot(sim, 0.95); let last = '', changes = 0, mine = race().standing!.place;
    for (let i = 0; i < 600 / DT && (race().heat!.phase !== 'finished' || race().racers.some((r) => !r.splits.length)); i++) {
      step(drive(DT)); const order = race().racers.map((r, k) => [r.s, k]).sort((a, b) => b[0] - a[0]).map((r) => r[1]).join(); if (last && order !== last) changes++; last = order; const { place } = race().standing!; if (place > mine && race().heat!.phase === 'race') passed++; mine = place;
    }
    expect(race().racers.every((r) => r.splits.length === 1)).toBe(true); expect(of('raceDone')).toHaveLength(1); expect(changes).toBeGreaterThan(5);
    const all = race().results(); expect(all).toHaveLength(10); expect(all.some((r) => r.guess)).toBe(false); expect(all.map((r) => r.time)).toEqual(all.map((r) => r.time).sort((a, b) => a - b)); }
    expect(passed).toBeGreaterThan(0);
  }, 60_000);
  it('counts laps and ends with the last one', () => {
    begin({ laps: 3 }); finish(1); expect(of('raceLap').map((e) => e.lap)).toEqual([1, 2]); const { outcome } = race().heat!; expect(outcome!.time).toBeCloseTo(outcome!.bestLap * 3, -1.5); expect(outcome!.time).toBeGreaterThan(outcome!.bestLap * 3 - 0.01);
    const t = race().standing!.time; run(4, GAS); expect(race().standing!.time).toBe(t); expect(sim.car.kmh).toBeLessThan(20);
  });
  it.each(['the driver', 'the clock'])('does not count a lap that was cut short, and %s brings the car back', (by) => {
    begin(); run(COUNTDOWN + 0.2); const { track } = race().heat!, half = track.at(track.len * 0.5), put = (p: { x: number; z: number; h: number }) => sim.car.place(p.x, p.z, p.h);
    run(4, GAS); const s = race().standing!.share; put(half); run(6, GAS); expect(race().standing!.share).toBeLessThan(s + 0.05); expect(race().heat!.phase).toBe('race'); expect(race().heat!.astray).toBe('offTrack');
    if (by === 'the driver') sim.command({ do: 'reset' }); else run(1); run(0.2); expect(of('raceFetched')).toHaveLength(by === 'the clock' ? 1 : 0); expect(race().heat!.astray).toBe(null); const back = track.at(race().standing!.at); expect(Math.hypot(sim.car.x - back.x, sim.car.z - back.z)).toBeLessThan(10);
  });
  it('does not count backing over the line and driving over it again', () => { begin({ rivals: 1 }); run(COUNTDOWN + 0.1); const { track } = race().heat!; for (const s of [5, -10, 5, -10, 5]) { const p = track.at(s); sim.car.place(p.x, p.z, p.h); run(0.2); } expect(race().heat!.phase).toBe('race'); expect(race().standing!.share).toBeLessThan(0.1); });
  it('tells a driver who has turned round', () => { begin(); run(COUNTDOWN + 0.1); const { track } = race().heat!, p = track.at(60); sim.car.place(p.x, p.z, p.h + Math.PI); run(4, GAS); expect(race().heat!.astray).toBe('wrongWay'); });
  it('leaves the career alone: no fuel, no damage, no fines, no days', () => { begin(); const { cars, day, fines } = structuredClone(career.state); run(COUNTDOWN); run(12, GAS); expect(career.state).toMatchObject({ cars, day, fines }); });
  it('keeps the player in the race car whatever the taxi or the map ask', () => {
    begin({ car: 'k5' }); expect(sim.car.spec.id).toBe('k5'); const { x, z } = sim.car; for (const c of [{ do: 'taxiStart', service: null }, { do: 'place', x: 0, z: 0 }, { do: 'route', x: 0, z: 0 }, { do: 'door' }, { do: 'take', id: 'tikan' }] as const) sim.command(c);
    expect(sim.car).toMatchObject({ x, z }); expect(sim.walker).toBe(null); expect(sim.modes.taxi.on).toBe(false); expect(sim.car.spec.id).toBe('k5');
  });
});

describe('after the finish', () => {
  it('pays by place, once, and remembers the best lap', () => {
    begin({ rivals: 1, cars: ['tikan'], car: 'gt3' }); const { money, xp } = career.state; finish(1); const { outcome, track } = race().heat!, won = prize(track.len / 1000, 1); expect(outcome).toMatchObject({ place: 1, record: true, ...won });
    expect(career.state.money).toBe(money + won.money); expect(career.state.xp).toBe(xp + won.xp); run(3); expect(career.state.money).toBe(money + won.money); expect(career.state.races.square).toEqual({ runs: 1, wins: 1, bestLap: outcome!.bestLap });
    sim.command({ do: 'raceRestart' }); expect(race().heat).toMatchObject({ phase: 'grid', outcome: null }); finish(0.8); expect(race().heat!.outcome!.record).toBe(false); expect(career.state.races.square!.runs).toBe(2);
  });
  it('pays more for every rival beaten and for a longer way', () => { for (let i = 0; i < 9; i++) expect(prize(1, i + 1).money).toBeGreaterThan(prize(1, i).money); expect(prize(5, 3).money).toBeGreaterThan(prize(1, 3).money); });
  it('takes the player back to where they were, in their own car', () => { const { x, z } = sim.car; begin({ car: 'k5' }); run(COUNTDOWN + 3, GAS); sim.command({ do: 'raceEnd' }); expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(0.1); expect(sim.car.spec.id).toBe('tikan'); expect(career.training).toBe(false); expect(sim.route).toBe(null); });
  it('pays nothing for a race that was given up', () => { begin(); const { money } = career.state; run(20, GAS); sim.command({ do: 'raceEnd' }); expect(career.state.money).toBe(money); expect(career.state.races).toEqual({}); });
});

it('finds an even field for every car', () => { for (const c of CARS.filter((q) => canRace(q.id))) { const field = fieldFor(c.id, 4, rng(1)); expect(new Set(field).size).toBe(4); expect(field).not.toContain(c.id); } });
it('moves nine rivals fast enough for any computer', () => { begin({ rivals: 9 }); run(COUNTDOWN + 3); const t = performance.now(); run(10, GAS); expect((performance.now() - t) / (10 / DT)).toBeLessThan(4); });
