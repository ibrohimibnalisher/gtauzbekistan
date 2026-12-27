import * as THREE from 'three';
import { capRing, lin, Soup } from './city';
import { city, lit } from './light';
import { brickTexture } from './textures';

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
/** Everything one carved building is made of, by material. */
export class Carving {
  readonly wall = new Soup(); readonly plain = new Soup(); readonly pane = new Soup(); readonly bright = new Soup(); private windows = 0;
  /** Goes round an outline in decimetres; `pick` tells which front each wall has. */
  round(ring: number[], pick: (length: number, i: number) => Front) {
    const n = ring.length / 2; let top = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [ring[2 * i] / 10, ring[2 * i + 1] / 10], b = [ring[2 * j] / 10, ring[2 * j + 1] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const f = pick(l, i); top = Math.max(top, f.height); new Side(this, a, b, l).build(f); }
    capRing(this.plain, [ring], top - 0.7, lin(0x8d8a80));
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
    const M = materials(); return ([['wall', M.wall], ['plain', M.plain], ['pane', M.pane], ['bright', M.bright]] as const).filter(([k]) => this[k].p.length).map(([k, m]) => { const o = new THREE.Mesh(this[k].geo(), m); o.castShadow = k === 'wall' || k === 'plain'; o.receiveShadow = true; if (k === 'bright') o.onBeforeRender = () => { m.emissiveIntensity = city.night.value * 0.8; }; return o; });
  }
}
let made: Record<'wall' | 'plain' | 'pane' | 'bright', THREE.MeshStandardMaterial> | null = null;
function materials() {
  const Std = THREE.MeshStandardMaterial, glass = { color: 0x33434d, roughness: 0.1, metalness: 0.65 };
  return (made ??= { wall: lit(new Std({ map: brickTexture(), vertexColors: true, roughness: 0.9 }), { reach: 11 }), plain: lit(new Std({ vertexColors: true, roughness: 0.75 }), { reach: 11 }), pane: new Std(glass), bright: new Std({ ...glass, emissive: 0xffc27a, emissiveIntensity: 0 }) });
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
