import type { Bars, Cut, Design, Relief } from './designs';
import { shrink, type Pt } from './loft';

/** What differs between cars of an ordinary layout; the rest is worked out from it. */
type Sketch = Partial<Design> & Pick<Design, 'top' | 'plan' | 'side' | 'crown' | 'roofHalf' | 'hoodHalf' | 'front' | 'back' | 'lens' | 'plateY' | 'wheel'> & {
  /** Wheelbase, wheel radius, width and height. */
  size: [wheelbase: number, wheel: number, width: number, height: number];
  /** Side windows: bottom front, top front, top middle, top rear, bottom rear corner. */
  windows: [Pt, Pt, Pt, Pt, Pt];
  /** Foot of the pillar between the doors, and foot and head of the one behind the rear door. */
  pillars: { b: number; c?: [foot: number, head: number] };
  /** Height of the shoulder at the tail, amidships and at the nose; share of the half width there. */
  shoulder: [number, number, number]; taper?: [tail: number, nose: number];
  /** Windscreen and rear window: bottom, top, half width at the bottom and at the top. */
  screens: [front: [number, number, number, number], rear: [number, number, number, number]];
  /** Bottom edges of the bumpers' tops and how strongly the flanks are creased. */
  bumpers: [front: number, rear: number]; crease?: [upper: number, lower: number];
  extra?: Relief[];
};

const clip = (poly: Pt[], side: (p: Pt) => number): Pt[] => poly.flatMap((p, i) => {
  const q = poly[(i + 1) % poly.length], a = side(p), b = side(q), out: Pt[] = a >= 0 ? [p] : [];
  if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out;
});

function draw(s: Sketch): Design {
  const [wheelbase, wheel, width, height] = s.size, [a, f, m, r, c] = s.windows, { b, c: rear } = s.pillars, W = width / 2, [tail, nose] = [s.top[0][0], s.top[s.top.length - 1][0]], arch = wheel * 1.17, sill = s.sill ?? 0.25;
  const dlo: Pt[] = [c, r, m, f, a], glass = shrink(dlo, 0.022), frame = shrink(dlo, -0.045), low = Math.min(a[1], c[1]), high = m[1];
  // Pillars lean back a little towards the roof.
  const lean = (foot: number, head: number) => (y: number) => foot + ((head - foot) * (y - low)) / (high - low), B = lean(b, b - 0.05), C = rear && lean(...rear);
  const roofAt = (x: number) => { for (let i = 1; i < 3; i++) { const [p, q] = [frame[i], frame[i + 1]]; if (x >= p[0] && x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); } return frame[1][1]; };
  const panes = [clip(glass, (p) => p[0] - B(p[1]) - 0.04), clip(clip(glass, (p) => B(p[1]) - 0.04 - p[0]), (p) => (C ? p[0] - C(p[1]) - 0.022 : 1))]; if (C) panes.push(clip(glass, (p) => C(p[1]) - 0.022 - p[0]));
  const bt = b - 0.05, wx = wheelbase / 2, floor = sill + 0.04, head: Pt = [bt, roofAt(bt)], foot: Pt = [b, floor], over = frame.filter((p) => p[0] > bt && p[1] > low + 0.1), behind = frame.filter((p) => p[0] < bt && p[1] > low + 0.1 && (!rear || p[0] > rear[1] + 0.03));
  const doors: Pt[][] = [
    [foot, head, ...over, [Math.min(frame[4][0] + 0.05, wx - 0.12), frame[4][1]], [Math.min(frame[4][0] + 0.03, wx - arch - 0.06), wheel * 2 + 0.06], [wx - arch - 0.06, floor]],
    [[-wx + arch + 0.06, floor], [-wx + arch * 0.78 + 0.05, wheel * 1.75], ...(rear ? [[rear[0], frame[0][1]], [rear[1], roofAt(rear[1])]] as Pt[] : [[Math.max(frame[0][0], tail + 0.2), frame[0][1]]] as Pt[]), ...behind, head, foot],
  ];
  const [t0, t1] = s.taper ?? [0.93, 0.94], [s0, s1, s2] = s.shoulder, [up, down] = s.crease ?? [0.014, -0.012], [bf, br] = s.bumpers, [sf, sr] = s.screens, scr = ([y0, y1, h0, h1]: [number, number, number, number]) => ({ y0, y1, h0, h1 });
  const cowl = s.hoodRear ?? a[0] + 0.12;
  return {
    belt: [[tail, s0], [-wx * 0.6, (s0 + s1) / 2], [0, s1], [wx, (s1 * 1.2 + s2) / 2.2], [nose, s2]],
    bottom: [[tail, sill + 0.07], [tail + 0.3, sill - 0.04], [nose - 0.2, sill - 0.05], [nose, sill - 0.01]],
    half: [[tail, W * t0], [-wx * 0.9, W * 0.99], [0, W * 0.985], [wx, W * 0.99], [nose, W * t1]],
    bumperY: (sill + s2) / 2, dlo, panes, screen: scr(sf), rear: scr(sr), doors, hoodRear: cowl,
    relief: [
      ...(up ? [{ at: 'side', line: [[tail + 0.12, s0 - 0.1], [-wx * 0.4, s1 - 0.115], [wx * 0.7, s1 - 0.15], [nose - 0.35, s2 - 0.02]], d: up, up: 0.03, down: 0.15 } as Relief] : []),
      ...(down ? [{ at: 'side', line: [[-wx + arch + 0.1, sill + 0.2], [0, sill + 0.15], [wx - arch - 0.1, sill + 0.13]], d: down, up: 0.12, down: 0.03 } as Relief] : []),
      { at: 'top', line: [[cowl + 0.06, s.hoodHalf * 0.8], [(cowl + nose) / 2, s.hoodHalf * 0.68], [nose - 0.12, s.hoodHalf * 0.5]], d: 0.012, up: 0.028, down: 0.18 },
      { at: 'front', area: [[-0.1, 0], [-0.1, bf], [3, bf], [3, 0]], d: 0.018, soft: 0.022 }, { at: 'rear', area: [[-0.1, 0], [-0.1, br], [3, br], [3, 0]], d: 0.026, soft: 0.022 }, ...(s.extra ?? []),
    ],
    sill, rearSill: s.rearSill ?? sill, trunkY: br + 0.02, lidDepth: 0.6, fittings: 'body', aerial: { x: r[0] + 0.12, kind: 'fin' }, eye: [Math.min(b + 0.08, f[0] - 0.45), height - 0.29, -W * 0.45], ...s,
  } as Design;
}

const bar = (y0: number, y1: number, q: number, q0 = -0.1): Pt[] => [[q0, y0], [q0, y1], [q, y1], [q, y0]];
const eye = (q: number, y: number, r = 0.036, ry = r): Cut[] => [{ part: 'head', shape: { c: [q, y], rx: r, ry }, out: -0.02, dish: [-0.014, r * 0.9] }, { part: 'lampBowl', shape: { c: [q, y], rx: r * 1.45, ry: ry * 1.35 }, out: -0.006, dish: [0.022, r * 0.45] }];
const bezel = (shape: Pt[], r = 0.012): Cut => ({ part: 'gap', shape, r, out: -0.008 });
const grille = (shape: Pt[], bars?: Bars, r = 0.018): Cut => ({ part: 'gap', shape, r, dish: [0.035, 0.016], bars });
const badge = (y: number, rx = 0.075, ry = 0.03): Cut => ({ part: 'chrome', shape: { c: [0, y], rx, ry }, out: 0.014 });
const fog = (q: number, y: number, pocket: Pt[]): Cut[] => [{ part: 'head', shape: { c: [q, y], rx: 0.034 } }, { part: 'lampBowl', shape: { c: [q, y], rx: 0.043 } }, { part: 'gap', shape: pocket, r: 0.014, dish: [0.026, 0.024] }];
const rows = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

type More = 'damdor' | 'tikan' | 'chaqmoq' | 'qobil' | 'gavhar' | 'yoqut' | 'manzil' | 'izchi' | 'chagalay' | 'chaqqon' | 'yulduz' | 'sarbon' | 'xon';
const L: Record<string, Pt[]> = {
  damdor: [[0.27, 0.77], [0.3, 0.9], [0.56, 0.925], [0.68, 0.88], [0.67, 0.78], [0.5, 0.75]],
  tikan: [[0.36, 0.6], [0.36, 0.715], [0.6, 0.73], [0.6, 0.605]],
  chaqmoq: [[0.4, 0.715], [0.47, 0.82], [0.62, 0.93], [0.76, 1.0], [0.84, 0.97], [0.8, 0.8], [0.64, 0.71]],
  qobil: [[0.42, 0.72], [0.43, 0.88], [0.6, 0.945], [0.84, 0.95], [0.94, 0.9], [0.86, 0.73], [0.64, 0.68]],
  gavhar: [[0.38, 0.675], [0.42, 0.755], [0.62, 0.83], [0.86, 0.855], [0.98, 0.82], [0.9, 0.72], [0.66, 0.65]],
  yoqut: [[0.5, 0.735], [0.54, 0.79], [0.74, 0.86], [1.0, 0.905], [1.02, 0.86], [0.88, 0.76], [0.68, 0.72]],
  manzil: [[0.5, 0.75], [0.53, 0.815], [0.76, 0.865], [1.06, 0.915], [1.02, 0.855], [0.86, 0.765], [0.68, 0.735]],
  izchi: [[0.5, 0.85], [0.54, 0.915], [0.78, 0.975], [1.04, 1.01], [1.02, 0.95], [0.86, 0.87], [0.68, 0.84]],
  chagalay: [[0.4, 0.765], [0.5, 0.86], [0.72, 0.94], [0.98, 1.0], [0.96, 0.93], [0.8, 0.8], [0.62, 0.755]],
  chaqqon: [[0.46, 0.785], [0.5, 0.835], [0.76, 0.88], [1.12, 0.935], [1.06, 0.87], [0.86, 0.8], [0.68, 0.775]],
  yulduz: [[0.48, 0.875], [0.5, 0.955], [0.76, 0.985], [1.06, 1.02], [1.0, 0.945], [0.84, 0.88], [0.66, 0.86]],
  sarbon: [[0.44, 0.815], [0.52, 0.89], [0.76, 0.955], [1.12, 1.03], [1.04, 0.94], [0.84, 0.855], [0.64, 0.81]],
  xon: [[0.52, 0.7], [0.54, 0.765], [0.8, 0.8], [1.1, 0.85], [1.04, 0.79], [0.86, 0.72], [0.68, 0.69]],
};
const led = (pts: Pt[]): Cut => ({ part: 'head', shape: pts, out: 0.002 });

export const MORE: Record<More, Design> = {
  // The little cab-over van that carries half the market.
  damdor: draw({
    size: [1.84, 0.265, 1.4, 1.9], fittings: 'black', sill: 0.3, rearSill: 0.32,
    top: [[-1.845, 1.02], [-1.82, 1.4], [-1.75, 1.72], [-1.62, 1.84], [-1.3, 1.888], [-0.4, 1.9], [0.3, 1.868], [0.62, 1.8], [0.84, 1.66], [1.02, 1.42], [1.27, 1.075], [1.42, 1.02], [1.54, 0.95], [1.61, 0.84], [1.64, 0.7]],
    windows: [[1.19, 1.05], [0.76, 1.62], [0.3, 1.69], [-1.57, 1.66], [-1.66, 1.08]], pillars: { b: 0.4, c: [-0.62, -0.63] }, shoulder: [1.02, 1.03, 0.78], taper: [0.96, 0.95],
    screens: [[1.11, 1.7, 0.62, 0.52], [1.12, 1.67, 0.56, 0.5]], bumpers: [0.6, 0.56], crease: [0.01, -0.01], hoodRear: 1.29, hoodHalf: 0.56, roofHalf: 0.53, crown: 0.045,
    plan: { front: 0.3, rear: 0.16, nF: 2.6, nR: 3.4 }, side: { front: 0.12, rear: 0.09 }, extra: [{ at: 'side', line: [[-1.7, 0.83], [0.3, 0.83], [1.0, 0.83]], d: -0.012, up: 0.03, down: 0.03 }],
    front: [
      ...eye(0.44, 0.84, 0.046, 0.04), { part: 'amber', shape: [[0.56, 0.8], [0.56, 0.89], [0.7, 0.88], [0.7, 0.8]], r: 0.012, out: -0.006 }, { part: 'lampBowl', shape: L.damdor, r: 0.02, out: -0.008, dish: [0.028, 0.03] }, { part: 'gap', shape: shrink(L.damdor, -0.008), r: 0.02 }, badge(0.86, 0.05, 0.03),
      { part: 'amber', shape: [[0.38, 0.45], [0.38, 0.5], [0.56, 0.5], [0.56, 0.45]], r: 0.008 }, { part: 'gap', shape: [[-0.1, 0.36], [-0.1, 0.41], [0.36, 0.41], [0.36, 0.36]], r: 0.008, dish: [0.02, 0.012] }, { part: 'trim', shape: bar(0.2, 0.575, 3), out: 0.006 },
    ],
    lens: [L.damdor], back: [{ part: 'amber', shape: [[0.575, 0.86], [0.575, 0.94], [0.8, 0.94], [0.8, 0.86]], r: 0.008 }, { part: 'reverse', shape: [[0.575, 0.64], [0.575, 0.71], [0.8, 0.71], [0.8, 0.64]], r: 0.008 }, { part: 'brake', shape: [[0.565, 0.72], [0.565, 0.85], [0.8, 0.85], [0.8, 0.72]], r: 0.008 }, { part: 'tail', shape: [[0.555, 0.62], [0.555, 0.96], [0.82, 0.96], [0.82, 0.62]], r: 0.014 }, { part: 'trim', shape: bar(0.2, 0.535, 3), out: 0.006 }],
    plateY: [0.47, 0.82], trunkY: 0.575, lidDepth: 0.14, exhaust: 'pipe', aerial: { x: 0.55, kind: 'whip' }, eye: [0.36, 1.4, -0.33], wheel: { rim: 'cover', spokes: 7, tyre: 0.155, rimSize: 0.66 },
  }),
  // The smallest: all glass and straight lines, big black bumpers.
  tikan: draw({
    size: [2.335, 0.255, 1.4, 1.395], fittings: 'black', sill: 0.25,
    top: [[-1.6125, 0.86], [-1.585, 0.98], [-1.47, 1.22], [-1.38, 1.34], [-1.22, 1.378], [-0.6, 1.395], [0, 1.385], [0.2, 1.355], [0.4, 1.255], [0.92, 0.94], [1.1, 0.9], [1.45, 0.82], [1.62, 0.755], [1.7, 0.67], [1.7275, 0.58]],
    windows: [[0.79, 0.92], [0.28, 1.25], [-0.1, 1.315], [-1.25, 1.31], [-1.4, 0.925]], pillars: { b: -0.24, c: [-1.0, -0.98] }, shoulder: [0.9, 0.89, 0.66], taper: [0.95, 0.94],
    screens: [[0.965, 1.325, 0.6, 0.49], [0.985, 1.31, 0.56, 0.48]], bumpers: [0.56, 0.54], crease: [0.012, -0.008], hoodRear: 0.97, hoodHalf: 0.58, roofHalf: 0.5, crown: 0.03,
    plan: { front: 0.26, rear: 0.17, nF: 2.9, nR: 3.4 }, side: { front: 0.1, rear: 0.09 },
    front: [
      { part: 'head', shape: { c: [0.47, 0.665], rx: 0.04 }, out: -0.02, dish: [-0.014, 0.035] }, { part: 'lampBowl', shape: L.tikan, r: 0.012, out: -0.006, dish: [0.028, 0.03] }, { part: 'amber', shape: [[0.61, 0.605], [0.61, 0.73], [0.84, 0.735], [0.84, 0.615]], r: 0.01, out: -0.004 },
      { part: 'gap', shape: [[0.345, 0.588], [0.345, 0.73], [0.6, 0.745], [0.86, 0.748], [0.86, 0.595]], r: 0.014 }, { part: 'chrome', shape: bar(0.7, 0.714, 0.335), out: 0.008 }, grille(bar(0.612, 0.7, 0.335), { ys: [0.655], h: 0.02, part: 'trim' }),
      { part: 'amber', shape: [[0.44, 0.42], [0.44, 0.465], [0.6, 0.465], [0.6, 0.42]], r: 0.008 }, { part: 'gap', shape: bar(0.32, 0.395, 0.4), r: 0.01, dish: [0.025, 0.014], bars: { ys: [0.357], h: 0.01, part: 'trim' } }, { part: 'trim', shape: bar(0.1, 0.55, 3), out: 0.012 },
    ],
    lens: [L.tikan], back: [{ part: 'amber', shape: [[0.56, 0.84], [0.565, 0.9], [0.8, 0.9], [0.8, 0.84]], r: 0.008 }, { part: 'reverse', shape: [[0.56, 0.78], [0.56, 0.83], [0.8, 0.83], [0.8, 0.78]], r: 0.008 }, { part: 'brake', shape: [[0.55, 0.67], [0.555, 0.77], [0.8, 0.77], [0.8, 0.67]], r: 0.008 }, { part: 'tail', shape: [[0.535, 0.65], [0.545, 0.92], [0.82, 0.92], [0.82, 0.65]], r: 0.014 }, { part: 'trim', shape: bar(0.1, 0.535, 3), out: 0.012 }],
    plateY: [0.45, 0.72], trunkY: 0.575, lidDepth: 0.3, moulding: [0.48, 0.52], exhaust: 'pipe', aerial: { x: 0.12, kind: 'whip' }, wheel: { rim: 'cover', spokes: 7, tyre: 0.145, rimSize: 0.64 },
  }),
  // A wedge on wheels with lamps that climb up the wings.
  chaqmoq: draw({
    size: [2.375, 0.285, 1.597, 1.522],
    top: [[-1.7325, 0.94], [-1.71, 1.08], [-1.63, 1.3], [-1.54, 1.43], [-1.38, 1.474], [-0.9, 1.505], [-0.3, 1.522], [0.12, 1.5], [0.4, 1.43], [0.7, 1.29], [1.16, 1.09], [1.4, 1.025], [1.68, 0.92], [1.84, 0.78], [1.9075, 0.6]],
    windows: [[1.02, 1.015], [0.32, 1.385], [-0.2, 1.44], [-1.08, 1.4], [-1.36, 1.14]], pillars: { b: -0.22 }, shoulder: [1.02, 0.97, 0.8], taper: [0.92, 0.9],
    screens: [[1.12, 1.44, 0.68, 0.53], [1.13, 1.405, 0.56, 0.49]], bumpers: [0.64, 0.6], crease: [0.02, -0.016], hoodRear: 1.17, hoodHalf: 0.62, roofHalf: 0.56, crown: 0.035,
    plan: { front: 0.5, rear: 0.36, nF: 2.3, nR: 2.6 }, side: { front: 0.17, rear: 0.12 },
    front: [
      ...eye(0.6, 0.81, 0.044, 0.05), { part: 'amber', shape: [[0.7, 0.88], [0.76, 0.97], [0.82, 0.95], [0.79, 0.86]], r: 0.01, out: -0.006 }, { part: 'lampBowl', shape: L.chaqmoq, r: 0.02, out: -0.008, dish: [0.028, 0.035] }, { part: 'gap', shape: shrink(L.chaqmoq, -0.008), r: 0.02 },
      badge(0.688, 0.085, 0.032), grille([[-0.1, 0.71], [-0.1, 0.765], [0.33, 0.775], [0.37, 0.72]], undefined, 0.01), grille([[-0.1, 0.465], [-0.1, 0.66], [0.34, 0.66], [0.398, 0.617], [0.347, 0.465]], { ys: [0.515, 0.565, 0.615], h: 0.011, part: 'trim' }), { part: 'chrome', shape: [[-0.1, 0.45], [-0.1, 0.675], [0.35, 0.675], [0.415, 0.62], [0.36, 0.45]], r: 0.02, out: 0.004 },
      ...fog(0.62, 0.42, [[0.52, 0.36], [0.54, 0.5], [0.74, 0.53], [0.74, 0.36]]), grille(bar(0.31, 0.375, 0.4), { ys: [0.343], h: 0.01, part: 'trim' }, 0.012),
    ],
    lens: [L.chaqmoq], back: [{ part: 'brake', shape: { c: [0.665, 1.03], rx: 0.06 } }, { part: 'amber', shape: { c: [0.67, 0.93], rx: 0.045 } }, { part: 'reverse', shape: { c: [0.69, 0.84], rx: 0.04 } }, { part: 'tail', shape: [[0.62, 0.79], [0.57, 0.95], [0.57, 1.07], [0.66, 1.12], [0.84, 1.1], [0.86, 0.94], [0.78, 0.79]], r: 0.04 }, badge(1.0, 0.07, 0.026), { part: 'trim', shape: [[-0.1, 0.27], [-0.1, 0.39], [0.5, 0.39], [0.62, 0.27]], r: 0.015 }],
    plateY: [0.42, 0.86], trunkY: 0.62, lidDepth: 0.36, exhaust: 'pipe', aerial: { x: 0.0, kind: 'whip' }, wing: [-1.44, 0.22], wheel: { rim: 'cover', spokes: 7, tyre: 0.165, rimSize: 0.7 },
  }),
  // Tall, plain and everywhere: the split grille and the big upright tail lamps.
  qobil: draw({
    size: [2.62, 0.305, 1.735, 1.514],
    top: [[-2.309, 0.98], [-2.27, 1.085], [-2.1, 1.11], [-1.78, 1.135], [-1.45, 1.27], [-1.1, 1.415], [-0.8, 1.482], [-0.35, 1.514], [0.08, 1.49], [0.36, 1.425], [0.7, 1.27], [1.13, 1.065], [1.4, 1.02], [1.85, 0.93], [2.06, 0.83], [2.14, 0.73], [2.17, 0.6]],
    windows: [[0.98, 1.005], [0.32, 1.37], [-0.2, 1.43], [-0.95, 1.37], [-1.38, 1.1]], pillars: { b: -0.24, c: [-1.16, -1.1] }, shoulder: [1.02, 0.97, 0.82], taper: [0.94, 0.94],
    screens: [[1.095, 1.425, 0.73, 0.56], [1.165, 1.42, 0.68, 0.54]], bumpers: [0.62, 0.62], crease: [0.014, -0.01], hoodRear: 1.14, hoodHalf: 0.7, roofHalf: 0.6, crown: 0.038,
    plan: { front: 0.4, rear: 0.28, nF: 2.6, nR: 3 }, side: { front: 0.15, rear: 0.12 },
    front: [
      ...eye(0.6, 0.8, 0.052), { part: 'amber', shape: [[0.76, 0.76], [0.78, 0.91], [0.93, 0.9], [0.88, 0.76]], r: 0.014, out: -0.006 }, { part: 'lampBowl', shape: L.qobil, r: 0.022, out: -0.008, dish: [0.028, 0.035] }, { part: 'gap', shape: shrink(L.qobil, -0.008), r: 0.02 },
      badge(0.782, 0.085, 0.034), { part: 'chrome', shape: bar(0.86, 0.872, 0.385), out: 0.006 }, grille([[-0.1, 0.8], [-0.1, 0.86], [0.385, 0.86], [0.385, 0.8]], undefined, 0.01), { part: 'chrome', shape: bar(0.745, 0.757, 0.39), out: 0.006 }, grille([[-0.1, 0.63], [-0.1, 0.745], [0.39, 0.745], [0.36, 0.63]], { ys: [0.668, 0.707], h: 0.009, part: 'trim' }),
      ...fog(0.66, 0.42, [[0.57, 0.36], [0.57, 0.475], [0.78, 0.49], [0.78, 0.36]]), grille([[-0.1, 0.31], [-0.1, 0.4], [0.46, 0.4], [0.42, 0.31]], { ys: [0.355], h: 0.012, part: 'trim' }),
    ],
    lens: [L.qobil], back: [{ part: 'reverse', shape: [[0.625, 0.835], [0.625, 0.885], [0.98, 0.885], [0.97, 0.835]], r: 0.01 }, { part: 'amber', shape: [[0.625, 0.9], [0.625, 0.95], [0.99, 0.955], [0.98, 0.9]], r: 0.01 }, { part: 'brake', shape: [[0.625, 0.965], [0.63, 1.04], [0.99, 1.045], [0.99, 0.97]], r: 0.012 }, { part: 'tail', shape: [[0.6, 0.76], [0.605, 1.06], [1.03, 1.07], [1.0, 0.76]], r: 0.03 }, badge(0.97), { part: 'chrome', shape: bar(0.875, 0.892, 0.3), out: 0.008 }],
    plateY: [0.52, 0.52], trunkY: 0.655, exhaust: 'pipe', aerial: { x: -0.3, kind: 'whip' }, wheel: { rim: 'cover', spokes: 9, tyre: 0.185, rimSize: 0.7 },
  }),
  // A soft arch of a roof and almond eyes.
  gavhar: draw({
    size: [2.6, 0.3, 1.725, 1.445],
    top: [[-2.315, 0.9], [-2.28, 1.005], [-2.12, 1.035], [-1.8, 1.07], [-1.45, 1.2], [-1.1, 1.335], [-0.75, 1.415], [-0.35, 1.445], [0.05, 1.425], [0.34, 1.36], [0.7, 1.205], [1.12, 1.0], [1.4, 0.95], [1.85, 0.86], [2.08, 0.77], [2.17, 0.68], [2.2, 0.56]],
    windows: [[0.98, 0.945], [0.32, 1.3], [-0.2, 1.362], [-0.95, 1.295], [-1.47, 1.035]], pillars: { b: -0.26, c: [-1.2, -1.1] }, shoulder: [0.96, 0.92, 0.72], taper: [0.92, 0.9],
    screens: [[1.03, 1.355, 0.73, 0.55], [1.1, 1.345, 0.67, 0.53]], bumpers: [0.58, 0.6], crease: [0.012, -0.008], hoodRear: 1.13, hoodHalf: 0.68, roofHalf: 0.585, crown: 0.035,
    plan: { front: 0.5, rear: 0.36, nF: 2.3, nR: 2.6 }, side: { front: 0.16, rear: 0.13 },
    front: [
      ...eye(0.6, 0.738, 0.044), { part: 'amber', shape: [[0.76, 0.72], [0.78, 0.83], [0.95, 0.83], [0.9, 0.74]], r: 0.014, out: -0.006 }, { part: 'lampBowl', shape: L.gavhar, r: 0.02, out: -0.008, dish: [0.028, 0.035] }, { part: 'gap', shape: shrink(L.gavhar, -0.007), r: 0.02 },
      badge(0.718, 0.075, 0.03), { part: 'chrome', shape: [[-0.1, 0.755], [-0.1, 0.772], [0.37, 0.772], [0.36, 0.755]], out: 0.006 }, grille([[-0.1, 0.63], [-0.1, 0.755], [0.36, 0.755], [0.27, 0.63]], { ys: [0.674, 0.718], h: 0.011, part: 'chrome' }),
      ...fog(0.66, 0.375, [[0.55, 0.33], [0.57, 0.425], [0.8, 0.44], [0.8, 0.34]]), { part: 'chrome', shape: [[-0.1, 0.405], [-0.1, 0.418], [0.51, 0.418], [0.83, 0.46], [0.83, 0.446], [0.52, 0.405]], out: 0.008 }, grille([[-0.1, 0.305], [-0.1, 0.4], [0.5, 0.4], [0.46, 0.305]], { ys: [0.35], h: 0.012, part: 'trim' }),
    ],
    lens: [L.gavhar], back: [{ part: 'reverse', shape: [[0.62, 0.755], [0.63, 0.825], [0.75, 0.835], [0.74, 0.755]], r: 0.012 }, { part: 'amber', shape: [[0.635, 0.84], [0.65, 0.925], [0.77, 0.93], [0.76, 0.845]], r: 0.012 }, { part: 'brake', shape: [[0.79, 0.76], [0.8, 0.95], [1.03, 0.95], [1.0, 0.78]], r: 0.014 }, { part: 'tail', shape: [[0.57, 0.7], [0.62, 0.95], [0.68, 0.985], [1.06, 0.975], [1.02, 0.72], [0.8, 0.68]], r: 0.03 }, badge(0.95), { part: 'chrome', shape: bar(0.872, 0.892, 0.3), out: 0.008 }],
    plateY: [0.5, 0.79], trunkY: 0.63, exhaust: 'pipe', aerial: { x: -0.85, kind: 'whip' }, wheel: { rim: 'cover', spokes: 7, tyre: 0.195, rimSize: 0.7 },
  }),
  // Two-storey grille with a chrome smile between, coupé tail.
  yoqut: draw({
    size: [2.6, 0.312, 1.73, 1.471], chromeWindows: true,
    top: [[-2.304, 0.98], [-2.27, 1.1], [-2.12, 1.125], [-1.86, 1.145], [-1.5, 1.262], [-1.1, 1.39], [-0.75, 1.449], [-0.35, 1.471], [0.05, 1.45], [0.34, 1.385], [0.7, 1.235], [1.13, 1.04], [1.4, 0.995], [1.85, 0.9], [2.05, 0.81], [2.14, 0.72], [2.17, 0.6]],
    windows: [[0.98, 0.985], [0.32, 1.325], [-0.2, 1.388], [-1.0, 1.315], [-1.6, 1.085]], pillars: { b: -0.26, c: [-1.2, -1.17] }, shoulder: [1.03, 0.96, 0.78], taper: [0.92, 0.9],
    screens: [[1.07, 1.38, 0.73, 0.55], [1.17, 1.38, 0.66, 0.53]], bumpers: [0.6, 0.64], crease: [0.02, -0.016], hoodRear: 1.14, hoodHalf: 0.7, roofHalf: 0.585, crown: 0.036,
    plan: { front: 0.52, rear: 0.4, nF: 2.3, nR: 2.5 }, side: { front: 0.16, rear: 0.14 },
    front: [
      ...eye(0.68, 0.782, 0.034, 0.03), { part: 'amber', shape: [[0.8, 0.8], [0.82, 0.85], [0.99, 0.88], [0.96, 0.84]], r: 0.008, out: -0.004 }, bezel(L.yoqut), badge(0.698, 0.085, 0.032),
      grille([[-0.1, 0.725], [-0.1, 0.77], [0.36, 0.785], [0.5, 0.79], [0.47, 0.735], [0.36, 0.725]], undefined, 0.008), { part: 'chrome', shape: [[-0.1, 0.692], [-0.1, 0.716], [0.36, 0.716], [0.5, 0.73], [0.66, 0.708], [0.5, 0.704], [0.38, 0.692]], r: 0.003, out: 0.01 },
      grille([[-0.1, 0.385], [-0.1, 0.675], [0.42, 0.675], [0.54, 0.6], [0.45, 0.42], [0.38, 0.385]], { ys: rows(0.43, 0.63, 5), h: 0.01, bend: 0.05, part: 'trim' }, 0.022), { part: 'chrome', shape: [[-0.1, 0.37], [-0.1, 0.69], [0.425, 0.69], [0.56, 0.603], [0.462, 0.41], [0.385, 0.37]], r: 0.03, out: 0.006 },
      led([[0.72, 0.4], [0.74, 0.43], [0.94, 0.47], [0.93, 0.44]]), { part: 'gap', shape: [[0.66, 0.36], [0.72, 0.53], [0.96, 0.6], [0.98, 0.38]], r: 0.016, dish: [0.026, 0.026] },
    ],
    lens: [L.yoqut], back: [{ part: 'reverse', shape: [[0.62, 0.9], [0.63, 0.935], [0.8, 0.95], [0.8, 0.91]], r: 0.008 }, { part: 'amber', shape: [[0.84, 0.905], [0.85, 0.95], [1.06, 0.98], [1.04, 0.92]], r: 0.01 }, { part: 'brake', shape: [[0.44, 0.955], [0.45, 0.985], [0.74, 1.015], [1.1, 1.055], [1.09, 1.0], [0.8, 0.965]], r: 0.008 }, { part: 'tail', shape: [[0.42, 0.91], [0.42, 0.995], [0.72, 1.035], [1.13, 1.075], [1.1, 0.88], [0.8, 0.87], [0.6, 0.88]], r: 0.022 }, badge(0.97), { part: 'gap', shape: [[-0.1, 0.27], [-0.1, 0.42], [0.62, 0.42], [0.82, 0.35], [0.82, 0.27]], r: 0.02 }],
    plateY: [0.5, 0.52], trunkY: 0.67, exhaust: 'pipe', aerial: { x: -0.88, kind: 'whip' }, wheel: { rim: 'alloy', spokes: 5, tyre: 0.195, rimSize: 0.72 },
  }),
  // Wide black mouth that runs into the lamps, boomerangs in the bumper.
  manzil: draw({
    size: [2.64, 0.318, 1.798, 1.465], chromeWindows: true,
    top: [[-2.406, 0.97], [-2.37, 1.09], [-2.2, 1.12], [-1.9, 1.145], [-1.5, 1.27], [-1.1, 1.387], [-0.75, 1.443], [-0.35, 1.465], [0.08, 1.445], [0.4, 1.37], [0.76, 1.22], [1.18, 1.03], [1.5, 0.985], [1.92, 0.905], [2.13, 0.82], [2.22, 0.73], [2.25, 0.6]],
    windows: [[1.02, 0.975], [0.36, 1.32], [-0.2, 1.382], [-1.0, 1.312], [-1.66, 1.08]], pillars: { b: -0.25, c: [-1.22, -1.18] }, shoulder: [1.03, 0.95, 0.8], taper: [0.93, 0.91],
    screens: [[1.06, 1.375, 0.76, 0.57], [1.17, 1.375, 0.7, 0.55]], bumpers: [0.6, 0.66], crease: [0.022, -0.018], hoodRear: 1.19, hoodHalf: 0.73, roofHalf: 0.6, crown: 0.036,
    plan: { front: 0.5, rear: 0.4, nF: 2.4, nR: 2.5 }, side: { front: 0.15, rear: 0.14 },
    front: [
      ...eye(0.7, 0.8, 0.032, 0.028), led([[0.55, 0.812], [0.56, 0.822], [0.78, 0.872], [1.03, 0.912], [1.02, 0.9], [0.78, 0.858]]), bezel(L.manzil), badge(0.73, 0.09, 0.034), { part: 'chrome', shape: [[-0.1, 0.792], [-0.1, 0.806], [0.5, 0.818], [0.5, 0.804]], out: 0.006 },
      grille([[-0.1, 0.4], [-0.1, 0.792], [0.5, 0.804], [0.5, 0.745], [0.66, 0.715], [0.6, 0.55], [0.5, 0.42], [0.42, 0.4]], { ys: rows(0.45, 0.77, 7), h: 0.011, bend: 0.06, part: 'trim', out: 0.004 }, 0.02),
      { part: 'chrome', shape: [[0.72, 0.4], [0.86, 0.6], [1.02, 0.66], [0.89, 0.58], [0.76, 0.4]], r: 0.004, out: 0.006 }, { part: 'gap', shape: [[0.7, 0.37], [0.84, 0.62], [1.04, 0.68], [0.96, 0.5], [0.88, 0.37]], r: 0.016, dish: [0.026, 0.026] }, grille([[-0.1, 0.29], [-0.1, 0.345], [0.62, 0.345], [0.58, 0.29]], undefined, 0.012),
    ],
    lens: [L.manzil], back: [{ part: 'reverse', shape: [[0.6, 0.915], [0.62, 0.95], [0.78, 0.955], [0.76, 0.915]], r: 0.008 }, { part: 'amber', shape: [[0.82, 0.92], [0.84, 0.965], [1.08, 0.985], [1.04, 0.93]], r: 0.01 }, { part: 'brake', shape: [[0.46, 0.995], [0.47, 1.015], [0.8, 1.03], [1.12, 1.06], [1.11, 1.01], [0.8, 0.985]], r: 0.006 }, { part: 'tail', shape: [[0.4, 1.02], [0.78, 1.05], [1.16, 1.08], [1.1, 0.9], [0.8, 0.86], [0.6, 0.89]], r: 0.02 }, badge(0.995), { part: 'chrome', shape: bar(0.5, 0.512, 0.62), out: 0.006 }, { part: 'gap', shape: [[-0.1, 0.27], [-0.1, 0.4], [0.7, 0.4], [0.84, 0.27]], r: 0.02 }],
    plateY: [0.56, 0.82], trunkY: 0.69, exhaust: 'pipe', aerial: { x: -0.9, kind: 'fin' }, wheel: { rim: 'twin', spokes: 5, tyre: 0.205, rimSize: 0.72 },
  }),
  // The small SUV: thin running lights above, real lamps below, rails on the roof.
  izchi: draw({
    size: [2.57, 0.338, 1.79, 1.602], sill: 0.37, rearSill: 0.46, cladding: 0.05, rails: [-1.35, 0.1], railsPart: 'chrome',
    top: [[-2.115, 1.0], [-2.085, 1.12], [-1.98, 1.24], [-1.8, 1.42], [-1.68, 1.505], [-1.45, 1.545], [-0.9, 1.583], [-0.35, 1.598], [0.05, 1.575], [0.35, 1.5], [0.7, 1.34], [1.1, 1.15], [1.4, 1.1], [1.82, 1.03], [2.03, 0.94], [2.12, 0.83], [2.155, 0.68]],
    windows: [[0.94, 1.085], [0.32, 1.435], [-0.2, 1.505], [-1.2, 1.455], [-1.7, 1.24]], pillars: { b: -0.26, c: [-1.14, -1.18] }, shoulder: [1.13, 1.07, 0.92], taper: [0.92, 0.9],
    screens: [[1.18, 1.5, 0.74, 0.57], [1.25, 1.475, 0.64, 0.54]], bumpers: [0.68, 0.72], crease: [0.022, -0.018], hoodRear: 1.11, hoodHalf: 0.72, roofHalf: 0.6, crown: 0.038,
    plan: { front: 0.5, rear: 0.4, nF: 2.4, nR: 2.5 }, side: { front: 0.17, rear: 0.14 },
    front: [
      led([[0.55, 0.905], [0.56, 0.918], [0.8, 0.975], [1.0, 1.0], [1.0, 0.985], [0.8, 0.955]]), ...eye(0.7, 0.885, 0.034, 0.026), { part: 'amber', shape: [[0.82, 0.9], [0.83, 0.935], [0.98, 0.965], [0.95, 0.925]], r: 0.006, out: -0.004 }, bezel(L.izchi), badge(0.835, 0.09, 0.034),
      { part: 'chrome', shape: [[-0.1, 0.824], [-0.1, 0.848], [0.5, 0.85], [0.6, 0.835], [0.5, 0.826]], r: 0.003, out: 0.01 }, grille([[-0.1, 0.85], [-0.1, 0.91], [0.5, 0.92], [0.48, 0.852]], undefined, 0.01), grille([[-0.1, 0.56], [-0.1, 0.822], [0.48, 0.822], [0.58, 0.76], [0.48, 0.58], [0.42, 0.56]], { ys: rows(0.61, 0.775, 4), h: 0.012, bend: 0.03, part: 'trim' }, 0.022),
      ...eye(0.8, 0.66, 0.036), { part: 'gap', shape: [[0.7, 0.59], [0.74, 0.74], [1.0, 0.78], [0.98, 0.6]], r: 0.018, dish: [0.026, 0.026] }, { part: 'chrome', shape: bar(0.39, 0.44, 0.4), r: 0.012, out: 0.012 }, { part: 'trim', shape: bar(0.1, 0.53, 3), out: 0.004 },
    ],
    lens: [L.izchi], back: [{ part: 'reverse', shape: [[0.62, 1.02], [0.63, 1.055], [0.8, 1.07], [0.79, 1.03]], r: 0.008 }, { part: 'amber', shape: [[0.84, 1.02], [0.86, 1.075], [1.08, 1.1], [1.05, 1.04]], r: 0.01 }, { part: 'brake', shape: [[0.5, 1.09], [0.52, 1.115], [0.8, 1.14], [1.12, 1.17], [1.1, 1.12], [0.8, 1.09]], r: 0.008 }, { part: 'tail', shape: [[0.44, 1.12], [0.78, 1.165], [1.15, 1.19], [1.1, 1.0], [0.8, 0.98], [0.58, 1.01]], r: 0.022 }, badge(1.1), { part: 'chrome', shape: bar(0.42, 0.47, 0.42), r: 0.012, out: 0.012 }, { part: 'trim', shape: bar(0.1, 0.62, 3), out: 0.004 }],
    plateY: [0.66, 0.84], trunkY: 0.74, lidDepth: 0.4, wing: [-1.55, 0.24], aerial: { x: -1.3, kind: 'whip' }, wheel: { rim: 'alloy', spokes: 5, tyre: 0.215, rimSize: 0.72 },
  }),
  // The bright electric-looking runabout: blank nose, one long tail lamp.
  chagalay: draw({
    size: [2.5, 0.3, 1.715, 1.54], sill: 0.3, rearSill: 0.42, cladding: 0.035,
    top: [[-1.86, 0.95], [-1.83, 1.07], [-1.75, 1.2], [-1.64, 1.4], [-1.5, 1.465], [-1.1, 1.508], [-0.55, 1.538], [-0.15, 1.535], [0.15, 1.495], [0.45, 1.38], [0.95, 1.14], [1.25, 1.06], [1.58, 0.955], [1.78, 0.84], [1.88, 0.73], [1.92, 0.6]],
    windows: [[1.0, 1.045], [0.18, 1.41], [-0.25, 1.462], [-1.1, 1.405], [-1.56, 1.2]], pillars: { b: -0.24, c: [-1.06, -1.12] }, shoulder: [1.08, 1.01, 0.83], taper: [0.9, 0.88],
    screens: [[1.165, 1.455, 0.71, 0.55], [1.2, 1.425, 0.62, 0.53]], bumpers: [0.62, 0.68], crease: [0.026, -0.026], hoodRear: 1.02, hoodHalf: 0.66, roofHalf: 0.575, crown: 0.036,
    plan: { front: 0.5, rear: 0.36, nF: 2.3, nR: 2.6 }, side: { front: 0.17, rear: 0.12 }, extra: [{ at: 'side', line: [[-0.75, 0.66], [0, 0.5], [0.8, 0.42]], d: 0.016, up: 0.03, down: 0.1 }],
    front: [
      led([[0.48, 0.795], [0.55, 0.85], [0.78, 0.93], [0.94, 0.97], [0.93, 0.955], [0.78, 0.91], [0.57, 0.835], [0.5, 0.785]]), ...eye(0.68, 0.835, 0.036, 0.03), bezel(L.chagalay), { part: 'chrome', shape: bar(0.795, 0.807, 0.09), out: 0.006 },
      { part: 'amber', shape: [[0.76, 0.46], [0.88, 0.6], [0.92, 0.6], [0.81, 0.46]], r: 0.006 }, { part: 'gap', shape: [[0.66, 0.42], [0.88, 0.66], [1.02, 0.68], [0.92, 0.42]], r: 0.014, dish: [0.024, 0.024] }, grille([[-0.1, 0.32], [-0.1, 0.5], [0.44, 0.5], [0.6, 0.42], [0.52, 0.32]], { ys: [0.37, 0.41, 0.45], h: 0.009, part: 'trim' }, 0.022),
    ],
    lens: [L.chagalay], back: [{ part: 'brake', shape: [[-0.1, 1.08], [-0.1, 1.095], [0.6, 1.105], [1.0, 1.14], [1.0, 1.12], [0.62, 1.085]], out: 0.004 }, { part: 'tail', shape: [[0.55, 1.03], [0.55, 1.12], [0.8, 1.15], [1.08, 1.17], [1.0, 1.03]], r: 0.012 }, { part: 'gap', shape: [[-0.1, 1.04], [-0.1, 1.17], [3, 1.17], [3, 1.03], [0.6, 1.01]], r: 0.01 }, { part: 'tail', shape: [[0.7, 0.52], [0.88, 0.7], [0.93, 0.7], [0.77, 0.52]], r: 0.006 }, { part: 'trim', shape: [[-0.1, 0.2], [-0.1, 0.64], [0.44, 0.64], [0.7, 0.48], [3, 0.46], [3, 0.2]], r: 0.01 }],
    plateY: [0.55, 0.55], trunkY: 0.7, lidDepth: 0.34, wing: [-1.46, 0.28, 'trim'], aerial: { x: -1.1, kind: 'fin' }, wheel: { rim: 'alloy', spokes: 5, tyre: 0.175, rimSize: 0.72 },
  }),
  // A family saloon whose grille dissolves into floating dashes.
  chaqqon: draw({
    size: [2.718, 0.33, 1.837, 1.495], chromeWindows: true,
    top: [[-2.471, 0.98], [-2.435, 1.12], [-2.3, 1.15], [-2.0, 1.18], [-1.6, 1.29], [-1.15, 1.42], [-0.8, 1.473], [-0.38, 1.495], [0.08, 1.475], [0.42, 1.395], [0.8, 1.235], [1.2, 1.055], [1.52, 1.01], [1.96, 0.935], [2.18, 0.85], [2.28, 0.75], [2.309, 0.6]],
    windows: [[1.06, 1.0], [0.38, 1.345], [-0.2, 1.412], [-1.05, 1.34], [-1.74, 1.115]], pillars: { b: -0.25, c: [-1.28, -1.24] }, shoulder: [1.06, 0.98, 0.83], taper: [0.93, 0.91],
    screens: [[1.085, 1.405, 0.78, 0.585], [1.205, 1.405, 0.72, 0.56]], bumpers: [0.6, 0.66], crease: [0.018, -0.014], hoodRear: 1.21, hoodHalf: 0.75, roofHalf: 0.615, crown: 0.037,
    plan: { front: 0.52, rear: 0.42, nF: 2.4, nR: 2.5 }, side: { front: 0.16, rear: 0.15 },
    front: [
      ...eye(0.72, 0.822, 0.03, 0.024), led([[0.5, 0.808], [0.5, 0.82], [0.78, 0.872], [1.08, 0.922], [1.07, 0.908], [0.78, 0.858]]), bezel(L.chaqqon), { part: 'chrome', shape: [[-0.1, 0.802], [-0.1, 0.826], [0.46, 0.828], [0.46, 0.806]], out: 0.008 },
      ...rows(0.43, 0.75, 7).map((y, i): Cut => ({ part: 'chrome', shape: [[0.5, y - 0.006], [0.5, y + 0.009], [0.66 + i * 0.045, y + 0.02 + i * 0.002], [0.66 + i * 0.045, y + 0.006 + i * 0.002]], out: 0.008 })),
      grille([[-0.1, 0.39], [-0.1, 0.795], [0.46, 0.8], [0.52, 0.77], [0.48, 0.41], [0.44, 0.39]], { ys: rows(0.43, 0.75, 7), h: 0.013, bend: 0.03, part: 'chrome' }, 0.016), { part: 'gap', shape: [[0.9, 0.38], [0.95, 0.6], [0.99, 0.62], [0.99, 0.38]], r: 0.01, dish: [0.02, 0.02] }, grille([[-0.1, 0.29], [-0.1, 0.345], [0.7, 0.345], [0.66, 0.29]], undefined, 0.012),
    ],
    lens: [L.chaqqon], back: [{ part: 'brake', shape: [[-0.1, 1.005], [-0.1, 1.018], [0.7, 1.03], [1.16, 1.07], [1.15, 1.05], [0.7, 1.015]], out: 0.004 }, { part: 'tail', shape: [[0.46, 0.95], [0.46, 1.04], [0.8, 1.055], [1.2, 1.1], [1.14, 0.98], [0.86, 0.94]], r: 0.012 }, { part: 'gap', shape: [[-0.1, 0.96], [-0.1, 1.045], [0.7, 1.06], [1.23, 1.115], [1.15, 0.965], [0.86, 0.925], [0.5, 0.935]], r: 0.012 }, { part: 'tail', shape: [[0.62, 0.44], [0.63, 0.47], [0.95, 0.5], [0.95, 0.47]], r: 0.006 }, { part: 'gap', shape: [[-0.1, 0.27], [-0.1, 0.42], [0.72, 0.42], [0.9, 0.27]], r: 0.02 }],
    plateY: [0.5, 0.56], trunkY: 0.69, aerial: { x: -0.95, kind: 'fin' }, wheel: { rim: 'twin', spokes: 5, tyre: 0.215, rimSize: 0.73 },
  }),
  // The city crossover: a black band from lamp to lamp and square black arches.
  yulduz: draw({
    size: [2.62, 0.345, 1.83, 1.675], sill: 0.4, rearSill: 0.48, cladding: 0.06, rails: [-1.4, 0.1], railsPart: 'chrome',
    top: [[-2.17, 1.06], [-2.14, 1.18], [-2.04, 1.31], [-1.88, 1.5], [-1.75, 1.58], [-1.5, 1.618], [-0.9, 1.655], [-0.35, 1.67], [0.05, 1.65], [0.35, 1.575], [0.72, 1.4], [1.12, 1.19], [1.4, 1.14], [1.82, 1.07], [2.03, 0.985], [2.11, 0.86], [2.14, 0.68]],
    windows: [[0.96, 1.13], [0.32, 1.505], [-0.2, 1.575], [-1.25, 1.525], [-1.74, 1.31]], pillars: { b: -0.25, c: [-1.18, -1.22] }, shoulder: [1.19, 1.12, 0.96], taper: [0.93, 0.91],
    screens: [[1.225, 1.57, 0.76, 0.585], [1.315, 1.545, 0.66, 0.56]], bumpers: [0.7, 0.76], crease: [0.024, -0.02], hoodRear: 1.13, hoodHalf: 0.74, roofHalf: 0.62, crown: 0.04,
    plan: { front: 0.46, rear: 0.36, nF: 2.5, nR: 2.7 }, side: { front: 0.16, rear: 0.13 },
    front: [
      led([[0.52, 0.93], [0.52, 0.944], [0.78, 0.972], [1.02, 1.0], [1.01, 0.985], [0.78, 0.956]]), ...eye(0.7, 0.91, 0.032, 0.025), { part: 'amber', shape: [[0.82, 0.905], [0.83, 0.935], [0.98, 0.965], [0.95, 0.93]], r: 0.006, out: -0.004 }, bezel(L.yulduz), { part: 'chrome', shape: bar(0.965, 0.977, 0.5), out: 0.006 }, badge(0.925, 0.05, 0.026), grille(bar(0.885, 0.963, 0.5), { ys: [0.905, 0.945], h: 0.008, part: 'trim' }, 0.01),
      { part: 'chrome', shape: [[0.76, 0.6], [0.92, 0.76], [0.96, 0.76], [0.82, 0.6]], r: 0.006, out: 0.006 }, { part: 'gap', shape: [[0.68, 0.56], [0.9, 0.8], [1.04, 0.82], [1.0, 0.56]], r: 0.016, dish: [0.026, 0.026] }, grille([[-0.1, 0.44], [-0.1, 0.62], [0.52, 0.62], [0.64, 0.54], [0.56, 0.44]], { ys: [0.485, 0.53, 0.575], h: 0.01, part: 'trim' }, 0.022), { part: 'chrome', shape: bar(0.375, 0.415, 0.5), r: 0.01, out: 0.012 }, { part: 'trim', shape: [[-0.1, 0.1], [-0.1, 0.64], [0.54, 0.64], [0.7, 0.53], [3, 0.53], [3, 0.1]], r: 0.01, out: 0.004 },
    ],
    lens: [L.yulduz], back: [{ part: 'brake', shape: [[-0.1, 1.12], [-0.1, 1.135], [0.55, 1.14], [1.05, 1.18], [1.04, 1.16], [0.55, 1.122]], out: 0.004 }, { part: 'tail', shape: [[0.5, 1.07], [0.5, 1.15], [0.8, 1.18], [1.12, 1.21], [1.06, 1.08], [0.8, 1.05]], r: 0.014 }, { part: 'gap', shape: [[-0.1, 1.08], [-0.1, 1.165], [0.5, 1.17], [1.15, 1.225], [1.08, 1.065], [0.8, 1.035]], r: 0.012 }, { part: 'tail', shape: [[0.62, 0.63], [0.62, 0.66], [0.88, 0.67], [0.88, 0.64]], r: 0.006 }, { part: 'chrome', shape: [[-0.1, 0.42], [-0.1, 0.5], [0.6, 0.5], [0.72, 0.42]], r: 0.012, out: 0.012 }, { part: 'trim', shape: bar(0.1, 0.72, 3), out: 0.004 }],
    plateY: [0.74, 0.62], trunkY: 0.78, lidDepth: 0.4, wing: [-1.6, 0.26, 'trim'], aerial: { x: -1.35, kind: 'fin' }, wheel: { rim: 'alloy', spokes: 5, tyre: 0.215, rimSize: 0.72 },
  }),
  // The long hybrid SUV: smooth nose, chrome window line, a lamp from side to side.
  sarbon: draw({
    size: [2.765, 0.365, 1.89, 1.67], sill: 0.38, rearSill: 0.42, cladding: 0.035, rails: [-1.55, 0.1], railsPart: 'chrome', chromeWindows: true,
    top: [[-2.4625, 1.04], [-2.43, 1.17], [-2.3, 1.29], [-2.1, 1.46], [-1.92, 1.545], [-1.6, 1.592], [-0.95, 1.65], [-0.38, 1.67], [0.06, 1.65], [0.42, 1.56], [0.8, 1.38], [1.2, 1.18], [1.52, 1.125], [1.95, 1.045], [2.18, 0.94], [2.28, 0.82], [2.3125, 0.66]],
    windows: [[1.04, 1.11], [0.38, 1.49], [-0.2, 1.57], [-1.3, 1.508], [-1.94, 1.3]], pillars: { b: -0.25, c: [-1.32, -1.32] }, shoulder: [1.18, 1.09, 0.93], taper: [0.92, 0.9],
    screens: [[1.215, 1.565, 0.79, 0.61], [1.315, 1.53, 0.7, 0.58]], bumpers: [0.7, 0.72], crease: [0.022, -0.018], hoodRear: 1.21, hoodHalf: 0.77, roofHalf: 0.64, crown: 0.04,
    plan: { front: 0.54, rear: 0.42, nF: 2.4, nR: 2.5 }, side: { front: 0.19, rear: 0.15 },
    front: [
      led([[0.47, 0.828], [0.54, 0.878], [0.78, 0.946], [1.06, 1.005], [1.05, 0.99], [0.78, 0.928], [0.56, 0.862], [0.49, 0.822]]), ...eye(0.72, 0.878, 0.034, 0.026), { part: 'amber', shape: [[0.84, 0.885], [0.85, 0.92], [1.02, 0.965], [0.98, 0.92]], r: 0.006, out: -0.004 }, bezel(L.sarbon), { part: 'chrome', shape: bar(0.905, 0.917, 0.13), out: 0.006 },
      ...[0.5, 0.56, 0.62].map((y, i): Cut => ({ part: 'chrome', shape: [[0.56, y], [0.56, y + 0.018], [0.98 - i * 0.02, y + 0.045], [0.98 - i * 0.02, y + 0.027]], out: 0.008 })), grille([[-0.1, 0.47], [-0.1, 0.68], [0.6, 0.68], [0.98, 0.72], [0.98, 0.5], [0.62, 0.47]], { ys: [0.51, 0.57, 0.63], h: 0.014, part: 'chrome' }, 0.02), { part: 'chrome', shape: bar(0.35, 0.39, 0.56), r: 0.01, out: 0.012 }, { part: 'trim', shape: bar(0.1, 0.43, 3), out: 0.004 },
    ],
    lens: [L.sarbon], back: [{ part: 'brake', shape: [[-0.1, 1.105], [-0.1, 1.12], [0.7, 1.13], [1.16, 1.17], [1.15, 1.15], [0.7, 1.11]], out: 0.004 }, { part: 'tail', shape: [[0.44, 1.05], [0.44, 1.14], [0.8, 1.155], [1.2, 1.2], [1.14, 1.07], [0.86, 1.03]], r: 0.012 }, { part: 'gap', shape: [[-0.1, 1.07], [-0.1, 1.15], [0.7, 1.165], [1.23, 1.215], [1.15, 1.055], [0.86, 1.015], [0.5, 1.03]], r: 0.012 }, { part: 'tail', shape: [[0.62, 0.6], [0.63, 0.625], [1.0, 0.67], [1.0, 0.64]], r: 0.006 }, { part: 'chrome', shape: [[-0.1, 0.44], [-0.1, 0.5], [0.6, 0.5], [0.74, 0.44]], r: 0.012, out: 0.012 }, { part: 'trim', shape: bar(0.1, 0.56, 3), out: 0.004 }],
    plateY: [0.57, 0.87], trunkY: 0.74, lidDepth: 0.45, wing: [-1.74, 0.28], aerial: { x: -1.45, kind: 'fin' }, wheel: { rim: 'twin', spokes: 5, tyre: 0.235, rimSize: 0.74 },
  }),
  // The flagship: low bonnet under one broad bright brow, roof falling to the very tail.
  xon: draw({
    size: [2.92, 0.36, 1.91, 1.495], chromeWindows: true, sill: 0.24, rearSill: 0.36,
    top: [[-2.585, 0.98], [-2.55, 1.1], [-2.42, 1.135], [-2.1, 1.17], [-1.7, 1.28], [-1.2, 1.415], [-0.82, 1.472], [-0.38, 1.495], [0.1, 1.475], [0.46, 1.39], [0.84, 1.22], [1.26, 1.03], [1.6, 0.98], [2.05, 0.9], [2.28, 0.82], [2.38, 0.72], [2.41, 0.58]],
    windows: [[1.12, 0.975], [0.42, 1.34], [-0.2, 1.412], [-1.1, 1.335], [-1.86, 1.1]], pillars: { b: -0.22, c: [-1.36, -1.3] }, shoulder: [1.05, 0.96, 0.79], taper: [0.92, 0.9],
    screens: [[1.06, 1.405, 0.8, 0.6], [1.195, 1.4, 0.74, 0.57]], bumpers: [0.62, 0.66], crease: [0.024, -0.018], hoodRear: 1.27, hoodHalf: 0.78, roofHalf: 0.63, crown: 0.037,
    plan: { front: 0.56, rear: 0.44, nF: 2.4, nR: 2.5 }, side: { front: 0.15, rear: 0.15 },
    front: [
      { part: 'chrome', shape: [[-0.1, 0.785], [-0.1, 0.83], [0.4, 0.828], [0.86, 0.86], [1.16, 0.905], [1.12, 0.87], [0.86, 0.82], [0.52, 0.785]], r: 0.006, out: 0.01 }, led([[0.56, 0.752], [0.56, 0.764], [0.8, 0.796], [1.06, 0.836], [1.05, 0.822], [0.8, 0.782]]), ...eye(0.72, 0.74, 0.03, 0.023), bezel(L.xon),
      grille([[-0.1, 0.735], [-0.1, 0.782], [0.52, 0.78], [0.5, 0.735]], undefined, 0.008),
      { part: 'chrome', shape: [[0.72, 0.42], [0.9, 0.5], [1.04, 0.6], [0.93, 0.5], [0.74, 0.4]], r: 0.003, out: 0.008 }, { part: 'gap', shape: [[0.68, 0.36], [0.72, 0.45], [0.92, 0.54], [1.06, 0.64], [1.0, 0.36]], r: 0.014, dish: [0.026, 0.026] }, grille([[-0.1, 0.31], [-0.1, 0.45], [0.5, 0.45], [0.62, 0.38], [0.58, 0.31]], { ys: [0.355, 0.405], h: 0.01, part: 'trim' }, 0.022),
    ],
    lens: [L.xon], back: [{ part: 'brake', shape: [[-0.1, 0.995], [-0.1, 1.01], [0.7, 1.022], [1.2, 1.06], [1.19, 1.04], [0.7, 1.002]], out: 0.004 }, { part: 'tail', shape: [[0.5, 0.94], [0.5, 1.03], [0.84, 1.045], [1.24, 1.085], [1.18, 0.97], [0.88, 0.93]], r: 0.012 }, { part: 'gap', shape: [[-0.1, 0.965], [-0.1, 1.035], [0.7, 1.05], [1.27, 1.1], [1.19, 0.955], [0.88, 0.915], [0.54, 0.925]], r: 0.012 }, { part: 'chrome', shape: [[0.5, 0.42], [0.52, 0.434], [1.0, 0.48], [1.0, 0.466]], out: 0.006 }],
    plateY: [0.58, 0.57], trunkY: 0.69, exhaust: 'twin', aerial: { x: -1.0, kind: 'fin' }, wheel: { rim: 'blade', spokes: 9, tyre: 0.235, rimSize: 0.76 },
  }),
};
