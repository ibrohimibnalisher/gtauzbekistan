import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { Sim, type SimEvent } from '../src/sim';
import { GOODS } from '../src/walk/goods';
import { roomOf } from '../src/walk/room';
import type { Steps } from '../src/walk/walker';
import { CityMap } from '../src/world/data';
import { before, VENUE_KINDS, type RawVenue, type Venue } from '../src/world/venues';
import { rng } from './rng';

const raw = JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')), still: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const start = (venues: RawVenue[] = []) => { const sim = new Sim(new CityMap({ ...raw, venues }), rng(7), { places: [] }); sim.command({ do: 'traffic', count: 0 }); sim.drain(); return sim; };
const go = (sim: Sim, s: number, to: Partial<Steps> = {}, drive: Partial<Controls> = {}) => { const ev: SimEvent[] = []; for (let i = 0; i < s * 30; i++) { sim.step(1 / 30, { ...still, ...drive }, { x: 0, z: 0, run: false, ...to }); ev.push(...sim.drain()); } return ev; };
/** A shop on the pavement beside the car, its door towards it. */
const beside = (kind: (typeof VENUE_KINDS)[number], money = 1e6) => {
  const probe = start(), c = probe.car; probe.command({ do: 'door' }); const w = probe.walker!, x = w.x + (w.x - c.x), z = w.z + (w.z - c.z), heading = Math.atan2(c.z - z, c.x - x), sim = start([['KORZINKA', VENUE_KINDS.indexOf(kind), Math.round(x * 10), Math.round(z * 10), Math.round((heading * 1800) / Math.PI), 90, 40, 'Korzinka']]);
  (sim.career.state as { money: number }).money = money; sim.command({ do: 'door' }); expect(sim.walker).not.toBeNull(); return sim;
};
const walkTo = (sim: Sim, x: number, z: number) => { const ev: SimEvent[] = []; for (let i = 0; i < 900; i++) { const w = sim.walker!, d = Math.hypot(x - w.x, z - w.z); if (d < 0.25) break; ev.push(...go(sim, 1 / 30, { x: (x - w.x) / d, z: (z - w.z) / d })); } return ev; };

describe('on foot', () => {
  it('gets out only of a standing car, and then the car does not listen to the pedals', () => {
    const sim = start(); go(sim, 3, {}, { throttle: 1 }); sim.command({ do: 'door' }); expect(sim.walker).toBeNull(); expect(sim.drain().map((e) => e.type)).toContain('tooFast');
    sim.command({ do: 'halt' }); sim.command({ do: 'door' }); expect(sim.drain().map((e) => e.type)).toContain('leftCar'); const { x, z } = sim.car; go(sim, 2, {}, { throttle: 1 }); expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(0.3);
  });
  it('gets back in beside the car, but not from afar', () => {
    const sim = start(); sim.command({ do: 'door' }); expect(sim.chance).toEqual({ do: 'getIn' }); const a = sim.car.yaw; go(sim, 6, { x: Math.cos(a), z: Math.sin(a) }); expect(sim.chance).toBeNull(); sim.command({ do: 'door' }); expect(sim.walker).not.toBeNull();
    const at = { x: sim.car.x - Math.sin(a) * (sim.walker!.x * 0 - 1.6), z: sim.car.z + Math.cos(a) * -1.6 }; walkTo(sim, at.x, at.z); for (let i = 0; i < 4 && !sim.chance; i++) go(sim, 0.5, { x: Math.cos(a + Math.PI), z: Math.sin(a + Math.PI) });
    sim.walker!.x = at.x; sim.walker!.z = at.z; sim.command({ do: 'door' }); expect(sim.walker).toBeNull();
  });
  it('is faster running than walking, tires, and rests', () => {
    const way = (run: boolean) => { const sim = start(); sim.command({ do: 'door' }); const a = sim.car.yaw, w = sim.walker!, x = w.x, z = w.z; go(sim, 2, { x: Math.cos(a), z: Math.sin(a), run }); return { d: Math.hypot(w.x - x, w.z - z), sim }; };
    const slow = way(false), fast = way(true); expect(slow.d).toBeGreaterThan(3); expect(fast.d).toBeGreaterThan(slow.d * 2); const tired = fast.sim.walker!.breath; expect(tired).toBeLessThan(0.95); go(fast.sim, 3); expect(fast.sim.walker!.breath).toBeGreaterThan(tired);
  });
  it('walks through no house, wherever it heads', () => {
    for (let k = 0; k < 8; k++) { const sim = start(); sim.command({ do: 'door' }); go(sim, 25, { x: Math.cos((k * Math.PI) / 4), z: Math.sin((k * Math.PI) / 4), run: true }); const { x, z } = sim.walker!; for (const h of sim.map.contacts(x, z, 0.3)) expect(h.depth).toBeLessThan(0.12); }
  }, 30_000);
  it('is back in the car after a jump on the map', () => { const sim = start(); sim.command({ do: 'door' }); sim.command({ do: 'place', x: 0, z: 0 }); expect(sim.walker).toBeNull(); });
});

describe('inside a shop', () => {
  it('goes in at the door, buys at the till with the money of the game, and comes out in front of the door', () => {
    const sim = beside('market'), v = sim.map.venues[0]; const c = sim.chance; expect(c?.do).toBe('goIn'); sim.command({ do: 'door' }); const { room } = sim.walker!.inside!; expect(sim.drain().some((e) => e.type === 'wentIn')).toBe(true);
    const water = GOODS.market![0]; sim.command({ do: 'purchase', good: water.id }); expect(sim.career.state.money).toBe(1e6 - water.price); expect(sim.drain().some((e) => e.type === 'bought')).toBe(true);
    walkTo(sim, room.till.x, room.till.z); expect(sim.chance).toEqual({ do: 'buy' }); walkTo(sim, 0, 0.8); sim.command({ do: 'door' }); const w = sim.walker!, p = before(v, 1.1); expect(w.inside).toBeNull(); expect(Math.hypot(w.x - p.x, w.z - p.z)).toBeLessThan(0.01);
  });
  it('sells nothing without money or outside', () => {
    const sim = beside('food', 100); sim.command({ do: 'purchase', good: 'osh' }); expect(sim.career.state.money).toBe(100); sim.command({ do: 'door' }); sim.drain(); sim.command({ do: 'purchase', good: 'osh' }); expect(sim.career.state.money).toBe(100); expect(sim.drain()).toContainEqual({ type: 'refused', command: 'spend', reason: 'money' });
  });
  it('gives strength back with food', () => { const sim = beside('cafe'); sim.command({ do: 'door' }); sim.walker!.breath = 0.1; sim.command({ do: 'purchase', good: 'kapuchino' }); expect(sim.walker!.breath).toBeCloseTo(0.7); });
  it('has a way from the door to the till and back in every kind and size of place', () => {
    for (const kind of VENUE_KINDS) for (const width of [4, 9, 30]) for (const id of [1, 2, 3]) {
      const v: Venue = { id, sign: 'X', name: 'X', kind, x: 0, z: 0, heading: 0, width, wall: 4 }, { blocks, till, width: W, depth: D, keeper, guests } = roomOf(v), S = 0.1, nx = Math.floor(W / S);
      const free = (x: number, z: number) => Math.abs(x) < W / 2 - 0.38 && z > 0.38 && z < D - 0.38 && !blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3) && ![keeper, ...guests].some((p) => Math.hypot(x - p.x, z - p.z) < 0.62);
      const seen = new Set<number>(), todo = [[Math.round(nx / 2), 8]]; let got = false; while (todo.length) { const [i, j] = todo.pop()!, key = i * 10000 + j; if (seen.has(key) || !free(i * S - W / 2, j * S)) continue; seen.add(key); if (Math.hypot(i * S - W / 2 - till.x, j * S - till.z) < 0.9) { got = true; break; } todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
      expect(got, `${kind} ${width} ${id}`).toBe(true);
    }
  });
  it('goes up to the hotel room by lift, walks to the window and comes down again', () => {
    const probe = start(), venue: Venue = { id: 0, sign: 'Hotel', name: 'Hotel', kind: 'hotel', x: 0, z: 0, heading: 0, width: 14, wall: 6, upstairs: true }, lobby = roomOf(venue), room = roomOf(venue, true); probe.command({ do: 'door' }); const w = probe.walker!; w.goIn(venue); expect(w.chance(probe.car)).toEqual({ do: 'goOut' });
    walkTo(probe, lobby.lift!.x, 5); walkTo(probe, lobby.lift!.x, lobby.lift!.z); expect(probe.chance).toEqual({ do: 'goUp' }); probe.command({ do: 'door' }); expect(probe.drain().map((e) => e.type)).toContain('tookLift'); expect(w.inside!.room.suite).toBe(true); expect(probe.chance).toEqual({ do: 'goDown' });
    walkTo(probe, 0.2, room.depth - 0.7); expect(w.z).toBeGreaterThan(room.depth - 1.2); expect(probe.chance).toBeNull(); walkTo(probe, 0.2, 3); walkTo(probe, 2, 3); expect(w.x).toBeGreaterThan(1.7); // the bathroom has a doorway
    walkTo(probe, 0.3, 3); walkTo(probe, 0, 1); probe.command({ do: 'door' }); expect(w.inside!.room.suite).toBeUndefined(); expect(probe.chance).toEqual({ do: 'goUp' });
  });
  it('leaves rooms without a lift as they were', () => { const v: Venue = { id: 3, sign: 'A', name: 'A', kind: 'hotel', x: 0, z: 0, heading: 0, width: 9, wall: 6 }; expect(roomOf(v).lift).toBeUndefined(); });
});
