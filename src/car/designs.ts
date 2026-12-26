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

export const DESIGNS: Record<CarSpec['id'], Design> = {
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
  // The three-box saloon every taxi rank knows: low flat nose, slim lamps, high square boot.
  naqsh: {
    top: [[-2.36, 0.94], [-2.31, 1.005], [-2.0, 1.02], [-1.66, 1.035], [-1.45, 1.115], [-1.1, 1.293], [-0.85, 1.355], [-0.4, 1.394], [0.0, 1.38], [0.2, 1.33], [0.45, 1.205], [0.9, 0.985], [1.1, 0.94], [1.6, 0.87], [1.9, 0.812], [2.05, 0.75], [2.12, 0.66]],
    belt: [[-2.36, 0.93], [-1.0, 0.925], [0.3, 0.895], [1.2, 0.85], [2.12, 0.69]],
    bottom: [[-2.36, 0.31], [-2.1, 0.22], [2.0, 0.19], [2.12, 0.23]],
    half: [[-2.36, 0.78], [-1.6, 0.818], [0, 0.832], [1.2, 0.824], [2.12, 0.785]],
    plan: { front: 0.36, rear: 0.24, nF: 2.8, nR: 3.4 }, side: { front: 0.13, rear: 0.1 }, bumperY: 0.46,
    roofHalf: 0.585, crown: 0.03,
    dlo: [[-1.58, 0.985], [-1.32, 1.15], [-1.02, 1.272], [-0.5, 1.318], [0.02, 1.302], [0.34, 1.15], [0.78, 0.948], [0, 0.942]],
    panes: [
      [[-0.31, 0.962], [-0.35, 1.296], [0.0, 1.284], [0.32, 1.13], [0.68, 0.96], [0, 0.956]],
      [[-1.1, 0.975], [-1.08, 1.21], [-0.97, 1.252], [-0.5, 1.298], [-0.44, 1.297], [-0.4, 0.963]],
      [[-1.51, 0.995], [-1.3, 1.13], [-1.17, 1.182], [-1.18, 0.985]],
    ],
    screen: { y0: 1.0, y1: 1.325, h0: 0.7, h1: 0.53 }, rear: { y0: 1.06, y1: 1.305, h0: 0.665, h1: 0.53 },
    doors: [
      [[-0.37, 0.28], [-0.4, 1.34], [0.04, 1.33], [0.4, 1.15], [0.82, 0.94], [0.82, 0.28]],
      [[-1.0, 0.6], [-1.17, 0.9], [-1.15, 1.23], [-0.97, 1.3], [-0.4, 1.34], [-0.37, 0.28], [-0.82, 0.28]],
    ],
    hoodRear: 0.95, hoodHalf: 0.7,
    relief: [
      { at: 'side', line: [[-2.3, 0.86], [-1.0, 0.835], [0.4, 0.805], [1.9, 0.745]], d: 0.014, up: 0.025, down: 0.16 },
      { at: 'side', line: [[-0.86, 0.4], [0, 0.39], [0.86, 0.39]], d: 0.012, up: 0.03, down: 0.12 },
      { at: 'top', line: [[1.0, 0.56], [1.5, 0.48], [2.05, 0.36]], d: 0.01, up: 0.025, down: 0.2 },
      { at: 'front', area: [[-0.1, 0.61], [-0.1, 0.81], [0.38, 0.81], [0.275, 0.61]], d: 0.016, soft: 0.012 },
      { at: 'front', area: [[-0.1, 0.0], [-0.1, 0.6], [3, 0.6], [3, 0]], d: 0.02, soft: 0.014 },
      { at: 'rear', area: [[-0.1, 0.715], [-0.1, 0.89], [0.42, 0.89], [0.34, 0.715]], d: -0.022, soft: 0.012 },
      { at: 'rear', area: [[-0.1, 0.0], [-0.1, 0.63], [3, 0.63], [3, 0]], d: 0.03, soft: 0.014 },
      { at: 'rear', area: [[-0.1, 0.0], [-0.1, 0.42], [0.45, 0.42], [0.62, 0.37], [0.72, 0.0]], d: -0.016, soft: 0.01 },
      { at: 'rear', area: [[-0.1, 0.945], [-0.1, 1.1], [0.72, 1.1], [0.72, 0.945]], d: 0.014, soft: 0.01 },
    ],
    front: [
      { part: 'head', shape: { c: [0.6, 0.712], rx: 0.036 }, out: -0.02, dish: [-0.012, 0.03] }, { part: 'lampBowl', shape: { c: [0.6, 0.712], rx: 0.054 }, out: -0.006, dish: [0.02, 0.015] },
      { part: 'lampBowl', shape: [[0.4, 0.675], [0.39, 0.75], [0.52, 0.755], [0.525, 0.675]], r: 0.012, out: -0.008, dish: [0.025, 0.035] },
      { part: 'amber', shape: [[0.7, 0.68], [0.7, 0.765], [0.87, 0.755], [0.87, 0.69]], r: 0.012, out: -0.006 },
      { part: 'gap', shape: [[0.36, 0.652], [0.345, 0.768], [0.6, 0.79], [0.86, 0.785], [0.92, 0.752], [0.91, 0.665], [0.7, 0.645]], r: 0.015, out: -0.008 },
      { part: 'chrome', shape: { c: [0, 0.71], rx: 0.062, ry: 0.032 }, out: 0.012 },
      { part: 'gap', shape: [[-0.1, 0.645], [-0.1, 0.778], [0.33, 0.778], [0.245, 0.645]], r: 0.018, dish: [0.03, 0.014], bars: { ys: [0.71], h: 0.022, part: 'chrome' } },
      { part: 'head', shape: { c: [0.6, 0.357], rx: 0.036 } }, { part: 'lampBowl', shape: { c: [0.6, 0.357], rx: 0.045 } },
      { part: 'gap', shape: [[0.5, 0.31], [0.465, 0.405], [0.88, 0.42], [0.84, 0.31]], r: 0.012, dish: [0.025, 0.02] },
      { part: 'gap', shape: [[-0.1, 0.315], [-0.1, 0.4], [0.3, 0.4], [0.41, 0.33], [0.4, 0.315]], r: 0.01, dish: [0.03, 0.014], bars: { ys: [0.355], h: 0.012, part: 'paint' } },
    ],
    lens: [[[0.36, 0.652], [0.345, 0.768], [0.6, 0.79], [0.86, 0.785], [0.92, 0.752], [0.91, 0.665], [0.7, 0.645]]],
    back: [
      { part: 'reverse', shape: [[0.575, 0.765], [0.61, 0.835], [0.735, 0.835], [0.725, 0.765]], r: 0.01 }, { part: 'amber', shape: [[0.745, 0.765], [0.755, 0.835], [0.96, 0.84], [0.955, 0.77]], r: 0.01 },
      { part: 'brake', shape: [[0.62, 0.85], [0.655, 0.905], [0.97, 0.91], [0.965, 0.855]], r: 0.012 }, { part: 'tail', shape: [[0.5, 0.68], [0.565, 0.75], [0.95, 0.755], [0.94, 0.7], [0.7, 0.67]], r: 0.012 },
      { part: 'gap', shape: [[0.46, 0.66], [0.6, 0.9], [0.65, 0.925], [0.99, 0.928], [0.97, 0.685], [0.7, 0.65]], r: 0.02 },
    ],
    plateY: [0.5, 0.8], sill: 0.25, rearSill: 0.25, trunkY: 0.635, lidDepth: 0.72, fittings: 'black', aerial: { x: -0.95, kind: 'whip' },
    exhaust: 'pipe', wheel: { rim: 'cover', spokes: 8, tyre: 0.185, rimSize: 0.7 }, eye: [-0.2, 1.11, -0.37],
  },
  // The big one: a roof that runs down into the boot, a tall chrome-framed grille, thin lamps.
  malibor: {
    top: [[-2.575, 1.0], [-2.52, 1.09], [-2.36, 1.115], [-2.05, 1.13], [-1.75, 1.205], [-1.3, 1.345], [-0.9, 1.422], [-0.4, 1.46], [-0.05, 1.452], [0.2, 1.4], [0.5, 1.275], [1.08, 1.02], [1.35, 0.985], [1.9, 0.91], [2.18, 0.84], [2.3, 0.77], [2.355, 0.68]],
    belt: [[-2.575, 1.0], [-1.6, 0.99], [0, 0.93], [1.2, 0.89], [2.0, 0.83], [2.355, 0.72]],
    bottom: [[-2.575, 0.33], [-2.3, 0.22], [2.2, 0.17], [2.355, 0.2]],
    half: [[-2.575, 0.86], [-1.5, 0.925], [0, 0.912], [1.4, 0.922], [2.355, 0.86]],
    plan: { front: 0.52, rear: 0.42, nF: 2.4, nR: 2.5 }, side: { front: 0.16, rear: 0.15 }, bumperY: 0.48,
    roofHalf: 0.62, crown: 0.04,
    dlo: [[-1.78, 1.075], [-1.5, 1.205], [-1.1, 1.33], [-0.6, 1.378], [0.0, 1.368], [0.4, 1.205], [0.9, 0.985], [0, 0.99], [-1.2, 1.022]],
    panes: [
      [[-0.32, 1.012], [-0.4, 1.362], [0, 1.35], [0.38, 1.19], [0.8, 1.003], [0, 1.004]],
      [[-1.25, 1.04], [-1.2, 1.283], [-1.05, 1.328], [-0.6, 1.363], [-0.48, 1.362], [-0.4, 1.015]],
      [[-1.71, 1.082], [-1.46, 1.198], [-1.27, 1.262], [-1.3, 1.042]],
    ],
    chromeWindows: true,
    screen: { y0: 1.055, y1: 1.39, h0: 0.78, h1: 0.57 }, rear: { y0: 1.15, y1: 1.385, h0: 0.72, h1: 0.55 },
    doors: [
      [[-0.37, 0.27], [-0.45, 1.405], [0.04, 1.395], [0.45, 1.21], [0.97, 0.97], [0.98, 0.6], [0.93, 0.27]],
      [[-1.05, 0.68], [-1.3, 0.98], [-1.24, 1.32], [-1.0, 1.375], [-0.45, 1.405], [-0.37, 0.27], [-0.92, 0.27]],
    ],
    hoodRear: 1.08, hoodHalf: 0.78,
    relief: [
      { at: 'side', line: [[-2.45, 0.96], [-1.4, 0.915], [-0.4, 0.86], [0.95, 0.775]], d: 0.02, up: 0.022, down: 0.15 },
      { at: 'side', line: [[-1.0, 0.52], [-0.2, 0.42], [0.95, 0.36]], d: -0.016, up: 0.1, down: 0.025 },
      { at: 'top', line: [[1.15, 0.62], [1.7, 0.52], [2.25, 0.4]], d: 0.014, up: 0.022, down: 0.2 },
      { at: 'front', area: [[0.7, 0.33], [0.73, 0.6], [1.1, 0.62], [1.1, 0.33]], d: -0.02, soft: 0.014 },
      { at: 'rear', area: [[-0.1, 0.71], [-0.1, 0.9], [0.4, 0.9], [0.32, 0.71]], d: -0.022, soft: 0.012 },
      { at: 'rear', area: [[-0.1, 0.0], [-0.1, 0.65], [0.5, 0.65], [0.9, 0.76], [3, 0.76], [3, 0.0]], d: 0.03, soft: 0.018 },
      { at: 'rear', area: [[-0.1, 1.045], [-0.1, 1.2], [0.8, 1.2], [0.8, 1.045]], d: 0.022, soft: 0.012 },
    ],
    front: [
      { part: 'head', shape: { c: [0.72, 0.752], rx: 0.034, ry: 0.03 }, out: -0.024, dish: [-0.014, 0.03] }, { part: 'head', shape: { c: [0.86, 0.785], rx: 0.032, ry: 0.029 }, out: -0.024, dish: [-0.014, 0.03] },
      { part: 'lampBowl', shape: { c: [0.72, 0.752], rx: 0.05, ry: 0.038 }, out: -0.006, dish: [0.022, 0.014] }, { part: 'lampBowl', shape: { c: [0.86, 0.785], rx: 0.048, ry: 0.036 }, out: -0.006, dish: [0.022, 0.014] },
      { part: 'amber', shape: [[0.95, 0.775], [0.97, 0.835], [1.1, 0.855], [1.05, 0.81]], r: 0.01, out: -0.004 },
      { part: 'gap', shape: [[0.565, 0.715], [0.62, 0.77], [0.8, 0.825], [1.0, 0.865], [1.14, 0.872], [1.05, 0.79], [0.84, 0.72], [0.7, 0.7]], r: 0.012, out: -0.008 },
      { part: 'chrome', shape: { c: [0, 0.688], rx: 0.085, ry: 0.03 }, out: 0.018 },
      { part: 'chrome', shape: [[-0.1, 0.676], [-0.1, 0.7], [0.42, 0.7], [0.58, 0.728], [0.63, 0.715], [0.5, 0.676]], r: 0.004, out: 0.01 },
      { part: 'gap', shape: [[-0.1, 0.7], [-0.1, 0.752], [0.3, 0.762], [0.56, 0.772], [0.58, 0.728], [0.42, 0.7]], r: 0.006, dish: [0.03, 0.014], bars: { ys: [0.728], h: 0.006, bend: 0.04, part: 'chrome' } },
      { part: 'gap', shape: [[-0.1, 0.348], [-0.1, 0.66], [0.5, 0.66], [0.625, 0.598], [0.52, 0.37], [0.46, 0.348]], r: 0.02, dish: [0.04, 0.016], bars: { ys: [0.4, 0.452, 0.504, 0.556, 0.608], h: 0.011, bend: 0.07, part: 'chrome' } },
      { part: 'chrome', shape: [[-0.1, 0.33], [-0.1, 0.676], [0.505, 0.676], [0.648, 0.602], [0.536, 0.352], [0.47, 0.33]], r: 0.03, out: 0.008 },
      { part: 'head', shape: [[0.8, 0.4], [0.765, 0.555], [0.785, 0.57], [0.83, 0.4]], r: 0.006, out: 0.004 },
      { part: 'gap', shape: [[0.72, 0.35], [0.735, 0.57], [0.8, 0.6], [1.02, 0.57], [1.0, 0.35]], r: 0.015, dish: [0.03, 0.03] },
    ],
    lens: [[[0.565, 0.715], [0.62, 0.77], [0.8, 0.825], [1.0, 0.865], [1.14, 0.872], [1.05, 0.79], [0.84, 0.72], [0.7, 0.7]]],
    back: [
      { part: 'gap', shape: [[0.632, 0.8], [0.64, 1.0], [0.648, 1.0], [0.64, 0.8]] },
      { part: 'reverse', shape: [[0.49, 0.875], [0.475, 0.91], [0.6, 0.93], [0.6, 0.88]], r: 0.008 }, { part: 'reverse', shape: [[0.67, 0.89], [0.675, 0.94], [0.82, 0.955], [0.8, 0.9]], r: 0.008 },
      { part: 'amber', shape: [[0.86, 0.9], [0.88, 0.96], [1.12, 0.99], [1.1, 0.92]], r: 0.01 },
      { part: 'brake', shape: [[0.45, 0.865], [0.43, 0.915], [0.68, 0.965], [0.98, 1.0], [1.15, 1.005], [1.13, 0.9], [0.86, 0.865]], r: 0.012 },
      { part: 'tail', shape: [[0.42, 0.845], [0.39, 0.92], [0.66, 0.985], [0.98, 1.025], [1.19, 1.025], [1.16, 0.87], [0.86, 0.835]], r: 0.02 },
      { part: 'chrome', shape: { c: [0, 0.965], rx: 0.085, ry: 0.028 }, out: 0.01 },
    ],
    plateY: [0.5, 0.8], sill: 0.25, rearSill: 0.37, trunkY: 0.66, lidDepth: 0.72, fittings: 'body', aerial: { x: -1.02, kind: 'fin' },
    exhaust: 'twin', wheel: { rim: 'twin', spokes: 5, tyre: 0.235, rimSize: 0.74 }, eye: [-0.2, 1.16, -0.4],
  },
  ...MORE,
};
