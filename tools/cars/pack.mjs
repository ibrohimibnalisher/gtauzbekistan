// Packs the car bodies that tools/cars/sort.py sorted into parts into public/cars.json, each in a fine and a light version.
// node tools/cars/pack.mjs <folder>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
await S.ready; const from = process.argv[2];
/** How many triangles a part may keep: of the car being driven, and of one in the traffic. The rest are not limited. */
const MOST = { fine: { paint: 26000, trim: 15000, cabin: 15000, chrome: 12000, tail: 1500, brake: 2500, gap: 3000, rim: 4000, tyre: 1800, lampBowl: 2500 }, light: { paint: 5200, trim: 2600, cabin: 700, chrome: 1500, glass: 420, lens: 160, tail: 260, brake: 260, head: 260, lampBowl: 300, gap: 700, silver: 200, amberL: 40, amberR: 40, reverse: 80, rim: 420, tyre: 200, dark: 60 } };
const chunks = []; let size = 0;
const add = (a) => { const at = size, b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return at; };
/** Joins equal corners, thins the mesh out and stores it as 16-bit positions and 8-bit normals. */
function pack(soup, most) {
  const n = soup.length / 8, seen = new Map(), P = [], N = [], index = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((k) => soup[i * 8 + k]), q = [3, 4, 5].map((k) => soup[i * 8 + k]), key = [...p.map((v) => Math.round(v * 5000)), ...q.map((v) => Math.round(v * 12))].join(); let v = seen.get(key); if (v === undefined) { v = P.length / 3; seen.set(key, v); P.push(...p); N.push(...q); } index[i] = v; }
  let keep = index.filter((_, i) => { const t = i - (i % 3); return index[t] !== index[t + 1] && index[t + 1] !== index[t + 2] && index[t] !== index[t + 2]; });
  const pos = new Float32Array(P), nor = new Float32Array(N), before = keep.length / 3; let error = 0;
  if (before > most) { [keep, error] = S.simplifyWithAttributes(keep, pos, 3, nor, 3, [0.35, 0.35, 0.35], null, most * 3, 0.05, ['Prune']); if (keep.length > most * 4) { const [rough, e] = S.simplifySloppy(keep, pos, 3, null, most * 3, 0.05); if (rough.length > 0) { keep = rough; error = e; } } }
  const [map, unique] = S.compactMesh(keep); let hi = 0; for (const v of pos) hi = Math.max(hi, Math.abs(v)); const scale = hi / 32767, at = new Int16Array(unique * 3), up = new Int8Array(unique * 3);
  map.forEach((to, i) => { if (to === 0xffffffff) return; const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { at[to * 3 + k] = Math.round(pos[i * 3 + k] / scale); up[to * 3 + k] = Math.round((nor[i * 3 + k] / l) * 127); } });
  return { info: { scale, vertices: unique, corners: keep.length, at: add(at), up: add(up), index: add(unique > 65535 ? keep : new Uint16Array(keep)) }, before, after: keep.length / 3, error };
}
/** What a model lacks inside: a bulkhead before the feet, and in the Tikan, which came empty, seats and a dashboard too. */
function furnish(id, cabin) {
  const out = Array.from(cabin); const box = (l, h, w, x, y, z, r = 0.04, lean = 0) => { const g = new RoundedBoxGeometry(l, h, w, 3, Math.min(r, l / 2.01, h / 2.01, w / 2.01)).rotateZ(lean).translate(x, y, z), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) out.push(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), 0, 0); };
  if (id === 'malibor') { box(0.03, 0.6, 1.5, 0.98, 0.52, 0, 0.01); box(2.4, 0.03, 1.5, -0.2, 0.24, 0, 0.01); }
  if (id === 'damdor') { box(0.03, 0.62, 1.24, 1.5, 0.78, 0, 0.01); box(0.05, 0.3, 1.2, 1.38, 1.0, 0, 0.02); }
  if (id !== 'tikan') return new Float32Array(out);
  for (const z of [-0.31, 0.31]) { box(0.5, 0.15, 0.46, 0.16, 0.44, z, 0.06, 0.08); box(0.13, 0.56, 0.45, -0.17, 0.72, z, 0.06, 0.22); box(0.09, 0.16, 0.25, -0.27, 1.07, z, 0.04, 0.2); }
  box(0.44, 0.15, 1.1, -0.66, 0.46, 0, 0.06, 0.08); box(0.13, 0.5, 1.1, -0.95, 0.72, 0, 0.06, 0.25); box(2.1, 0.04, 1.16, -0.25, 0.27, 0, 0.01);
  box(0.36, 0.17, 1.16, 0.83, 0.82, 0, 0.06); box(0.24, 0.3, 1.1, 0.88, 0.62, 0, 0.05); box(0.2, 0.09, 0.42, 0.74, 0.92, -0.31, 0.03); box(0.5, 0.12, 0.17, 0.5, 0.36, 0, 0.04); box(0.03, 0.5, 1.16, 1.0, 0.5, 0, 0.01);
  return new Float32Array(out);
}
const cars = {};
for (const id of readdirSync(from).sort()) {
  const meta = JSON.parse(readFileSync(`${from}/${id}/meta.json`, 'utf8')), car = (cars[id] = { fine: { body: {}, wheel: {} }, light: { body: {}, wheel: {} } }), total = { fine: 0, light: 0 }; console.log(id, JSON.stringify(meta));
  car.steer = meta.steer; const soups = readdirSync(`${from}/${id}`).filter((x) => x.endsWith('.f32')).map((f) => { const b = readFileSync(`${from}/${id}/${f}`); return [...f.match(/^(p|w)-(\w+)\.f32$/).slice(1), new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))]; });
  const cabin = soups.find((s) => s[1] === 'cabin'); cabin[2] = furnish(id, cabin[2]);
  for (const [group, part, soup] of soups) {
    for (const level of ['fine', 'light']) { if (level === 'light' && part === 'steer') continue; const r = pack(soup, MOST[level][part] ?? Infinity); if (r.after) car[level][group === 'p' ? 'body' : 'wheel'][part] = r.info; total[level] += r.after * (group === 'p' ? 1 : 4); console.log(' ', level, group, part, r.before, '->', r.after, 'off by', r.error.toFixed(4)); }
  }
  console.log(' ', 'triangles with wheels', total);
}
const head = Buffer.from(JSON.stringify(cars)), padded = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]), length = Buffer.alloc(4); length.writeUInt32LE(padded.length);
// As text, because some hosts hand out unknown file types only as downloads.
writeFileSync('public/cars.json', JSON.stringify(Buffer.concat([length, padded, ...chunks]).toString('base64'))); console.log(((size + padded.length) / 1e6).toFixed(2), 'MB');
