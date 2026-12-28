import { along, SERVICE, type Arc, type CityMap } from './data';

/** Shortest drivable way: A* over arcs, respecting one-way streets and disliking back yards. */
export interface Route { pts: Float32Array; cum: Float32Array; len: number; arcs: Arc[]; tx: number; tz: number }
export function findRoute(map: CityMap, x: number, z: number, yaw: number, tx: number, tz: number, y?: number): Route | null {
  const near = map.nearest(x, z, 40, main, y) ?? map.nearest(x, z, 150), way = search(map, near, yaw, tx, tz); if (way || near?.edge.cls !== SERVICE) return way;
  // Some yards are not joined to the streets on the map: start from the street beside them.
  return search(map, map.nearest(x, z, 200, main), yaw, tx, tz);
}
const main = (e: { cls: number }) => e.cls !== SERVICE;
function search(map: CityMap, s: ReturnType<CityMap['nearest']>, yaw: number, tx: number, tz: number): Route | null {
  const t = map.nearest(tx, tz, 160, main) ?? map.nearest(tx, tz, 300);
  if (!s || !t) return null;
  const pos = (a: Arc, q: number) => (a.dir ? a.edge.len - q : q);
  const cost = (a: Arc, l: number) => l * (a.edge.cls === SERVICE ? 3 : a.edge.cls >= 5 ? 1.35 : 1) * (60 / Math.max(20, a.edge.speed)) ** 0.5;
  const g = new Map<number, number>(), prev = new Map<number, Arc>(), done = new Set<number>(), heap: [number, Arc][] = [];
  const push = (f: number, a: Arc) => { heap.push([f, a]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
  const h = (a: Arc) => Math.hypot(map.nodes[2 * a.to] - t.x, map.nodes[2 * a.to + 1] - t.z);
  const goals = new Map(map.arcsOf[t.edge.id].map((a) => [a.id, pos(a, t.s)]));
  for (const a of map.arcsOf[s.edge.id]) {
    const p = pos(a, s.s), turn = Math.cos(along(a, p).h - yaw) < -0.2 ? 60 : 0, q = goals.get(a.id);
    if (q !== undefined && q >= p) { const r = build([a], p, q); if (!turn) return r; }
    g.set(a.id, cost(a, a.edge.len - p) + turn); push(g.get(a.id)! + h(a), a);
  }
  while (heap.length) {
    const [, a] = pop(); if (done.has(a.id)) continue; done.add(a.id);
    if (goals.has(a.id) && prev.has(a.id)) { const list = [a]; let c = a; while (prev.has(c.id)) { c = prev.get(c.id)!; list.unshift(c); } return build(list, pos(list[0], s.s), goals.get(a.id)!); }
    for (const o of a.out.length ? a.out : a.twin ? [a.twin] : []) { const c = g.get(a.id)! + cost(o, o.edge.len); if (c < (g.get(o.id) ?? Infinity) && !done.has(o.id)) { g.set(o.id, c); prev.set(o.id, a); push(c + h(o), o); } }
  }
  // The goal lies behind on this very one-way street: round the block and back into it.
  let round: Route | null = null;
  for (const a of map.arcsOf[s.edge.id]) if (goals.has(a.id)) for (const o of a.out) {
    if (o.edge === t.edge) continue; const r = search(map, { ...s, edge: o.edge, s: o.dir ? o.edge.len : 0 }, along(o, 0).h, tx, tz);
    if (r) { const whole = build([a, ...r.arcs], pos(a, s.s), goals.get(r.arcs[r.arcs.length - 1].id)!); if (!round || whole.len < round.len) round = whole; }
  }
  return round;
  function build(arcs: Arc[], s0: number, s1: number): Route {
    const P: number[] = [];
    arcs.forEach((a, i) => {
      const from = i ? 0 : s0, to = i === arcs.length - 1 ? s1 : a.edge.len, n = Math.max(1, Math.ceil((to - from) / 6));
      for (let k = i ? 1 : 0; k <= n; k++) { const off = a.edge.oneway ? 0 : a.edge.width * 0.22, q = along(a, from + ((to - from) * k) / n, off); P.push(q.x, q.z); }
    });
    const pts = Float32Array.from(P), cum = new Float32Array(P.length / 2); for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
    return { pts, cum, len: cum[cum.length - 1], arcs, tx, tz };
  }
}
/** Where along the route a point is, how far off it, and the next real turn. */
export function progress(r: Route, x: number, z: number): { s: number; d: number; turn: { dist: number; angle: number } | null } {
  let best = Infinity, s = 0, at = 0;
  for (let i = 0; i < r.cum.length - 1; i++) { const ax = r.pts[2 * i], az = r.pts[2 * i + 1], ex = r.pts[2 * i + 2] - ax, ez = r.pts[2 * i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - ax - ex * t, z - az - ez * t); if (d < best) { best = d; at = i; s = r.cum[i] + t * (r.cum[i + 1] - r.cum[i]); } }
  const head = (q: number) => { let i = 0; while (i < r.cum.length - 2 && r.cum[i + 1] < q) i++; return Math.atan2(r.pts[2 * i + 3] - r.pts[2 * i + 1], r.pts[2 * i + 2] - r.pts[2 * i]); };
  for (let q = s + 8; q < r.len - 12; q += 6) {
    const a = wrap(head(q + 20) - head(Math.max(0, q - 14)));
    if (Math.abs(a) > 0.62) { let bq = q, ba = Math.abs(wrap(head(q + 4) - head(q - 4))); for (let k = q - 10; k < q + 20; k += 3) { const v = Math.abs(wrap(head(k + 4) - head(k - 4))); if (v > ba) { ba = v; bq = k; } } return { s, d: best, turn: { dist: Math.max(0, bq - s), angle: a } }; }
    if (q - s > 700) break;
  }
  void at; return { s, d: best, turn: null };
}
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
