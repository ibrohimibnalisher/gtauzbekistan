import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { CityMap, SERVICE, Surf } from '../src/world/data';
import { findRoute } from '../src/world/route';
import { ALLEY_TREES, GATE, inMetro, KIOSKS, METROS } from '../src/alley';
import { YARDS } from '../src/yards';
import { fetchMapWith, loadSquare, loadStreets } from '../src/world/squares';
import { Sim } from '../src/sim';
import { SITES } from '../src/world/landmarks';
import { CARVED } from '../src/world/centre';
import { AVENUE } from '../src/world/avenue';
import { PARK } from '../src/world/citypark';
import { TEMUR } from '../src/world/temur';
import { TEMUR_SOUTH } from '../src/world/temur-south';
import { HASTIMOM } from '../src/world/hastimom';
import { QUARTER } from '../src/world/quarter';
import { KOKCHA } from '../src/world/kokcha';
import { STATION } from '../src/world/station';
import { CHILONZOR } from '../src/world/chilonzor';
import { TOWER } from '../src/world/teleminora';
import { OLIMPIYA } from '../src/world/olimpiya';
import { MEGA } from '../src/world/mega';
import { YUNUSOBOD } from '../src/world/yunusobod';
import { MINOR } from '../src/world/minor';
import { MILLIY } from '../src/world/milliy';
import { HOUSES } from '../src/world/houses';
import { CHORSU } from '../src/world/chorsu';
import { SEBZOR } from '../src/world/sebzor';
import { SEOUL } from '../src/world/seoul';
import { DRUZHBA } from '../src/world/druzhba';
import { RASHIDOV } from '../src/world/rashidov';
import { NAVOI } from '../src/world/navoi-street';

fetchMapWith(async (name) => { new Function('mapFile', readFileSync(`public/map/${name}.js`, 'utf8'))((globalThis as unknown as { mapFile: unknown }).mapFile); });
let map: CityMap; beforeAll(async () => { map = new CityMap(await loadStreets()); });

describe('the whole city', () => {
  it('has a way from the centre to every part of it and back', () => {
    const marks = map.raw.places.map((p) => ({ name: p[2], x: p[3] / 10, z: p[4] / 10 })), step = Math.max(1, Math.floor(map.venues.length / 60)); marks.push(...map.venues.filter((_, i) => i % step === 0).map((v) => ({ name: v.name, x: v.x, z: v.z })));
    // Some districts are marked in the middle of a park or a field, away from any street.
    const lost = marks.filter((m) => map.nearest(m.x, m.z, 140, (e) => e.cls !== SERVICE)).filter((m) => !findRoute(map, 0, 120, 0, m.x, m.z) || !findRoute(map, m.x, m.z, 0, 0, 120)); expect(marks.length).toBeGreaterThan(60); expect(lost.map((m) => m.name)).toEqual([]);
  }, 60_000);
  it('puts a car back where it stood, also in the outer lane of the wide ring', () => {
    for (const [x, z] of [[0, 120], [120, 0], [0, -120], [-50, 384], [-700, 310]]) { const a = new Sim(map, () => 0.5), at = (s: Sim, x: number, z: number) => { s.command({ do: 'place', x, z }); return [s.car.x, s.car.z]; }, [px, pz] = at(a, x, z), [qx, qz] = at(a, px, pz); expect(Math.hypot(qx - px, qz - pz), `${x},${z}`).toBeLessThan(1); }
  });
  it('has a square of detail behind every real place', async () => {
    const T = map.city!.tile; for (const v of map.venues) expect(map.exists(Math.floor(v.x / T), Math.floor(v.z / T)), v.name).toBe(true);
    for (const v of map.venues.filter((_, i) => i % 400 === 0)) expect((await loadSquare(Math.floor(v.x / T), Math.floor(v.z / T))).buildings.length, v.name).toBeGreaterThan(0);
  }, 60_000);
  it('has the old trees of Sayilgoh on its paving, and none in the metro entrance', async () => {
    const q = await loadSquare(-1, -1), east = await loadSquare(0, -1), has = (x: number, z: number) => q.trees.some((_, i) => i % 3 === 0 && Math.abs(q.trees[i] / 10 - x) < 0.1 && Math.abs(q.trees[i + 1] / 10 - z) < 0.1);
    expect(ALLEY_TREES.every((t) => has(t.x, t.z))).toBe(true); expect(KIOSKS.length).toBeGreaterThan(15);
    for (let i = 0; i < east.trees.length; i += 3) expect(inMetro(east.trees[i] / 10, east.trees[i + 1] / 10)).toBe(false);
  });
  it('has the fences seen in the panoramas, and no low one before the palace', async () => {
    const fences = [...(await loadSquare(-1, 0)).fences, ...(await loadSquare(-1, -1)).fences, ...(await loadSquare(0, -1)).fences], kinds = new Set(fences.map((f) => f[f.length - 1]));
    for (const { kind } of YARDS) expect(kinds.has(kind)).toBe(true); expect(fences.some((f) => f[f.length - 1] === 4 && f[0] > -250 && f[0] < -150 && f[1] > 3000 && f[1] < 3600)).toBe(false);
  });
  it('stays small enough for any web host', () => { expect(existsSync('public/map/city.js')).toBe(true); const files = readdirSync('public/map'); expect(files.length).toBeLessThan(250); for (const f of files) expect(statSync(`public/map/${f}`).size, f).toBeLessThan(25 * 1024 ** 2); });
  it('keeps the ways down to the metro and the arches of the city off the road', () => {
    for (const m of METROS) for (const u of [0, m.length]) for (const v of [0, m.width]) { const X = m.x + m.dx * u - m.dz * v, Z = m.z + m.dz * u + m.dx * v; expect(map.surface(X, Z), `${X}, ${Z}`).not.toBe(Surf.Road); }
    for (let u = 0; u <= GATE.length; u += 1) expect(map.surface(GATE.x + GATE.dx * u, GATE.z + GATE.dz * u), `arch ${u}`).not.toBe(Surf.Road);
  });
});

describe('buildings made by hand', () => {
  it('never share a name between two streets, or one would take the place of the other', () => {
    const names = [CARVED, AVENUE, PARK, TEMUR, TEMUR_SOUTH, NAVOI, RASHIDOV, HASTIMOM, QUARTER, DRUZHBA, MEGA, SEOUL, KOKCHA, SEBZOR, CHORSU, HOUSES, MILLIY, MINOR, STATION, CHILONZOR, TOWER, YUNUSOBOD, OLIMPIYA].flatMap((street) => Object.keys(street)), twice = names.filter((k, i) => names.indexOf(k) !== i);
    expect(twice).toEqual([]); for (const k of names) expect(SITES[k]).toBeDefined();
  });
});
