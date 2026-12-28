import { plantAlley } from '../alley';
import { fenceYards, Rail } from '../yards';
import type { Detail, RawMap } from './data';

/** The files of the city: `city` with every street, and `p<column>_<row>` for the detail of 4 by 4 squares, each under its own `column_row`. tools/pack-city.mjs writes them. */
const PACK = 4;
/** The side of a square in metres, as tools/bake-city.py cuts them. */
const TILE = 700;
const files = new Map<string, string>();
(globalThis as unknown as { mapFile: unknown }).mapFile = (name: string, body: string) => { files.set(name, body); };
/** Scripts, like the cars: they also load beside a page that was opened from a folder, where fetch does not. */
let fetchFile = (name: string) => new Promise<void>((done, fail) => {
  const s = document.createElement('script'); s.src = `map/${name}.js`; s.onload = () => { s.remove(); done(); }; s.onerror = () => { s.remove(); fail(new Error(`map/${name}.js`)); }; document.head.append(s);
});
export const fetchMapWith = (f: typeof fetchFile) => { fetchFile = f; };

/** Files on their way: squares side by side often wait for the same one. */
const coming = new Map<string, Promise<void>>();
function fetchOnce(file: string) { let p = coming.get(file); if (!p) coming.set(file, (p = fetchFile(file).finally(() => coming.delete(file)))); return p; }
async function read(name: string, file = name): Promise<unknown> {
  if (!files.has(name)) await fetchOnce(file); const body = files.get(name); if (!body) throw new Error(`map/${name}.js`); files.delete(name);
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0)); return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json();
}
/** Undoes `deltas` in bake-city.py: each number is stored as the difference to the one `step` places before it. */
function sum(a: number[], step: number, from = 0): number[] { for (let i = from + step; i < a.length; i++) a[i] += a[i - step]; return a; }

export async function loadStreets(): Promise<RawMap> {
  const raw = (await read('city')) as RawMap; sum(raw.nodes, 2); for (const e of raw.edges) sum(e[9], 2);
  if ('cover' in raw) for (const rings of Object.values(raw.cover)) for (const r of rings) sum(r, 2); return raw;
}
export const loadSquare = async (i: number, j: number) => fenceYards(i, j, TILE, plantAlley(i, j, TILE, squareFrom((await read(`${i}_${j}`, `p${Math.floor(i / PACK)}_${Math.floor(j / PACK)}`)) as Detail)));
export function squareFrom(d: Detail): Detail {
  for (const m of Object.values(d.ground)) { sum(m.v, 2); sum(m.i, 1); }
  for (const k of d.kerbs) sum(k, 2, 1); for (const b of d.buildings) for (const r of b[6]) sum(r, 2); sum(d.trees, 3); sum(d.lamps, 4); for (const t of d.tracks ?? []) sum(t, 2, 1);
  if (d.walls) { const w = sum(d.walls, 4); for (let i = 0; i < w.length; i += 4) d.fences.push([w[i], w[i + 1], w[i] + w[i + 2], w[i + 1] + w[i + 3], Rail.Clay]); delete d.walls; }
  return d;
}
