import * as THREE from 'three';
import type { Part, Parts } from './body';
import type { CarSpec } from './specs';

/** A mesh as tools/cars/pack.mjs stores it: 16-bit positions, 8-bit normals and corners that share them. */
interface Packed { scale: number; vertices: number; corners: number; at: number; up: number; index: number }
type V3 = [number, number, number];
interface Level { body: Partial<Record<Part, Packed>>; wheel: { tyre: Packed; rim: Packed; dark?: Packed; steer?: Packed } }
type Cars = Partial<Record<CarSpec['id'], { fine: Level; light: Level; steer: { at: V3; axes: [V3, V3, V3] } | null }>>;

let cars: Cars = {}, bytes = new ArrayBuffer(0), start = 0;
/** Takes the text of public/cars.json, the meshes in base64. It holds the cars that are ready-made models; body.ts draws the others. */
export function readBakedCars(base64: string) {
  const file = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
  const head = new DataView(file).getUint32(0, true); cars = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, head))); bytes = file; start = 4 + head;
}

/** Spelled out triangle by triangle, as the damage and the merging of parts want it. */
function unpack({ scale, vertices, corners, at, up, index }: Packed): THREE.BufferGeometry {
  const P = new Int16Array(bytes, start + at, vertices * 3), N = new Int8Array(bytes, start + up, vertices * 3), I = vertices > 65535 ? new Uint32Array(bytes, start + index, corners) : new Uint16Array(bytes, start + index, corners);
  const p = new Float32Array(corners * 3), n = new Float32Array(corners * 3);
  for (let i = 0; i < corners; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[I[i] * 3 + k] * scale; n[i * 3 + k] = N[I[i] * 3 + k] / 127; }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('normal', new THREE.BufferAttribute(n, 3));
}

/** Where the number plates hang: x, y, how far the top leans back, z. */
type Hung = [x: number, y: number, lean: number, z?: number];
const PLATES: Partial<Record<CarSpec['id'], [front: Hung, rear: Hung]>> = {
  naqsh: [[2.19, 0.42, 0], [-2.3, 0.72, 0]], malibor: [[2.46, 0.42, 0], [-2.46, 0.78, 0]], damdor: [[1.885, 0.49, 0], [-1.63, 0.6, 0]], tikan: [[1.74, 0.4, 0], [-1.62, 0.6, 0]],
};

export function bakedBody(spec: CarSpec, fine: boolean): Parts | null {
  const car = cars[spec.id]; if (!car) return null;
  const parts: Parts = {}; for (const [k, m] of Object.entries((fine ? car.fine : car.light).body)) parts[k as Part] = unpack(m);
  PLATES[spec.id]?.forEach(([x, y, lean, z = 0], i) => { const s = i ? -1 : 1; parts[i ? 'plateRear' : 'plate'] = new THREE.PlaneGeometry(0.5, 0.11).rotateX(-lean).rotateY((s * Math.PI) / 2).translate(x, y, z).toNonIndexed(); });
  return parts;
}
export function bakedWheel(spec: CarSpec, fine: boolean): { tyre: THREE.BufferGeometry; rim: THREE.BufferGeometry; dark: THREE.BufferGeometry } | null {
  const car = cars[spec.id]; if (!car) return null; const { tyre, rim, dark } = (fine ? car.fine : car.light).wheel;
  return { tyre: unpack(tyre), rim: unpack(rim), dark: dark ? unpack(dark) : new THREE.CircleGeometry(spec.wheelRadius * 0.9, 20).rotateY(Math.PI).deleteAttribute('uv').toNonIndexed() };
}

/** The driver's place. `gauges`: x, y, how far the top leans back, width. */
export interface Seat {
  eye: V3; gauges: [x: number, y: number, lean: number, width: number];
  /** From where on a plain steering wheel would stick in the dashboard. */
  reach: number;
  /** A ready-made model, whose sheet metal can be seen from inside. */
  ready: boolean;
  /** The car's own steering wheel, and the turn from its axes to the car's; without one the car gets a plain one. */
  wheel: { geometry: THREE.BufferGeometry; at: V3; turn: THREE.Matrix4 } | null;
}
const SEATS: Partial<Record<CarSpec['id'], Pick<Seat, 'eye' | 'gauges'>>> = {
  naqsh: { eye: [-0.1, 1.12, -0.39], gauges: [0.6, 0.93, 0.12, 0.33] }, malibor: { eye: [-0.26, 1.17, -0.37], gauges: [0.5, 0.985, 0.2, 0.24] },
  damdor: { eye: [0.62, 1.42, -0.33], gauges: [1.31, 1.16, 0.3, 0.28] }, tikan: { eye: [0.05, 1.12, -0.31], gauges: [0.625, 0.925, 0.12, 0.25] },
};
export function bakedSeat(spec: CarSpec): Seat | null {
  const car = cars[spec.id], seat = SEATS[spec.id]; if (!car || !seat) return null; const { steer } = car, { wheel } = car.fine;
  return { ...seat, reach: seat.gauges[0] - 0.08, ready: true, wheel: steer && wheel.steer ? { geometry: unpack(wheel.steer), at: steer.at, turn: new THREE.Matrix4().makeBasis(...(steer.axes.map((v) => new THREE.Vector3(...v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])) } : null };
}

/** The models are free to use under CC BY 4.0 as long as their authors are named. The titles are the authors' own. */
export const CAR_CREDITS = [
  { car: 'naqsh', title: 'Daewoo - Nexia\\Cielo', author: 'sMoKi (SevKa)', url: 'https://sketchfab.com/3d-models/90006f59fd594d2b95f1469f651491f1' },
  { car: 'malibor', title: 'Chevrolet Malibu Premier 2022', author: 'Type_S', url: 'https://sketchfab.com/3d-models/55aa80115ee04aa79c802f3baf454326' },
  { car: 'damdor', title: 'Chevrolet Damas', author: 'own.guest', url: 'https://sketchfab.com/3d-models/70f8556e4b3840e7b975f0e000b54757' },
  { car: 'tikan', title: 'Tico car', author: 'Jamshidbek', url: 'https://sketchfab.com/3d-models/d9c29cddd29847b49682be539fa79cfc' },
] as const;
