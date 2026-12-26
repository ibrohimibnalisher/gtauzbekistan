import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Controls } from '../src/car/physics';
import { Sim, type SimEvent } from '../src/sim';
import { CityMap } from '../src/world/data';
import { wrap } from '../src/world/route';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('public/tashkent-center.json', 'utf8')));
const none: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
let sim: Sim;
const run = (s: number, c: Partial<Controls> | (() => Partial<Controls>) = {}, dt = 1 / 30) => { const ev: SimEvent[] = []; for (let i = 0; i < s / dt; i++) { sim.step(dt, { ...none, ...(typeof c === 'function' ? c() : c) }); ev.push(...sim.drain()); } return ev; };
beforeEach(() => { sim = new Sim(map, rng(7)); sim.command({ do: 'traffic', count: 0 }); });

/** Steers along the navigator's line like a careful driver. */
function chauffeur(): Partial<Controls> {
  const r = sim.route, c = sim.car; if (!r) return { handbrake: true };
  const at = (s: number) => { let i = 0; while (i < r.cum.length - 2 && r.cum[i + 1] < s) i++; const k = Math.min(1, Math.max(0, (s - r.cum[i]) / (r.cum[i + 1] - r.cum[i] || 1))); return [r.pts[2 * i] + (r.pts[2 * i + 2] - r.pts[2 * i]) * k, r.pts[2 * i + 1] + (r.pts[2 * i + 3] - r.pts[2 * i + 1]) * k]; };
  let s = sim.at, best = Infinity; for (let q = Math.max(0, sim.at - 5); q < sim.at + 20; q += 1) { const [x, z] = at(q), d = Math.hypot(x - c.x, z - c.z); if (d < best) { best = d; s = q; } }
  const [x, z] = at(s + 5 + c.u * 0.45), e = wrap(Math.atan2(z - c.z, x - c.x) - c.yaw), [p, q] = at(s + 8 + c.u * 1.6), [p2, q2] = at(s + 14 + c.u * 1.6), bend = Math.abs(wrap(Math.atan2(q2 - q, p2 - p) - c.yaw)), want = Math.max(4.5, 14 - bend * 9);
  return { steer: Math.max(-1, Math.min(1, e * 2.4)), throttle: c.u < want ? 0.6 : 0, brake: c.u > want + 2 ? 0.5 : 0 };
}

describe('game core', () => {
  it('starts on a street, facing along it', () => { expect(map.surface(sim.car.x, sim.car.z)).toBe(1); expect(sim.car.kmh).toBe(0); });
  it('reports a crash and never lets a car through a building', () => {
    const hits: number[] = [];
    for (const yaw of [0, 1, 2, 3, 4, 5]) { sim.command({ do: 'place', x: 150, z: -60 }); sim.car.yaw = yaw; for (const e of run(14, { throttle: 1 }, 1 / 20)) if (e.type === 'crash') hits.push(e.speed); for (const q of [-1.2, 0, 1.2]) expect(map.contacts(sim.car.x + Math.cos(sim.car.yaw) * q, sim.car.z + Math.sin(sim.car.yaw) * q, 0.3)).toHaveLength(0); }
    expect(Math.max(...hits)).toBeGreaterThan(5);
  });
  it('keeps the car inside the city', () => { sim.car.place(1360, 0, 0); run(8, { throttle: 1, nitro: true }); expect(Math.abs(sim.car.x)).toBeLessThan(1387); });
  it.each([['Alay bazaar', 417, -859], ['Mustaqillik', -722, -427], ['State museum', -147, 923]])('leads to %s and says so on arrival', (_n, x, z) => {
    sim.command({ do: 'route', x, z }); expect(sim.route).not.toBeNull(); const at: string[] = [], ev = run(420, () => { const c = sim.car; if (c.kmh < 3 || at.length === 0) at.push(`${c.x.toFixed(1)},${c.z.toFixed(1)}`); return chauffeur(); }, 1 / 20); if (process.env.TRACE) console.info(_n, [...new Set(at)].slice(0, 12).join(' '), sim.time, JSON.stringify(ev)); expect(ev.some((e) => e.type === 'arrived')).toBe(true); expect(ev.filter((e) => e.type === 'crash' && e.speed > 3)).toHaveLength(0);
  });
  it('finds a new way after a wrong turn', () => { sim.command({ do: 'route', x: 417, z: -859 }); const a = sim.route; sim.car.place(-722, -380, 0); expect(run(4).some((e) => e.type === 'rerouted')).toBe(true); expect(sim.route).not.toBe(a); });
  it('holds the cruise speed until the brake is touched', () => {
    sim.car.place(-900, 300, 0); const w = map.contacts; map.contacts = () => []; run(5, { throttle: 1 }); sim.command({ do: 'cruise' }); const v = sim.cruise!; run(6); expect(Math.abs(sim.car.kmh - v)).toBeLessThan(4); run(0.2, { brake: 1 }); map.contacts = w; expect(sim.cruise).toBeNull();
  });
  it('cancels the indicator once the turn is done', () => { const w = map.contacts; map.contacts = () => []; run(3, { throttle: 0.5 }); sim.command({ do: 'right' }); run(2.2, { steer: 0.8, throttle: 0.2 }); expect(sim.lamps.right).toBe(true); run(1.5); map.contacts = w; expect(sim.lamps.right).toBe(false); });
  it('stops the car and its cruise control when the player leaves for the menu', () => {
    sim.car.u = 12; sim.command({ do: 'cruise' }); expect(sim.cruise).not.toBeNull(); const { x, z } = sim.car;
    sim.command({ do: 'halt' }); expect(sim.car.kmh).toBe(0); run(1); expect(Math.hypot(sim.car.x - x, sim.car.z - z)).toBeLessThan(0.1);
  });
  it('lets the city clock run in the menu, but not the game day', () => { const { time } = sim, { day } = sim.career.state; sim.idle(5); expect(sim.time).toBeCloseTo(time + 5); expect(sim.career.state.day).toBe(day); });
  it('puts a lost car back on the road', () => { sim.car.place(40, 20, 0); sim.command({ do: 'reset' }); expect(map.surface(sim.car.x, sim.car.z)).toBe(1); expect(sim.drain()).toContainEqual({ type: 'backOnRoad' }); });
});
