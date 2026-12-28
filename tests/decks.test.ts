import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Sim } from '../src/sim';
import { along, CityMap, SERVICE, type Edge } from '../src/world/data';
import { heightOn } from '../src/world/decks';
import { fetchMapWith, loadStreets } from '../src/world/squares';
import { rng } from './rng';

fetchMapWith(async (name) => { new Function('mapFile', readFileSync(`public/map/${name}.js`, 'utf8'))((globalThis as unknown as { mapFile: unknown }).mapFile); });
let map: CityMap; beforeAll(async () => { map = new CityMap(await loadStreets()); });
/** The highest or deepest street within `r` metres of a place. */
const at = (x: number, z: number, r = 40): Edge => map.decks.all.filter(({ edge }) => map.nearest(x, z, r, (e) => e === edge)).sort((a, b) => Math.max(b.top, -b.bottom) - Math.max(a.top, -a.bottom))[0].edge;
const PLACES = { sebzor: [-2670, -1935, 6], hokimiyat: [-1230, -1429, 6], donish: [-1471, -4164, 6], furqat: [-3046, -1327, -5], station: [544, 2137, -5] } as const;

describe('bridges and underpasses', () => {
  it.each(Object.entries(PLACES))('lift the street at %s', (_, [x, z, h]) => { const e = at(x, z), peak = h > 0 ? Math.max(...e.h!) : Math.min(...e.h!); expect(Math.sign(peak)).toBe(Math.sign(h)); expect(Math.abs(peak)).toBeGreaterThan(Math.abs(h) - 0.5); });
  it('are never steeper than a car can climb, and join without a step', () => {
    const ends = new Map<number, number[]>();
    for (const { edge: e } of map.decks.all) { const step = e.len / (e.h!.length - 1); if (step > 2) for (let i = 1; i < e.h!.length; i++) expect(Math.abs(e.h![i] - e.h![i - 1]) / step, `${e.id}`).toBeLessThan(0.13); if (e.cls !== SERVICE) for (const [n, h] of [[e.a, e.h![0]], [e.b, e.h![e.h!.length - 1]]]) ends.set(n, [...(ends.get(n) ?? []), h]); }
    let steps = 0; for (const l of ends.values()) if (Math.max(...l) - Math.min(...l) > 0.35) steps++; expect(steps).toBeLessThan(12);
  });
  it('lets one drive over a bridge and stand under it', () => {
    const e = at(...(PLACES.hokimiyat.slice(0, 2) as [number, number])), s = e.h!.indexOf(Math.max(...e.h!)) / (e.h!.length - 1) * e.len, p = along(map.arcsOf[e.id][0], s), h = heightOn(e, s);
    expect(map.level(p.x, p.z, h)).toBeCloseTo(h, 0); expect(map.level(p.x, p.z, 0)).toBe(0); expect(map.contacts(p.x, p.z, 1, h)).toHaveLength(0);
  });
  it('carries a car over the bridge without a fall, and keeps it between the parapets', () => {
    const sim = new Sim(map, rng(3)); sim.command({ do: 'traffic', count: 0 }); const e = at(-1230, -1429), arc = map.arcsOf[e.id][0], from = (e.h!.findIndex((h) => h > 0.1) / (e.h!.length - 1)) * e.len - 40, p = along(arc, from); sim.car.place(p.x, p.z, p.h); let top = 0, jump = 0, on = 0;
    for (let i = 0; i < 600; i++) { const was = sim.car.y; sim.step(1 / 30, { throttle: 1, brake: 0, steer: sim.car.y > 5.5 && on++ < 40 ? 1 : 0, handbrake: false, nitro: false }); top = Math.max(top, sim.car.y); if (sim.car.y > 1.5 || was > 1.5) jump = Math.max(jump, Math.abs(sim.car.y - was)); }
    expect(top).toBeGreaterThan(5); expect(jump).toBeLessThan(0.8);
  });
  it('drops nobody who swerves about on a bridge, not between two roadways, at a junction or where one breaks off', () => {
    const r = rng(7), sim = new Sim(map, rng(3)), fell: string[] = []; sim.command({ do: 'traffic', count: 0 });
    for (const { edge: e, top } of map.decks.all) if (top > 1.5) for (const arc of map.arcsOf[e.id]) for (let s = 5; s < e.len; s += 90) {
      const p = along(arc, s), h = map.level(p.x, p.z, heightOn(e, arc.dir ? e.len - s : s)); if (h < 1.5) continue; sim.car.place(p.x, p.z, p.h); sim.car.y = h; sim.car.u = 20; let steer = 0;
      for (let i = 0; i < 60; i++) { if (i % 12 === 0) steer = (r() - 0.5) * 1.2; const { x, z, y } = sim.car; sim.step(1 / 30, { throttle: 0.7, brake: 0, steer, handbrake: false, nitro: false }); if (y - sim.car.y > 1.3) { fell.push(`${e.id}: ${x | 0} ${z | 0}, ${y.toFixed(1)}`); break; } } }
    expect(fell).toEqual([]);
  }, 60000);
});
