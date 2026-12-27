import { ROWS, type CarKind } from './catalog';
import measured from './measured.json';

/** Car data. Dimensions in metres; the model origin is on the ground, midway between the axles. */
export interface CarSpec {
  id: string;
  maker: string;
  name: string;
  kind: CarKind;
  length: number; width: number; height: number;
  wheelbase: number;
  /** Distance from the front axle to the nose. */
  frontOverhang: number;
  wheelRadius: number; track: number;
  mass: number;
  powerHp: number; peakTorque: number; peakTorqueRpm: number; redline: number;
  gears: number[]; final: number;
  cda: number;
  drive: 'front' | 'rear';
  grip: number;
  cylinders: number;
  /** Printed in the showroom, so they must be what the car really does: tests/physics.test.ts measures them. Lorries that never get to 100 have no time. */
  zeroTo100: number | null; topSpeed: number;
  /** What it can be painted; the first is how it leaves the factory. Saves hold these numbers: add colours, but do not change them. A car whose colour is part of its pictures has only the one. */
  colors: number[];
}
/** What tools/cars/measure.mjs found: sizes of the model and how fast the finished car is. */
export interface Measured { length: number; width: number; height: number; wheelbase: number; frontOverhang: number; wheelRadius: number; track: number; hue: number | null; zeroTo100?: number | null; topSpeed?: number }

const FIVE = [3.55, 1.95, 1.28, 0.95, 0.76], SIX = [4.45, 2.91, 1.89, 1.45, 1, 0.74], MANY = [9.2, 6.1, 4.2, 2.95, 2.1, 1.5, 1.08, 0.78];
const PALETTE = [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a];
/** Cars that were tuned by hand. */
const TUNED: Record<string, Partial<CarSpec>> = {
  naqsh: { gears: [3.55, 2.05, 1.35, 0.97, 0.76], final: 3.94, cda: 0.66, grip: 0.96, colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x6b1f24, 0x27485f, 0x8c8471, 0x15181b, 0xb7352c, 0x2f5d46, 0x2c4f8a, 0xd8cdb4, 0x5b3a2a] },
  malibor: { peakTorqueRpm: 3400, gears: SIX, final: 3.2, cda: 0.62, grip: 1.02, colors: [0x15181b, 0xf3f3f0, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xc9b28a, 0xb9bec1, 0xb3121d, 0x1f4a3a, 0x2456a8, 0x4a2f4f, 0x8a4b22] },
  damdor: { peakTorqueRpm: 3500, redline: 5800, gears: [3.58, 2.17, 1.35, 0.97, 0.79], final: 5.1, cda: 0.95, grip: 0.95, colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a] },
  tikan: { peakTorqueRpm: 2500, redline: 5900, gears: [3.82, 2.21, 1.42, 1.03, 0.84], final: 4.2, cda: 0.62, grip: 0.88, colors: [0xb7352c, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a] },
  gavhar: { peakTorqueRpm: 3800, redline: 6300, gears: FIVE, final: 4, cda: 0.68, grip: 0.96, colors: PALETTE },
};

const SIZES = measured as unknown as Record<string, Measured>;
export const CARS: CarSpec[] = ROWS.map(([id, maker, name, kind, powerHp, peakTorque, mass, drive, topSpeed, price, , , , cylinders], i) => {
  const { hue, ...size } = SIZES[id], heavy = kind === 'truck' || kind === 'bus', diesel = !heavy && peakTorque > powerHp * 1.7, strong = powerHp > 280;
  const redline = heavy ? 2500 : diesel ? 4600 : strong ? 6900 : 6400, gears = heavy ? MANY : strong || diesel ? SIX : FIVE;
  // In the last gear the engine turns at about its best when the car is at its fastest.
  const final = +((redline * 0.93 * Math.PI * size.wheelRadius) / (30 * (topSpeed / 3.6) * gears[gears.length - 1])).toFixed(2);
  const first = (i * 5) % PALETTE.length;
  return {
    id, maker, name, kind, powerHp, peakTorque, mass, drive, cylinders, redline, gears, final, topSpeed, zeroTo100: null, ...size,
    peakTorqueRpm: heavy ? 1300 : diesel ? 2000 : strong ? 3500 : 4000, cda: +(size.width * Math.min(size.height, 3.6) * (heavy ? 0.6 : kind === 'suv' || kind === 'van' ? 0.32 : 0.26)).toFixed(2),
    grip: heavy ? 0.85 : kind === 'sport' ? (powerHp > 400 ? 1.28 : 1.12) : +Math.min(1.08, 0.9 + price / 6e6 + powerHp / 5000).toFixed(2),
    colors: hue === null ? [...PALETTE.slice(first), ...PALETTE.slice(0, first)] : [hue], ...TUNED[id],
  };
});
const BY_ID = new Map(CARS.map((c) => [c.id, c]));
export const carById = (id: string): CarSpec => BY_ID.get(id) ?? CARS[0];
