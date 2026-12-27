import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { along, CityMap, laneOffset, Surf } from '../src/world/data';
import { findRoute, progress } from '../src/world/route';
const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));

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
  it('leads round the block to a goal just passed on a one-way street', () => {
    const arcs = map.arcs.filter((a) => a.edge.oneway && a.edge.cls <= 3 && a.edge.len > 80 && !a.edge.link && Math.hypot(along(a, 40).x, along(a, 40).z) < 900 && a.out.length > 0); expect(arcs.length).toBeGreaterThan(10); let round = 0;
    for (const a of arcs) { const here = along(a, 60), goal = along(a, 20), r = findRoute(map, here.x, here.z, here.h, goal.x, goal.z); if (!r) continue; round++; expect(r.len).toBeGreaterThan(80); const n = r.pts.length; expect(Math.hypot(r.pts[0] - here.x, r.pts[1] - here.z)).toBeLessThan(12); expect(Math.hypot(r.pts[n - 2] - goal.x, r.pts[n - 1] - goal.z)).toBeLessThan(12); }
    expect(round / arcs.length).toBeGreaterThan(0.9);
  });
  it('announces a coming turn', () => {
    const r = findRoute(map, 0, 128, 0, 417, -859)!; const p = progress(r, r.pts[0], r.pts[1]);
    expect(p.d).toBeLessThan(1); expect(p.turn).not.toBeNull();
  });
});
