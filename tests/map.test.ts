import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { along, CityMap, laneOffset, Surf } from '../src/world/data';
import { findRoute, progress } from '../src/world/route';
const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));

describe('map', () => {
  it('puts lane centres on asphalt', () => {
    let on = 0, all = 0;
    for (const a of map.arcs) if (a.edge.cls < 7) for (let l = 0; l < a.lanes; l++) { const p = along(a, a.edge.len / 2, laneOffset(a, l)); if (Math.abs(p.x) < 1390 && Math.abs(p.z) < 1390) { all++; if (map.surface(p.x, p.z) === Surf.Road) on++; } }
    expect(on / all).toBeGreaterThan(0.985);
  });
  it('keeps streets clear of walls and posts', () => {
    let hits = 0, all = 0; const where: string[] = [];
    for (const a of map.arcs) if (a.edge.cls < 6 && a.edge.len > 6) for (let s = 3; s < a.edge.len - 3; s += 6) for (let l = 0; l < a.lanes; l++) { const p = along(a, s, laneOffset(a, l)); all++; if (map.contacts(p.x, p.z, 0.9).length) { hits++; where.push(`${p.x | 0},${p.z | 0}`); } }
    expect(hits / all, where.slice(0, 12).join(' ')).toBeLessThan(0.004);
  });
  it('finds a legal way between every pair of landmarks', () => {
    const P = map.raw.places; let n = 0;
    for (const p of P) { const r = findRoute(map, 0, 128, 0, p[3] / 10, p[4] / 10); if (!r) continue; n++;
      for (let i = 1; i < r.arcs.length; i++) expect(r.arcs[i].from).toBe(r.arcs[i - 1].to);
      expect(r.arcs.every((a) => !(a.edge.oneway && a.dir))).toBe(true); }
    expect(n).toBeGreaterThanOrEqual(P.length - 1);
  });
  it('announces a coming turn', () => {
    const r = findRoute(map, 0, 128, 0, 417, -859)!; const p = progress(r, r.pts[0], r.pts[1]);
    expect(p.d).toBeLessThan(1); expect(p.turn).not.toBeNull();
  });
});
