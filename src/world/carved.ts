import * as THREE from 'three';
import { capRing, lin, Soup } from './city';
import { city, lit } from './light';
import { brickTexture, mosaicTexture } from './textures';

/** A window or a door: how far it is from the middle of its bay, its width, and where it begins and ends above the ground. */
export interface Opening { u?: number; w: number; y0: number; y1: number; arch?: boolean; /** Width of the moulding around it. */ trim?: number; /** Upright bars of the frame. */ bars?: number; door?: boolean }
/** A moulding that runs along the wall: `teeth` are the brackets under it, metres apart. */
export interface Band { y: number; h: number; out: number; col?: number; teeth?: number }
/** One kind of wall: what is repeated along it, in metres and colours. */
export interface Front {
  height: number; bay: number; openings: Opening[]; wall: number; trim: number; frame: number;
  base: { h: number; col: number }; bands: Band[];
  /** Plaster or stone slabs in place of brick. */ smooth?: boolean;
  /** Flat pillars between the bays; `cut` ones are built of blocks with grooves. */
  pier?: { every: number; w: number; cut?: boolean; col?: number; /** Height at which they begin, where not at the foot. */ from?: number };
}
/** A roof of sheet metal: its colour, how far it rises in the end, how steep it is, and the solar panels on it. */
export interface Metal { col: number; rise?: number; pitch?: number; /** Where it begins, if below the top of the highest wall. */ from?: number; solar?: boolean; /** White skylights in a row. */ lights?: boolean }
/** Everything one carved building is made of, by material. */
export class Carving {
  readonly wall = new Soup(); readonly plain = new Soup(); readonly pane = new Soup(); readonly bright = new Soup(); /** Glass with a colour of its own. */ readonly tint = new Soup(); /** Glazed tiles with a pattern. */ readonly tile = new Soup(); private windows = 0;
  /** Goes round an outline in decimetres; `pick` tells which front each wall has. */
  round(ring: number[], pick: (length: number, i: number) => Front, roof?: Metal) {
    const n = ring.length / 2; let top = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [ring[2 * i] / 10, ring[2 * i + 1] / 10], b = [ring[2 * j] / 10, ring[2 * j + 1] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const f = pick(l, i); top = Math.max(top, f.height); new Side(this, a, b, l).build(f); }
    if (roof) slopes(this.plain, ring, roof.from ?? top - 0.05, roof); else capRing(this.plain, [ring], top - 0.7, lin(0x8d8a80));
  }
  side(a: number[], b: number[]) { return new Side(this, a, b, Math.hypot(b[0] - a[0], b[1] - a[1])); }
  /** A block with fronts of its own that stands `out` of a wall and reaches `back` behind it. */
  stand(s: Side, u0: number, u1: number, out: number, back: number, f: Front) {
    const P = (u: number, d: number) => { const [x, , z] = s.at(u, 0, d); return [x, z]; }, blind = { ...f, openings: [], bay: 99 };
    this.side(P(u0, out), P(u1, out)).build(f); this.side(P(u1, out), P(u1, -back)).build(blind); this.side(P(u0, -back), P(u0, out)).build(blind); s.block(u0, f.height - 0.8, u1, f.height - 0.7, -back, out - 0.05, lin(0x8d8a80));
  }
  /** One window in three is lit in the evening. */
  glass() { return (this.windows++ * 7919) % 10 < 3 ? this.bright : this.pane; }
  meshes(): THREE.Mesh[] {
    const M = materials(); return ([['wall', M.wall], ['plain', M.plain], ['pane', M.pane], ['bright', M.bright], ['tint', M.tint], ['tile', M.tile]] as const).filter(([k]) => this[k].p.length).map(([k, m]) => { const o = new THREE.Mesh(this[k].geo(), m); o.castShadow = k === 'wall' || k === 'plain'; o.receiveShadow = true; if (k === 'bright') o.onBeforeRender = () => { m.emissiveIntensity = city.night.value * 0.8; }; return o; });
  }
}
let made: Record<'wall' | 'plain' | 'pane' | 'bright' | 'tint' | 'tile', THREE.MeshStandardMaterial> | null = null;
function materials() {
  const Std = THREE.MeshStandardMaterial, glass = { color: 0x33434d, roughness: 0.1, metalness: 0.65 };
  return (made ??= { wall: lit(new Std({ map: brickTexture(), vertexColors: true, roughness: 0.9 }), { reach: 11 }), plain: lit(new Std({ vertexColors: true, roughness: 0.75 }), { reach: 11 }), pane: new Std(glass), bright: new Std({ ...glass, emissive: 0xffc27a, emissiveIntensity: 0 }), tint: new Std({ vertexColors: true, roughness: 0.14, metalness: 0.45 }), tile: lit(new Std({ map: mosaicTexture(), vertexColors: true, roughness: 0.4 }), { reach: 11 }) });
}
const DEEP = 0.26;
/** One wall seen from outside: `u` metres along it, `y` above the ground, `d` out of it. */
export class Side {
  /** What the wall itself is made of. */
  private skin: Soup;
  private readonly nx: number; private readonly nz: number; private readonly ex: number; private readonly ez: number;
  constructor(private readonly c: Carving, private readonly a: number[], b: number[], readonly l: number) { this.skin = c.wall; this.ex = (b[0] - a[0]) / l; this.ez = (b[1] - a[1]) / l; this.nx = this.ez; this.nz = -this.ex; }
  at(u: number, y: number, d = 0) { return [this.a[0] + this.ex * u + this.nx * d, y, this.a[1] + this.ez * u + this.nz * d]; }
  private get out() { return [this.nx, 0, this.nz]; }
  /** A flat piece facing the street. */
  face(u0: number, y0: number, u1: number, y1: number, d: number, col: number[], s = this.c.plain) {
    if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return; s.quad(this.at(u0, y0, d), this.at(u0, y1, d), this.at(u1, y1, d), this.at(u1, y0, d), this.out, col);
    if (s === this.c.wall) s.uv.push(u0, y0, u0, y1, u1, y1, u0, y0, u1, y1, u1, y0);
  }
  /** Four corners in space, wound so that they are seen from the side `n` points to. */
  fan(p: number[], q: number[], r: number[], t: number[], n: number[], col: number[]) {
    const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]), k = (a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2]; if (k >= 0) this.c.plain.quad(p, q, r, t, n, col); else this.c.plain.quad(t, r, q, p, n, col);
  }
  /** A block standing out of the wall from `d0` to `d1`, seen from the front, the sides, above and below. */
  block(u0: number, y0: number, u1: number, y1: number, d0: number, d1: number, col: number[]) {
    const s = this.c.plain, P = (u: number, y: number, d: number) => this.at(u, y, d), e = [this.ex, 0, this.ez], w = e.map((v) => -v); this.face(u0, y0, u1, y1, d1, col);
    s.quad(P(u0, y0, d0), P(u0, y1, d0), P(u0, y1, d1), P(u0, y0, d1), w, col); s.quad(P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0), P(u1, y0, d0), e, col);
    s.quad(P(u0, y1, d1), P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), [0, 1, 0], col); s.quad(P(u0, y0, d0), P(u0, y0, d1), P(u1, y0, d1), P(u1, y0, d0), [0, -1, 0], col);
  }
  build(f: Front) {
    const wall = lin(f.wall), n = this.l < f.bay * 0.62 ? 0 : Math.max(1, Math.round(this.l / f.bay)), w = n ? this.l / n : this.l, trim = lin(f.trim);
    this.skin = f.smooth ? this.c.plain : this.c.wall; if (!n) this.face(0, 0, this.l, f.height, 0, wall, this.skin);
    // Bays narrower or wider than drawn squeeze or stretch what is in them.
    for (let i = 0; i < n; i++) this.bay(i * w, (i + 1) * w, f, wall, Math.min(1, w / f.bay));
    if (f.base.h) this.block(-0.12, 0, this.l + 0.12, f.base.h, 0, 0.12, lin(f.base.col));
    for (const b of f.bands) {
      const col = lin(b.col ?? f.trim); this.block(-b.out, b.y, this.l + b.out, b.y + b.h, 0, b.out, col);
      if (b.teeth) { const k = Math.floor(this.l / b.teeth), g = this.l / Math.max(1, k); for (let i = 0; i < k; i++) this.block((i + 0.5) * g - 0.14, b.y - 0.5, (i + 0.5) * g + 0.14, b.y, 0, b.out * 0.72, col); }
    }
    if (f.pier && n) for (let i = 0; i <= n; i += f.pier.every) { const u = i * w, p = f.pier, a = Math.max(0, u - p.w / 2), b = Math.min(this.l, u + p.w / 2), y1 = f.bands.at(-1)!.y, tone = p.col === undefined ? trim : lin(p.col); if (p.cut) for (let y = f.base.h; y + 0.3 < y1; y += 0.62) this.block(a, y, b, Math.min(y1, y + 0.54), 0, 0.14, tone); else this.block(a, p.from ?? f.base.h, b, y1, 0, 0.14, tone); }
  }
  /** The wall around the openings of one bay, cut into level strips. */
  private bay(u0: number, u1: number, f: Front, wall: number[], k: number) {
    const mid = (u0 + u1) / 2, open = f.openings.map((o) => ({ ...o, a: mid + (o.u ?? 0) * k - (o.w * k) / 2, b: mid + (o.u ?? 0) * k + (o.w * k) / 2 })), ys = [...new Set([0, f.height, ...open.flatMap((o) => [o.y0, o.y1])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < ys.length; i++) { let u = u0; for (const o of open.filter((o) => o.y0 <= ys[i] && o.y1 >= ys[i + 1]).sort((p, q) => p.a - q.a)) { this.face(u, ys[i], o.a, ys[i + 1], 0, wall, this.skin); u = o.b; } this.face(u, ys[i], u1, ys[i + 1], 0, wall, this.skin); }
    for (const o of open) this.opening(o, wall, lin(f.trim), lin(f.frame));
  }
  opening(o: Opening & { a: number; b: number }, wall: number[], trim: number[], frame: number[]) {
    const s = this.c.plain, { a, b, y0, y1 } = o, r = (b - a) / 2, m = (a + b) / 2, spring = o.arch ? y1 - r : y1, e = [this.ex, 0, this.ez], w = e.map((v) => -v), P = (u: number, y: number, d: number) => this.at(u, y, d), shade = wall.map((v) => v * 0.8);
    s.quad(P(a, y0, 0), P(a, spring, 0), P(a, spring, -DEEP), P(a, y0, -DEEP), e, shade); s.quad(P(b, y0, -DEEP), P(b, spring, -DEEP), P(b, spring, 0), P(b, y0, 0), w, shade);
    s.quad(P(a, y0, 0), P(a, y0, -DEEP), P(b, y0, -DEEP), P(b, y0, 0), [0, 1, 0], trim);
    const arc = (R: number) => Array.from({ length: 11 }, (_, i) => { const t = Math.PI - (i * Math.PI) / 10; return [m + Math.cos(t) * R, spring + Math.sin(t) * R]; });
    if (o.arch) {
      const p = arc(r); for (let i = 0; i < 10; i++) { const [ua, ya] = p[i], [ub, yb] = p[i + 1], W = this.skin; W.quad(P(ua, ya, 0), P(ua, y1, 0), P(ub, y1, 0), P(ub, yb, 0), this.out, wall); if (W === this.c.wall) W.uv.push(ua, ya, ua, y1, ub, y1, ua, ya, ub, y1, ub, yb); const q = (ua + ub) / 2 - m; s.quad(P(ua, ya, 0), P(ub, yb, 0), P(ub, yb, -DEEP), P(ua, ya, -DEEP), [(-this.ex * q) / r, -0.6, (-this.ez * q) / r], shade); }
    } else s.quad(P(a, y1, -DEEP), P(a, y1, 0), P(b, y1, 0), P(b, y1, -DEEP), [0, -1, 0], shade);
    // Behind the wall the pane may stay square: the arch hides its corners.
    this.face(a, y0, b, y1, -DEEP, o.door ? frame.map((v) => v * 0.8) : [1, 1, 1], o.door ? s : this.c.glass());
    const d = -DEEP + 0.05, t = 0.09, bars = o.bars ?? Math.max(1, Math.round((b - a) / 1.1) - 1); this.face(a, y0, a + t, spring, d, frame); this.face(b - t, y0, b, spring, d, frame); this.face(a, y0, b, y0 + t, d, frame); if (!o.arch) this.face(a, y1 - t, b, y1, d, frame);
    for (let i = 1; i <= bars; i++) { const u = a + ((b - a) * i) / (bars + 1), y = o.arch ? spring + Math.sqrt(Math.max(0, r * r - (u - m) ** 2)) : y1; this.face(u - t / 2, y0, u + t / 2, y, d, frame); }
    for (let y = o.arch ? spring : y0 + (y1 - y0) * 0.68; y > y0 + 1; y -= 1.9) this.face(a, y - t / 2, b, y + t / 2, d, frame);
    const g = o.trim ?? 0; if (!g) return;
    this.block(a - g, y0 - 0.16, b + g, y0, 0, 0.16, trim); this.face(a - g, y0, a, spring, 0.06, trim); this.face(b, y0, b + g, spring, 0.06, trim);
    if (o.arch) { const p = arc(r), q = arc(r + g); for (let i = 0; i < 10; i++) s.quad(P(p[i][0], p[i][1], 0.06), P(q[i][0], q[i][1], 0.06), P(q[i + 1][0], q[i + 1][1], 0.06), P(p[i + 1][0], p[i + 1][1], 0.06), this.out, trim); this.block(m - 0.13, y1, m + 0.13, y1 + g + 0.12, 0, 0.13, trim); } else this.block(a - g, y1, b + g, y1 + g, 0, 0.1, trim);
  }
  /** A round column standing before the wall. */
  column(u: number, y0: number, y1: number, r: number, d: number, col: number[]) {
    const s = this.c.plain, n = 12, P = (i: number, y: number, k: number) => { const t = (i / n) * Math.PI * 2, p = this.at(u + Math.cos(t) * r * k, y, d + Math.sin(t) * r * k); return p; };
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); s.quad(P(i + 1, y0, 1), P(i + 1, y1, 0.86), P(i, y1, 0.86), P(i, y0, 1), [this.ex * c + this.nx * q, 0, this.ez * c + this.nz * q], col); }
    for (const [y, h, k] of [[y0, 0.22, 1.25], [y1 - 0.5, 0.18, 1.1], [y1 - 0.3, 0.3, 1.45]]) this.block(u - r * k, y, u + r * k, y + h, d - r * k, d + r * k, col);
  }
  /** A row of `n` arches on columns before the wall, with a flat roof over it. */
  arcade(u0: number, u1: number, n: number, spring: number, top: number, out: number, thick: number, col: number[]) {
    const s = this.c.plain, w = (u1 - u0) / n, r = w / 2 - thick, d0 = out - 0.5;
    for (let k = 0; k < n; k++) {
      const a = u0 + k * w, m = a + w / 2, arc = Array.from({ length: 11 }, (_, i) => { const t = Math.PI - (i * Math.PI) / 10; return [m + Math.cos(t) * r, spring + Math.sin(t) * r]; });
      this.face(a, spring, m - r, top, out, col); this.face(m + r, spring, a + w, top, out, col);
      for (let i = 0; i < 10; i++) { const [ua, ya] = arc[i], [ub, yb] = arc[i + 1], q = ((ua + ub) / 2 - m) / r; s.quad(this.at(ua, ya, out), this.at(ua, top, out), this.at(ub, top, out), this.at(ub, yb, out), this.out, col); s.quad(this.at(ua, ya, out), this.at(ub, yb, out), this.at(ub, yb, d0), this.at(ua, ya, d0), [-this.ex * q, -0.6, -this.ez * q], col.map((v) => v * 0.85)); }
    }
    for (let k = 0; k <= n; k++) this.column(u0 + k * w, 0.3, spring, Math.min(0.42, thick * 0.9), out - 0.3, col);
    this.block(u0 - 0.2, top, u1 + 0.2, top + 0.45, 0, out + 0.2, col);
  }
  /** A slice of a disc over the wall, as wide as from `u0` to `u1`: a round pediment. */
  bow(u0: number, u1: number, y: number, rise: number, d0: number, d1: number, col: number[], edge: number[]) {
    const s = this.c.plain, n = 14, at = (i: number): [number, number] => { const t = (i / n) * 2 - 1; return [u0 + ((u1 - u0) * i) / n, y + rise * Math.sqrt(1 - t * t * 0.86) - rise * Math.sqrt(0.14)]; };
    for (let i = 0; i < n; i++) { const [a, ya] = at(i), [b, yb] = at(i + 1); s.quad(this.at(a, y, d1), this.at(a, ya, d1), this.at(b, yb, d1), this.at(b, y, d1), this.out, col); s.quad(this.at(a, ya + 0.22, d1 + 0.25), this.at(a, ya + 0.22, d0), this.at(b, yb + 0.22, d0), this.at(b, yb + 0.22, d1 + 0.25), [0, 1, 0], edge); s.quad(this.at(a, ya - 0.1, d1 + 0.25), this.at(a, ya + 0.22, d1 + 0.25), this.at(b, yb + 0.22, d1 + 0.25), this.at(b, yb - 0.1, d1 + 0.25), this.out, edge); }
  }
}

type Spot = [number, number];
const PANEL = 0x26344c, GLOSS = 0xe6edf0;
/**
 * A pitched roof over any outline (decimetres). The outline shrinks inwards at an even pace: an edge that runs out makes
 * a hip, a corner that meets the far wall makes a valley and leaves two smaller outlines. Above `rise` the roof is flat.
 */
export function slopes(s: Soup, ring: number[], y: number, { col, rise = 4.5, pitch = 0.36, solar, lights }: Metal) {
  const tone = lin(col), flat = tone.map((v) => v * 0.92), whole: Spot[] = []; for (let i = 0; i < ring.length; i += 2) whole.push([ring[i] / 10, ring[i + 1] / 10]);
  const far = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1]), area = (p: Spot[]) => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2, turn = Math.sign(area(whole)) || 1;
  /** Drops corners that no longer turn, and spikes. */
  const tidy = (p: Spot[]) => { for (let again = true; again && p.length > 2;) { again = false; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], l = far(a, b), m = far(b, c); if (l < 0.02 || m < 0.02 || Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.004 * l * m) { p.splice(i, 1); again = true; break; } } } return p; };
  const step = (p: Spot[], h: number, depth: number) => {
    p = tidy(p); const n = p.length; if (n < 3 || area(p) * turn < 0.05) return; const left = (rise - h) / pitch;
    const cap = () => capRing(s, [p.flat()], y + h, flat, 1); if (left < 0.02 || depth > 80) return cap();
    const dir = p.map((a, i): Spot => { const b = p[(i + 1) % n], l = far(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), into = dir.map(([x, z]): Spot => [-z * turn, x * turn]);
    const go = p.map((_, i): Spot => { const a = into[(i + n - 1) % n], b = into[i], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }); if (go.some(([x, z]) => Math.hypot(x, z) > 60)) return cap();
    const at = (i: number, t: number): Spot => [p[i][0] + go[i][0] * t, p[i][1] + go[i][1] * t]; let t = left, split: [number, number] | null = null;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, k = (go[i][0] - go[j][0]) * dir[i][0] + (go[i][1] - go[j][1]) * dir[i][1]; if (k > 1e-6) { const q = far(p[i], p[j]) / k; if (q < t) { t = q; split = null; } }
      const b = dir[(i + n - 1) % n], c = dir[i]; if ((b[0] * c[1] - b[1] * c[0]) * turn > -1e-6) continue;
      for (let e = 0; e < n; e++) { if (e === i || (e + 1) % n === i) continue; const d = (p[i][0] - p[e][0]) * into[e][0] + (p[i][1] - p[e][1]) * into[e][1], w = 1 - go[i][0] * into[e][0] - go[i][1] * into[e][1]; if (d <= 0 || w <= 1e-6) continue; const q = d / w; if (q >= t - 1e-9) continue; const o = at(i, q), a = at(e, q), z = at((e + 1) % n, q), u = (o[0] - a[0]) * dir[e][0] + (o[1] - a[1]) * dir[e][1]; if (u > 1e-6 && u < (z[0] - a[0]) * dir[e][0] + (z[1] - a[1]) * dir[e][1] - 1e-6) { t = q; split = [i, e]; } }
    }
    const k = Math.hypot(1, pitch), next = p.map((_, i) => at(i, t));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [a, b, c, d] = [p[i], next[i], next[j], p[j]], up = [(-into[i][0] * pitch) / k, 1 / k, (-into[i][1] * pitch) / k], l = far(a, d), P = (v: Spot, q: number) => [v[0], y + h + q, v[1]], Y = t * pitch;
      if (turn > 0) s.quad(P(a, 0), P(b, Y), P(c, Y), P(d, 0), up, tone); else s.quad(P(d, 0), P(c, Y), P(b, Y), P(a, 0), up, tone);
      if (h > 0.01 || l < 14 || t < 3.4 || !(solar || lights)) continue;
      // Tables of panels lie on the sunny side; on the other, skylights.
      const sun = into[i][1] < 0.35, shine = lin(sun ? PANEL : GLOSS), w = sun ? 4.4 : 2.2, gap = sun ? 0.5 : 3.6; if (sun ? !solar : !lights) continue;
      const on = (u: number, v: number) => [a[0] + dir[i][0] * u + into[i][0] * v, y + v * pitch + (sun ? 0.14 : 0.3), a[1] + dir[i][1] * u + into[i][1] * v], v0 = t * 0.22, v1 = Math.min(t * 0.86, v0 + 5);
      for (let u = v1 + 0.6; u + w < l - v1 - 0.6; u += w + gap) { const [A, B, C, D] = [on(u, v0), on(u, v1), on(u + w, v1), on(u + w, v0)]; if (turn > 0) s.quad(A, B, C, D, up, shine); else s.quad(D, C, B, A, up, shine); }
    }
    if (!split) return step(next, h + t * pitch, depth + 1); const [i, e] = split, one: Spot[] = [], two: Spot[] = [];
    for (let q = i; ; q = (q + 1) % n) { one.push(next[q]); if (q === e) break; } for (let q = (e + 1) % n; ; q = (q + 1) % n) { two.push(next[q]); if (q === i) break; } step(one, h + t * pitch, depth + 1); step(two, h + t * pitch, depth + 1);
  };
  step(whole, 0, 0);
}
