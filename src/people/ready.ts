import * as THREE from 'three';
import { bytesOf, inflate, unplane } from '../car/ready';

/** Who tools/people/list.json has: one file each in public/people. */
export type Body = 'hero' | 'sweater' | 'elder' | 'vest' | 'shirt' | 'track' | 'argyle' | 'clerk' | 'hoodie' | 'suit'
  | 'skirt' | 'blazer' | 'scarf' | 'tee' | 'cardigan' | 'blouse' | 'teacher' | 'doctor' | 'officer';
type Part = 'skin' | 'hair';
interface Packed { part: Part; vertices: number; corners: number; uv: [number, number, number, number] }
interface Head { /** Where each bone of moves.json is at rest, in metres. */ joints: [number, number, number][]; /** How bright the cloth of the coat is in the picture. */ light: number; meshes: Packed[] }
interface File { head: Head; body: string; pictures: Record<string, string> }
export interface ReadyPerson { joints: THREE.Vector3[]; light: number; pieces: { part: Part; geometry: THREE.BufferGeometry }[]; pictures: Partial<Record<Part, THREE.Texture>>; /** The middle of the top of the head. */ crown: THREE.Vector3 }

const files = new Map<string, File>(), coming = new Map<Body, Promise<ReadyPerson>>(), people = new Map<Body, ReadyPerson>();
(globalThis as unknown as { personFile: unknown }).personFile = (name: string, head: Head, body: string, pictures: File['pictures']) => { files.set(name, { head, body, pictures }); };
/** A script of its own like each car: see src/car/ready.ts. */
const fetchFile = (name: string) => new Promise<void>((done, fail) => {
  const s = document.createElement('script'); s.src = `people/${name}.js`; s.onload = () => { s.remove(); done(); }; s.onerror = () => { s.remove(); fail(new Error(`people/${name}.js`)); }; document.head.append(s);
});
/** Phones get pictures of half the size. */
let half = false;
export const lightPeople = (on: boolean) => { half = on; };

async function picture(base64: string): Promise<THREE.Texture> {
  const blob = new Blob([bytesOf(base64)], { type: 'image/webp' }), plain = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const; let image = await createImageBitmap(blob, plain);
  if (half) { const small = await createImageBitmap(blob, { ...plain, resizeWidth: image.width / 2, resizeHeight: image.height / 2, resizeQuality: 'high' }); image.close(); image = small; }
  const t = new THREE.Texture(image); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Undoes tools/people/pack.py. */
async function unpack({ head, body, pictures }: File): Promise<ReadyPerson> {
  const b = await inflate(bytesOf(body)), crown = new THREE.Vector3(); let at = 0; const take = (count: number, step: number, wide: 1 | 2) => { const r = unplane(b, at, count, step, wide); at += count * step * wide; return r; };
  const pieces = head.meshes.map(({ part, vertices: n, corners, uv: [u0, v0, u1, v1] }) => {
    const P = new Int16Array(take(n, 3, 2).buffer as ArrayBuffer), N = new Int8Array(take(n, 3, 1).buffer as ArrayBuffer), T = take(n, 2, 2), J = take(n, 4, 1), W = take(n, 4, 1), I = take(corners, 1, 2);
    const p = Float32Array.from(P, (v) => v / 10000), t = Float32Array.from(T, (v, i) => (i % 2 ? v0 + (v / 65535) * (v1 - v0) : u0 + (v / 65535) * (u1 - u0)));
    if (part === 'skin') {
      let k = 0; for (let i = 0; i < n; i++) crown.y = Math.max(crown.y, p[i * 3 + 1]);
      for (let i = 0; i < n; i++) if (p[i * 3 + 1] > crown.y - 0.06) { crown.x += p[i * 3]; crown.z += p[i * 3 + 2]; k++; } crown.x /= k; crown.z /= k;
    }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('normal', new THREE.BufferAttribute(N, 3, true)).setAttribute('uv', new THREE.BufferAttribute(t, 2))
      .setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)).setIndex(new THREE.BufferAttribute(I, 1));
    return { part, geometry };
  });
  const maps: ReadyPerson['pictures'] = {}; await Promise.all(Object.entries(pictures).map(async ([k, v]) => { maps[k as Part] = await picture(v); }));
  return { joints: head.joints.map((j) => new THREE.Vector3(...j)), light: head.light, pieces, pictures: maps, crown };
}
export function loadPerson(body: Body): Promise<ReadyPerson> {
  let p = coming.get(body);
  if (!p) { p = fetchFile(body).then(async () => { const f = files.get(body); if (!f) throw new Error(body); files.delete(body); const r = await unpack(f); people.set(body, r); return r; }); p.catch(() => coming.delete(body)); coming.set(body, p); }
  return p;
}
export const personHere = (body: Body) => people.get(body);
