import type { Detail, RawMap } from './data';

/** The files of the city: `city` with every street, and `column_row` for the detail of one square. tools/bake-city.py writes them. */
const files = new Map<string, string>();
(globalThis as unknown as { mapFile: unknown }).mapFile = (name: string, body: string) => { files.set(name, body); };
/** Scripts, like the cars: they also load beside a page that was opened from a folder, where fetch does not. */
let fetchFile = (name: string) => new Promise<void>((done, fail) => {
  const s = document.createElement('script'); s.src = `map/${name}.js`; s.onload = () => { s.remove(); done(); }; s.onerror = () => { s.remove(); fail(new Error(`map/${name}.js`)); }; document.head.append(s);
});
export const fetchMapWith = (f: typeof fetchFile) => { fetchFile = f; };

async function read(name: string): Promise<unknown> {
  await fetchFile(name); const body = files.get(name); if (!body) throw new Error(`map/${name}.js`); files.delete(name);
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0)); return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json();
}
/** Undoes `deltas` in bake-city.py: each number is stored as the difference to the one `step` places before it. */
function sum(a: number[], step: number, from = 0): number[] { for (let i = from + step; i < a.length; i++) a[i] += a[i - step]; return a; }

export async function loadStreets(): Promise<RawMap> {
  const raw = (await read('city')) as RawMap; sum(raw.nodes, 2); for (const e of raw.edges) sum(e[9], 2);
  if ('cover' in raw) for (const rings of Object.values(raw.cover)) for (const r of rings) sum(r, 2); return raw;
}
export const loadSquare = async (i: number, j: number) => squareFrom((await read(`${i}_${j}`)) as Detail);
export function squareFrom(d: Detail): Detail {
  for (const m of Object.values(d.ground)) { sum(m.v, 2); sum(m.i, 1); }
  for (const k of d.kerbs) sum(k, 2, 1); for (const b of d.buildings) for (const r of b[6]) sum(r, 2); sum(d.trees, 3); sum(d.lamps, 4); return d;
}
