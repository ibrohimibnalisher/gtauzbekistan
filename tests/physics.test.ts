import { describe, expect, it } from 'vitest';
import { CarBody, type Controls } from '../src/car/physics';
import { CARS } from '../src/car/specs';
const C = (o: Partial<Controls> = {}): Controls => ({ throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false, ...o });
const run = (b: CarBody, t: number, c: Controls, f?: (t: number) => boolean | void) => { for (let i = 0; i < t * 60; i++) { b.update(1 / 60, c); if (f?.(i / 60)) return i / 60; } return t; };

describe.each(CARS)('$name', (spec) => {
  // The showroom prints these numbers, so they must be what the car does: measured at full throttle on a flat road.
  it('drives exactly as its data promises', () => {
    const b = new CarBody(spec), t = run(b, 100, C({ throttle: 1 }), () => b.kmh >= 100);
    if (spec.zeroTo100 === null) expect(b.kmh).toBeLessThan(100); else expect(Math.abs(t - spec.zeroTo100), `0-100 in ${t.toFixed(2)} s`).toBeLessThan(0.1);
    run(b, 120, C({ throttle: 1 })); expect(Math.abs(b.kmh - spec.topSpeed), `top speed ${b.kmh.toFixed(1)}`).toBeLessThan(1);
    let hp = 0; for (let rpm = 900; rpm <= spec.redline; rpm += 10) hp = Math.max(hp, (b.torque(rpm) * rpm * Math.PI) / 30 / 745.7);
    expect(Math.abs(hp - spec.powerHp), `power ${hp.toFixed(1)}`).toBeLessThan(0.5);
  });
  it('brakes from 60 km/h in a believable distance', () => {
    const b = new CarBody(spec); b.u = 60 / 3.6;
    run(b, 6, C({ brake: 1 }), () => b.u <= 0.05);
    expect(b.x).toBeGreaterThan(12); expect(b.x).toBeLessThan(22);
  });
  it('turns right with positive steer and stays stable at speed', () => {
    const b = new CarBody(spec); b.u = 80 / 3.6;
    run(b, 1.5, C({ steer: 1, throttle: 0.3 }));
    expect(b.yaw).toBeGreaterThan(0.3); expect(b.z).toBeGreaterThan(0);
    expect(Math.abs(b.v)).toBeLessThan(5);
    run(b, 2, C()); expect(Math.abs(b.r)).toBeLessThan(0.05);
  });
  it('slides on the handbrake', () => {
    const a = new CarBody(spec), b = new CarBody(spec); a.u = b.u = 55 / 3.6;
    run(a, 0.9, C({ steer: 1 })); run(b, 0.9, C({ steer: 1, handbrake: true }));
    expect(b.yaw).toBeGreaterThan(a.yaw); expect(b.slip).toBeGreaterThan(0.3);
  });
  it('reverses with the brake after stopping, and stands still when left alone', () => {
    const b = new CarBody(spec);
    run(b, 1, C()); expect(b.x).toBe(0);
    run(b, 2, C({ brake: 1 })); expect(b.u).toBeLessThan(-1);
  });
  it('is stopped by a wall and never gains energy', () => {
    const b = new CarBody(spec); b.u = 15;
    const hit = b.collide(2, 0, -1, 0, 0.1);
    expect(hit).toBeCloseTo(15, 0); expect(Math.hypot(b.u, b.v)).toBeLessThan(5);
  });
});
