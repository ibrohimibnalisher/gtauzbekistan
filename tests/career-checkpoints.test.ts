import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career, type CareerEvent } from '../src/career/career';
import { placeCheckpoints } from '../src/career/checkpoints';
import { along, CityMap, laneOffset, Surf } from '../src/world/data';
const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const all = placeCheckpoints(map);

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
});
