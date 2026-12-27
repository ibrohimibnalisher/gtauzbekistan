import type { Pt } from './loft';
import { MORE } from './designs-more';
import type { CarSpec } from './specs';

/** A closed outline, or an oval. */
export type Shape = Pt[] | { c: Pt; rx: number; ry?: number };
/** Bars across an opening, lying at heights `ys` or standing at `qs`; how much lying ones rise away from the middle; how far they stand out. */
export interface Bars { ys?: number[]; qs?: number[]; h: number; bend?: number; out?: number; part: 'chrome' | 'trim' | 'paint' | 'head' | 'tail' | 'brake' | 'lampBowl' }
/** A piece cut out of the nose or the tail. Drawn as half of the front view: q outwards from the centre line, y up. */
export interface Cut {
  part: 'head' | 'lampBowl' | 'gap' | 'trim' | 'chrome' | 'amber' | 'tail' | 'brake' | 'reverse';
  shape: Shape;
  /** Corner radius; how far the piece stands out from the body, below zero for sunk in; bars across it. */
  r?: number; out?: number; bars?: Bars;
  /** Hollowed out: how deep, and within what distance of its edge. A depth below zero makes it bulge. */
  dish?: [depth: number, within: number];
}
/** A fold or a step pressed into the sheet metal. Side: x and y. Top: x and distance from the centre line. Front, rear: q and y. */
export type Relief = { at: 'side' | 'top'; d: number } & ({ line: Pt[]; up: number; down: number }) | { at: 'side' | 'top' | 'front' | 'rear'; d: number; area: Pt[]; soft: number };

/**
 * The drawings the bodies are lofted from. Side view: x forward (0 = midway between the axles),
 * y up. Front view: q outwards from the centre line, y up. Everything in metres.
 */
export interface Design {
  top: Pt[]; belt: Pt[]; bottom: Pt[]; half: Pt[];
  /** Depth and squareness of the rounded nose and tail, in plan and in side view. */
  plan: { front: number; rear: number; nF: number; nR: number };
  side: { front: number; rear: number };
  bumperY: number;
  roofHalf: number; crown: number;
  dlo: Pt[]; panes: Pt[][]; chromeWindows?: true;
  screen: { y0: number; y1: number; h0: number; h1: number };
  rear: { y0: number; y1: number; h0: number; h1: number };
  doors: Pt[][];
  hoodRear: number; hoodHalf: number;
  relief: Relief[];
  /** In order: an earlier piece wins where two overlap. */
  front: Cut[]; back: Cut[];
  /** Clear covers over the headlamps. */
  lens: Shape[];
  plateY: [front: number, rear: number];
  /** Height below which sills and bumpers are black. */
  sill: number; rearSill: number;
  trunkY: number; lidDepth: number; moulding?: [number, number];
  fittings: 'body' | 'black';
  aerial: { x: number; kind: 'whip' | 'fin' };
  exhaust?: 'pipe' | 'twin';
  /** Width of the black rim of the wheel openings. */
  cladding?: number;
  /** Roof rails from x to x. */
  rails?: [number, number]; railsPart?: 'chrome' | 'trim';
  /** A lip over the rear window: where it leaves the roof, and its length. */
  wing?: [x: number, length: number, part?: 'paint' | 'trim'];
  /** Height of the spare wheel on the tail. */
  spare?: number;
  wheel: { rim: 'cover' | 'alloy' | 'twin' | 'blade'; spokes: number; tyre: number; rimSize: number };
  eye: [number, number, number];
}

/** The other cars are ready-made models, see baked.ts. */
export type Drawn = Exclude<CarSpec['id'], 'naqsh' | 'malibor' | 'damdor' | 'tikan'>;
export const DESIGNS: Record<Drawn, Design> = {
  // A tall round-eyed runabout: short sloping bonnet, black rubber strips all round.
  mitti: {
    top: [[-1.72, 0.92], [-1.69, 1.02], [-1.61, 1.2], [-1.5, 1.375], [-1.36, 1.432], [-1.0, 1.468], [-0.4, 1.487], [0, 1.474], [0.25, 1.42], [0.5, 1.3], [1.0, 1.015], [1.18, 0.96], [1.4, 0.885], [1.6, 0.78], [1.73, 0.68], [1.79, 0.6]],
    belt: [[-1.72, 0.95], [-0.8, 0.935], [0.3, 0.9], [1.2, 0.86], [1.6, 0.75], [1.79, 0.64]],
    bottom: [[-1.72, 0.27], [-1.5, 0.2], [1.5, 0.19], [1.79, 0.24]],
    half: [[-1.72, 0.7], [-1.2, 0.742], [0, 0.747], [1.0, 0.742], [1.79, 0.69]],
    plan: { front: 0.5, rear: 0.34, nF: 2.3, nR: 2.7 }, side: { front: 0.17, rear: 0.12 }, bumperY: 0.44,
    roofHalf: 0.545, crown: 0.035,
    dlo: [[-1.2, 0.985], [-1.14, 1.33], [-1.0, 1.372], [-0.4, 1.395], [0.1, 1.365], [0.42, 1.2], [0.84, 0.955], [0.2, 0.93], [-0.6, 0.955]],
    panes: [
      [[-0.2, 0.962], [-0.22, 1.37], [0.08, 1.342], [0.4, 1.178], [0.74, 0.972], [0.2, 0.947]],
      [[-1.165, 1.003], [-1.11, 1.31], [-0.98, 1.35], [-0.4, 1.372], [-0.285, 1.37], [-0.265, 0.965], [-0.6, 0.972]],
    ],
    screen: { y0: 1.02, y1: 1.4, h0: 0.63, h1: 0.49 }, rear: { y0: 1.03, y1: 1.355, h0: 0.6, h1: 0.49 },
    doors: [
      [[-0.235, 0.3], [-0.24, 1.42], [0.14, 1.41], [0.5, 1.2], [0.9, 0.95], [0.86, 0.3]],
      [[-0.93, 0.6], [-1.1, 0.88], [-1.235, 1.0], [-1.17, 1.36], [-1.0, 1.405], [-0.235, 1.42], [-0.235, 0.3], [-0.74, 0.3]],
    ],
    hoodRear: 1.01, hoodHalf: 0.6,
    relief: [
      { at: 'side', line: [[-1.62, 0.86], [-0.6, 0.8], [0.5, 0.775], [1.3, 0.79]], d: 0.012, up: 0.03, down: 0.12 },
      { at: 'top', line: [[1.05, 0.5], [1.4, 0.36], [1.72, 0.14]], d: 0.012, up: 0.03, down: 0.14 },
      { at: 'rear', area: [[-0.1, 0], [-0.1, 0.575], [3, 0.575], [3, 0]], d: 0.022, soft: 0.012 },
      { at: 'front', area: [[-0.1, 0], [-0.1, 0.535], [3, 0.535], [3, 0]], d: 0.018, soft: 0.012 },
    ],
    front: [
      { part: 'head', shape: { c: [0.505, 0.735], rx: 0.055 }, out: -0.044, dish: [-0.03, 0.05] }, { part: 'lampBowl', shape: { c: [0.51, 0.735], rx: 0.135, ry: 0.112 }, dish: [0.05, 0.1] }, { part: 'gap', shape: { c: [0.51, 0.735], rx: 0.143, ry: 0.12 } },
      { part: 'amber', shape: { c: [0.4, 0.578], rx: 0.04 } }, { part: 'trim', shape: { c: [0.4, 0.578], rx: 0.05 } },
      { part: 'chrome', shape: { c: [0, 0.698], rx: 0.05, ry: 0.026 }, out: 0.008 }, { part: 'gap', shape: [[-0.1, 0.632], [-0.1, 0.654], [0.24, 0.66], [0.27, 0.634]], r: 0.01 },
      { part: 'head', shape: { c: [0.57, 0.35], rx: 0.036 } }, { part: 'gap', shape: { c: [0.57, 0.35], rx: 0.052 } },
      { part: 'gap', shape: [[-0.1, 0.3], [-0.1, 0.392], [0.4, 0.392], [0.43, 0.35], [0.38, 0.3]], r: 0.02, dish: [0.03, 0.014], bars: { ys: [0.33, 0.36], h: 0.008, part: 'trim' } },
      { part: 'trim', shape: [[-0.1, 0.462], [-0.1, 0.515], [3, 0.515], [3, 0.462]], r: 0.005, out: 0.008 },
    ],
    lens: [{ c: [0.51, 0.735], rx: 0.139, ry: 0.116 }],
    back: [
      { part: 'reverse', shape: { c: [0.585, 0.84], rx: 0.036 } }, { part: 'amber', shape: { c: [0.735, 0.895], rx: 0.05 } }, { part: 'brake', shape: { c: [0.74, 0.79], rx: 0.045 } },
      { part: 'tail', shape: { c: [0.69, 0.845], rx: 0.205, ry: 0.128 } }, { part: 'gap', shape: { c: [0.69, 0.845], rx: 0.212, ry: 0.135 } },
      { part: 'trim', shape: [[-0.1, 0.49], [-0.1, 0.55], [3, 0.55], [3, 0.49]], r: 0.005, out: 0.008 },
      { part: 'chrome', shape: { c: [0, 0.94], rx: 0.045, ry: 0.023 }, out: 0.006 },
    ],
    plateY: [0.49, 0.8], sill: 0.285, rearSill: 0.3, trunkY: 0.6, lidDepth: 0.34, moulding: [0.465, 0.525], fittings: 'black', aerial: { x: 0.02, kind: 'whip' },
    exhaust: 'pipe', wheel: { rim: 'cover', spokes: 6, tyre: 0.155, rimSize: 0.68 }, eye: [-0.1, 1.2, -0.34],
  },
  ...MORE,
};
