import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { bakedBody, bakedSeat, bakedWheel, CAR_CREDITS, readBakedCars } from '../src/car/baked';
import { carById } from '../src/car/specs';

describe('Ready-made cars', () => {
  beforeAll(() => { const b = readFileSync('public/cars.bin'); readBakedCars(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); });
  for (const { car } of CAR_CREDITS) it(`${car} is as big as its data say and has all that the game lights up`, () => {
    const spec = carById(car), body = bakedBody(spec, true)!, wheel = bakedWheel(spec, true)!, near = (a: number, b: number) => expect(Math.abs(a - b), `${a.toFixed(3)} for ${b}`).toBeLessThan(0.03);
    for (const part of ['paint', 'glass', 'cabin', 'head', 'tail', 'brake', 'amberL', 'amberR', 'plate', 'plateRear'] as const) expect(body[part]?.attributes.position.count, part).toBeGreaterThan(0);
    const boxes = Object.entries(body).filter(([k]) => !k.startsWith('plate')).map(([, g]) => { g.computeBoundingBox(); return g.boundingBox!; });
    const nose = Math.max(...boxes.map((b) => b.max.x)), tail = Math.min(...boxes.map((b) => b.min.x)); near(nose, spec.wheelbase / 2 + spec.frontOverhang); near(nose - tail, spec.length);
    wheel.tyre.computeBoundingBox(); near(wheel.tyre.boundingBox!.max.y, spec.wheelRadius); expect(bakedSeat(spec)).not.toBeNull();
  });
  it('are light in the traffic', () => { for (const { car } of CAR_CREDITS) { const count = Object.values(bakedBody(carById(car), false)!).reduce((n, g) => n + g.attributes.position.count / 3, 0); expect(count).toBeLessThan(16000); } });
});
