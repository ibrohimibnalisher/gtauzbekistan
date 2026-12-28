import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BONES, FILMS, PARENTS, Pose } from '../src/people/moves';
import { LOOKS, OFFICER } from '../src/person';
import { CAST } from '../src/story/cast';

describe('people', () => {
  it('has a model for everybody', () => {
    for (const l of [...LOOKS, OFFICER, ...Object.values(CAST).map((c) => c.look)]) {
      const f = `public/people/${l.body}.js`; expect(existsSync(f), f).toBe(true); const head = JSON.parse(readFileSync(f, 'utf8').match(/^personFile\("\w+",(\{.*?\}\]\}),"/)![1]); expect(head.joints).toHaveLength(BONES.length);
    }
  });
  it('has every bone after its parent', () => PARENTS.forEach((p, k) => expect(p).toBeLessThan(k)));
  it('moves without a jump, also where a loop starts anew', () => {
    for (const move of ['walk', 'brisk', 'run', 'stand'] as const) {
      const a = new Pose(), b = new Pose(), n = FILMS[move].frames; for (let i = 0; i < n; i++) { a.start().add(move, i / n, 1); b.start().add(move, (i + 1) / n, 1); a.turns.forEach((q, k) => expect(q.angleTo(b.turns[k]), `${move} ${i} ${BONES[k]}`).toBeLessThan(0.6)); }
    }
  });
  it('mixes moves by their weights', () => { const p = new Pose(); p.start().add('walk', 0, 0.5).add('run', 0, 0.5); const w = new Pose(); w.start().add('walk', 0, 1); const r = new Pose(); r.start().add('run', 0, 1); expect(p.hips.y).toBeCloseTo((w.hips.y + r.hips.y) / 2); });
});
