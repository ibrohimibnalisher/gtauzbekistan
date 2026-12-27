import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/places';
import { cityStops } from '../src/taxi/stops';
import { CityMap, Surf } from '../src/world/data';
import { findRoute } from '../src/world/route';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8'))), { stops, cafes } = cityStops(map), all = [...stops, ...cafes];

describe('taxi stops', () => {
  it('are many, all over the city, and every café has one', () => { expect(stops.length).toBeGreaterThan(80); expect(cafes).toHaveLength(7); });
  it('let the car stand on the road and the person off it', () => {
    for (const s of all) { expect(map.surface(s.x, s.z), s.name[2]).toBe(Surf.Road); expect(map.surface(s.kerb.x, s.kerb.z), s.name[2]).not.toBe(Surf.Road); expect(map.contacts(s.kerb.x, s.kerb.z, 0.6), s.name[2]).toHaveLength(0); expect(Math.hypot(s.kerb.x - s.x, s.kerb.z - s.z)).toBeLessThan(8); }
  });
  it('are never at a fuel station or a workshop', () => { for (const s of all) for (const p of PLACES) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(29); });
  it('can all be driven to, and the way ends there', () => {
    for (const s of all) { const r = findRoute(map, 0, 120, 0, s.x, s.z), n = r && r.pts.length - 2; expect(r, s.name[2]).not.toBeNull(); expect(Math.hypot(r!.pts[n!] - s.x, r!.pts[n! + 1] - s.z), s.name[2]).toBeLessThan(12); }
  });
});
