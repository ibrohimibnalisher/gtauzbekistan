// node tools/bake-tracks.mjs [dir]: works out the race tracks over the baked city and writes src/race/tracks.json.
// A track is the shortest loop of wide streets through three spots. Run it after the streets have changed, or to add a track.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { createServer } from 'vite';
/** Three spots to go through in this order, each on the carriageway that leads the right way. */
const LOOPS = [
  { id: 'square', via: [[0, 120], [120, 0], [0, -120]] },
  { id: 'rustaveli', via: [[-1536, 2706], [-1781, 2485], [-827, 2761]] },
  { id: 'centre', via: [[-495, -819], [-877, -252], [201, -106]] },
];
/** Metres between two points of a track, the widest it is on either side, and how much room walls and posts need. */
const STEP = 5, WIDEST = 7.5, CLEAR = 1.1;
const dir = process.argv[2] ?? 'public/map', loud = process.argv[3] === 'v', vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => vite.ssrLoadModule(p);
const { CityMap, along } = await load('/src/world/data.ts'), { fetchMapWith, loadStreets, squareFrom } = await load('/src/world/squares.ts'), { wrap } = await load('/src/world/route.ts');
const text = (name) => readFileSync(`${dir}/${name}.js`, 'utf8'), files = new Map();
fetchMapWith(async (name) => { (0, eval)(text(name)); }); const map = new CityMap(await loadStreets()), T = map.city.tile;
const need = (x, z) => {
  const i = Math.floor(x / T), j = Math.floor(z / T); if (map.squares.has((i + 512) * 1024 + j + 512) || !map.exists(i, j)) return;
  const pack = `p${Math.floor(i / 4)}_${Math.floor(j / 4)}`; if (!files.has(pack)) { const all = new Map(); new Function('mapFile', text(pack))((n, b) => all.set(n, b)); files.set(pack, all); }
  map.attach(i, j, squareFrom(JSON.parse(inflateRawSync(Buffer.from(files.get(pack).get(`${i}_${j}`), 'base64')))));
};
const ROAD = 1, free = (x, z) => { need(x, z); return map.surface(x, z) === ROAD && !map.contacts(x, z, CLEAR).length; };

const wide = (a) => a.edge.cls <= 3 && a.edge.width >= 7, first = (a) => along(a, Math.min(3, a.edge.len / 2)).h, last = (a) => along(a, a.edge.len - Math.min(3, a.edge.len / 2)).h;
const next = (a) => a.out.filter((b) => wide(b) && Math.abs(wrap(first(b) - last(a))) < 1.9);
function way(from, to) {
  const cost = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
  while (open.size) {
    let a, best = Infinity; for (const o of open) if (cost.get(o) < best) { best = cost.get(o); a = o; }
    open.delete(a); for (const b of next(a)) { const c = best + b.edge.len * (b.edge.cls === 3 ? 1.3 : 1); if (b === to) { const w = [a]; while (prev.has(w[0])) w.unshift(prev.get(w[0])); return w; } if (c < (cost.get(b) ?? Infinity)) { cost.set(b, c); prev.set(b, a); open.add(b); } }
  }
  throw new Error('no way');
}
/** The loop is the shortest of those that take either direction of each street. */
function loop(via) {
  const ways = via.map(([x, z]) => map.arcsOf[map.nearest(x, z, 150, (e) => map.arcsOf[e.id].some(wide)).edge.id].filter(wide)); let best = null;
  for (const a of ways[0]) for (const b of ways[1]) for (const c of ways[2]) try { const w = [...way(a, b), ...way(b, c), ...way(c, a)], len = w.reduce((n, q) => n + q.edge.len, 0); if (new Set(w.map((q) => q.edge.id)).size === w.length && (!best || len < best.len)) best = { w, len }; } catch { /* the other direction */ }
  return best.w;
}
function resample(pts) {
  const cum = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const len = cum[pts.length], n = Math.round(len / STEP), out = []; let i = 0; for (let k = 0; k < n; k++) { const s = (k * len) / n; while (cum[i + 1] <= s) i++; const a = pts[i], b = pts[(i + 1) % pts.length], t = (s - cum[i]) / (cum[i + 1] - cum[i] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out;
}
const tracks = LOOPS.map(({ id, via }) => {
  const arcs = loop(via), raw = []; for (const a of arcs) for (let s = 0; s < a.edge.len; s += 3) { const p = along(a, s); raw.push([p.x, p.z]); }
  let P = resample(raw); const at = (i) => P[(i + P.length) % P.length];
  // Rounds the corners as far as the road goes.
  for (let round = 0; round < 40; round++) { P = P.map((p, i) => { const a = at(i - 1), b = at(i + 1), q = [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4]; return free(...q) || !free(...p) ? q : p; }); if (round % 10 === 9) P = resample(P); }
  // Where the streets on the map meet at an angle, the line may miss the asphalt: move it to the nearest free spot beside it.
  const head = (i) => Math.atan2(at(i + 1)[1] - at(i - 1)[1], at(i + 1)[0] - at(i - 1)[0]);
  for (let round = 0; round < 3; round++) { P = P.map((p, i) => { if (free(...p) && free(p[0] + 1.5, p[1]) && free(p[0] - 1.5, p[1]) && free(p[0], p[1] + 1.5) && free(p[0], p[1] - 1.5)) return p; const h = head(i); let best = null; for (let d = -9; d <= 9; d += 0.5) { const q = [p[0] - Math.sin(h) * d, p[1] + Math.cos(h) * d]; if (!free(...q)) continue; let around = 0; for (const e of [1, 2, 3, 4]) around += +free(q[0] - Math.sin(h) * e, q[1] + Math.cos(h) * e) + +free(q[0] + Math.sin(h) * e, q[1] - Math.cos(h) * e); const score = around * 2 - Math.abs(d); if (!best || score > best.score) best = { q, score }; } return best ? best.q : p; }); for (let k = 0; k < 6; k++) P = P.map((p, i) => { const a = at(i - 1), b = at(i + 1), q = [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4]; return free(...q) ? q : p; }); }
  const room = (i, side) => { const h = head(i), p = at(i); let d = 0; while (d < WIDEST && free(p[0] - Math.sin(h) * side * (d + 0.5), p[1] + Math.cos(h) * side * (d + 0.5))) d += 0.5; return d; };
  let left = P.map((_, i) => room(i, -1)), right = P.map((_, i) => room(i, 1));
  // The mouths of side streets are not part of the track, and nothing on it narrows at once.
  const calm = (a) => a.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map((k) => a[(i + k + a.length) % a.length]))); left = calm(left); right = calm(right);
  // The grid needs a long straight and room for two rows.
  const bend = (i, back, on) => { let t = 0; for (let k = -back; k < on; k++) t += Math.abs(wrap(head(i + k + 1) - head(i + k))); return t; };
  let start = 0, best = Infinity; for (let i = 0; i < P.length; i++) { let narrow = 0; for (let k = -24; k < 12; k++) { const q = (i + k + P.length) % P.length; narrow += Math.max(0, 6 - left[q]) + Math.max(0, 6 - right[q]); } const bad = bend(i, 24, 24) * 20 + narrow; if (bad < best) { best = bad; start = i; } }
  const turned = (a) => [...a.slice(start), ...a.slice(0, start)], dm = (v) => Math.round(v * 10); const line = turned(P), l = turned(left), r = turned(right), len = P.reduce((n, p, i) => n + Math.hypot(p[0] - at(i + 1)[0], p[1] - at(i + 1)[1]), 0);
  const names = []; for (const a of arcs) { const n = a.edge.name >= 0 && map.raw.names[a.edge.name][0]; if (n && !names.includes(n)) names.push(n); }
  console.log(id, Math.round(len), 'm, narrowest', Math.min(...left.map((v, i) => v + right[i])), 'm, off the road', P.filter((p) => !free(...p)).length, 'of', P.length, '\n ', names.join(', '));
  if (loud) line.forEach((p, i) => { if (l[i] + r[i] < 7) console.log('   ', p.map(Math.round).join(), l[i], r[i], map.surface(...p), JSON.stringify(map.contacts(...p, CLEAR).map((c) => [Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10]))); });
  return { id, points: line.flatMap((p, i) => [dm(p[0]), dm(p[1]), dm(l[i]), dm(r[i])]) };
});
writeFileSync('src/race/tracks.json', `[\n${tracks.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`); await vite.close();
