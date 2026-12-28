import * as THREE from 'three';
import { Soup } from './city';
import { along, SERVICE, type CityMap, type Square } from './data';
import { BANK, heightOn, JOIN, RIM } from './decks';

/** Flyovers and underpasses: the roadway at its height, parapets, girders and pillars, the banks of the ramps, and the walls of the cuttings. decks.ts holds the same shapes for the rules. */
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WALL = lin(0xb9b7b1), LIGHT = lin(0xd2d0ca), UNDER = lin(0x7c7b78), PILLAR = lin(0xa9a7a1), RAIL = lin(0x4b5a63), MARK = lin(0xe9e7e0), YELLOW = lin(0xe6a81e), CUT = lin(0xa5a39c), BLUE = lin(0x3d5f8f), ORANGE = lin(0xd98a2b);
const STEP = 5, GIRDER = 1.3, SLAB = 0.5, WIDE = 0.35;
/** A sheet with every piece wound so that it is seen from the side its normal points to. */
const sheet = () => {
  const s = new Soup(), quad = s.quad.bind(s);
  s.quad = (p, q, r, t, n, col) => { const a = r.map((v, i) => v - p[i]), b = t.map((v, i) => v - q[i]), k = (a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2]; if (k >= 0) quad(p, q, r, t, n, col); else quad(t, r, q, p, n, col); };
  return s;
};
/** The roadways go under `road`, everything else under `solid`, the paint under `marks`. */
export function viaducts(map: CityMap, q: Square, mats: { road: THREE.Material; solid: THREE.Material; marks: THREE.Material }): THREE.Mesh[] {
  const road = sheet(), s = sheet(), paint = sheet(), mine = (x: number, z: number) => x >= q.x && z >= q.z && x < q.x + q.size && z < q.z + q.size;
  for (const edge of map.edgesIn(q.x, q.z, q.x + q.size, q.z + q.size)) {
    if (!edge.h) continue; const arc = map.arcsOf[edge.id][0], n = Math.max(1, Math.ceil(edge.len / STEP)), rim = edge.width / 2 + RIM, L = edge.len;
    const row = Array.from({ length: n + 1 }, (_, i) => { const t = (L * i) / n, p = along(arc, t); return { t, x: p.x, z: p.z, nx: -Math.sin(p.h), nz: Math.cos(p.h), y: heightOn(edge, t) }; });
    for (let i = 1; i < n; i++) { const a = row[i - 1], b = row[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; row[i].nx = -(b.z - a.z) / l; row[i].nz = (b.x - a.x) / l; }
    type Row = (typeof row)[number]; const P = (r: Row, v: number, y: number) => [r.x + r.nx * v, y, r.z + r.nz * v];
    for (let i = 0; i < n; i++) {
      const a = row[i], b = row[i + 1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, my = (a.y + b.y) / 2; if (!mine(mx, mz) || Math.max(Math.abs(a.y), Math.abs(b.y)) < 0.02) continue;
      const lift = 0.012; road.quad(P(a, -rim, a.y + lift), P(a, rim, a.y + lift), P(b, rim, b.y + lift), P(b, -rim, b.y + lift), [0, 1, 0]);
      const m = { ...a, x: mx, z: mz };
      for (const k of [-1, 1]) {
        const N = [a.nx * k, 0, a.nz * k], I = [-N[0], 0, -N[2]], v = rim * k, o = (rim + WIDE) * k, out = P(m, (rim + 0.7) * k, 0), free = !map.decks.open(edge, out[0], out[2], my);
        if (!free && Math.abs(my) > 0.3) road.quad(P(a, v, a.y + lift / 2), P(a, v + JOIN * k, a.y + lift / 2), P(b, v + JOIN * k, b.y + lift / 2), P(b, v, b.y + lift / 2), [0, 1, 0]);
        if (my > 0) {
          const foot = my < BANK ? 0 : -GIRDER, F = (r: Row) => (foot ? r.y - GIRDER : -0.1);
          if (free) { s.quad(P(a, o, F(a)), P(a, o, a.y + 0.1), P(b, o, b.y + 0.1), P(b, o, F(b)), N, foot ? LIGHT : WALL);
            if (my > 0.45) { s.quad(P(a, v, a.y), P(a, v, a.y + 0.75), P(b, v, b.y + 0.75), P(b, v, b.y), I, LIGHT); s.quad(P(a, o, a.y + 0.1), P(a, o, a.y + 0.75), P(b, o, b.y + 0.75), P(b, o, b.y + 0.1), N, LIGHT); s.quad(P(a, v, a.y + 0.75), P(a, o, a.y + 0.75), P(b, o, b.y + 0.75), P(b, v, b.y + 0.75), [0, 1, 0], LIGHT);
              const c = (rim + WIDE / 2) * k; for (const h of [0.98, 1.2]) s.quad(P(a, c, a.y + h - 0.035), P(a, c, a.y + h + 0.035), P(b, c, b.y + h + 0.035), P(b, c, b.y + h - 0.035), N, RAIL); const d = 0.05 / Math.hypot(b.x - a.x, b.z - a.z); const e = { ...a, x: a.x + (b.x - a.x) * d, z: a.z + (b.z - a.z) * d }; s.quad(P(a, c, a.y + 0.75), P(a, c, a.y + 1.22), P(e, c, a.y + 1.22), P(e, c, a.y + 0.75), N, RAIL); }
            else s.quad(P(a, v, a.y + lift), P(a, o, a.y + 0.1), P(b, o, b.y + 0.1), P(b, v, b.y + lift), [0, 1, 0], WALL); }
          else if (foot) s.quad(P(a, v, a.y - SLAB), P(a, v, a.y), P(b, v, b.y), P(b, v, b.y - SLAB), N, UNDER);
        } else if (free) {
          const over = map.decks.over(edge, (a.t + b.t) / 2); if (!over) { s.quad(P(a, v, a.y), P(a, v, 0.05), P(b, v, 0.05), P(b, v, b.y), I, CUT); s.quad(P(a, v, 0.05), P(a, o, 0.05), P(b, o, 0.05), P(b, v, 0.05), [0, 1, 0], WALL); if (my < -0.45) { s.quad(P(a, v, 0), P(a, v, 0.8), P(b, v, 0.8), P(b, v, 0), I, LIGHT); s.quad(P(a, o, 0), P(a, o, 0.8), P(b, o, 0.8), P(b, o, 0), N, LIGHT); s.quad(P(a, v, 0.8), P(a, o, 0.8), P(b, o, 0.8), P(b, v, 0.8), [0, 1, 0], LIGHT); } }
          else s.quad(P(a, v, a.y), P(a, v, 0), P(b, v, 0), P(b, v, b.y), I, CUT);
        }
      }
      if (my >= BANK) s.quad(P(a, -rim - WIDE, a.y - GIRDER), P(a, rim + WIDE, a.y - GIRDER), P(b, rim + WIDE, b.y - GIRDER), P(b, -rim - WIDE, b.y - GIRDER), [0, -1, 0], UNDER);
      else if (my < -0.45 && map.decks.over(edge, (a.t + b.t) / 2)) { for (const y of [-0.55]) s.quad(P(a, -rim, y), P(a, rim, y), P(b, rim, y), P(b, -rim, y), [0, -1, 0], UNDER); }
      // the edge of the ground over the mouth of a tunnel
      if (my < -0.45) for (const [t0, r] of [[(a.t + b.t) / 2, a], [(a.t + b.t) / 2, b]] as [number, Row][]) if (map.decks.over(edge, t0) && !map.decks.over(edge, r === a ? a.t - L / n / 2 : b.t + L / n / 2) && r.y < -0.6) { const k = r === a ? -1 : 1, l = Math.hypot(b.x - a.x, b.z - a.z) || 1; s.quad(P(r, -rim, -0.55), P(r, -rim, 0.5), P(r, rim, 0.5), P(r, rim, -0.55), [((b.x - a.x) / l) * k, 0, ((b.z - a.z) / l) * k], LIGHT); }
      // where the bridge comes down to its bank there is a wall across
      if ((a.y < BANK) !== (b.y < BANK) && my > 0) { const r = a.y < b.y ? a : b, w = r === a ? b : a; s.quad(P(w, -rim, -0.1), P(w, -rim, w.y), P(w, rim, w.y), P(w, rim, -0.1), [Math.sign(1), 0, 0], WALL); }
    }
    // A wall across the end of a roadway that breaks off.
    const cut = map.decks.near(row[0].x, row[0].z).concat(map.decks.near(row[n].x, row[n].z)).find((d) => d.edge === edge)?.cut;
    if (cut) for (const i of [0, 1]) { const r = row[i ? n : 0], k = i ? 1 : -1, N = [r.nz * k, 0, -r.nx * k], T = 0.3 * k; if (!cut[i] || !mine(r.x, r.z)) continue; const y0 = r.y > 0 ? (r.y < BANK ? -0.1 : r.y - GIRDER) : r.y, y1 = r.y > 0 ? r.y + 0.75 : map.decks.over(edge, r.t) ? 0 : 0.8, Q = (v: number, y: number, o: number) => [r.x + r.nx * v + r.nz * o, y, r.z + r.nz * v - r.nx * o];
      s.quad(Q(-rim, y0, 0), Q(-rim, y1, 0), Q(rim, y1, 0), Q(rim, y0, 0), [-N[0], 0, -N[2]], LIGHT); s.quad(Q(-rim, y0, T), Q(-rim, y1, T), Q(rim, y1, T), Q(rim, y0, T), N, LIGHT); s.quad(Q(-rim, y1, 0), Q(-rim, y1, T), Q(rim, y1, T), Q(rim, y1, 0), [0, 1, 0], LIGHT); }
    // Pillars, never in the middle of a street below.
    if (edge.cls !== SERVICE || edge.width > 3) for (let t = 13; t < L - 6; t += 26) {
      for (const d of [0, 5, -5, 9, -9]) { const y = heightOn(edge, t + d); if (y < BANK + 0.3) continue; const p = along(arc, t + d), c = Math.cos(p.h), k = Math.sin(p.h); if (!mine(p.x, p.z)) break;
        const legs = edge.width > 9 ? [-edge.width / 4, edge.width / 4] : [0], spot = legs.map((v) => [p.x - k * v, p.z + c * v]); if (spot.some(([x, z]) => !!map.nearest(x, z, 14, (e) => e !== edge && !e.h && e.cls !== SERVICE) && ((o) => o.d < o.edge.width / 2 + 1.1)(map.nearest(x, z, 14, (e) => e !== edge && !e.h && e.cls !== SERVICE)!)) || map.decks.near(p.x, p.z).some((o) => o.edge !== edge && o.bottom < -1 && ((o2) => !!o2 && o2.d < o.edge.width / 2 + 1.1)(map.nearest(p.x, p.z, 14, (e) => e === o.edge)))) continue;
        for (const [x, z] of spot) for (let i = 0; i < 10; i++) { const u = (i / 10) * 2 * Math.PI, w = ((i + 1) / 10) * 2 * Math.PI, R = 0.72, top = y - GIRDER - 0.9; for (const [y0, y1, r, col] of [[-0.1, Math.min(top, 1.05), R, BLUE], [1.05, Math.min(top, 1.25), R, ORANGE], [1.25, top - 0.7, R, PILLAR], [Math.max(1.25, top - 0.7), top, R + 0.18, PILLAR]] as [number, number, number, number[]][]) if (y1 > y0) s.quad([x + Math.cos(u) * R, y0, z + Math.sin(u) * R], [x + Math.cos(u) * r, y1, z + Math.sin(u) * r], [x + Math.cos(w) * r, y1, z + Math.sin(w) * r], [x + Math.cos(w) * R, y0, z + Math.sin(w) * R], [Math.cos((u + w) / 2), 0, Math.sin((u + w) / 2)], col); }
        const W = rim - 0.5, B = (e: number, v: number, h: number) => [p.x + c * e - k * v, h, p.z + k * e + c * v], y1 = y - GIRDER, y0 = y1 - 0.95; for (const e of [-0.8, 0.8]) s.quad(B(e, -W, y0), B(e, -W, y1), B(e, W, y1), B(e, W, y0), [c * Math.sign(e), 0, k * Math.sign(e)], WALL); for (const v of [-W, W]) s.quad(B(-0.8, v, y0), B(-0.8, v, y1), B(0.8, v, y1), B(0.8, v, y0), [-k * Math.sign(v), 0, c * Math.sign(v)], WALL); s.quad(B(-0.8, -W, y0), B(0.8, -W, y0), B(0.8, W, y0), B(-0.8, W, y0), [0, -1, 0], UNDER); break; }
    }
    // Lanes.
    const lanes = edge.oneway ? edge.lanes : Math.max(2, edge.lanes), w = Math.min(3.6, edge.width / lanes);
    const line = (off: number, t0: number, t1: number, col: number[]) => { const a = along(arc, t0, off), b = along(arc, t1, off), ya = heightOn(edge, t0) + 0.03, yb = heightOn(edge, t1) + 0.03, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; if (Math.max(ya, yb) < 0.05 && Math.min(ya, yb) > -0.02 || !mine(x, z)) return; const k = 0.065; paint.quad([a.x + Math.sin(a.h) * k, ya, a.z - Math.cos(a.h) * k], [a.x - Math.sin(a.h) * k, ya, a.z + Math.cos(a.h) * k], [b.x - Math.sin(b.h) * k, yb, b.z + Math.cos(b.h) * k], [b.x + Math.sin(b.h) * k, yb, b.z - Math.cos(b.h) * k], [0, 1, 0], col); };
    for (let i = 1; i < lanes; i++) { const off = (i - lanes / 2) * w, solid = !edge.oneway && i === lanes / 2; for (let t = solid ? 0 : 1.5; t < L - 1; t += solid ? 4 : 8) line(off, t, Math.min(L, t + (solid ? 4 : 3)), MARK); }
    if (!edge.link) for (const off of [edge.width / 2 - 0.35, 0.35 - edge.width / 2]) for (let t = 0; t < L - 0.5; t += 5) { const t1 = Math.min(L, t + 5), p = along(arc, (t + t1) / 2, off + Math.sign(off) * 1.2); if (!map.decks.open(edge, p.x, p.z, heightOn(edge, (t + t1) / 2))) line(off, t, t1, YELLOW); }
  }
  const out: THREE.Mesh[] = [], add = (g: Soup, mat: THREE.Material, shade: boolean) => { if (!g.p.length) return; const geo = g.geo(q.x, q.z); if (g === road) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.p.length / 3) * 2), 2)); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = shade; out.push(m); };
  add(road, mats.road, true); add(s, mats.solid, true); add(paint, mats.marks, false); return out;
}
