import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bakedBody, bakedWheel } from './baked';
import { DESIGNS, type Cut, type Design, type Drawn, type Shape } from './designs';
import { clamp, curve, lerp, loft, polySd, raise, refine, rounded, score, shrink, smooth, split, toGeometry, within, type Field, type Pt, type Tri, type V } from './loft';
import type { CarSpec } from './specs';

export type Part = 'paint' | 'trim' | 'gap' | 'glass' | 'inner' | 'head' | 'lampBowl' | 'amberL' | 'amberR' | 'tail' | 'brake' | 'reverse' | 'chrome' | 'lens' | 'cabin' | 'silver' | 'plate' | 'plateRear';
export type Parts = Partial<Record<Part, THREE.BufferGeometry>>;

function profile(spec: CarSpec, d: Design) {
  const nose = spec.wheelbase / 2 + spec.frontOverhang, tail = nose - spec.length;
  const top = curve(d.top), belt = curve(d.belt), bottom = curve(d.bottom), half = curve(d.half);
  const cap = (x: number, depth: [number, number], n: [number, number]) => {
    const f = clamp((x - (nose - depth[0])) / depth[0], 0, 1), r = clamp((tail + depth[1] - x) / depth[1], 0, 1);
    return Math.pow(Math.max(0, 1 - f ** n[0]), 1 / n[0]) * Math.pow(Math.max(0, 1 - r ** n[1]), 1 / n[1]);
  };
  const xAt = (s: number) => {
    // Stations crowd towards nose and tail: there they step evenly around the rounded edge, not along x.
    const e = 0.2, h = 0.45;
    const end = (t: number, depth: number) => {        // t: 0 at the very tip .. 1 where the cap begins to curve
      if (t < h) { const k = t / h; return depth * (1 - Math.pow(1 - k ** 2.4, 1 / 2.4)); }
      return lerp(depth, 0.45, (t - h) / (1 - h));
    };
    if (s < e) return tail + end(s / e, d.side.rear);
    if (s > 1 - e) return nose - end((1 - s) / e, d.side.front);
    return lerp(tail + 0.45, nose - 0.45, (s - e) / (1 - 2 * e));
  };
  const ctrl = (x: number): Pt[] => {
    const ey = cap(x, [d.side.front, d.side.rear], [2.4, 2.4]), ew = cap(x, [d.plan.front, d.plan.rear], [d.plan.nF, d.plan.nR]);
    const yc = d.bumperY, yT = yc + (top(x) - yc) * ey, yB = yc + (bottom(x) - yc) * ey;
    const crown = d.crown * ey, sh = Math.min(belt(x), yT - crown - 0.03 * ey), w = half(x) * ew;
    const cabin = clamp((yT - sh) / (spec.height - belt(0)), 0, 1);
    const roof = lerp(w * 0.9, Math.min(w * 0.92, d.roofHalf), smooth(0.02, 0.75, cabin));
    const mid = lerp(yB, sh, 0.52);
    return [[0, yB], [w * 0.72, yB], [w * 0.955, yB + (sh - yB) * 0.03], [w * 0.985, lerp(yB, sh, 0.2)], [w * 1.004, mid], [w * 1.0, lerp(yB, sh, 0.8)], [w * 0.972, sh - 0.004 * ey],
      [lerp(w * 0.955, roof + (w * 0.94 - roof) * 0.72, cabin), lerp(sh + 0.008 * ey, sh + (yT - sh) * 0.3, cabin)],
      [lerp(w * 0.93, roof + 0.035, cabin), yT - crown - lerp(0.0, 0.05, cabin)], [lerp(w * 0.8, roof - 0.055, cabin), yT - crown * 0.55], [w * 0.4, yT - crown * 0.12], [0, yT]];
  };
  const bspline = (P: Pt[], v: number): Pt => {
    const n = P.length - 1, u = v * n, i = Math.min(Math.floor(u), n - 1), t = u - i;
    const at = (k: number): Pt => k < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : k > n ? [2 * P[n][0] - P[n - 1][0], 2 * P[n][1] - P[n - 1][1]] : P[k];
    const b = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
    // Pull the spline half-way back to its polygon to keep the shoulder line crisp.
    const p = [0, 1].map((k) => b[0] * at(i - 1)[k] + b[1] * at(i)[k] + b[2] * at(i + 1)[k] + b[3] * at(i + 2)[k]);
    const l = [0, 1].map((k) => lerp(P[i][k], P[i + 1][k], t));
    return [lerp(p[0], l[0], 0.18), lerp(p[1], l[1], 0.18)];
  };
  const point = (x: number, v: number): [number, number, number] => { const [z, y] = bspline(ctrl(x), v); return [x, y, Math.max(0, z)]; };
  const zAt = (x: number, y: number) => {
    const c = ctrl(x); let best = 0, bd = 9, at = 0.5;
    for (let i = 20; i <= 90; i++) { const [z, yy] = bspline(c, i / 100); if (Math.abs(yy - y) < bd && z > 0.3) { bd = Math.abs(yy - y); best = z; at = i / 100; } }
    for (let k = 0.005; k > 0.0005; k /= 2) for (const v of [at - k, at + k]) { const [z, yy] = bspline(c, v); if (Math.abs(yy - y) < bd) { bd = Math.abs(yy - y); best = z; at = v; } }
    return best;
  };
  const xFace = (y: number, z: number, front: boolean) => {
    let lo = front ? nose - 0.8 : tail + 0.8, hi = front ? nose : tail;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; const c = ctrl(m); const yT = c[11][1], yB = c[0][1]; const w = c[4][0]; if (y < yT && y > yB && z < w) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  return { nose, tail, xAt, point, zAt, xFace, top };
}

/** Signed distance to a drawn shape; an oval's is near enough close to its edge. */
const outline = (s: Shape, r = 0): ((q: number, y: number) => number) => Array.isArray(s) ? (r ? rounded(s, r) : polySd(s)) : (q, y) => (Math.hypot((q - s.c[0]) / s.rx, (y - s.c[1]) / (s.ry ?? s.rx)) - 1) * Math.min(s.rx, s.ry ?? s.rx);

/** How much finer than usual, in metres, the skin must be for a strip not to break up. */
const fineness = (s: Shape) => {
  if (!Array.isArray(s)) return 0; let area = 0, round = 0; s.forEach((p, i) => { const q = s[(i + 1) % s.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2; round += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  return clamp(0.034 - (1.1 * Math.abs(area)) / round, 0, 0.022) / 0.7;
};
/** The edges of a bulging outline as separate straight lines, which cut cleanly however thin the piece; null for other outlines. */
function edgesOf(s: Pt[]): ((q: number, y: number) => number)[] | null {
  const turn = s.map((p, i) => { const q = s[(i + 1) % s.length], r = s[(i + 2) % s.length]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); }), way = Math.sign(turn.reduce((a, b) => a + b, 0)); if (turn.some((t) => t * way < -1e-9)) return null;
  return s.map((p, i) => { const e = s[(i + 1) % s.length], l = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1, a = (way * (e[1] - p[1])) / l, b = (way * (e[0] - p[0])) / l; return (q: number, y: number) => (q - p[0]) * a - (y - p[1]) * b; });
}
/** Thin sharp-cornered pieces are cut by their straight edges. */
const straight = (c: Cut) => (Array.isArray(c.shape) && (c.r ?? 0) < 0.007 && fineness(c.shape) > 0 ? edgesOf(c.shape) : null);

/** Presses the folds and steps of the design into a finished skin, and turns the normals to match. */
function press(tris: Tri[], spec: CarSpec, d: Design, front: (x: number, z: number) => number, rear: (x: number, z: number) => number): Tri[] {
  const end = spec.wheelbase / 2 + 0.3, arch = spec.wheelRadius * ARCH;
  const parts = d.relief.map((r) => {
    if ('line' in r) {
      const f = curve(r.line), a = r.line[0][0], b = r.line[r.line.length - 1][0];
      return (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
        const facing = r.at === 'side' ? smooth(0.35, 0.75, Math.abs(nz)) : smooth(0.4, 0.75, ny); if (!facing || x < a || x > b) return 0;
        const t = (r.at === 'side' ? y : Math.abs(z)) - f(x), w = t > 0 ? r.up : r.down; return Math.abs(t) > w * 2.4 ? 0 : r.d * facing * Math.exp(-((t / w) ** 2)) * smooth(a, a + 0.15, x) * smooth(b, b - 0.15, x);
      };
    }
    const f = polySd(r.area), sign = r.at === 'front' ? 1 : -1;
    return (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
      if (r.at === 'side') return r.d * smooth(0.35, 0.75, Math.abs(nz)) * smooth(r.soft, -r.soft, f(x, y)); if (r.at === 'top') return r.d * smooth(0.4, 0.75, ny) * smooth(r.soft, -r.soft, f(x, Math.abs(z)));
      return x * sign < end + 0.02 ? 0 : r.d * smooth(end + 0.02, end + 0.16, x * sign) * smooth(r.soft, -r.soft, f(sign > 0 ? front(x, z) : rear(x, z), y));
    };
  });
  // A lip round each wheel opening.
  const lip = (x: number, y: number, z: number, nz: number) => { const e = Math.hypot(Math.abs(x) - spec.wheelbase / 2, y - spec.wheelRadius * 1.04) - arch; return e > 0.12 ? 0 : 0.012 * smooth(0.35, 0.75, Math.abs(nz)) * Math.exp(-((e / 0.045) ** 2)); };
  const height = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => parts.reduce((h, f) => h + f(x, y, z, nx, ny, nz), lip(x, y, z, nz));
  return raise(tris, height);
}
/** Size of a wheel opening against its wheel. */
const ARCH = 1.17;

const bare = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w: number, h: number, l: number, x: number, y: number, z: number, r = 0.03) => {
  const g = new RoundedBoxGeometry(w, h, l, 2, Math.min(r, w / 2.01, h / 2.01, l / 2.01)); g.translate(x, y, z); return bare(g);
};

/** Build every skin and fitting of a car except the wheels. `fine` adds shut lines, cabin and dense lofting. */
export function buildBody(spec: CarSpec, fine: boolean): Parts {
  const ready = bakedBody(spec, fine); if (ready) return ready;
  const d = DESIGNS[spec.id as Drawn], P = profile(spec, d), out: Record<string, THREE.BufferGeometry[]> = {};
  const put = (k: Part, g: THREE.BufferGeometry) => { (out[k] ??= []).push(g); };
  let skin: Tri[] = loft((s, v) => P.point(P.xAt(s), v), fine ? 132 : 44, fine ? 52 : 22);
  const plain = skin;
  const wrapF = (x: number, z: number) => Math.abs(z) + Math.max(0, P.nose - x - 0.14) * 0.62, wrapR = (x: number, z: number) => Math.abs(z) + Math.max(0, x - P.tail - 0.1) * 0.62;
  if (fine) {
    const end = spec.wheelbase / 2 + 0.3, near = d.relief.map((r) => {
      if ('line' in r) { const f = curve(r.line), w = 0, [a] = r.line[0], [b] = r.line[r.line.length - 1]; return (x: number, y: number, z: number) => Math.max(a - x, x - b, Math.abs((r.at === 'side' ? y : Math.abs(z)) - f(x)) - w, r.at === 'side' ? 0.45 - Math.abs(z) : 0.7 - y); }
      const f = polySd(r.area), w = r.soft; return (x: number, y: number, z: number) => Math.max(r.at === 'front' ? end - x : r.at === 'rear' ? x + end : 0, Math.abs(r.at === 'side' ? f(x, y) : r.at === 'top' ? f(x, Math.abs(z)) : f(r.at === 'front' ? wrapF(x, z) : wrapR(x, z), y)) - w);
    });
    const edges = [d.front, d.back].map((list) => list.map((c) => [c, outline(c.shape, c.r), straight(c) ? 0 : fineness(c.shape)] as const));
    const corners = [d.dlo, ...d.panes, ...d.doors].flat(), glass = [d.screen, d.rear].map((s): Pt[] => [[s.h0, s.y0], [s.h1, s.y1]]);
    const corner = (x: number, y: number, z: number) => {
      let m = 1; const q = Math.abs(z), c = x > 0 ? glass[0] : glass[1];
      if (q > 0.3) for (const p of corners) m = Math.min(m, Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])) - 0.05);
      if (y > 0.9) for (const p of c) m = Math.min(m, Math.max(Math.abs(q - p[0]), Math.abs(y - p[1])) - 0.06);
      return m;
    };
    // Fine along folds, round corners and at cut edges, coarser away from them.
    skin = refine(skin, (x, y, z) => {
      const tip = Math.max(0, end - Math.abs(x)); let far = near.reduce((m, f) => Math.min(m, f(x, y, z)), corner(x, y, z));
      if (tip < far) { const q = x > 0 ? wrapF(x, z) : wrapR(x, z); far = Math.min(far, edges[x > 0 ? 0 : 1].reduce((m, [c, f, thin]) => Math.min(m, Math.max(tip, (c.dish && (c.part === 'head' || c.part === 'lampBowl') ? f(q, y) : Math.abs(f(q, y))) - 0.008, 0) - thin), 1)); }
      return Math.min(0.034 + 0.7 * Math.max(-0.032, far), 0.06 + 0.7 * tip);
    });
    for (const r of d.relief) {
      if ('line' in r) { const f = curve(r.line), side = r.at === 'side'; skin = score(skin, (x, y, z) => (side ? y : Math.abs(z)) - f(x), [-r.down * 0.8, -r.down * 0.3, 0, r.up * 0.5, r.up * 1.2]); }
      else { const f = polySd(r.area), g: Field = (x, y, z) => r.at === 'side' ? f(x, y) : r.at === 'top' ? f(x, Math.abs(z)) : r.at === 'front' ? (x > end ? f(wrapF(x, z), y) : 9) : x < -end ? f(wrapR(x, z), y) : 9; skin = score(skin, g, [-r.soft, -r.soft * 0.35, r.soft * 0.35, r.soft]); }
    }
    skin = press(skin, spec, d, wrapF, wrapR);
  }
  let lining = plain;
  const take = (k: Part | null, f: Field | Field[], offset = 0): Tri[] => { const [a, b] = within(skin, [f].flat()); skin = b; if (k && a.length) put(k, toGeometry(a, offset)); return a; };

  // Wheel openings are removed outright; a dark liner closes the hole behind them.
  const archR = spec.wheelRadius * ARCH;
  for (const ax of [spec.wheelbase / 2, -spec.wheelbase / 2]) {
    const open: Field[] = [(x, y) => Math.hypot(x - ax, y - spec.wheelRadius * 1.04) - archR, (_x, _y, z) => 0.5 * spec.width / 2 - Math.abs(z)]; take(null, open); lining = within(lining, open)[1];
    const cy = spec.wheelRadius * 1.04, w0 = spec.width * 0.245, n = fine ? 24 : 10, tris: Tri[] = [];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const low = d.sill - 0.05, pt = (k: number, z: number): V => { const a = lerp(-0.42, Math.PI + 0.42, k / n), c = Math.cos(a), q = Math.sin(a); return [ax + c * archR, Math.max(low, cy + q * archR), s * z, -c, -q, 0]; };
      const hub = (k: number): V => { const p = pt(k, w0); return [p[0], p[1], p[2], 0, 0, s]; }, mid: V = [ax, Math.max(low, cy), s * w0, 0, 0, s], edge = (k: number) => { const p = pt(k, 0); return pt(k, P.zAt(p[0], Math.max(d.sill, p[1])) + 0.006); };
      const add = (a: V, b: V, c: V) => tris.push(s > 0 ? [a, b, c] : [a, c, b]);
      if (Math.min(pt(i, 0)[1], pt(i + 1, 0)[1]) > d.sill - 0.06) { add(pt(i, w0), edge(i), edge(i + 1)); add(pt(i, w0), edge(i + 1), pt(i + 1, w0)); } add(mid, hub(i), hub(i + 1));
    }
    put('gap', toGeometry(tris));
  }
  const whole = skin;

  // Glass.
  const dlo = rounded(d.dlo, 0.03), side: Field = (x, y, z) => Math.max(dlo(x, y), 0.3 - Math.abs(z));
  if (d.chromeWindows && fine) { const line = polySd(shrink(d.dlo, 0.03), 0.042); take('chrome', [(_x, _y, z) => 0.3 - Math.abs(z), (x, y) => line(x, y), (x, y) => -dlo(x, y)], 0.004); }
  const [dloTris, rest] = split(skin, side); skin = dloTris;
  for (const pane of d.panes) { const f = rounded(pane, 0.03); take('glass', (x, y) => f(x, y), -0.004); }
  put('trim', toGeometry(skin)); skin = rest;
  const scr = (s: Design['screen'], front: boolean, m: number): Field => {
    const f = rounded([[-s.h0 - m, s.y0 - m], [-s.h1 - m, s.y1 + m], [s.h1 + m, s.y1 + m], [s.h0 + m, s.y0 - m]], 0.05);
    return (x, y, z) => Math.max(f(z, y), front ? -x - 0.1 : x + 0.6);
  };
  take('glass', scr(d.screen, true, -0.022)); take('trim', scr(d.screen, true, 0));
  take('glass', scr(d.rear, false, -0.022)); take('trim', scr(d.rear, false, 0));

  // Lamps, grille and bumper pieces: drawn in the front view, wrapped round the corner by adding the distance back from the nose.
  const fr = spec.wheelbase / 2 + 0.12, re = -fr;
  const at = (shape: Shape, front: boolean, r?: number): Field => { const f = outline(shape, r); return front ? (x, y, z) => Math.max(f(wrapF(x, z), y), fr - x) : (x, y, z) => Math.max(f(wrapR(x, z), y), x - re); };
  const cut = (c: Cut, front: boolean) => {
    if (!fine && c.part === 'chrome' && straight(c)) return;
    const f = at(c.shape, front, c.r), lines = straight(c), wrap = front ? wrapF : wrapR;
    const [piece, others] = lines ? within(skin, [(x) => (front ? fr - x : x - re), ...lines.map((g): Field => (x, y, z) => g(wrap(x, z), y))]) : split(skin, f); if (!piece.length) return;
    const dish = fine && c.dish, out = fine ? c.out ?? 0 : 0, shaped = (t: Tri[]) => dish ? toGeometry(raise(t, (...a) => { const e = clamp(-f(...a) / dish[1], 0, 1); return out - dish[0] * (2 - e) * e; })) : toGeometry(t, out);
    // Something dark behind a sunk piece, so that nobody looks into the car past its edge.
    const depth = dish ? dish[0] - out : -out; if (depth > 0.01) put('gap', toGeometry(piece, -depth - 0.006));
    if (c.part === 'amber') { const [right, left] = split(piece, (_x, _y, z) => -z); put('amberR', shaped(right)); put('amberL', shaped(left)); skin = others; return; }
    skin = piece;
    if (c.bars) {
      const { ys = [], qs = [], h, bend = 0, part, out: proud = 0.006 } = c.bars, bar = (g: Field) => { const [hit] = within(skin, [(...a) => g(...a) - h / 2, (...a) => -g(...a) - h / 2]); if (hit.length) put(part, toGeometry(hit, fine ? proud : 0)); };
      for (const yb of ys) bar((_x, y, z) => y - yb - bend * z * z); for (const qb of qs) bar((x, _y, z) => (front ? wrapF(x, z) : wrapR(x, z)) - qb);
    }
    put(c.part, shaped(piece)); skin = others;
  };
  if (fine) for (const l of d.lens) { const [cover] = split(skin, at(l, true, Array.isArray(l) ? 0.012 : 0)); put('lens', toGeometry(cover, 0.003)); }
  const body = skin; let kept: Tri[] = [];
  for (const front of [true, false]) { const [end, others] = split(front ? body : kept, front ? (x) => fr - x : (x) => x - re); skin = end; for (const c of front ? d.front : d.back) cut(c, front); kept = others.concat(skin); }
  skin = kept;

  // Black sills, wheel arches and lower valance.
  if (d.cladding) for (const ax of [1, -1]) take('trim', [(x, y) => Math.hypot(x - (ax * spec.wheelbase) / 2, y - spec.wheelRadius * 1.04) - archR - d.cladding!, (_x, _y, z) => spec.width * 0.33 - Math.abs(z)], fine ? 0.006 : 0);
  take('trim', (x, y) => y - (x < re ? d.rearSill : d.sill));
  if (d.moulding) take('trim', [(_x, y) => d.moulding![0] - y, (_x, y) => y - d.moulding![1], (_x, _y, z) => spec.width * 0.36 - Math.abs(z), (x) => Math.abs(x) - (spec.wheelbase / 2 - archR - 0.03)], fine ? 0.01 : 0);
  if (fine) {
    const W = 0.0035;
    const line = (g: Field, where?: Field) => { const [i, o] = split(skin, (...a) => g(...a) - W); const [c, l] = split(i, (...a) => g(...a) + W), [on, off] = where ? split(l, where) : [l, []]; put('gap', toGeometry(on)); skin = o.concat(c, off); };
    for (const door of d.doors) { const f = rounded(door, 0.04); line((x, y, z) => Math.max(f(x, y), 0.3 - Math.abs(z))); }
    const hood = rounded([[d.hoodRear, -d.hoodHalf - 0.03], [d.hoodRear, d.hoodHalf + 0.03], [P.nose - 0.17, d.hoodHalf - 0.06], [P.nose - 0.17, -d.hoodHalf + 0.06]], 0.06);
    line((x, y, z) => Math.max(hood(x, z), P.top(x) - 0.13 - y));
    const lid = rounded([[-d.rear.h0 - 0.06, d.trunkY], [-d.rear.h0 - 0.06, d.rear.y0], [-d.rear.h1 - 0.04, 1.6], [d.rear.h1 + 0.04, 1.6], [d.rear.h0 + 0.06, d.rear.y0], [d.rear.h0 + 0.06, d.trunkY]], 0.05), lidX = P.tail + d.lidDepth;
    line((x, y, z) => Math.max(lid(z, y), x - lidX), (_x, y) => Math.min(y - d.rear.y0, d.rear.y1 - y));
    const cap = (x: number, y: number) => Math.hypot(x, y) - 0.08;
    line((x, y, z) => Math.max(cap(x + spec.wheelbase / 2 + 0.05, y - 0.8), 0.3 - z));
    line((x, y, z) => Math.max(y - 0.575, fr + archR - 0.12 - x, z - 9)); line((x, y) => Math.max(y - 0.6, x - re + archR - 0.12));
  }
  put('paint', toGeometry(skin));
  // The same skin seen from inside, with the window openings cut out.
  let shell = lining;
  for (const f of [side, scr(d.screen, true, 0), scr(d.rear, false, 0)]) shell = split(shell, f)[1];
  const inside = toGeometry(shell, -0.026); flip(inside); put('inner', inside);
  if (fine) for (const pane of [d.panes]) { let frame = split(lining, side)[0]; for (const p of pane) { const f = rounded(p, 0.03); frame = split(frame, (x, y) => f(x, y))[1]; } const g = toGeometry(frame, -0.014); flip(g); put('inner', g); }

  // Fittings.
  for (const s of [1, -1]) {
    const foot = d.panes[0].reduce((a, b) => (b[0] > a[0] ? b : a)), mx = foot[0] - 0.1, my = foot[1] + 0.055, mz = P.zAt(mx, my);
    const shell = fine ? new RoundedBoxGeometry(0.12, 0.125, 0.185, 5, 0.052) : new RoundedBoxGeometry(0.12, 0.125, 0.185, 1, 0.04); shell.translate(mx, my, s * (mz + 0.1)); put(d.fittings === 'black' ? 'trim' : 'paint', bare(shell));
    put('trim', box(0.05, 0.035, 0.07, mx + 0.01, my - 0.055, s * (mz + 0.012), 0.012));
    if (!fine) continue;
    put('gap', box(0.004, 0.08, 0.13, mx - 0.0595, my, s * (mz + 0.1), 0.002));
    for (const door of d.doors) { const hx = Math.min(...door.map((p) => p[0])) + (door === d.doors[0] ? 0.15 : 0.25), hy = d.belt[1][1] - 0.1, hz = P.zAt(hx, hy); put('gap', box(0.13, 0.05, 0.012, hx, hy - 0.004, s * (hz + 0.001), 0.005)); put(d.fittings === 'black' ? 'trim' : d.chromeWindows ? 'chrome' : 'paint', box(0.175, 0.026, 0.03, hx, hy + 0.006, s * (hz + 0.022), 0.012)); }
    put('trim', box(0.012, 0.012, 0.46, d.hoodRear - 0.035, P.top(d.hoodRear - 0.035) + 0.008, s * 0.27 - 0.06, 0.005));
  }
  if (fine) {
    // Centre screen, vents and a gear lever.
    const sx = d.hoodRear - 0.47, sy = d.screen.y0 - 0.13;
    put('gap', box(0.02, 0.13, 0.2, sx, sy, 0, 0.008)); for (const z of [-0.17, 0.17, spec.width * 0.36, -spec.width * 0.37]) put('trim', box(0.02, 0.07, 0.11, sx, sy + 0.02, z, 0.008));
    put('trim', box(0.03, 0.16, 0.03, d.eye[0] + 0.3, d.eye[1] - 0.62, 0, 0.012)); put('trim', box(0.055, 0.06, 0.05, d.eye[0] + 0.3, d.eye[1] - 0.53, 0, 0.02));
    const mir = box(0.03, 0.06, 0.24, d.eye[0] + 0.42, d.screen.y1 - 0.02, 0, 0.012); put('trim', mir);
  }
  const px = (front: boolean) => { const y = d.plateY[front ? 0 : 1]; let x = P.xFace(y, 0.1, front); for (const t of whole) for (const v of t) if (Math.abs(v[2]) < 0.27 && Math.abs(v[1] - y) < 0.06) x = front ? Math.max(x, v[0]) : Math.min(x, v[0]); return [x, y]; };
  for (const front of [true, false]) {
    const [x, y] = px(front), g = new THREE.PlaneGeometry(0.52, 0.112); g.rotateY(front ? Math.PI / 2 : -Math.PI / 2); g.translate(x + (front ? 0.018 : -0.018), y, 0);
    put(front ? 'plate' : 'plateRear', g.toNonIndexed());
    put('trim', box(0.03, 0.125, 0.535, x, y, 0, 0.008));
  }
  if (fine) {
    if (d.exhaust === 'twin') for (const s of [1, -1]) put('chrome', box(0.12, 0.05, 0.17, P.tail + 0.1, 0.27, s * 0.56, 0.02));
    else if (d.exhaust === 'pipe') { const pipe = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 16, 1, false); pipe.rotateZ(Math.PI / 2); pipe.translate(P.tail + 0.13, d.bottom[0][1] - 0.02, spec.width * 0.27); put('chrome', bare(pipe)); }
    const { x, kind } = d.aerial, y = P.top(x);
    if (kind === 'whip') { const mast = new THREE.CylinderGeometry(0.002, 0.004, 0.42, 8).translate(0, 0.21, 0).rotateZ(0.75).translate(x, y - 0.004, 0); put('trim', bare(mast)); put('trim', box(0.05, 0.02, 0.035, x, y, 0, 0.008)); }
    else { const fin = new THREE.Shape([[0.1, 0], [-0.08, 0.062], [-0.105, 0.055], [-0.1, 0]].map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(fin, { depth: 0.012, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 3 }); g.translate(x, y - 0.012, -0.006); put('paint', bare(g)); }
  }
  if (d.rails) for (const s of [1, -1]) {
    const [a, b] = d.rails, pts = [0, 0.04, 0.12, 0.3, 0.5, 0.7, 0.88, 0.96, 1].map((t, i) => { const x = lerp(a, b, t); return new THREE.Vector3(x, P.top(x) - d.crown * 0.6 + (i === 0 || i === 8 ? 0 : 0.045), s * (d.roofHalf - 0.05)); });
    put(d.railsPart ?? 'chrome', bare(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), fine ? 32 : 8, 0.014, fine ? 10 : 4)));
  }
  if (d.wing) {
    // The lip carries the line of the roof on past the rear window.
    const [x0, len, part = 'paint'] = d.wing, n = fine ? 24 : 6, w = d.roofHalf * 0.93, y0 = P.top(x0), slope = (P.top(x0 + 0.12) - y0) / 0.12;
    const ring = (i: number): V[] => { const t = lerp(-1, 1, i / n), z = t * w, y = y0 - d.crown * (0.25 + 0.75 * t * t), l = len * (1 - 0.18 * t ** 4), end = y - slope * l * 0.8; return [[x0 + 0.03, y - 0.006, z, 0, 1, 0], [x0 - l, end + 0.008, z, 0, 1, 0], [x0 - l, end + 0.008, z, -1, 0, 0], [x0 - l + 0.012, end - 0.018, z, -1, 0, 0], [x0 - l + 0.012, end - 0.018, z, 0, -1, 0], [x0 - len * 0.2, y - 0.07, z, 0, -1, 0]]; };
    const tris: Tri[] = []; for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1); for (const k of [0, 2, 4]) tris.push([a[k], a[k + 1], b[k + 1]], [a[k], b[k + 1], b[k]]); }
    for (const i of [0, n]) { const s = i ? 1 : -1, [a, b, , c, , e] = ring(i).map((v): V => [v[0], v[1], v[2], 0, 0, s]); tris.push(...([[a, b, c], [a, c, e]] as Tri[]).map((t): Tri => (s > 0 ? t : [t[0], t[2], t[1]]))); }
    put(part, toGeometry(tris));
  }
  if (d.spare) { const w = new THREE.CylinderGeometry(spec.wheelRadius * 0.96, spec.wheelRadius * 0.96, 0.2, fine ? 40 : 14).rotateZ(Math.PI / 2).translate(P.tail - 0.09, d.spare, 0); put('paint', bare(w)); }
  // Cabin: floor, seats, dashboard.
  const [exx, ey, ez] = d.eye, cab = (g: THREE.BufferGeometry) => put('cabin', g);
  cab(box(spec.wheelbase - archR * 2 - 0.04, 0.08, spec.width * 0.8, 0, Math.max(0.3, d.sill + 0.05), 0));
  const seat = (x: number, z: number, w: number) => { const y = ey - 0.72; cab(box(0.5, 0.16, w, x + 0.05, y, z, 0.06)); const b = box(0.15, 0.6, w, 0, 0.3, 0, 0.06); b.rotateZ(0.2); b.translate(x - 0.2, y, z); cab(b); if (w < 0.6) { const h = box(0.09, 0.17, 0.25, 0, 0, 0, 0.04); h.rotateZ(0.2); h.translate(x - 0.35, y + 0.68, z); cab(h); } };
  seat(exx - 0.06, ez, 0.46); seat(exx - 0.06, -ez, 0.46); seat(exx - 0.86, 0, spec.width * 0.48);
  const dashX = d.hoodRear - 0.2, dy = Math.min(d.screen.y0, P.top(d.hoodRear + 0.05) - 0.02);
  cab(box(0.5, 0.2, spec.width * 0.82, dashX, dy - 0.13, 0, 0.07)); cab(box(0.3, 0.34, spec.width * 0.8, dashX + 0.03, dy - 0.33, 0, 0.06)); cab(box(0.7, 0.2, 0.2, dashX - 0.42, dy - 0.52, 0, 0.05));
  // The bulkhead: no road and no front wheels to be seen past the pedals.
  const wall = spec.wheelbase / 2 - archR - 0.02, low = Math.max(0.28, d.sill + 0.03); if (fine) cab(box(0.04, dy - low - 0.1, spec.width * 0.88, wall, (dy + low - 0.1) / 2, 0, 0.01));
  if (fine) cab(box(0.16, 0.07, 0.4, dashX - 0.17, dy + 0.0, ez, 0.03));

  const res: Parts = {};
  for (const k of Object.keys(out) as Part[]) res[k] = mergeGeometries(out[k].map((g) => { const h = g.index ? g.toNonIndexed() : g; if (k !== 'plate' && k !== 'plateRear') h.deleteAttribute('uv'); return h; }))!;
  return res;
}
function flip(g: THREE.BufferGeometry) {
  const p = g.attributes.position.array as Float32Array, n = g.attributes.normal.array as Float32Array;
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];[n[i + 3 + k], n[i + 6 + k]] = [n[i + 6 + k], n[i + 3 + k]]; }
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
}

/** A wheel lying in the x-y plane with its outer face towards +z. */
export function buildWheel(spec: CarSpec, fine: boolean): { tyre: THREE.BufferGeometry; rim: THREE.BufferGeometry; dark: THREE.BufferGeometry } {
  const ready = bakedWheel(spec, fine); if (ready) return ready;
  const { spokes: n, rim: kind, tyre: w, rimSize } = DESIGNS[spec.id as Drawn].wheel, R = spec.wheelRadius, rr = R * rimSize, seg = fine ? 64 : 18, h = w / 2;
  const lathe = (pts: Pt[]) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)).reverse(), seg); g.rotateX(Math.PI / 2); return bare(g); };
  const side = R - rr, tyre = lathe([[rr, h * 0.8], [rr + 0.004, h * 0.92], [rr + side * 0.25, h * 0.99], [rr + side * 0.5, h], [rr + side * 0.74, h * 0.97], [rr + side * 0.8, h * 0.95], [R * 0.985, h * 0.82], [R, h * 0.6], [R, -h * 0.6], [R * 0.985, -h * 0.82], [rr + side * 0.5, -h], [rr, -h * 0.86]]);
  const cover = kind === 'cover', lip = lathe([[rr - 0.03, -h * 0.4], [rr - 0.016, h * 0.3], [rr - 0.014, h * 0.8], [rr - 0.006, h * 0.93], [rr + 0.005, h * 0.93]]);
  // Openings are drawn once, in a slice that points along +x, and turned round.
  const slice = (Math.PI * 2) / n, tan = Math.tan(slice / 2), a = rr * (cover ? 0.5 : 0.27), b = rr * (cover ? 0.83 : 0.9);
  const wedge = (from: number, to: number, r0: number, r1: number): Pt[] => [[r0, r0 * tan * from], [r0, r0 * tan * to], [r1 * 0.985, r1 * tan * to * 0.97], [r1, r1 * tan * (from + to) / 2], [r1 * 0.985, r1 * tan * from * 0.97]];
  const openings = (cover ? [wedge(-0.56, 0.56, a, b)] : kind === 'twin' ? [wedge(-0.62, 0.62, a * 1.25, b), wedge(0.86, 1.14, a * 1.9, b)] : kind === 'blade' ? [[[a, -a * tan * 0.4], [a * 1.2, a * tan * 0.8], [b, b * tan * 1.05], [b * 0.99, -b * tan * 0.15]] as Pt[]] : [wedge(-0.7, 0.7, a, b)]).map((p) => rounded(p, rr * (cover ? 0.035 : 0.03)));
  const hole = (x: number, y: number) => { const r = Math.hypot(x, y), t = Math.atan2(y, x), k = t - Math.round(t / slice) * slice; return Math.min(...openings.map((f) => Math.min(f(r * Math.cos(k), r * Math.sin(k)), f(r * Math.cos(k + slice), r * Math.sin(k + slice)), f(r * Math.cos(k - slice), r * Math.sin(k - slice))))); };
  const nr = fine ? 10 : 4, nt = fine ? n * 8 : n * 4, r1 = rr - 0.008, at = (i: number, j: number): V => { const r = (r1 * i) / nr, t = (j / nt) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t), 0, 0, 0, 1]; };
  let face: Tri[] = []; for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) { const p = at(i, j), q = at(i + 1, j), s = at(i + 1, j + 1), t = at(i, j + 1); face.push([p, q, s]); if (i) face.push([p, s, t]); }
  if (fine) face = refine(face, (x, y) => 0.01 + 0.6 * Math.max(0, Math.abs(hole(x, y)) - 0.004));
  if (fine) face = score(face, hole, [0.003, 0.007, 0.012]);
  face = split(face, (x, y) => -hole(x, y))[0];
  // A cover bulges; spokes dive from the lip to the hub. Edges of openings roll inwards.
  face = raise(face, (x, y) => {
    const r = Math.hypot(x, y), t = r / rr, e = clamp(hole(x, y) / 0.012, 0, 1), body = cover ? h * 0.86 + 0.012 - 0.03 * t ** 4 - 0.012 * smooth(0.34, 0.24, t) * smooth(0.12, 0.2, t) : h * (0.6 + 0.3 * t ** 3) + 0.018 * smooth(0.3, 0.2, t);
    return body - 0.022 * (1 - e) ** 2 - 0.004 * smooth(0.17, 0.15, t);
  });
  const parts = [toGeometry(face), lip];
  if (fine && !cover) { const disc = lathe([[rr * 0.3, -h * 0.05], [rr * 0.3, h * 0.12], [rr * 0.8, h * 0.12], [rr * 0.8, -h * 0.05]]); parts.push(disc); }
  const round = (r: number, z: number, back = false) => { const g = new THREE.CircleGeometry(r, seg); if (back) g.rotateY(Math.PI); g.translate(0, 0, z); return bare(g); };
  return { tyre, rim: mergeGeometries(parts)!, dark: mergeGeometries([round(rr, cover ? h * 0.4 : -h * 0.1), round(R * 0.9, -h * 0.7, true)])! };
}
