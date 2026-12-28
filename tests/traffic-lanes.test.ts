import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { touch } from '../src/bump';
import { Sim } from '../src/sim';
import type { TrafficCar } from '../src/traffic';
import { CityMap, SERVICE } from '../src/world/data';
import { fetchMapWith, loadStreets } from '../src/world/squares';
import { rng } from './rng';

fetchMapWith(async (name) => { new Function('mapFile', readFileSync(`public/map/${name}.js`, 'utf8'))((globalThis as unknown as { mapFile: unknown }).mapFile); });
const still = { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false };
/** Roads of the whole city where cars used to drive into the oncoming lane, through each other, or stand for ever. */
const PLACES: [number, number][] = [[0, 120], [-700, 310], [1500, -900], [-2500, -300]];
const streets = loadStreets().then((s) => new CityMap(s));

it.each(PLACES)('keeps to its own side round %d, %d, never drives through others and never locks up', async (x, z) => {
  const map = await streets, sim = new Sim(map, rng(3), { places: [] }); sim.command({ do: 'traffic', count: 60 }); sim.command({ do: 'place', x, z });
  const near = new Map<number, number>(), ends = new Map<number, number>(); for (const e of map.edges) if (e.cls !== SERVICE) for (const n of [e.a, e.b]) ends.set(n, (ends.get(n) ?? 0) + 1), near.set(n, Math.max(near.get(n) ?? 0, e.width / 2 + 3));
  /** On the half of a street that belongs to those who come the other way, away from junctions and not on the way round something. */
  const wrong = (c: TrafficCar) => { const round = map.edgesIn(c.x - 25, c.z - 25, c.x + 25, c.z + 25).filter((e) => e.cls !== SERVICE);
    if (round.some((e) => [e.a, e.b].some((n) => ends.get(n)! > 2 && Math.hypot(map.nodes[2 * n] - c.x, map.nodes[2 * n + 1] - c.z) < near.get(n)!))) return false;
    return round.some((e) => {
      const n = e.cls === 6 ? null : map.nearest(c.x, c.z, 15, (q) => q === e); if (!n || n.s < 1 || n.s > e.len - 1) return false; const along = Math.cos(n.h - c.yaw), off = (c.z - n.z) * Math.cos(n.h) - (c.x - n.x) * Math.sin(n.h);
      return Math.abs(off) < e.width / 2 - 0.4 && (e.oneway ? along < -0.7 : Math.abs(along) > 0.7 && Math.sign(along) * off < -0.3);
    }); };
  let all = 0, stands = 0, over = 0, inside = 0, crashes = 0;
  for (let i = 0; i < 30 * 120; i++) {
    sim.step(1 / 30, still); crashes += sim.drain().filter((e) => e.type === 'crash').length; if (i % 15) continue;
    for (const c of sim.traffic.cars) { all++; if (c.v < 0.3) stands++; if (Math.abs(c.shift) < 0.5 && wrong(c)) over++; for (const o of sim.traffic.cars) { if (o === c) break; const t = touch(o, c); if (t && t.depth > 0.3) inside++; } }
  }
  expect(over / all).toBeLessThan(0.004); expect(inside / all).toBeLessThan(0.004); expect(stands / all).toBeLessThan(0.45); expect(crashes).toBe(0);
}, 60_000);
