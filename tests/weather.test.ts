import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { Sim } from '../src/sim';
import { totals } from '../src/taxi/record';
import { tashkentWeather, weatherOf, type Weather } from '../src/weather';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const answer = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));

describe('weather', () => {
  it('reads the codes of the forecast', () => {
    expect([[0, 0], [3, 100], [45, 90], [53, 90], [65, 100], [73, 100], [81, 80], [86, 100], [95, 100]].map(([c, k]) => weatherOf(c, k))).toEqual(['clear', 'cloudy', 'fog', 'rain', 'rain', 'snow', 'rain', 'snow', 'rain']);
  });
  it('is unknown rather than wrong when the service does not answer', async () => {
    expect(await tashkentWeather(answer({ current: { weather_code: 71, cloud_cover: 100 } }))).toBe('snow');
    expect(await tashkentWeather(answer({}))).toBeNull(); expect(await tashkentWeather(answer({ current: { weather_code: 1, cloud_cover: 0 } }, false))).toBeNull();
    expect(await tashkentWeather((async () => { throw new TypeError('blocked'); }) as unknown as typeof fetch)).toBeNull();
  });
  it('makes braking longer on a wet road and longest on snow', () => {
    const way = (is: Weather) => {
      const sim = new Sim(map, rng(3), { career: new Career([]), places: [] }); sim.command({ do: 'traffic', count: 0 }); sim.command({ do: 'weather', is }); sim.car.u = 15; const { x, z } = sim.car;
      for (let i = 0; i < 300 && sim.car.u > 0.3; i++) sim.step(1 / 30, { throttle: 0, brake: 1, steer: 0, handbrake: false, nitro: false }); return Math.hypot(sim.car.x - x, sim.car.z - z);
    };
    const [dry, wet, snow] = [way('clear'), way('rain'), way('snow')]; expect(wet).toBeGreaterThan(dry * 1.1); expect(snow).toBeGreaterThan(wet * 1.1);
  });
});

describe('a rent that runs out on the road', () => {
  it('puts the player into their own car where they are', () => {
    const career = new Career([]); career.rentCar('naqsh'); career.earn({ money: -career.state.money, xp: 0 }); const sim = new Sim(map, rng(3), { career, places: [] }); sim.command({ do: 'traffic', count: 0 }); expect(sim.car.spec.id).toBe('naqsh');
    const { x, z } = sim.car; career.state.rent!.until = career.state.day; sim.step(1 / 30, { throttle: 0, brake: 0, steer: 0, handbrake: true, nitro: false });
    expect(sim.car.spec.id).toBe('tikan'); expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(1); expect(sim.drain().map((e) => e.type)).toContain('rentEnded');
  });
});

describe('totals of taxi work', () => {
  it('add up all services and put the busiest first', () => {
    expect(totals({ practised: true, services: { toychoq: { ratings: [5], trips: 2, km: 4.5, earned: 9000 }, xurjun: { ratings: [5], trips: 3, km: 6, earned: 12_000 }, girot: { ratings: [1], trips: 0, km: 0, earned: 0 } } }))
      .toEqual({ trips: 5, km: 10.5, earned: 21_000, services: [{ id: 'xurjun', trips: 3 }, { id: 'toychoq', trips: 2 }] });
  });
});
