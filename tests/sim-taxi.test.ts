import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { placeCheckpoints } from '../src/career/checkpoints';
import { CAR_COSTS } from '../src/career/rules';
import { Sim, type SimEvent } from '../src/sim';
import { standing } from '../src/taxi/record';
import { PRACTICE_REWARD, SERVICES, type ServiceId, type Wish } from '../src/taxi/rules';
import type { Stop } from '../src/taxi/stops';
import { CityMap } from '../src/world/data';
import { follow } from './driver';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));
const REST = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false };
type Of<T> = Extract<SimEvent, { type: T }>;

let sim: Sim, career: Career, log: SimEvent[];
const setUp = (seed = 7) => { career = new Career([]); sim = new Sim(map, rng(seed), { career, places: [] }); sim.command({ do: 'traffic', count: 0 }); log = []; };
beforeEach(() => setUp());

const shift = () => sim.modes.taxi.shift!;
const run = (seconds: number, input = REST) => { for (let i = 0; i < seconds * 30; i++) { sim.step(1 / 30, input); log.push(...sim.drain()); } };
const until = (done: () => boolean, seconds = 60) => { for (let i = 0; i < seconds * 30 && !done(); i++) { sim.step(1 / 30, REST); log.push(...sim.drain()); } expect(done()).toBe(true); };
const got = <T extends SimEvent['type']>(type: T) => log.filter((e): e is Of<T> => e.type === type);
/** Puts the car down at a stop as if it had been driven there. */
const at = (s: Stop) => sim.car.place(s.x, s.z, s.heading);
const licence = (has: boolean) => { (career.state as { licence: boolean }).licence = has; };
const start = (service: ServiceId | null = 'toychoq') => { sim.command({ do: 'taxiStart', service }); log.push(...sim.drain()); };
const accept = (wish?: Wish) => { until(() => shift().phase === 'offer'); if (wish) shift().order!.wish = wish; sim.command({ do: 'taxiAccept' }); log.push(...sim.drain()); return shift().order!; };
const board = (wish?: Wish) => { const o = accept(wish); at(o.from); until(() => shift().phase === 'trip', 6); return o; };
const finish = () => { at(shift().order!.to); until(() => shift().phase === 'waiting' || shift().phase === 'practised', 6); };
/** Drives in a circle or straight over an empty stretch by setting the speed from outside. */
const jolt = (speed: number) => { sim.car.u = speed; };

describe('taxi work', () => {
  it('shows distance and pay before the player accepts, and nothing is due before that', () => {
    start(); until(() => shift().phase === 'offer'); const o = shift().order!;
    expect(o.toPickup).toBeGreaterThan(0); expect(o.way).toBeGreaterThan(200); expect(o.fare).toBe(Math.round((2500 + 1.2 * o.way) / 100) * 100); expect(sim.route).toBeNull();
    expect(got('taxiOffer')).toHaveLength(1);
  });
  it('picks up, leads to the destination, pays and gives experience', () => {
    const before = { ...career.state }; start(); const o = accept(); expect(sim.route).toMatchObject({ tx: o.from.x, tz: o.from.z });
    at(o.from); until(() => shift().phase === 'trip', 6); expect(sim.route).toMatchObject({ tx: o.to.x, tz: o.to.z }); expect(career.state.money).toBe(before.money);
    finish(); const [paid] = got('taxiPaid'); expect(paid).toMatchObject({ stars: 5, fare: o.fare, late: 0 }); expect(paid.tip).toBeGreaterThan(0);
    expect(career.state.money).toBe(before.money + paid.fare + paid.tip); expect(career.state.xp).toBeGreaterThan(before.xp); expect(shift()).toMatchObject({ done: 1, earned: paid.fare + paid.tip, order: null }); expect(sim.route).toBeNull();
  });
  it('waits for the car to stand: passing by is not a pickup', () => {
    start(); const o = accept(); at(o.from); jolt(8); run(0.6, { ...REST, handbrake: false, throttle: 0.3 }); expect(shift().phase).toBe('pickup');
    at(o.from); run(1); expect(shift().phase).toBe('boarding'); at(o.to); run(0.1); expect(shift().phase).toBe('pickup');
  });
  it('sends no orders to a player without a licence', () => {
    licence(false); start(); expect(got('taxiRefused')).toMatchObject([{ reason: 'licence' }]); expect(sim.modes.taxi.shift).toBeNull();
  });
  it('stops sending orders when the licence is taken, but lets the player finish the ride', () => {
    start(); board(); licence(false); finish(); expect(got('taxiPaid')).toHaveLength(1); run(30); expect(shift().phase).toBe('waiting'); expect(sim.modes.taxi.held).toBe(true);
    licence(true); until(() => shift().phase === 'offer');
  });
  it('replaces an offer nobody answers, without a review', () => {
    start(); until(() => shift().phase === 'offer'); const { id } = shift().order!; run(26); until(() => shift().phase === 'offer'); expect(shift().order!.id).toBeGreaterThan(id); expect(career.state.taxi.services).toEqual({});
  });
  it('leads back to the passenger after a detour of the player\'s own', () => {
    start(); const o = accept(); sim.command({ do: 'clearRoute' }); run(1); expect(sim.route).toMatchObject({ tx: o.from.x, tz: o.from.z });
    sim.command({ do: 'route', x: 300, z: 300 }); run(1); expect(sim.route).toMatchObject({ tx: 300, tz: 300 });
  });
  it('can really be driven, from the offer to the pay, along the way the navigator shows', () => {
    start('xurjun'); const o = accept(); for (let i = 0; i < 900 * 30 && shift().phase !== 'waiting'; i++) { sim.step(1 / 30, follow(sim, sim.modes.taxi.goal!)); log.push(...sim.drain()); }
    expect(got('taxiPaid')).toMatchObject([{ order: { id: o.id }, late: 0 }]);
  }, 60_000);
  it('goes on for a hundred orders wherever the last one ended', () => {
    setUp(3); start(); for (let i = 0; i < 100; i++) { board(); finish(); } expect(got('taxiPaid')).toHaveLength(100); expect(career.state.taxi.services.toychoq).toMatchObject({ trips: 100 }); expect(career.state.taxi.services.toychoq!.ratings).toHaveLength(50);
  }, 60_000);
});

describe('the mood of a passenger', () => {
  const feel = (seen: Partial<Parameters<typeof sim.modes.step>[0]>, seconds = 1 / 30) => {
    for (let t = 0; t < seconds; t += 1 / 30) log.push(...sim.modes.step({ dt: 1 / 30, x: 0, z: 0, yaw: 0, nose: { x: 0, z: 0 }, kmh: 50, jolt: 0, ax: 0, ay: 0, slip: 0, nitro: false, limit: 60, lamps: sim.lamps, signal: () => 'green', events: [], ...seen }));
  };
  const causes = () => got('taxiMood').map((e) => e.cause);
  /** Slows from this speed at 9 m/s². */
  const brake = (kmh: number) => { for (let v = kmh; v > 0; v -= (9 * 3.6) / 30) feel({ kmh: v, ax: -9 }); feel({ kmh: 0 }); };
  it('falls for a hit, more for a crash, and not for a touch', () => { start(); board('hurry'); feel({ jolt: 1 }); expect(shift().mood).toBe(100); feel({ jolt: 4 }); expect(shift().mood).toBe(85); feel({}, 1.2); feel({ jolt: 9 }); expect(shift().mood).toBe(50); expect(causes()).toEqual(['hit', 'crash']); });
  it('falls once for one hard braking, twice as much when a smooth ride was asked for', () => {
    start(); board('hurry'); brake(80); expect(causes()).toEqual(['brake']); expect(shift().mood).toBe(94); shift().order!.wish = 'smooth'; brake(80); expect(shift().mood).toBe(82); brake(30); expect(causes()).toHaveLength(2);
  });
  it('falls for sharp turns, drifting, nitro and speeding that goes on', () => {
    start(); board('hurry'); feel({ ay: 8 }, 1); feel({ slip: 0.9 }, 1.5); feel({ nitro: true }, 2.6); feel({ kmh: 90 }, 2.7); expect(causes()).toEqual(['turn', 'drift', 'nitro', 'speeding']); feel({ kmh: 68 }, 10); expect(causes()).toHaveLength(4);
  });
  it('recovers slowly while the ride is calm', () => { start(); board('hurry'); feel({ jolt: 4 }); feel({}, 25); expect(shift().mood).toBeGreaterThan(89); expect(shift().mood).toBeLessThan(92); });
  it('decides the stars and the tip', () => {
    start(); for (const [mood, stars] of [[90, 5], [70, 4], [50, 3], [30, 2], [5, 1]]) { board(); shift().mood = mood; finish(); const paid = got('taxiPaid').at(-1)!; expect(paid.stars).toBe(stars); if (stars < 4) expect(paid.tip).toBe(0); expect(paid.fare).toBe(paid.order.fare); }
    expect(standing(career.state.taxi, 'toychoq')).toMatchObject({ rating: 3, reviews: 5 });
  });
  it('makes a frightened passenger get out without paying', () => {
    const { money } = career.state; start(); board(); for (let i = 0; i < 4; i++) { feel({ jolt: 9 }); feel({}, 1.2); }
    expect(got('taxiQuit')).toHaveLength(1); expect(sim.route).toBeNull(); until(() => shift().phase === 'waiting', 10); expect(got('taxiDropped')).toMatchObject([{ stars: 1, by: 'passenger' }]); expect(career.state.money).toBe(money);
  });
  it('falls when somebody in a hurry comes late', () => { start(); board('hurry'); shift().clock = -1; shift().order!.seconds = 60; run(1); expect(causes()).toEqual(['late']); });
});

describe('services and giving up', () => {
  it('differ in pay and in how often they call', () => {
    const { toychoq, yorga, girot } = SERVICES; expect(toychoq.perKm).toBeLessThan(yorga.perKm); expect(yorga.perKm).toBeLessThan(girot.perKm); expect(toychoq.wait[1]).toBeLessThan(girot.wait[0]);
  });
  it('ask for a car that suits them', () => {
    start('girot'); expect(got('taxiRefused')).toMatchObject([{ reason: 'car' }]);
    career.earn({ money: CAR_COSTS.malibor.price * 2, xp: 1e6 }); sim.command({ do: 'buy', id: 'malibor' }); sim.command({ do: 'take', id: 'malibor' }); start('girot'); until(() => shift().phase === 'offer'); expect(shift().order!.fare).toBeGreaterThan(6000);
    sim.command({ do: 'take', id: 'tikan' }); run(0.1); expect(sim.modes.taxi.shift).toBeNull(); expect(got('taxiCarRefused')).toMatchObject([{ service: 'girot' }]);
  });
  it('let the player skip an offer for free', () => { start(); until(() => shift().phase === 'offer'); sim.command({ do: 'taxiSkip' }); expect(shift().phase).toBe('waiting'); expect(career.state.taxi.services).toEqual({}); });
  it('say what giving up costs before the player does it', () => {
    start(); until(() => shift().phase === 'offer'); expect(sim.modes.taxi.cancelStars).toBeNull(); accept(); expect(sim.modes.taxi.cancelStars).toBeNull(); sim.command({ do: 'taxiCancel' }); expect(career.state.taxi.services).toEqual({}); expect(sim.route).toBeNull();
    board(); expect(sim.modes.taxi.cancelStars).toBe(1); sim.command({ do: 'taxiCancel' }); expect(career.state.taxi.services.toychoq).toEqual({ ratings: [1], trips: 0, km: 0, earned: 0 });
    start('xurjun'); accept(); expect(sim.modes.taxi.cancelStars).toBe(3); sim.command({ do: 'taxiCancel' }); expect(career.state.taxi.services.xurjun).toEqual({ ratings: [3], trips: 0, km: 0, earned: 0 });
  });
  it('count a jump across the map and the end of the shift as giving up', () => {
    start(); board(); sim.command({ do: 'place', x: 500, z: 500 }); expect(career.state.taxi.services.toychoq!.ratings).toEqual([1]); board(); sim.command({ do: 'taxiEnd' }); expect(career.state.taxi.services.toychoq!.ratings).toEqual([1, 1]); expect(sim.modes.taxi.shift).toBeNull();
  });
  it('send nothing for a while when the rating is low', () => {
    career.state.taxi.services.toychoq = { ratings: [3, 3, 3, 3], trips: 4, km: 8, earned: 20_000 }; start(); board(); sim.command({ do: 'taxiCancel' }); log.push(...sim.drain()); expect(got('taxiPaused')).toMatchObject([{ seconds: 90 }]); run(85); expect(shift().phase).toBe('waiting'); until(() => shift().phase === 'offer', 12);
  });
});

describe('delivery', () => {
  it('pays the full price in time, and less for every second of being late', () => {
    start('xurjun'); const o = board(); expect(o.seconds).toBeGreaterThan(45); expect(shift().clock).toBeLessThanOrEqual(o.seconds!); finish(); expect(got('taxiPaid')[0]).toMatchObject({ fare: o.fare, stars: 5 });
    const p = board(); shift().clock = -30; finish(); const paid = got('taxiPaid')[1]; expect(paid.late).toBeGreaterThan(29); expect(paid.fare).toBeLessThan(p.fare * 0.72); expect(paid.fare).toBeGreaterThan(p.fare * 0.6); expect(paid.stars).toBe(4);
    const q = board(); shift().clock = -600; finish(); expect(got('taxiPaid')[2].fare).toBe(Math.round((q.fare * 0.4) / 100) * 100);
  });
});

describe('the practice order', () => {
  it('writes no fines, costs nothing, and is paid once', () => {
    career = new Career(placeCheckpoints(map)); sim = new Sim(map, rng(7), { career, places: [] }); sim.command({ do: 'traffic', count: 0 });
    const radar = career.checkpoints.find((c) => c.kind === 'radar')!, before = structuredClone(career.state); start(null); board();
    // Straight through a radar at 150 km/h.
    const dir = { x: Math.cos(radar.heading), z: Math.sin(radar.heading) }; sim.car.place(radar.x - dir.x * 20, radar.z - dir.z * 20, radar.heading); sim.car.u = 42; for (let i = 0; i < 30; i++) { sim.step(1 / 30, { ...REST, handbrake: false, throttle: 1 }); log.push(...sim.drain()); }
    expect(got('fined')).toHaveLength(0); expect(career.state).toMatchObject({ money: before.money, fines: [], day: before.day, cars: before.cars });
    finish(); expect(shift().phase).toBe('practised'); expect(career.state.money).toBe(before.money + PRACTICE_REWARD.money); expect(career.state.taxi).toEqual({ practised: true, services: {} }); expect(career.training).toBe(false);
    start(null); expect(career.training).toBe(true); board(); finish(); expect(career.state.money).toBe(before.money + PRACTICE_REWARD.money);
  });
  it('can be left at any time and started again', () => { start(null); board(); sim.command({ do: 'taxiEnd' }); expect(career.training).toBe(false); expect(career.state.taxi.services).toEqual({}); start(null); board(); });
  it('is open to a player without a licence', () => { licence(false); start(null); board(); finish(); expect(got('taxiPractised')).toHaveLength(1); });
});
