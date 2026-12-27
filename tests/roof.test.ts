import { describe, expect, it } from 'vitest';
import { slopes } from '../src/world/carved';
import { Soup } from '../src/world/city';

/** Area covered by the roof as seen from above, its highest point, and whether every piece looks up. */
function seen(ring: number[], rise = 50) {
  const s = new Soup(); slopes(s, ring.map((v) => v * 10), 10, { col: 0xffffff, pitch: 0.5, rise }); let area = 0, top = 0, up = true;
  for (let i = 0; i < s.p.length; i += 9) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = s.p.slice(i, i + 9), a = ((bz - az) * (cx - ax) - (bx - ax) * (cz - az)) / 2; area += a; if (a < -1e-6) up = false; top = Math.max(top, ay, by, cy); }
  return { area, top: top - 10, up };
}
describe('a pitched roof', () => {
  const box = [0, 0, 20, 0, 20, 10, 0, 10], L = [0, 0, 30, 0, 30, 10, 10, 10, 10, 30, 0, 30], U = [0, 0, 40, 0, 40, 30, 28, 30, 28, 10, 12, 10, 12, 30, 0, 30], T = [0, 0, 40, 0, 40, 10, 24, 10, 24, 30, 16, 30, 16, 10, 0, 10];
  it.each([['a box', box, 200, 2.5], ['an L', L, 500, 2.5], ['a U', U, 880, 3], ['a T', T, 560, 2.5]] as const)('covers %s once, without holes, up to its ridge', (_, ring, area, top) => {
    for (const r of [[...ring], [...ring].reduce<number[]>((o, _, i, a) => (i % 2 ? o : [a[i], a[i + 1], ...o]), [])]) { const q = seen(r); expect(q.area).toBeCloseTo(area, 3); expect(q.up).toBe(true); expect(q.top).toBeGreaterThanOrEqual(top - 0.01); expect(q.top).toBeLessThan(top + 1.6); }
  });
  it('is cut flat where it may not rise any more', () => { const q = seen(box, 1); expect(q.top).toBeCloseTo(1, 5); expect(q.area).toBeCloseTo(200, 3); });
});
