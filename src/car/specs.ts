/** Car data. Dimensions in metres; the model origin is on the ground, midway between the axles. */
export interface CarSpec {
  id: 'mitti' | 'naqsh' | 'malibor';
  maker: string;
  name: string;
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
  /** Printed in the showroom, so they must be what the car really does: tests/physics.test.ts measures them and tells the right number. */
  zeroTo100: number; topSpeed: number;
  /** What it can be painted; the first is how it leaves the factory. Saves hold these numbers: add colours, but do not change them. */
  colors: number[];
}

export const CARS: CarSpec[] = [
  {
    id: 'mitti', maker: 'Dovon', name: 'Mitti',
    length: 3.5, width: 1.5, height: 1.49, wheelbase: 2.34, frontOverhang: 0.62, wheelRadius: 0.27, track: 1.3,
    mass: 860, powerHp: 52, peakTorque: 71, peakTorqueRpm: 4600, redline: 6200,
    gears: [3.82, 2.21, 1.42, 1.03, 0.84], final: 4.44, cda: 0.68, drive: 'front', grip: 0.92, cylinders: 3,
    zeroTo100: 15.5, topSpeed: 144,
    colors: [0xf2efe6, 0xe0a11b, 0x2f8f86, 0xb7352c, 0x9aa3a8, 0x2c4f8a, 0x23282d, 0x5f8f3a, 0xd9622b, 0x8fb8cf, 0x6b1f24, 0xe3cfa4],
  },
  {
    id: 'naqsh', maker: 'Dovon', name: 'Naqsh',
    length: 4.48, width: 1.66, height: 1.4, wheelbase: 2.52, frontOverhang: 0.86, wheelRadius: 0.29, track: 1.42,
    mass: 1130, powerHp: 109, peakTorque: 150, peakTorqueRpm: 4000, redline: 6400,
    gears: [3.55, 2.05, 1.35, 0.97, 0.76], final: 3.94, cda: 0.66, drive: 'front', grip: 0.96, cylinders: 4,
    zeroTo100: 10, topSpeed: 185,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x6b1f24, 0x27485f, 0x8c8471, 0x15181b, 0xb7352c, 0x2f5d46, 0x2c4f8a, 0xd8cdb4, 0x5b3a2a],
  },
  {
    id: 'malibor', maker: 'Chavandoz', name: 'Malibor',
    length: 4.93, width: 1.86, height: 1.46, wheelbase: 2.83, frontOverhang: 0.94, wheelRadius: 0.345, track: 1.59,
    mass: 1490, powerHp: 253, peakTorque: 353, peakTorqueRpm: 3400, redline: 6400,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.2, cda: 0.62, drive: 'front', grip: 1.02, cylinders: 4,
    zeroTo100: 7.3, topSpeed: 215,
    colors: [0x15181b, 0xf3f3f0, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xc9b28a, 0xb9bec1, 0xb3121d, 0x1f4a3a, 0x2456a8, 0x4a2f4f, 0x8a4b22],
  },
];
export const carById = (id: string): CarSpec => CARS.find((c) => c.id === id) ?? CARS[0];
