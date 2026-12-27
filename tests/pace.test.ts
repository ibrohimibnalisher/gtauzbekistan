import { describe, expect, it } from 'vitest';
import { Pace, PLAINEST } from '../src/pace';

/** Plays `s` seconds on a machine that needs `cost` milliseconds a frame, on a screen of 60 pictures a second. */
const play = (p: Pace, s: number, cost: (p: Pace, frame: number) => number) => { let t = 0; for (let i = 0; t < s; i++) { const dt = Math.max(1 / 60, cost(p, i) / 1000); p.tick(dt); t += dt; } };

describe('keeping play smooth', () => {
  it('leaves a fast machine the sharpest picture, stutters or not', () => { const p = new Pace(0.7, 1.5); play(p, 60, (_, i) => (i % 40 === 0 ? 90 : 9)); expect(p.ratio).toBe(1.5); expect(p.plain).toBe(0); });
  it('draws less sharply where pixels are what costs the time', () => { const p = new Pace(0.7, 1.5); play(p, 60, (q) => 3 + 14 * q.ratio ** 2); expect(p.ratio).toBeLessThan(1.3); expect(p.ratio).toBeGreaterThan(0.9); expect(p.plain).toBe(0); });
  it('keeps the picture sharp and the city plainer where the number of things costs the time', () => { const p = new Pace(0.7, 1); play(p, 60, (q) => 32 - q.plain * 2); expect(p.plain).toBe(PLAINEST); expect(p.ratio).toBeGreaterThan(0.8); });
  it('stops at the least sharpness and settles', () => { const p = new Pace(0.7, 1.5); play(p, 120, (q) => 10 + 60 * q.ratio ** 2); expect(p.ratio).toBe(0.7); let changes = 0; for (let i = 0; i < 600; i++) if (p.tick(0.04)) changes++; expect(changes).toBeLessThanOrEqual(2); });
});
