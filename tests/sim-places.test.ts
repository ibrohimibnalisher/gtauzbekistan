import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { placeCheckpoints } from '../src/career/checkpoints';
import { ceiling, LOT, PLACES, type Place } from '../src/places';
import { Sim, type SimEvent } from '../src/sim';
import { along, CityMap, laneOffset, SERVICE, Surf } from '../src/world/data';
import { findRoute } from '../src/world/route';
import { rng } from './rng';

const raw = JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')), bare = new CityMap(raw), map = new CityMap(raw);
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
const start = (places?: Place[]) => { const sim = new Sim(map, rng(7), { places }); sim.command({ do: 'traffic', count: 0 }); return sim; };
const run = (sim: Sim, s: number, c: Partial<Controls> = {}, dt = 1 / 30) => { const ev: SimEvent[] = []; for (let i = 0; i < s / dt; i++) { sim.step(dt, { ...none, ...c }); ev.push(...sim.drain()); } return ev; };
/** `u` metres along the street from the place and `o` metres away from it, over the pavement. */
const spot = (p: Place, u: number, o: number) => { const c = Math.cos(p.heading!), s = Math.sin(p.heading!); return { x: p.x + c * u - s * o, z: p.z + s * u + c * o }; };
const inside = (x: number, z: number, r: number[]) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] / 10 > z !== r[j + 1] / 10 > z && x < ((r[j] / 10 - r[i] / 10) * (z - r[i + 1] / 10)) / (r[j + 1] / 10 - r[i + 1] / 10) + r[i] / 10) c = !c; return c; };
const stations = PLACES.filter((p) => p.kind === 'station');

describe('places in the city', () => {
  it('has fuel stations all over it, never far away', () => {
    expect(stations.length).toBeGreaterThanOrEqual(6); expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const l of raw.places) expect(Math.min(...stations.map((p) => Math.hypot(p.x - l[3] / 10, p.z - l[4] / 10))), l[2]).toBeLessThan(1100);
  });
  it('stands them on free ground beside the road, clear of buildings, trees, lamps, posts and water', () => {
    const things = [...placeCheckpoints(bare).map((c) => c.post), ...Object.values(raw.furniture as Record<string, number[][]>).flat().map(([x, z]) => ({ x: x / 10, z: z / 10 }))];
    for (const p of PLACES) {
      for (let u = -LOT.length / 2; u <= LOT.length / 2; u++) for (let o = 1; o <= LOT.depth; o++) {
        const { x, z } = spot(p, u, o), g = bare.surface(x, z); expect(o > 1 && g === Surf.Road, `${p.id} on the road`).toBe(false); expect(g, p.id).not.toBe(Surf.Water);
        expect(bare.contacts(x, z, 0.6), `${p.id} ${u} ${o}`).toEqual([]); expect(things.some((t) => Math.hypot(t.x - x, t.z - z) < 1), p.id).toBe(false);
      }
      const mid = spot(p, 0, LOT.depth / 2); expect(raw.buildings.some((b: any) => inside(mid.x, mid.z, b[6][0])), p.id).toBe(false);
    }
  });
  it('can be reached by road, and stopping in the lane beside one is close enough', () => {
    for (const p of PLACES) {
      const r = findRoute(map, 0, 120, 0, p.x, p.z); expect(r, p.id).not.toBeNull();
      const sim = start(), n = map.nearest(p.x, p.z, 40, (e) => e.cls !== SERVICE)!;
      for (const arc of map.arcs.filter((a) => a.edge === n.edge)) { const q = along(arc, arc.dir ? n.edge.len - n.s : n.s, laneOffset(arc, 0)); sim.car.place(q.x, q.z, q.h); run(sim, 0.2); expect(sim.near?.id, p.id).toBe(p.id); expect(run(sim, 0.2).some((e) => e.type === 'crash')).toBe(false); }
    }
  });
  it('has workshops in every part of it', () => {
    const shops = PLACES.filter((p) => p.kind === 'workshop'); expect(shops.length).toBeGreaterThanOrEqual(4);
    for (const l of raw.places) expect(Math.min(...shops.map((p) => Math.hypot(p.x - l[3] / 10, p.z - l[4] / 10))), l[2]).toBeLessThan(1500);
    for (const p of PLACES) for (const q of PLACES) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.id} ${q.id}`).toBeGreaterThan(24);
  });
  it('leaves room to drive in off the road and out again', () => {
    for (const p of PLACES) {
      const sim = start(), a = spot(p, -LOT.length / 2, LOT.lane); sim.car.place(a.x, a.z, p.heading!);
      const ev: SimEvent[] = []; for (let i = 0; i < 300 && sim.car.x * Math.cos(p.heading!) + sim.car.z * Math.sin(p.heading!) < p.x * Math.cos(p.heading!) + p.z * Math.sin(p.heading!) + LOT.length / 2 - 2; i++) ev.push(...run(sim, 1 / 30, { throttle: 0.4 }));
      expect(ev.map((e) => e.type), p.id).not.toContain('crash');
    }
  });
  it('has buildings that nobody, a turned camera neither, looks through', () => {
    start();
    for (const p of PLACES) {
      const a = spot(p, 0, LOT.lane), see = (u: number, o: number) => { const b = spot(p, u, o); return map.sight(a.x, a.z, b.x, b.z); };
      // Behind the car, across the lot, is the front of the building; along the street the view is as free as before.
      const wall = LOT.lane + (LOT.depth + 1 - LOT.lane) * see(0, LOT.depth + 1); expect(wall, p.id).toBeGreaterThan(4.5); expect(wall, p.id).toBeLessThan(7.5);
      const b = spot(p, -7, LOT.lane); expect(see(-7, LOT.lane), p.id).toBe(bare.sight(a.x, a.z, b.x, b.z));
    }
  });
  it('has a roof over the pumps that the camera stays under', () => {
    const over = (u: number, o: number) => { const q = spot(stations[0], u, o); return ceiling(PLACES, q.x, q.z); };
    expect(over(0, LOT.island)).toBeGreaterThan(3.9); expect(over(5.9, LOT.lane)).toBeLessThan(4.4); expect(over(0, -2)).toBe(Infinity); expect(over(8, LOT.island)).toBe(Infinity);
  });
  it('has pumps that a car cannot drive through', () => {
    const p = stations[0], sim = start(), a = spot(p, -LOT.length / 2 - 4, LOT.island); sim.car.place(a.x, a.z, p.heading!); sim.car.u = 8;
    expect(run(sim, 2).some((e) => e.type === 'crash')).toBe(true);
  });
});

describe('the way to the nearest place', () => {
  it('leads to the station that is closest by road', () => {
    const sim = start(); sim.command({ do: 'routeTo', kind: 'station' });
    const lens = stations.map((p) => findRoute(map, sim.car.x, sim.car.z, sim.car.yaw, p.x, p.z)!.len);
    expect(sim.route!.len).toBe(Math.min(...lens)); expect(stations.some((p) => p.x === sim.route!.tx && p.z === sim.route!.tz)).toBe(true);
  });
  it('works for any kind of place, and says so when there is none', () => {
    const c = start([]).car, shop: Place = { id: 'w', kind: 'workshop', x: c.x + 300, z: c.z }, sim = start([...PLACES, shop]);
    sim.command({ do: 'routeTo', kind: 'workshop' }); expect(sim.route).toMatchObject({ tx: shop.x, tz: shop.z });
    const bareCity = start([]); bareCity.command({ do: 'routeTo', kind: 'station' }); expect(bareCity.route).toBeNull(); expect(bareCity.drain()).toEqual([{ type: 'noRoute' }]);
  });
});
