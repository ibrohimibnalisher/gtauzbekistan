import { describe, expect, it } from 'vitest';
import { lensFor, steerAt } from '../src/touch';

describe('steering with a thumb', () => {
  it('goes straight on in the middle of the pad', () => { expect(steerAt(0)).toBe(0); expect(steerAt(0.09)).toBe(0); });
  it('turns more the farther the thumb is out, alike to both sides', () => { expect(steerAt(0.3)).toBeGreaterThan(0.3); expect(steerAt(0.6)).toBeGreaterThan(steerAt(0.3)); expect(steerAt(-0.6)).toBeCloseTo(-steerAt(0.6)); });
  it('is fully over before the edge, and stays so when the thumb slides off the pad', () => { expect(steerAt(0.8)).toBeCloseTo(1); expect(steerAt(3)).toBe(1); });
});
describe('the lens', () => {
  it('is left alone on a wide picture', () => expect(lensFor(58, 16 / 9)).toBe(58));
  it('opens on an upright phone, but never past 85 degrees', () => { expect(lensFor(58, 0.55)).toBeGreaterThan(70); expect(lensFor(58, 0.3)).toBeLessThan(85); });
});
