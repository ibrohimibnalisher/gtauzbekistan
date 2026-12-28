import * as THREE from 'three';

/** Where a mesh of a car goes: the body, or the front and the rear wheels of a lorry; other cars have one kind of wheel. */
type On = 'body' | 'wheel0' | 'wheel1';
/** A mesh as tools/cars/pack-ready.mjs stores it. */
interface Packed { on: On; part: string; scale: number; vertices: number; corners: number; color?: [number, number, number]; uv?: [number, number, number, number] }
/** What tools/cars/ready.py measured, in metres. */
export interface Meta {
  axles: number[]; radius: number; track: number; eye: [number, number, number];   plates: [front: [x: number, y: number], rear: [x: number, y: number]]; glow: [x: number, y: number, z: number] | null; glowback: [x: number, y: number, z: number] | null;
  /** The driver's own steering wheel, taken out of the cabin. */
  steering?: { at: [number, number, number]; axes: [number, number, number][] } | null;
  /** The model has no cabin worth looking at: the game puts a plain one round the eye. */
  cockpit?: true | 'alone';
  gauges?: [x: number, y: number, lean: number, width: number];
}
export interface Piece { on: On; part: string; geometry: THREE.BufferGeometry }
export interface ReadyCar { meta: Meta; pieces: Piece[]; pictures: Record<string, THREE.Texture> }
export type Level = 'fine' | 'light';
interface File { head: { meta: Meta; meshes: Packed[] }; body: string; pictures: Record<string, string> }

const cars = new Map<string, ReadyCar>(), coming = new Map<string, Promise<ReadyCar>>(), files = new Map<string, File>();
(globalThis as unknown as { carFile: unknown }).carFile = (name: string, head: File['head'], body: string, pictures: File['pictures']) => { files.set(name, { head, body, pictures }); };

/** Each car is a script of its own: scripts also load beside a page that was opened from a folder, where fetch does not. */
let fetchFile = (name: string) => new Promise<void>((done, fail) => {
  const s = document.createElement('script'); s.src = `cars/${name}.js`; s.onload = () => { s.remove(); done(); }; s.onerror = () => { s.remove(); fail(new Error(`cars/${name}.js`)); }; document.head.append(s);
});
export const fetchCarsWith = (f: typeof fetchFile) => { fetchFile = f; };

export const bytesOf = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
export const inflate = async (b: Uint8Array<ArrayBuffer>) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
/** Undoes `planes` in pack-ready.mjs. */
export function unplane(b: Uint8Array, at: number, count: number, step: number, wide: 1 | 2 | 4): Uint8Array | Uint16Array | Uint32Array {
  const U = wide === 1 ? Uint8Array : wide === 2 ? Uint16Array : Uint32Array, total = count * step, d = new U(total), out = new U(total);
  for (let p = 0; p < wide; p++) for (let i = 0; i < total; i++) d[i] += b[at + p * total + i] * 2 ** (8 * p);
  for (let k = 0; k < step; k++) for (let i = 0, was = 0; i < count; i++) { out[i * step + k] = d[k * count + i] + was; was = out[i * step + k]; }
  return out;
}
const linear = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);

async function unpack({ head, body, pictures }: File): Promise<ReadyCar> {
  const b = await inflate(bytesOf(body)); let at = 0; const take = (count: number, step: number, wide: 1 | 2 | 4) => { const r = unplane(b, at, count, step, wide); at += count * step * wide; return r; };
  const pieces = head.meshes.map((m): Piece => {
    const n = m.vertices, P = new Int16Array(take(n, 3, 2).buffer as ArrayBuffer), N = new Int8Array(take(n, 3, 1).buffer as ArrayBuffer), C = m.color ? null : take(n, 3, 1), T = m.uv ? take(n, 2, 2) : null, I = take(m.corners, 1, n > 65535 ? 4 : 2);
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { p[i] = P[i] * m.scale; q[i] = N[i] / 127; c[i] = linear[C ? C[i] : m.color![i % 3]]; }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('normal', new THREE.BufferAttribute(q, 3)).setAttribute('color', new THREE.BufferAttribute(c, 3)).setIndex(new THREE.BufferAttribute(I, 1));
    if (T && m.uv) { const [u0, v0, u1, v1] = m.uv, t = new Float32Array(n * 2); for (let i = 0; i < n; i++) { t[i * 2] = u0 + (T[i * 2] / 65535) * (u1 - u0); t[i * 2 + 1] = v0 + (T[i * 2 + 1] / 65535) * (v1 - v0); } g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); }
    return { on: m.on, part: m.part, geometry: g };
  });
  const maps: ReadyCar['pictures'] = {};
  await Promise.all(Object.entries(pictures).map(async ([k, base64]) => {
    if (typeof createImageBitmap === 'undefined') return; const t = new THREE.Texture(await createImageBitmap(new Blob([bytesOf(base64)], { type: 'image/webp' })));
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; maps[k] = t;
  }));
  return { meta: head.meta, pieces, pictures: maps };
}

const nameOf = (id: string, level: Level) => (level === 'fine' ? id : `${id}-light`);
export function loadCar(id: string, level: Level): Promise<ReadyCar> {
  const key = `${id}/${level}`; let p = coming.get(key);
  if (!p) { p = fetchFile(nameOf(id, level)).then(async () => { const f = files.get(key); if (!f) throw new Error(key); files.delete(key); const car = await unpack(f); cars.set(key, car); return car; }); p.catch(() => coming.delete(key)); coming.set(key, p); }
  return p;
}
/** A car that has been loaded already. */
export const loaded = (id: string, level: Level): ReadyCar | undefined => cars.get(`${id}/${level}`);
/** Forgets a car, so that a long look round the showroom does not fill the memory. */
export function unload(id: string, level: Level) { const key = `${id}/${level}`, car = cars.get(key); if (!car) return; for (const p of car.pieces) p.geometry.dispose(); for (const t of Object.values(car.pictures)) { t.dispose(); (t.image as ImageBitmap | null)?.close?.(); } cars.delete(key); coming.delete(key); }
