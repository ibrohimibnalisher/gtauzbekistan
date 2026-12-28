import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Detail } from '../src/world/data';
import { railway } from '../src/world/railway';

const plain = new THREE.MeshStandardMaterial(), box = (raw: Partial<Detail>) => { const [m] = railway(raw as Detail, 700, 1400, plain); m.geometry.computeBoundingBox(); return { m, b: m.geometry.boundingBox! }; };
describe('the bridge of the metro', () => {
  it('draws nothing where there is no railway', () => { expect(railway({} as Detail, 0, 0, plain)).toEqual([]); });
  it('keeps a deck at its height and width, counted from the corner of the square', () => {
    const { m, b } = box({ decks: [[0, 7000, 14100, 100, 27, 27, 7500, 14100, 100, 27, 27]] });
    expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true); expect(b.min.x).toBeCloseTo(0); expect(b.max.x).toBeCloseTo(50); expect(b.min.y).toBeCloseTo(8); expect(b.max.y).toBeCloseTo(11.15);
    expect((b.min.z + b.max.z) / 2).toBeCloseTo(10); expect(b.max.z - b.min.z).toBeGreaterThan(5.4); expect(b.max.z - b.min.z).toBeLessThan(6);
  });
  it('stands pillars on the ground, two shafts under a wide bridge', () => {
    const one = box({ piers: [[7100, 14100, 0, 100, 54, 0]] }), two = box({ piers: [[7100, 14100, 0, 100, 100, 1]] });
    expect(one.b.min.y).toBe(0); expect(one.b.max.y).toBeLessThan(11.5); expect(two.m.geometry.getAttribute('position').count).toBeGreaterThan(one.m.geometry.getAttribute('position').count); expect(two.b.max.z - two.b.min.z).toBeGreaterThan(9.9);
  });
  it('turns a station with its line', () => { const { b } = box({ halls: [[7500, 14500, 90, 100, 1, 1]] }); expect(b.max.z - b.min.z).toBeGreaterThan(109); expect(b.max.x - b.min.x).toBeLessThan(24); expect(b.min.y).toBeCloseTo(0); });
});
