/** Car data. Dimensions in metres; the model origin is on the ground, midway between the axles. */
export interface CarSpec {
  id: 'mitti' | 'naqsh' | 'malibor' | 'damdor' | 'tikan' | 'chaqmoq' | 'qobil' | 'gavhar' | 'yoqut' | 'manzil' | 'izchi' | 'chagalay' | 'chaqqon' | 'yulduz' | 'sarbon' | 'xon';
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
    length: 4.48, width: 1.66, height: 1.4, wheelbase: 2.509, frontOverhang: 0.919, wheelRadius: 0.288, track: 1.514,
    mass: 1130, powerHp: 109, peakTorque: 150, peakTorqueRpm: 4000, redline: 6400,
    gears: [3.55, 2.05, 1.35, 0.97, 0.76], final: 3.94, cda: 0.66, drive: 'front', grip: 0.96, cylinders: 4,
    zeroTo100: 10.0, topSpeed: 185,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x6b1f24, 0x27485f, 0x8c8471, 0x15181b, 0xb7352c, 0x2f5d46, 0x2c4f8a, 0xd8cdb4, 0x5b3a2a],
  },
  {
    id: 'malibor', maker: 'Chavandoz', name: 'Malibor',
    length: 4.93, width: 1.86, height: 1.46, wheelbase: 2.852, frontOverhang: 1.022, wheelRadius: 0.331, track: 1.606,
    mass: 1490, powerHp: 253, peakTorque: 353, peakTorqueRpm: 3400, redline: 6400,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.2, cda: 0.62, drive: 'front', grip: 1.02, cylinders: 4,
    zeroTo100: 7.3, topSpeed: 215,
    colors: [0x15181b, 0xf3f3f0, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xc9b28a, 0xb9bec1, 0xb3121d, 0x1f4a3a, 0x2456a8, 0x4a2f4f, 0x8a4b22],
  },
  {
    id: 'damdor', maker: 'Dovon', name: 'Damdor',
    length: 3.485, width: 1.4, height: 1.9, wheelbase: 1.869, frontOverhang: 0.928, wheelRadius: 0.282, track: 1.221,
    mass: 835, powerHp: 43, peakTorque: 60, peakTorqueRpm: 3500, redline: 5800,
    gears: [3.58, 2.17, 1.35, 0.97, 0.79], final: 5.1, cda: 0.95, drive: 'rear', grip: 0.95, cylinders: 3,
    zeroTo100: 21.8, topSpeed: 115,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'tikan', maker: 'Dovon', name: 'Tikan',
    length: 3.34, width: 1.4, height: 1.395, wheelbase: 2.308, frontOverhang: 0.577, wheelRadius: 0.26, track: 1.214,
    mass: 640, powerHp: 41, peakTorque: 59, peakTorqueRpm: 2500, redline: 5900,
    gears: [3.82, 2.21, 1.42, 1.03, 0.84], final: 4.2, cda: 0.62, drive: 'front', grip: 0.88, cylinders: 3,
    zeroTo100: 15.8, topSpeed: 140,
    colors: [0xb7352c, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'chaqmoq', maker: 'Chavandoz', name: 'Chaqmoq',
    length: 3.64, width: 1.597, height: 1.522, wheelbase: 2.375, frontOverhang: 0.72, wheelRadius: 0.285, track: 1.4,
    mass: 900, powerHp: 81, peakTorque: 108, peakTorqueRpm: 4800, redline: 6400,
    gears: [3.55, 1.95, 1.28, 0.95, 0.76], final: 4.2, cda: 0.7, drive: 'front', grip: 0.94, cylinders: 4,
    zeroTo100: 11.0, topSpeed: 164,
    colors: [0x9db82f, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'qobil', maker: 'Chavandoz', name: 'Qobil',
    length: 4.479, width: 1.735, height: 1.514, wheelbase: 2.62, frontOverhang: 0.86, wheelRadius: 0.305, track: 1.54,
    mass: 1150, powerHp: 106, peakTorque: 134, peakTorqueRpm: 4000, redline: 6300,
    gears: [3.55, 1.95, 1.28, 0.95, 0.76], final: 4.1, cda: 0.72, drive: 'front', grip: 0.95, cylinders: 4,
    zeroTo100: 11.1, topSpeed: 170,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'gavhar', maker: 'Dovon', name: 'Gavhar',
    length: 4.515, width: 1.725, height: 1.445, wheelbase: 2.6, frontOverhang: 0.9, wheelRadius: 0.3, track: 1.53,
    mass: 1220, powerHp: 107, peakTorque: 141, peakTorqueRpm: 3800, redline: 6300,
    gears: [3.55, 1.95, 1.28, 0.95, 0.76], final: 4.0, cda: 0.68, drive: 'front', grip: 0.96, cylinders: 4,
    zeroTo100: 11.2, topSpeed: 180,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'yoqut', maker: 'Chavandoz', name: 'Yoqut',
    length: 4.474, width: 1.73, height: 1.471, wheelbase: 2.6, frontOverhang: 0.87, wheelRadius: 0.312, track: 1.53,
    mass: 1115, powerHp: 132, peakTorque: 190, peakTorqueRpm: 2000, redline: 6200,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 2.9, cda: 0.65, drive: 'front', grip: 0.99, cylinders: 3,
    zeroTo100: 8.8, topSpeed: 185,
    colors: [0x1f5a78, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'manzil', maker: 'Chavandoz', name: 'Manzil',
    length: 4.656, width: 1.798, height: 1.465, wheelbase: 2.64, frontOverhang: 0.93, wheelRadius: 0.318, track: 1.6,
    mass: 1255, powerHp: 113, peakTorque: 141, peakTorqueRpm: 4400, redline: 6400,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.3, cda: 0.66, drive: 'front', grip: 0.99, cylinders: 4,
    zeroTo100: 10.7, topSpeed: 190,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'izchi', maker: 'Chavandoz', name: 'Izchi',
    length: 4.27, width: 1.79, height: 1.602, wheelbase: 2.57, frontOverhang: 0.87, wheelRadius: 0.338, track: 1.59,
    mass: 1270, powerHp: 132, peakTorque: 190, peakTorqueRpm: 2000, redline: 6200,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.3, cda: 0.78, drive: 'front', grip: 1.0, cylinders: 3,
    zeroTo100: 9.5, topSpeed: 184,
    colors: [0x2a6fb5, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'chagalay', maker: 'Bunyod', name: 'Chag‘alay',
    length: 3.78, width: 1.715, height: 1.54, wheelbase: 2.5, frontOverhang: 0.67, wheelRadius: 0.3, track: 1.52,
    mass: 1160, powerHp: 75, peakTorque: 135, peakTorqueRpm: 2500, redline: 6000,
    gears: [3.55, 1.95, 1.28, 0.95, 0.76], final: 4.0, cda: 0.72, drive: 'front', grip: 0.97, cylinders: 3,
    zeroTo100: 12.9, topSpeed: 130,
    colors: [0xc6d62f, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'chaqqon', maker: 'Bunyod', name: 'Chaqqon',
    length: 4.78, width: 1.837, height: 1.495, wheelbase: 2.718, frontOverhang: 0.95, wheelRadius: 0.33, track: 1.64,
    mass: 1515, powerHp: 179, peakTorque: 316, peakTorqueRpm: 2500, redline: 6200,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.0, cda: 0.66, drive: 'front', grip: 1.0, cylinders: 4,
    zeroTo100: 8.1, topSpeed: 185,
    colors: [0x2d4f86, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'yulduz', maker: 'Bunyod', name: 'Yulduz',
    length: 4.31, width: 1.83, height: 1.675, wheelbase: 2.62, frontOverhang: 0.83, wheelRadius: 0.345, track: 1.63,
    mass: 1430, powerHp: 177, peakTorque: 290, peakTorqueRpm: 2500, redline: 6200,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.1, cda: 0.8, drive: 'front', grip: 1.0, cylinders: 4,
    zeroTo100: 8.1, topSpeed: 175,
    colors: [0xb9c4a4, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
  {
    id: 'sarbon', maker: 'Bunyod', name: 'Sarbon',
    length: 4.775, width: 1.89, height: 1.67, wheelbase: 2.765, frontOverhang: 0.93, wheelRadius: 0.365, track: 1.69,
    mass: 1700, powerHp: 197, peakTorque: 325, peakTorqueRpm: 2500, redline: 6200,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.3, cda: 0.82, drive: 'front', grip: 1.0, cylinders: 4,
    zeroTo100: 8.3, topSpeed: 185,
    colors: [0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b, 0x5b3a2a],
  },
  {
    id: 'xon', maker: 'Bunyod', name: 'Xon',
    length: 4.995, width: 1.91, height: 1.495, wheelbase: 2.92, frontOverhang: 0.95, wheelRadius: 0.36, track: 1.71,
    mass: 2020, powerHp: 380, peakTorque: 560, peakTorqueRpm: 3000, redline: 6400,
    gears: [4.45, 2.91, 1.89, 1.45, 1.0, 0.74], final: 3.0, cda: 0.62, drive: 'front', grip: 1.08, cylinders: 4,
    zeroTo100: 6.7, topSpeed: 200,
    colors: [0xb3121d, 0xf4f4f1, 0xb9bec1, 0x23282d, 0x7d8489, 0x7a1220, 0x1e3a5c, 0xb7352c, 0x2456a8, 0xd8cdb4, 0x1f4a3a, 0x15181b],
  },
];
export const carById = (id: string): CarSpec => CARS.find((c) => c.id === id) ?? CARS[0];
