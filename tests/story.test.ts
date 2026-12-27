import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Career, type CareerState } from '../src/career/career';
import { CAR_COSTS, DAY_SECONDS } from '../src/career/rules';
import { Sim, type SimEvent } from '../src/sim';
import { CAST } from '../src/story/cast';
import { COMING, EPISODES } from '../src/story/episodes';
import { booksAt } from '../src/story/record';
import { DEBT, FLEET_PAY, type Step } from '../src/story/script';
import { stopLines } from '../src/career/checkpoints';
import { signalColor } from '../src/world/signals';
import { stopAt } from '../src/taxi/stops';
import { CityMap, Surf } from '../src/world/data';
import { fetchMapWith, loadStreets } from '../src/world/squares';
import type { Controls } from '../src/car/physics';
import { follow } from './driver';
import { pilot } from './race-helpers';
import { rng } from './rng';

fetchMapWith(async (name) => { new Function('mapFile', readFileSync(`public/map/${name}.js`, 'utf8'))((globalThis as unknown as { mapFile: unknown }).mapFile); });
let map: CityMap; beforeAll(async () => { map = new CityMap(await loadStreets()); });
const REST = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false }, DT = 1 / 30;
type Of<T> = Extract<SimEvent, { type: T }>;

let sim: Sim, log: SimEvent[];
const story = () => sim.modes.story, play = () => story().play!, state = () => sim.career.state;
const got = <T extends SimEvent['type']>(type: T) => log.filter((e): e is Of<T> => e.type === type);
const command = (c: Parameters<Sim['command']>[0]) => { sim.command(c); log.push(...sim.drain()); };
const setUp = (change: Partial<CareerState> = {}) => { sim = new Sim(map, rng(7), { career: new Career([], { ...structuredClone(new Career([]).state), ...change } as CareerState), places: [] }); log = []; command({ do: 'traffic', count: 0 }); };
const tick = (input = REST, steps?: { x: number; z: number; run: boolean }) => { sim.step(DT, input, steps); log.push(...sim.drain()); };
/** Is there a light just ahead that is not green, with room left to stop? Whoever is followed (`v` is 0) does not stop for one. */
const atRed = (v: number) => {
  if (!v) return false; const { x, z, yaw, spec } = sim.car, cos = Math.cos(yaw), sin = Math.sin(yaw), room = (v * v) / 9;
  return stopLines(map).some((l) => { const dx = l.x - x, dz = l.z - z, on = dx * cos + dz * sin - spec.length / 2; return on > Math.max(0.3, room * 0.6) && on < room + 5 && Math.abs(dz * cos - dx * sin) < l.halfWidth + 1 && Math.cos(l.heading - yaw) > 0.8 && signalColor(l.signal!.group, l.signal!.phase, sim.time) !== 'green'; });
};
let racing: { heat: unknown; drive: (dt: number) => Controls } | null = null;
/** One moment of a player who does what the story asks: talks, walks, gets in and out, and drives. */
const act = (cruise: number) => {
  const p = play(), goal = story().goal, w = sim.walker;
  if (p.phase === 'talk') return command({ do: 'storyNext' }); if (p.phase === 'fix') { const s = story().task as Step & { do: 'fix' }; return command({ do: 'storyPick', answer: s.asks[p.line].right }); }
  if (p.phase === 'race') { const { heat } = sim.modes.race; if (heat!.phase === 'finished') return tick(); if (racing?.heat !== heat) racing = { heat, drive: pilot(sim, 0.95) }; const c = racing!.drive(DT); return tick({ ...c, nitro: c.throttle > 0.95 && Math.abs(c.steer) < 0.15 }); } if (!goal) return tick();
  if (p.phase === 'walk') { if (!w) { if (sim.car.kmh < 3) command({ do: 'door' }); return tick(); } const d = Math.hypot(goal.x - w.x, goal.z - w.z); return tick(REST, { x: (goal.x - w.x) / d, z: (goal.z - w.z) / d, run: true }); }
  if (w) { if (sim.chance?.do === 'getIn') command({ do: 'door' }); else { const { x, z } = sim.car, d = Math.hypot(x - w.x, z - w.z); tick(REST, { x: (x - w.x) / d, z: (z - w.z) / d, run: false }); } return; }
  tick(p.phase === 'boarding' || p.phase === 'leaving' ? REST : atRed(p.tail === null ? sim.car.kmh / 3.6 : 0) ? { ...REST, brake: 0.45, handbrake: sim.car.kmh < 2 } : follow(sim, goal, cruise));
};
const toEnd = (seconds = 2700, cruise = 45) => { let t = 0; for (; t < seconds && play().phase !== 'done' && play().phase !== 'failed'; t += DT) act(cruise); return t; };
/** Goes on to the first step of this kind from here, with the car put down where each drive ends. */
const jump = (to: (s: Step) => boolean) => { for (let i = 0; i < 40_000 && !(story().task && to(story().task!) && play().phase !== 'talk'); i++) { const g = story().goal; if (g && ['go', 'pickup', 'trip'].includes(play().phase)) { if (sim.walker) act(45); else { const s = g as { heading?: number }; sim.car.place(g.x, g.z, s.heading ?? 0); tick(); } } else act(45); } };

describe('the script', () => {
  it('has every line in three languages, spoken by somebody known', () => {
    const texts = (o: unknown): unknown[][] => Array.isArray(o) ? (o.length >= 3 && o.slice(-3).every((s) => typeof s === 'string') ? [o] : o.flatMap(texts)) : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : [];
    const all = [...texts(EPISODES), ...texts(COMING)]; expect(all.length).toBeGreaterThan(100);
    for (const line of all) { const [uz, ru, en] = line.slice(-3) as string[]; expect(uz && ru && en, uz).toBeTruthy(); expect(ru, uz).toMatch(/[а-яё0-9]/i); expect(uz, uz).not.toMatch(/[а-яё]|[‘`']/i); expect(en, uz).not.toMatch(/[а-яё]/i); if (line.length === 4 && line[0]) expect(line[0] as string in CAST).toBe(true); }
  });
  it('names eleven episodes, and never spends more than there is in the till', () => {
    expect(EPISODES.length + COMING.length).toBe(11);
    EPISODES.forEach((e, i) => { for (let s = 0; s <= e.steps.length; s++) { const b = booksAt(i, s); expect(b.till, `${i + 1}.${s}`).toBeGreaterThanOrEqual(0); expect(b.debt).toBeGreaterThanOrEqual(0); } });
    expect(booksAt(0, 0)).toEqual({ debt: DEBT, till: 0, fleet: [] }); expect(booksAt(2, 0)).toEqual({ debt: 90_000, till: 1000, fleet: [] }); expect(booksAt(3, 0)).toEqual({ debt: 60_000, till: 13_000, fleet: [{ car: 'damdor', driver: 'shuhrat' }] }); expect(booksAt(7, 0)).toEqual({ debt: 60_000, till: 57_000, fleet: [{ car: 'damdor', driver: 'shuhrat' }, { car: 'vaz2106', driver: 'ergash' }] });
    expect(booksAt(8, 0)).toMatchObject({ debt: 60_000, till: 42_000 }); expect(booksAt(9, 0)).toMatchObject({ debt: 60_000, till: 30_000 }); expect(booksAt(10, 0)).toMatchObject({ debt: 0, till: 6000 }); expect(booksAt(11, 0).fleet.map((f) => f.driver)).toEqual(['shuhrat', 'ergash', 'anvar', 'behzod']);
  });
  it('sends the player only to stops they can reach, with people on the pavement', () => {
    for (const e of EPISODES) for (const s of e.steps) for (const at of 'from' in s ? [s.from, s.to] : 'to' in s ? [s.to] : []) { setUp(); const stop = stopAt(map, at); expect(Math.hypot(stop.x - at.x, stop.z - at.z), at.name[0]).toBeLessThan(200); sim.command({ do: 'route', x: stop.x, z: stop.z }); expect(sim.route, at.name[0]).not.toBeNull(); }
  });
});

describe('playing the story', () => {
  it.each(EPISODES.map((_, i) => i))('can be driven from the first word to the last: episode %i, counted from 0', (i) => {
    setUp({ story: { done: i, step: 0 } }); const money = state().money;
    command({ do: 'storyStart', episode: i }); const t = toEnd(); if (process.env.STORY_LOG) console.log(`episode ${i + 1}: ${Math.round(t)} s`); expect(play().failure, `episode ${i + 1} after ${Math.round(t)} s: ${JSON.stringify(play())}`).toBeNull(); expect(play().phase).toBe('done'); expect(state().story).toEqual({ done: i + 1, step: 0 });
    expect(state().money).toBe(money + EPISODES[i].reward.money); expect(!!state().cars.gaz24).toBe(i === 0); expect(got('storyDone')).toHaveLength(1);
    command({ do: 'storyLeave' }); expect(story().on).toBe(false); expect(sim.career.state.current).toBe('tikan'); expect(sim.car.spec.id).toBe('tikan');
  }, 240_000);
  it('begins on foot beside the taxi, and nobody moves while others speak', () => {
    setUp(); const home = { x: sim.car.x, z: sim.car.z }; command({ do: 'storyStart', episode: 0 }); expect(sim.car.spec.id).toBe('gaz24'); expect(sim.walker).not.toBeNull(); expect(play().phase).toBe('talk'); expect(map.surface(sim.walker!.x, sim.walker!.z)).not.toBe(Surf.Road);
    const at = { x: sim.walker!.x, z: sim.walker!.z }; for (let i = 0; i < 30; i++) tick(REST, { x: 1, z: 0, run: true }); expect(Math.hypot(sim.walker!.x - at.x, sim.walker!.z - at.z)).toBeLessThan(0.3);
    expect(story().said![1]).toMatch(/Toshkent/); command({ do: 'storyNext' }); expect(play().line).toBe(1); command({ do: 'storySkip' }); expect(play().phase).toBe('walk');
    command({ do: 'storyLeave' }); expect(sim.walker).toBeNull(); expect(sim.car.x).toBeCloseTo(home.x); expect(sim.car.z).toBeCloseTo(home.z);
  });
  it('goes on from the step that was reached, also after the game was closed', () => {
    setUp(); command({ do: 'storyStart', episode: 0 }); jump((s) => s.do === 'drive' && !!s.hurry); const { step } = play(); expect(state().story).toEqual({ done: 0, step });
    const kept = structuredClone(state().story); setUp({ story: kept }); command({ do: 'storyStart', episode: 0 }); expect(play()).toMatchObject({ step, phase: 'go' }); expect(sim.walker).toBeNull(); expect(play().clock).toBeGreaterThan(60);
    command({ do: 'storyStart', episode: 0, afresh: true }); expect(play().step).toBe(0);
  });
  it('fails when the time is up, and tries the same step again with the whole time', () => {
    setUp(); command({ do: 'storyStart', episode: 0 }); jump((s) => s.do === 'drive' && !!s.hurry); const { step, clock } = play(); for (let t = 0; t < clock! + 1; t += DT) tick();
    expect(got('storyFailed')).toEqual([{ type: 'storyFailed', failure: 'late' }]); expect(play().phase).toBe('failed'); const x = sim.car.x; for (let i = 0; i < 30; i++) tick({ ...REST, throttle: 1, handbrake: false }); expect(Math.abs(sim.car.x - x)).toBeLessThan(0.1);
    command({ do: 'storyRetry' }); expect(play()).toMatchObject({ step, phase: 'go', failure: null }); expect(play().clock).toBeCloseTo(clock!, -1);
  });
  it('fails when the glass breaks, and when the passenger has had enough', () => {
    /** Hard braking on the same bit of road over and over. */
    const rough = () => { const { x, z, yaw } = sim.car; for (let i = 0; i < 3000 && play().phase !== 'failed'; i++) { if (i % 100 === 0) { sim.car.place(x, z, yaw); sim.car.u = 22; } tick({ ...REST, handbrake: false, brake: i % 100 < 90 ? 1 : 0 }); } };
    setUp({ story: { done: 2, step: 0 } }); command({ do: 'storyStart', episode: 2 }); jump((s) => s.do === 'drive' && !!s.care); const { step } = play(); expect(play().mood).toBe(100); rough(); expect(play().failure).toBe('care'); command({ do: 'storyRetry' }); expect(play()).toMatchObject({ step, mood: 100 });
    setUp({ story: { done: 1, step: 0 } }); command({ do: 'storyStart', episode: 1 }); jump((s) => s.do === 'ride'); while (play().phase !== 'trip') act(45); rough(); expect(play().failure).toBe('mood'); expect(story().books.till).toBe(0);
  });
  describe('somebody follows the player', () => {
    const toTail = () => { setUp({ story: { done: 3, step: 0 } }); command({ do: 'storyStart', episode: 3 }); jump((s) => s.do === 'drive' && !!s.tail); for (let i = 0; i < 6000 && !got('storyTailed').length; i++) act(45); expect(got('storyTailed')).toHaveLength(1); };
    it('appears on the street behind them, and is lost by driving away', () => {
      toTail(); const c = sim.traffic.cars.find((o) => o.pace)!; expect(map.surface(c.x, c.z)).toBe(Surf.Road); expect(play().tail).toBeGreaterThan(25); expect((c.x - sim.car.x) * Math.cos(sim.car.yaw) + (c.z - sim.car.z) * Math.sin(sim.car.yaw)).toBeLessThan(0);
      for (let i = 0; i < 9000 && !got('storyShaken').length; i++) act(55); expect(got('storyShaken')).toHaveLength(1); expect(play()).toMatchObject({ tail: null, phase: 'go' }); expect(sim.traffic.cars.some((o) => o.pace)).toBe(false);
    });
    it('does not let the player arrive, and catches whoever stands still', () => {
      toTail(); const { step } = play(), g = story().goal as { x: number; z: number; heading: number }; sim.car.place(g.x, g.z, g.heading); tick(); expect(play().step).toBe(step);
      toTail(); for (let i = 0; i < 3000 && play().phase !== 'failed'; i++) tick(); expect(play().failure).toBe('caught'); command({ do: 'storyRetry' }); expect(play()).toMatchObject({ phase: 'go', tail: null, mood: 100 }); expect(sim.traffic.cars.some((o) => o.pace)).toBe(false);
    });
  });
  it('sends a customer away unhappy who arrives in too bad a mood', () => {
    for (const mood of [40, 90]) { setUp({ story: { done: 4, step: 0 } }); command({ do: 'storyStart', episode: 4 }); jump((s) => s.do === 'ride'); while (play().phase !== 'trip') act(45); const g = story().goal as { x: number; z: number; heading: number }; sim.car.place(g.x, g.z, g.heading); play().mood = mood; for (let i = 0; i < 200 && (play().phase === 'trip' || play().phase === 'leaving'); i++) tick(); expect(play().failure).toBe(mood < 70 ? 'sour' : null); }
  });
  describe('a race of the story', () => {
    const toRace = () => { setUp({ story: { done: 7, step: 0 } }); command({ do: 'storyStart', episode: 7 }); jump((s) => s.do === 'race'); expect(play().phase).toBe('race'); };
    it('is held on the closed track, and is nobody else’s business', () => {
      toRace(); const { race } = sim.modes, { step } = play(); expect(race.racers).toHaveLength(3); expect(sim.car.spec.id).toBe('gaz24'); for (let i = 0; i < 10; i++) tick(); expect(sim.route).toBe(race.route); command({ do: 'raceEnd' }); command({ do: 'raceRestart' }); command({ do: 'door' }); expect(race.on).toBe(true); expect(sim.walker).toBeNull(); expect(sim.chance).toBeNull();
      command({ do: 'storyLeave' }); expect(race.on).toBe(false); expect(race.racers).toHaveLength(0); expect(sim.car.spec.id).toBe('tikan'); expect(state().story).toEqual({ done: 7, step });
    });
    it('has to be won: whoever is beaten drives it again, and it brings no prize of its own', () => {
      toRace(); const { race } = sim.modes, { money } = state(), before = structuredClone(state().races), { step } = play(); while (race.heat!.phase === 'grid') tick(); race.racers[0].splits.push(1); for (let i = 0; i < 12_000 && play().phase === 'race'; i++) act(45);
      expect(play()).toMatchObject({ phase: 'failed', failure: 'beaten' }); expect(race.on).toBe(false); expect(got('raceDone')).toHaveLength(1); expect(state().money).toBe(money); expect(state().races).toEqual(before); command({ do: 'storyRetry' }); expect(play()).toMatchObject({ step, phase: 'race' }); expect(race.heat!.phase).toBe('grid');
    });
  });
  it('lets the player arrive on the fuel there is, but not at any speed', () => {
    setUp({ story: { done: 8, step: 0 } }); command({ do: 'storyStart', episode: 8 }); jump((s) => s.do === 'drive'); const { step } = play(), goal = story().goal!; expect(play().fuel).toBe(100); const { x, z, yaw } = sim.car;
    for (let i = 0; i < 90; i++) tick(); expect(play().fuel).toBe(100); for (let i = 0; i < 90_000 && play().phase === 'go'; i++) { if (i % 60 === 0) sim.car.place(x, z, yaw); sim.car.u = 34; tick({ ...REST, handbrake: false, throttle: 1, nitro: true }); }
    expect(goal).toBeTruthy(); expect(play()).toMatchObject({ phase: 'failed', failure: 'fuel', fuel: 0 }); command({ do: 'storyRetry' }); expect(play()).toMatchObject({ step, phase: 'go', fuel: 100 });
  });
  it('mends the car with the right answers, and says why another one is wrong', () => {
    setUp({ story: { done: 8, step: 0 } }); command({ do: 'storyStart', episode: 8 }); jump((s) => s.do === 'fix'); const { asks } = story().task as Step & { do: 'fix' }, { step } = play(); for (const a of asks) expect(a.answers[a.right]).toBeDefined();
    expect(story().said).toBe(asks[0].ask); command({ do: 'storyPick', answer: (asks[0].right + 1) % 3 }); expect(story().said).toBe(asks[0].wrong); expect(play().line).toBe(0); command({ do: 'storyPick', answer: 9 }); command({ do: 'storyNext' }); expect(play().step).toBe(step);
    for (const a of asks) command({ do: 'storyPick', answer: a.right }); expect(play()).toMatchObject({ step: step + 1, phase: 'talk' }); expect(got('storyFixed').map((e) => e.right)).toEqual([false, true, true, true]);
  });
  it('shows the debt going down as it is paid', () => {
    setUp({ story: { done: 1, step: 0 } }); command({ do: 'storyStart', episode: 1 }); expect(story().books).toMatchObject({ debt: DEBT, till: 0 }); const tills = new Set<number>(); for (let i = 0; i < 40_000 && play().phase !== 'done'; i++) { jumpOnce(); tills.add(story().books.till); }
    expect([...tills]).toEqual([0, 9000, 19_000, 31_000, 1000]); expect(story().books.debt).toBe(90_000);
  });
  it('keeps the city closed to other business, and locks the episodes still ahead', () => {
    setUp(); command({ do: 'storyStart', episode: 1 }); expect(got('storyRefused')).toHaveLength(1); expect(story().on).toBe(false);
    command({ do: 'taxiStart', service: 'toychoq' }); command({ do: 'storyStart', episode: 0 }); expect(sim.modes.taxi.on).toBe(false); command({ do: 'raceStart', track: 'square', laps: 1, rivals: 1, car: 'tikan', cars: ['tikan'] }); command({ do: 'taxiStart', service: 'toychoq' }); expect(sim.modes.race.on || sim.modes.taxi.on).toBe(false);
    const { x } = sim.car; command({ do: 'place', x: 0, z: 0 }); expect(sim.car.x).toBe(x);
  });
  it('gives an episode’s reward once', () => {
    setUp({ story: { done: 1, step: 0 } }); const { money } = state(); command({ do: 'storyStart', episode: 0 }); jump((s) => s.do === 'drive' && s.task[0].startsWith('Amakingizning')); for (let i = 0; i < 9000 && play().phase !== 'done'; i++) jumpOnce();
    expect(play()).toMatchObject({ phase: 'done', reward: null }); expect(state().money).toBe(money); expect(state().story).toEqual({ done: 1, step: 0 }); expect(state().cars.gaz24).toBeUndefined();
  });
});
/** One moment of `jump`. */
const jumpOnce = () => { const g = story().goal as { x: number; z: number; heading?: number } | null; if (g && ['go', 'pickup', 'trip'].includes(play().phase) && !sim.walker) { sim.car.place(g.x, g.z, g.heading ?? 0); tick(); } else act(45); };

describe('the taxi fleet', () => {
  it('brings its share every game day once the first driver is hired', () => {
    const day = (done: number) => { const c = new Career([], { ...structuredClone(new Career([]).state), story: { done, step: 0 } }), { money } = c.state, e = c.advance({ seconds: DAY_SECONDS, days: 1 }, { x: 0, z: 0, nose: { x: 0, z: 0 }, kmh: 0, impact: 0, effort: { throttle: 0, nitro: false } }, () => 'green'); return { more: c.state.money - money, paid: e.filter((q) => q.type === 'fleetPaid') }; };
    expect(day(2)).toEqual({ more: 0, paid: [] }); expect(day(3)).toEqual({ more: FLEET_PAY, paid: [{ type: 'fleetPaid', money: FLEET_PAY }] });
  });
  it('lets the player keep the uncle’s car, which ends a rent of the same one', () => {
    const c = new Career([]); c.earn({ money: 1e6, xp: 1e5 }); expect(c.rentCar('gaz24').ok).toBe(true); c.finishEpisode({ money: 0, xp: 0, car: 'gaz24' }); expect(c.owns('gaz24')).toBe(true); expect(c.state.rent).toBeNull(); expect(CAR_COSTS.gaz24.price).toBeGreaterThan(0);
  });
});
