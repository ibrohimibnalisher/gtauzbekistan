import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CarBody } from '../src/car/physics';
import { CARS } from '../src/car/specs';
import { castTraffic, PATROL_CAR, Traffic } from '../src/traffic';
import { CityMap, Surf } from '../src/world/data';
import { signalColor } from '../src/world/signals';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
it('flows for four minutes: on the road, apart, stopping at red', () => {
  const t = new Traffic(map, rng(3)), me = new CarBody(CARS[1]); t.target = 40; me.place(40, 300, 0);
  let off = 0, near = 0, all = 0, red = 0, passes = 0, moving = 0; const seen = new Map<object, { arc: number; s: number }>(), dt = 1 / 20, where: string[] = [], bump: string[] = [];
  for (let i = 0; i < 240 / dt; i++) {
    const time = i * dt; t.update(dt, time, me);
    for (const c of t.cars) { const o = seen.get(c), a = c.arcs[0]; if (o && a.signal && o.arc === a.id && o.s < a.signal.s && c.s >= a.signal.s) { passes++; if (signalColor(a.signal.group, a.signal.phase, time) === 'red' && c.v > 1) red++; } seen.set(c, { arc: a.id, s: c.s }); }
    if (i % 10 || i < 400) continue;
    for (const c of t.cars) { all++; if (c.v > 1) moving++; if (Math.abs(c.x) < 1390 && Math.abs(c.z) < 1390 && map.surface(c.x, c.z) !== Surf.Road) { off++; if (off % 40 === 1) where.push(`${c.x | 0},${c.z | 0}`); }
      for (const d of t.cars) if (d !== c && Math.hypot(d.x - c.x, d.z - c.z) < 1.9) { near++; if (near % 40 === 1) bump.push(`${c.x | 0},${c.z | 0}`); } }
  }
  console.log({ all, moving: moving / all, off: off / all, near: near / all, red, passes, where: where.join(' '), bump: bump.join(' ') });
  expect(passes).toBeGreaterThan(20); expect(red / passes).toBeLessThan(0.06); expect(moving / all).toBeGreaterThan(0.35); expect(off / all).toBeLessThan(0.03); expect(near / all).toBeLessThan(0.02);
}, 60000);

describe('the kinds of car on the road', () => {
  it('are a few of many, other ones each game, always with the patrol car, two buses and two lorries', () => {
    const casts = [1, 2, 3, 4, 5].map((seed) => castTraffic(13, rng(seed)));
    for (const cast of casts) { const kinds = cast.map((k) => CARS[k].kind); expect(new Set(cast).size).toBe(17); expect(cast).toContain(PATROL_CAR); expect(kinds.filter((k) => k === 'bus')).toHaveLength(2); expect(kinds.filter((k) => k === 'truck')).toHaveLength(2); }
    expect(new Set(casts.flat()).size).toBeGreaterThan(30);
  });
  it('are the only ones that drive', () => {
    const cast = castTraffic(8, rng(9)), t = new Traffic(map, rng(3), cast), me = new CarBody(CARS[1]); t.target = 40; me.place(40, 300, 0);
    for (let i = 0; i < 60; i++) t.update(1 / 30, i / 30, me); expect(t.cars.length).toBeGreaterThan(30); expect(t.cars.every((c) => cast.includes(c.kind))).toBe(true);
  });
});
