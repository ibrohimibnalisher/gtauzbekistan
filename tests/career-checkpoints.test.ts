import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career, type CareerEvent } from '../src/career/career';
import { placeCheckpoints } from '../src/career/checkpoints';
import { along, CityMap, laneOffset, shownLimit, Surf } from '../src/world/data';
const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));
const all = placeCheckpoints(map), { raw: detail } = map.squares.get(0)!;

const arcOf = (id: string) => map.arcs.find((a) => id.endsWith(`-${a.edge.id}-${a.dir}`))!;
/** Even-odd test over the outlines of every building that reaches the ground. */
const indoors = (x: number, z: number) => [...detail.buildings.filter((b) => !b[1]).map((b) => b[6][0]), ...Object.values(detail.special).map((s) => s.foot)].some((r) => { let inside = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const [ax, az, bx, bz] = [r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside; } return inside; });

describe('checkpoints on the real map', () => {
  it('puts both kinds on the asphalt, each on a named street or a main road', () => {
    expect(all.filter((c) => c.kind === 'camera').length).toBeGreaterThan(10);
    expect(all.filter((c) => c.kind === 'radar').length).toBeGreaterThan(5);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    for (const c of all) expect(map.surface(c.x, c.z), c.id).toBe(Surf.Road);
  });
  it('leaves room between them', () => {
    for (const a of all) for (const b of all) if (a !== b && a.kind === b.kind) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(100);
  });
  it('is the same every time, so saves and screens agree', () => expect(placeCheckpoints(map)).toEqual(all));
  it('catches a car in any lane of the watched direction and nobody in the other', () => {
    let caught = 0, passes = 0, wrong = 0;
    for (const c of all) for (const arc of map.arcs) {
      if (!c.id.endsWith(`-${arc.edge.id}-${arc.dir}`) && !(arc.twin && c.id.endsWith(`-${arc.twin.edge.id}-${arc.twin.dir}`))) continue;
      const watched = c.id.endsWith(`-${arc.edge.id}-${arc.dir}`);
      for (let lane = 0; lane < arc.lanes; lane++) {
        const career = new Career([c]), events: CareerEvent[] = [], kmh = c.limit + 30;
        for (let s = 0; s <= arc.edge.len; s += kmh / 3.6 / 60) { const p = along(arc, s, laneOffset(arc, lane)); events.push(...career.advance({ seconds: 1 / 60, days: 0 }, { x: p.x, z: p.z, kmh, impact: 0 }, () => 'green')); }
        const fined = events.some((e) => e.type === 'fined');
        if (watched) { passes++; if (fined) caught++; } else if (fined) wrong++;
      }
    }
    expect(caught).toBe(passes); expect(passes).toBeGreaterThan(all.length); expect(wrong).toBe(0);
  });
  it('stands every post beside the road, clear of buildings, trees and lamps', () => {
    for (const c of all) {
      for (const [dx, dz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) expect([Surf.Road, Surf.Water], c.id).not.toContain(map.surface(c.post.x + dx, c.post.z + dz));
      expect(map.contacts(c.post.x, c.post.z, 0.4), c.id).toEqual([]); expect(indoors(c.post.x, c.post.z), c.id).toBe(false);
    }
  });
  it('gives each post a clear view of its line and of the cars coming to it', () => {
    for (const c of all) for (const back of [0, 15, 30]) {
      const x = c.x - Math.cos(c.heading) * back, z = c.z - Math.sin(c.heading) * back;
      expect(map.sight(c.post.x, c.post.z, x, z), `${c.id} -${back}`).toBe(1); if (!back) expect(Math.hypot(c.post.x - x, c.post.z - z), c.id).toBeLessThan(25);
    }
  });
  it('watches only its own street: nobody passing by on another one is fined', () => {
    const sparse = map.arcs.filter((a) => a.edge.cls !== 7).map((arc) => ({ arc, stops: Array.from({ length: Math.ceil(arc.edge.len / 10) + 1 }, (_, i) => ({ s: i * 10, ...along(arc, i * 10) })) }));
    for (const c of all) { const own = arcOf(c.id); for (const { arc, stops } of sparse) {
      const near = stops.filter((p) => Math.hypot(p.x - c.x, p.z - c.z) < 30); if (arc === own || !near.length) continue;
      for (let lane = 0; lane < arc.lanes; lane++) {
        const career = new Career([c]);
        for (let s = Math.max(0, near[0].s - 10); s <= Math.min(arc.edge.len, near[near.length - 1].s + 10); s += 0.4) { const p = along(arc, s, laneOffset(arc, lane)); career.advance({ seconds: 1 / 30, days: 0 }, { x: p.x, z: p.z, kmh: 43, impact: 0 }, () => 'red'); }
        expect(career.state.fines, `${c.id} from street ${arc.edge.id}`).toEqual([]);
      }
    } }
  });
  it('never asks for less than the limit the screen showed on the way to it', () => {
    for (const c of all) { const arc = arcOf(c.id), at = arc.signal ? Math.min(arc.signal.s, arc.edge.len - 1) : arc.edge.len / 2; for (let lane = 0; lane < arc.lanes; lane++) for (let back = 0; back <= Math.min(30, at); back += 2) { const p = along(arc, at - back, laneOffset(arc, lane)); expect(shownLimit(map.nearest(p.x, p.z, 30, (e) => e.cls !== 7)), `${c.id} -${back}`).toBeLessThanOrEqual(c.limit); } }
  });
  it('stands only where the car can go', () => { for (const c of all) expect(Math.max(Math.abs(c.x), Math.abs(c.z)), c.id).toBeLessThan(1370); });
});
