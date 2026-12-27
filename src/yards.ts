import type { Detail } from './world/data';

/** Kinds of fence that the map does not know: a hedge, brick pillars with forged iron between them, tall black railings, and the boards around a building site. Numbers as in `Detail.fences`. */
export const Rail = { Hedge: 2, Forged: 5, Spears: 6, Boards: 7, /** Brown boards on a foot of pale stone. */ Timber: 8, /** The wall of a yard in a mahalla. It is drawn with the houses. */ Clay: 9 } as const;
/** Fences and walls looked at in street panoramas, end to end, in metres. Gaps are where a drive leads in. */
export const YARDS: readonly { kind: number; line: [number, number][] }[] = [
  // Sayilgoh 10, along the street and along the drive of the restaurant beside it
  { kind: Rail.Forged, line: [[-163.9, -198.9], [-154.8, -227.2], [-200, -241.4]] },
  // The white palace on Amir Temur avenue
  { kind: Rail.Spears, line: [[-33.7, 395], [-14.3, 274.2]] }, { kind: Rail.Spears, line: [[-11.9, 268.2], [40, 277]] },
  // The car park on Matbuotchilar
  { kind: Rail.Hedge, line: [[-214.3, 65.2], [-247.2, 53.4]] },
  // Mustaqillik 5A, which is being rebuilt
  { kind: Rail.Boards, line: [[123.4, -123], [120.5, -119.4], [136.6, -107.6], [153, -112.7], [162.8, -118.9], [174.4, -131.8], [162.6, -151.2], [134.3, -134.6]] },
  // The pool between it and the school, behind a brown fence on a stone foot
  { kind: Rail.Timber, line: [[74, -240], [57, -200], [107, -168], [139, -213], [74, -240]] },
  // Between the palace of trade unions and the shop on Buxoro street
  { kind: Rail.Spears, line: [[-150, 278], [-181, 268.5]] },
];
/** No low fence stands along the pavement before the palace. */
const bare = (x: number, z: number) => { const east = x + 26.3 + 0.18 * (z - 259.8); return z > 262 && z < 398 && east > 0 && east < 14; };
const STEP = 25;
/** Puts the fences of a square into its detail as it is loaded: they are drawn and stop a car like all others. */
export function fenceYards(i: number, j: number, size: number, d: Detail): Detail {
  d.fences = d.fences.flatMap((f) => {
    if (f[f.length - 1] !== 4) return [f]; const at: [number, number][] = []; let hit = false;
    for (let k = 0; k + 4 < f.length; k += 2) { const n = Math.max(1, Math.ceil(Math.hypot(f[k + 2] - f[k], f[k + 3] - f[k + 1]) / 40)); for (let s = k ? 1 : 0; s <= n; s++) { const x = f[k] + ((f[k + 2] - f[k]) * s) / n, z = f[k + 1] + ((f[k + 3] - f[k + 1]) * s) / n; at.push([x, z]); hit ||= bare(x / 10, z / 10); } }
    if (!hit) return [f]; const out: number[][] = []; let run: number[] = []; for (const [x, z] of [...at, [NaN, NaN]]) if (Number.isNaN(x) || bare(x / 10, z / 10)) { if (run.length >= 4) out.push([...run, 4]); run = []; } else run.push(x, z); return out;
  });
  for (const { kind, line } of YARDS) for (let k = 0; k + 1 < line.length; k++) {
    const [ax, az] = line[k], [bx, bz] = line[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / STEP), P = (s: number) => [Math.round((ax + ((bx - ax) * s) / n) * 10), Math.round((az + ((bz - az) * s) / n) * 10)];
    // A piece belongs to the square its middle lies in.
    for (let s = 0; s < n; s++) { const a = P(s), b = P(s + 1); if (Math.floor((a[0] + b[0]) / 20 / size) === i && Math.floor((a[1] + b[1]) / 20 / size) === j) d.fences.push([...a, ...b, kind]); }
  }
  return d;
}
