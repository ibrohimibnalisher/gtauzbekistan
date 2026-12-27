import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROWS } from '../src/car/catalog';
import credits from '../src/car/credits.json';
import { fetchCarsWith, loadCar, loaded, unload } from '../src/car/ready';
import { CARS } from '../src/car/specs';

/** What a car's script calls when it is run. */
const carFile = (globalThis as unknown as { carFile: (...a: unknown[]) => void }).carFile;
fetchCarsWith(async (name) => { new Function('carFile', readFileSync(`public/cars/${name}.js`, 'utf8'))(carFile); });

describe('the list of cars', () => {
  it('has a model in both levels, and an author, for every car and for nothing else', () => {
    const ids = CARS.map((c) => c.id).sort(); expect(new Set(ids).size).toBe(ids.length); expect(new Set(ROWS.map((r) => r[2])).size).toBe(ids.length);
    expect(readdirSync('public/cars').sort()).toEqual(ids.flatMap((id) => [`${id}-light.js`, `${id}.js`]).sort()); expect(credits.map((c) => c[0]).sort()).toEqual(ids);
  });
  it('holds more than a hundred cars, with buses and lorries', () => {
    const count = (kind: string) => CARS.filter((c) => c.kind === kind).length; expect(CARS.length).toBeGreaterThan(104); expect(count('bus')).toBeGreaterThan(5); expect(count('truck')).toBeGreaterThan(10);
  });
});

describe.each(CARS.map((c) => c.id))('%s', (id) => {
  it('unpacks into a car of the promised size, on its wheels, with the driver inside', async () => {
    const spec = CARS.find((c) => c.id === id)!, nose = spec.wheelbase / 2 + spec.frontOverhang;
    for (const level of ['fine', 'light'] as const) {
      const { meta, pieces } = await loadCar(id, level); let low = Infinity, high = -Infinity, front = -Infinity, back = Infinity, triangles = 0;
      for (const { on, part, geometry } of pieces) { triangles += geometry.index!.count / 3; if (on !== 'body' || part === 'steer') continue; geometry.computeBoundingBox(); const b = geometry.boundingBox!; low = Math.min(low, b.min.y); high = Math.max(high, b.max.y); front = Math.max(front, b.max.x); back = Math.min(back, b.min.x); }
      expect(Math.abs(front - back - spec.length)).toBeLessThan(0.3); expect(Math.abs(front - nose)).toBeLessThan(0.3); expect(low).toBeGreaterThan(-0.12); expect(high).toBeGreaterThan(spec.height * 0.8);
      expect(pieces.some((p) => p.on === 'wheel0')).toBe(true); expect(meta.axles.length).toBeGreaterThan(1); expect(triangles).toBeLessThan(level === 'fine' ? 115_000 : 21_100);
      const [x, y, z] = meta.eye; expect(x).toBeLessThan(nose); expect(x).toBeGreaterThan(back); expect(y).toBeGreaterThan(0.7); expect(y).toBeLessThan(spec.height); expect(Math.abs(z)).toBeLessThan(spec.width / 2);
      unload(id, level); expect(loaded(id, level)).toBeUndefined();
    }
  });
});
