import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DESIGNS, type Design } from './designs';
import { clamp, curve, lerp, loft, refine, rounded, smooth, split, toGeometry, type Field, type Pt, type Tri, type V } from './loft';
import type { CarSpec } from './specs';

export type Part = 'paint' | 'trim' | 'gap' | 'glass' | 'inner' | 'head' | 'lampBowl' | 'amberL' | 'amberR' | 'tail' | 'brake' | 'reverse' | 'chrome' | 'cabin' | 'plate' | 'plateRear';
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
    const sh = Math.min(belt(x), yT - 0.035 * ey), w = half(x) * ew;
    const cabin = clamp((yT - sh) / (spec.height - belt(0)), 0, 1);
    const roof = lerp(w * 0.9, Math.min(w * 0.92, d.roofHalf), smooth(0.02, 0.75, cabin));
    const mid = lerp(yB, sh, 0.52);
    const crown = d.crown * ey;
    return [[0, yB], [w * 0.72, yB], [w * 0.955, yB + (sh - yB) * 0.03], [w * 0.985, lerp(yB, sh, 0.2)], [w * 1.004, mid], [w * 1.0, lerp(yB, sh, 0.8)], [w * 0.972, sh - 0.004 * ey],
      [lerp(w * 0.955, roof + (w * 0.94 - roof) * 0.72, cabin), lerp(sh + 0.012 * ey, sh + (yT - sh) * 0.3, cabin)],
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
    const c = ctrl(x); let best = 0, bd = 9;
    for (let i = 20; i <= 90; i++) { const [z, yy] = bspline(c, i / 100); if (Math.abs(yy - y) < bd && z > 0.3) { bd = Math.abs(yy - y); best = z; } }
    return best;
  };
  const xFace = (y: number, z: number, front: boolean) => {
    let lo = front ? nose - 0.8 : tail + 0.8, hi = front ? nose : tail;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; const c = ctrl(m); const yT = c[11][1], yB = c[0][1]; const w = c[4][0]; if (y < yT && y > yB && z < w) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  return { nose, tail, xAt, point, zAt, xFace, top };
}

const bare = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w: number, h: number, l: number, x: number, y: number, z: number, r = 0.03) => {
  const g = new RoundedBoxGeometry(w, h, l, 2, Math.min(r, w / 2.01, h / 2.01, l / 2.01)); g.translate(x, y, z); return bare(g);
};

/** Build every skin and fitting of a car except the wheels. `fine` adds shut lines, cabin and dense lofting. */
export function buildBody(spec: CarSpec, fine: boolean): Parts {
  const d = DESIGNS[spec.id], P = profile(spec, d), out: Record<string, THREE.BufferGeometry[]> = {};
  const put = (k: Part, g: THREE.BufferGeometry) => { (out[k] ??= []).push(g); };
  let skin: Tri[] = loft((s, v) => P.point(P.xAt(s), v), fine ? 132 : 44, fine ? 52 : 22);
  if (fine) skin = refine(skin, 0.03, (t) => Math.abs(t[0][0]) > spec.wheelbase / 2 + 0.34 && t[0][1] > 0.25);
  const take = (k: Part | null, f: Field, offset = 0): Tri[] => { const [a, b] = split(skin, f); skin = b; if (k && a.length) put(k, toGeometry(a, offset)); return a; };

  // Wheel openings are removed outright; a dark liner closes the hole behind them.
  const archR = spec.wheelRadius * 1.19 + 0.012;
  for (const ax of [spec.wheelbase / 2, -spec.wheelbase / 2]) {
    take(null, (x, y, z) => Math.max(Math.hypot(x - ax, y - spec.wheelRadius * 1.04) - archR, 0.5 * spec.width / 2 - Math.abs(z)));
    const cy = spec.wheelRadius * 1.04, w0 = spec.width * 0.245, n = fine ? 24 : 10, tris: Tri[] = [];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const pt = (k: number, z: number): V => { const a = lerp(-0.42, Math.PI + 0.42, k / n), c = Math.cos(a), q = Math.sin(a); return [ax + c * archR, cy + q * archR, s * z, -c, -q, 0]; };
      const hub = (k: number): V => { const p = pt(k, w0); return [p[0], p[1], p[2], 0, 0, s]; }, mid: V = [ax, cy, s * w0, 0, 0, s], w1 = P.zAt(ax, cy + archR) - 0.006;
      tris.push([pt(i, w0), pt(i, w1), pt(i + 1, w1)], [pt(i, w0), pt(i + 1, w1), pt(i + 1, w0)], [mid, hub(i), hub(i + 1)]);
    }
    put('inner', toGeometry(tris));
  }
  const whole = skin;

  // Glass.
  const dlo = rounded(d.dlo, 0.03), side: Field = (x, y, z) => Math.max(dlo(x, y), 0.3 - Math.abs(z));
  const [dloTris, rest] = split(skin, side); skin = dloTris;
  for (const pane of d.panes) { const f = rounded(pane, 0.03); take('glass', (x, y) => f(x, y), -0.004); }
  put('trim', toGeometry(skin)); skin = rest;
  const scr = (s: Design['screen'], front: boolean, m: number): Field => {
    const f = rounded([[-s.h0 - m, s.y0 - m], [-s.h1 - m, s.y1 + m], [s.h1 + m, s.y1 + m], [s.h0 + m, s.y0 - m]], 0.05);
    return (x, y, z) => Math.max(f(z, y), front ? -x - 0.1 : x + 0.6);
  };
  take('glass', scr(d.screen, true, -0.022)); take('trim', scr(d.screen, true, 0));
  take('glass', scr(d.rear, false, -0.022)); take('trim', scr(d.rear, false, 0));

  // Lamps: drawn in the front view, wrapped round the corner by adding the distance back from the nose.
  const wrapF = (x: number, z: number) => Math.abs(z) + Math.max(0, P.nose - x - 0.14) * 0.62, wrapR = (x: number, z: number) => Math.abs(z) + Math.max(0, x - P.tail - 0.1) * 0.62;
  const fr = spec.wheelbase / 2 + 0.12, re = -fr;
  const lamp = (poly: Pt[], front: boolean, r = 0.02): Field => { const f = rounded(poly, r); return (x, y, z) => Math.max(f(front ? wrapF(x, z) : wrapR(x, z), y), front ? fr - x : x - re); };
  const amber = lamp(d.frontAmber, true, 0.012);
  take('amberR', (x, y, z, ...n) => Math.max(amber(x, y, z, ...n), -z)); take('amberL', amber);
  for (const b of d.bulbs) take('head', (x, y, z) => Math.max(Math.hypot(wrapF(x, z) - b[0], y - b[1]) - b[2], fr - x));
  take('lampBowl', lamp(d.head, true));
  const tAmber = lamp(d.tailAmber, false, 0.012);
  take('amberR', (x, y, z, ...n) => Math.max(tAmber(x, y, z, ...n), -z)); take('amberL', tAmber);
  take('reverse', lamp(d.tailWhite, false, 0.012));
  const tail = lamp(d.tail, false);
  take('brake', (x, y, z, ...n) => tail(x, y, z, ...n) + 0.028); take('tail', tail);

  // Grille and bumper openings.
  const gr = rounded(d.grille, 0.02), it = rounded(d.intake, 0.02), y0 = Math.min(...d.grille.map((p) => p[1])), y1 = Math.max(...d.grille.map((p) => p[1]));
  const pitch = (y1 - y0) / d.bars;
  if (fine) {
    const [open, others] = split(skin, (x, y, z) => Math.max(gr(z, y) + 0.012, fr - x)); skin = open;
    for (let i = 0; i < d.bars; i++) { const yb = y0 + (i + 0.5) * pitch; const [low, up] = split(skin, (_x, y) => y - yb - 0.005); const [below, bar] = split(low, (_x, y) => y - yb + 0.005); put('chrome', toGeometry(bar, 0.006)); skin = up.concat(below); }
    put('gap', toGeometry(skin)); skin = others;
  }
  take('gap', (x, y, z) => Math.max(gr(z, y) + 0.012, fr - x)); take('chrome', (x, y, z) => Math.max(gr(z, y), fr - x)); take(spec.id === 'malibor' ? 'chrome' : 'gap', (x, y, z) => Math.max(it(z, y), fr - x));
  take('head', (x, y, z) => Math.max(Math.hypot(wrapF(x, z) - d.fog[0], y - d.fog[1]) - d.fog[2] * 0.62, fr - x));
  take('trim', (x, y, z) => Math.max(Math.hypot((wrapF(x, z) - d.fog[0]) * 0.7, y - d.fog[1]) - d.fog[2], fr - x));

  // Black sills and lower valance.
  take('trim', (_x, y) => y - (spec.id === 'mitti' ? 0.285 : 0.25));
  if (d.moulding) take('trim', (x, y, z) => Math.max(d.moulding![0] - y, y - d.moulding![1], spec.width * 0.36 - Math.abs(z), Math.abs(x) - (spec.wheelbase / 2 - archR - 0.03)), 0.008);
  if (fine) {
    const W = 0.0035;
    const line = (g: Field) => { const [i, o] = split(skin, (...a) => g(...a) - W); const [c, l] = split(i, (...a) => g(...a) + W); put('gap', toGeometry(l)); skin = o.concat(c); };
    for (const door of d.doors) { const f = rounded(door, 0.04); line((x, y, z) => Math.max(f(x, y), 0.3 - Math.abs(z))); }
    const hood = rounded([[d.hoodRear, -d.hoodHalf - 0.03], [d.hoodRear, d.hoodHalf + 0.03], [P.nose - 0.17, d.hoodHalf - 0.06], [P.nose - 0.17, -d.hoodHalf + 0.06]], 0.06);
    line((x, y, z) => Math.max(hood(x, z), P.top(x) - 0.13 - y));
    const lid = rounded([[-d.rear.h0 - 0.06, d.trunkY], [-d.rear.h0 - 0.06, 1.6], [d.rear.h0 + 0.06, 1.6], [d.rear.h0 + 0.06, d.trunkY]], 0.05), lidX = P.tail + (spec.id === 'mitti' ? 0.5 : 0.72);
    line((x, y, z) => Math.max(lid(z, y), x - lidX));
    const cap = (x: number, y: number) => Math.hypot(x, y) - 0.08;
    line((x, y, z) => Math.max(cap(x + spec.wheelbase / 2 + 0.05, y - 0.8), 0.3 - z));
    line((x, y, z) => Math.max(y - 0.575, fr + archR - 0.12 - x, z - 9)); line((x, y) => Math.max(y - 0.6, x - re + archR - 0.12));
  }
  put('paint', toGeometry(skin));
  // The same skin seen from inside, with the window openings cut out.
  let shell = whole;
  for (const f of [side, scr(d.screen, true, 0), scr(d.rear, false, 0)]) shell = split(shell, f)[1];
  const lining = toGeometry(shell, -0.012); flip(lining); put('inner', lining);
  if (fine) for (const pane of [d.panes]) { let frame = split(whole, side)[0]; for (const p of pane) { const f = rounded(p, 0.03); frame = split(frame, (x, y) => f(x, y))[1]; } const g = toGeometry(frame, -0.012); flip(g); put('inner', g); }

  // Fittings.
  for (const s of [1, -1]) {
    const mx = d.panes[0][4][0] - 0.1, my = d.panes[0][4][1] + 0.055, mz = P.zAt(mx, my);
    const m = new THREE.SphereGeometry(0.1, fine ? 20 : 8, fine ? 14 : 6); m.scale(0.72, 0.68, 1.02); m.translate(mx, my, s * (mz + 0.085)); const mm = m.toNonIndexed(); mm.deleteAttribute('uv'); put(spec.id === 'mitti' ? 'trim' : 'paint', mm);
    if (!fine) continue;
    const glass = new THREE.CircleGeometry(0.062, 20); glass.scale(1.25, 0.86, 1); glass.rotateY(-Math.PI / 2); glass.translate(mx - 0.0735, my, s * (mz + 0.09)); const gg = glass.toNonIndexed(); gg.deleteAttribute('uv'); put('chrome', gg);
    for (const door of d.doors) { const hx = Math.min(...door.map((p) => p[0])) + (door === d.doors[0] ? 0.14 : 0.24), hy = d.belt[1][1] - 0.1; put(spec.id === 'mitti' ? 'trim' : 'paint', box(0.15, 0.028, 0.03, hx, hy, s * (P.zAt(hx, hy) + 0.012), 0.012)); }
    put('trim', box(0.012, 0.012, 0.46, d.hoodRear - 0.035, P.top(d.hoodRear - 0.035) + 0.008, s * 0.27 - 0.06, 0.005));
  }
  if (fine) {
    // Centre screen, vents and a gear lever.
    const sx = d.hoodRear - 0.47, sy = d.screen.y0 - 0.13;
    put('gap', box(0.02, 0.13, 0.2, sx, sy, 0, 0.008)); for (const z of [-0.17, 0.17, spec.width * 0.36, -spec.width * 0.37]) put('trim', box(0.02, 0.07, 0.11, sx, sy + 0.02, z, 0.008));
    put('trim', box(0.03, 0.16, 0.03, d.eye[0] + 0.3, d.eye[1] - 0.62, 0, 0.012)); put('trim', box(0.055, 0.06, 0.05, d.eye[0] + 0.3, d.eye[1] - 0.53, 0, 0.02));
    const mir = box(0.03, 0.06, 0.24, d.eye[0] + 0.42, d.screen.y1 - 0.02, 0, 0.012); put('trim', mir);
  }
  const px = (front: boolean) => { const y = front ? 0.47 : spec.id === 'mitti' ? 0.74 : spec.id === 'naqsh' ? 0.76 : 0.82; return [P.xFace(y, 0.1, front), y]; };
  for (const front of [true, false]) {
    const [x, y] = px(front), g = new THREE.PlaneGeometry(0.52, 0.112); g.rotateY(front ? Math.PI / 2 : -Math.PI / 2); g.translate(x + (front ? 0.018 : -0.018), y, 0);
    put(front ? 'plate' : 'plateRear', g.toNonIndexed());
    put('trim', box(0.03, 0.125, 0.535, x, y, 0, 0.008));
  }
  if (fine) {
    const ex = new THREE.CylinderGeometry(0.03, 0.03, 0.16, 16, 1, false); ex.rotateZ(Math.PI / 2); ex.translate(P.tail + 0.15, 0.225, spec.width * 0.27); const e2 = ex.toNonIndexed(); e2.deleteAttribute('uv'); put('chrome', e2);
  }
  // Cabin: floor, seats, dashboard.
  const [exx, ey, ez] = d.eye, cab = (g: THREE.BufferGeometry) => put('cabin', g);
  cab(box(spec.wheelbase * 0.98, 0.08, spec.width * 0.8, -0.15, 0.3, 0));
  const seat = (x: number, z: number, w: number) => { const y = ey - 0.72; cab(box(0.5, 0.16, w, x + 0.05, y, z, 0.06)); const b = box(0.15, 0.6, w, 0, 0.3, 0, 0.06); b.rotateZ(0.2); b.translate(x - 0.2, y, z); cab(b); if (w < 0.6) { const h = box(0.09, 0.17, 0.25, 0, 0, 0, 0.04); h.rotateZ(0.2); h.translate(x - 0.35, y + 0.68, z); cab(h); } };
  seat(exx - 0.06, ez, 0.46); seat(exx - 0.06, -ez, 0.46); seat(exx - 0.86, 0, spec.width * 0.66);
  const dashX = d.hoodRear - 0.2, dy = d.screen.y0;
  cab(box(0.5, 0.2, spec.width * 0.82, dashX, dy - 0.13, 0, 0.07)); cab(box(0.3, 0.34, spec.width * 0.8, dashX + 0.03, dy - 0.33, 0, 0.06)); cab(box(0.7, 0.2, 0.2, dashX - 0.42, dy - 0.52, 0, 0.05));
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
  const d = DESIGNS[spec.id], R = spec.wheelRadius, w = spec.id === 'malibor' ? 0.235 : spec.id === 'naqsh' ? 0.185 : 0.155, rr = R * (spec.id === 'malibor' ? 0.72 : 0.66), seg = fine ? 48 : 18;
  const lathe = (pts: Pt[]) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; };
  const h = w / 2;
  const tyre = lathe([[rr, h * 0.86], [rr + 0.006, h * 0.94], [R * 0.86, h], [R * 0.955, h * 0.93], [R * 0.992, h * 0.74], [R, h * 0.5], [R, -h * 0.5], [R * 0.992, -h * 0.74], [R * 0.955, -h * 0.93], [R * 0.86, -h], [rr, -h * 0.86]].reverse() as Pt[]);
  const lip = lathe([[rr - 0.012, h * 0.5], [rr - 0.012, h * 0.86], [rr + 0.004, h * 0.9]].reverse() as Pt[]);
  const face = new THREE.Shape(); face.absarc(0, 0, rr - 0.006, 0, Math.PI * 2);
  const n = d.spokes, inner = rr * (d.rim === 'steel' ? 0.52 : 0.3), outer = rr * (d.rim === 'steel' ? 0.82 : 0.88);
  for (let i = 0; i < n; i++) {
    const cuts: [number, number][] = d.rim === 'sport' ? [[0.17, 0.5], [0.62, 0.86]] : [[0.5 - (d.rim === 'steel' ? 0.27 : 0.33), 0.5 + (d.rim === 'steel' ? 0.27 : 0.33)]];
    for (const [a, b] of cuts) {
      const A = ((i + a) / n) * Math.PI * 2, B = ((i + b) / n) * Math.PI * 2, m = (A + B) / 2, hole = new THREE.Path(), k = d.rim === 'steel' ? 0.75 : 0.25;
      hole.absarc(0, 0, outer, A, B, false); hole.lineTo(inner * Math.cos(m + (B - m) * k), inner * Math.sin(m + (B - m) * k)); hole.lineTo(inner * Math.cos(m - (B - m) * k), inner * Math.sin(m - (B - m) * k)); hole.closePath(); face.holes.push(hole);
    }
  }
  const disc = new THREE.ExtrudeGeometry(face, { depth: 0.012, bevelEnabled: fine, bevelSize: 0.005, bevelThickness: 0.008, bevelSegments: 2, curveSegments: fine ? 28 : 8 });
  // Dish the face: the hub stands proud of the spokes' middle.
  const p = disc.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / rr; p.setZ(i, p.getZ(i) + h * 0.55 + 0.03 * Math.cos(r * Math.PI) * (d.rim === 'steel' ? 0.6 : -0.7)); }
  disc.computeVertexNormals(); disc.deleteAttribute('uv');
  const hub = lathe([[0.0, h * 0.55 + 0.045], [0.03, h * 0.55 + 0.044], [0.036, h * 0.55 + 0.01]].reverse() as Pt[]);
  const back = new THREE.CircleGeometry(rr, seg); back.translate(0, 0, h * 0.12); const bk = back.toNonIndexed(); bk.deleteAttribute('uv');
  const bi = new THREE.CircleGeometry(R * 0.9, seg); bi.rotateY(Math.PI); bi.translate(0, 0, -h * 0.7); const bn = bi.toNonIndexed(); bn.deleteAttribute('uv');
  const parts = [disc, lip, hub].map((g) => (g.index ? g.toNonIndexed() : g));
  return { tyre, rim: mergeGeometries(parts)!, dark: mergeGeometries([bk, bn])! };
}
