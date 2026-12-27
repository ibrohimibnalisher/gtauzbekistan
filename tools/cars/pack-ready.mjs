// Thins out what tools/cars/ready.py made of the downloaded cars and writes public/cars/<car>.js and <car>-light.js.
// node tools/cars/pack-ready.mjs <folder with the parts> [car ...]
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { MeshoptEncoder as E, MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; await E.ready; const [from, ...only] = process.argv.slice(2), to = 'public/cars'; mkdirSync(to, { recursive: true });
/** Triangles in all, wheels included: of the car being driven and of one in the traffic. */
const MOST = { car: { fine: 62000, light: 9000 }, van: { fine: 62000, light: 9000 }, truck: { fine: 70000, light: 10000 }, bus: { fine: 70000, light: 10000 } };
const LIST = JSON.parse(readFileSync(new URL('./list.json', import.meta.url)));

/** Joins equal corners of a soup of eleven floats a corner. */
function weld(soup) {
  const n = soup.length / 11, seen = new Map(), V = [], index = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const a = i * 11; let key = ''; for (let k = 0; k < 11; k++) key += Math.round(soup[a + k] * (k < 3 ? 4000 : k < 6 ? 10 : k < 8 ? 2048 : 24)) + ','; let v = seen.get(key); if (v === undefined) { v = V.length / 11; seen.set(key, v); for (let k = 0; k < 11; k++) V.push(soup[a + k]); } index[i] = v; }
  const keep = index.filter((_, i) => { const t = i - (i % 3); return index[t] !== index[t + 1] && index[t + 1] !== index[t + 2] && index[t] !== index[t + 2]; }), v = new Float32Array(V), m = v.length / 11, pos = new Float32Array(m * 3), rest = new Float32Array(m * 8);
  for (let i = 0; i < m; i++) { pos.set(v.subarray(i * 11, i * 11 + 3), i * 3); rest.set(v.subarray(i * 11 + 3, i * 11 + 11), i * 8); }
  return { pos, rest, index: keep };
}
const thin = ({ pos, rest, index }, error, loose) => index.length < 30 ? index : S.simplifyWithAttributes(index, pos, 3, rest, 8, loose ? [0.03, 0.03, 0.03, 0.1, 0.1, 0.05, 0.05, 0.05] : [0.12, 0.12, 0.12, 0.25, 0.25, 0.06, 0.06, 0.06], null, 0, error, loose ? ['ErrorAbsolute', 'Prune', 'Permissive'] : ['ErrorAbsolute', 'Prune'])[0];
/** Allows bigger and bigger errors, in metres, until the whole car is small enough. */
function fit(meshes, most, loose) {
  let e = loose ? 0.004 : 0.0006, out;
  for (;; e *= 1.35) { out = meshes.map((m) => ({ ...m, index: thin(m, e * (m.fine ?? 1), loose) })); const n = out.reduce((s, m) => s + (m.index.length / 3) * m.times, 0); if (n <= most || e > 0.16) return { out, e, n }; }
}
const srgb = (c) => { c = Math.min(1, Math.max(0, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
/** Differences between neighbours, one byte plane after the other, pack far better than the numbers. */
function planes(a, step) {
  const n = a.length / step, w = a.BYTES_PER_ELEMENT, U = w === 1 ? Uint8Array : w === 2 ? Uint16Array : Uint32Array, d = new U(a.length); const src = new U(a.buffer, a.byteOffset, a.length);
  for (let k = 0; k < step; k++) for (let i = 0, was = 0; i < n; i++) { const v = src[i * step + k]; d[k * n + i] = v - was; was = v; }
  const b = new Uint8Array(d.buffer), out = new Uint8Array(b.length); for (let p = 0; p < w; p++) for (let i = 0; i < d.length; i++) out[p * d.length + i] = b[i * w + p]; return out;
}
function file(head, meshes, pictures, path, id, level) {
  const chunks = [], add = (b) => { chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); };
  head.meshes = meshes.filter((m) => m.index.length).map((m) => {
    const idx = m.index.slice(), [map, unique] = E.reorderMesh(idx, true, true), used = new Float32Array(unique * 11); map.forEach((t, i) => { if (t === 0xffffffff) return; used.set(m.pos.subarray(i * 3, i * 3 + 3), t * 11); used.set(m.rest.subarray(i * 8, i * 8 + 8), t * 11 + 3); });
    let hi = 1e-6; const uv = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < unique; i++) { for (let k = 0; k < 3; k++) hi = Math.max(hi, Math.abs(used[i * 11 + k])); for (let k = 0; k < 2; k++) { uv[k] = Math.min(uv[k], used[i * 11 + 6 + k]); uv[k + 2] = Math.max(uv[k + 2], used[i * 11 + 6 + k]); } }
    const at = new Int16Array(unique * 3), up = new Int8Array(unique * 3), col = new Uint8Array(unique * 3), tx = new Uint16Array(unique * 2), mapped = m.part.startsWith('tex'); let one = true;
    for (let i = 0; i < unique; i++) { const a = i * 11, l = Math.hypot(used[a + 3], used[a + 4], used[a + 5]) || 1; for (let k = 0; k < 3; k++) { at[i * 3 + k] = Math.round((used[a + k] / hi) * 32767); up[i * 3 + k] = Math.round((used[a + 3 + k] / l) * 127); col[i * 3 + k] = Math.round(srgb(used[a + 8 + k]) * 255); if (col[i * 3 + k] !== col[k]) one = false; } for (let k = 0; k < 2; k++) tx[i * 2 + k] = Math.round(((used[a + 6 + k] - uv[k]) / (uv[k + 2] - uv[k] || 1)) * 65535); }
    add(planes(at, 3)); add(planes(up, 3)); if (!one) add(planes(col, 3)); if (mapped) add(planes(tx, 2)); add(planes(unique > 65535 ? idx : new Uint16Array(idx), 1));
    return { on: m.on, part: m.part, scale: hi / 32767, vertices: unique, corners: idx.length, ...(one ? { color: [...col.slice(0, 3)] } : {}), ...(mapped ? { uv: uv.map((v) => +v.toFixed(5)) } : {}) };
  });
  const body = deflateRawSync(Buffer.concat(chunks), { level: 9 });
  writeFileSync(path, `carFile(${JSON.stringify(`${id}/${level}`)},${JSON.stringify(head)},"${body.toString('base64')}",${JSON.stringify(pictures)});\n`); return body.length;
}
/** A plain wheel, for wheels too intricate to be thinned out. */
function plainWheel(on, r, times) {
  const soup = [], n = 16, tyre = [0.012, 0.012, 0.013], rim = [0.24, 0.245, 0.26], at = (i, q, z) => [Math.cos((i / n) * 2 * Math.PI) * r * q, Math.sin((i / n) * 2 * Math.PI) * r * q, z];
  const tri = (ps, normals, c) => ps.forEach((p, i) => soup.push(...p, ...normals[i], 0, 0, ...c)), out = (p) => [p[0] / r, p[1] / r, 0], up = [0, 0, 1], down = [0, 0, -1];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i, 1, -0.1), at(i + 1, 1, -0.1), at(i + 1, 1, 0.09), at(i, 1, 0.09)]; tri([a, b, c], [a, b, c].map(out), tyre); tri([a, c, d], [a, c, d].map(out), tyre);
    const [e, f] = [at(i, 0.66, 0.1), at(i + 1, 0.66, 0.1)]; tri([d, c, f], [up, up, up], tyre); tri([d, f, e], [up, up, up], tyre); tri([[0, 0, 0.07], e, f], [up, up, up], i % 2 ? rim : rim.map((v) => v * 0.55)); tri([[0, 0, -0.1], b, a], [down, down, down], tyre);
  }
  return { on, part: 'skin', times, ...weld(new Float32Array(soup)) };
}
/** Where the driver sits in a model without a proper cabin: the game puts a plain one round this point. */
function seated(meta, { kind, cab, cockpit, eye }) {
  if (!cockpit) return meta; const { nose, height: h, width: w } = meta, bus = kind === 'bus', far = -0.33 * Math.min(w, 2.5);
  const at = eye ?? (bus ? [nose - 1.15, Math.min(1.95, h * 0.66), far] : cab ? [nose - 1.35, Math.min(2.5, h * 0.7), far] : meta.eye); return { ...meta, eye: at.map((v) => +v.toFixed(3)), cockpit, steering: null };
}
let all = 0;
for (const id of only.length ? only : readdirSync(from).sort()) {
  const dir = `${from}/${id}`; if (!existsSync(`${dir}/meta.json`)) continue; const meta = seated(JSON.parse(readFileSync(`${dir}/meta.json`)), LIST[id] ?? {}), most = LIST[id] ? MOST[LIST[id].kind ?? 'car'] : { fine: 90000, light: 9000 }, files = readdirSync(dir), wheels = meta.axles.length * 2, two = files.some((f) => f.startsWith('wheel1'));
  const read = (f, on, times, fine = 1) => { const b = readFileSync(`${dir}/${f}`); return { on, part: f.match(/-(\w+)\.f32/)[1], times, fine, ...weld(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))) }; };
  const turning = (k) => !two ? wheels : k ? wheels - 2 : 2;
  const fine = files.filter((f) => /^(fine|wheel\d)-/.test(f)).map((f) => f.startsWith('fine') ? read(f, 'body', 1, /cabin/.test(f) ? 2.5 : 1) : read(f, `wheel${f[5]}`, turning(+f[5])));
  // A lent cabin is thinned out by itself, so that it takes nothing from the body.
  const lent = fit(files.filter((f) => /^(inner|lining)-/.test(f)).map((f) => read(f, 'body', 1, f.startsWith('lining') ? 1.6 : 1)), 24000, false);
  const light = files.filter((f) => f.startsWith('light') && f.endsWith('.f32')).map((f) => f.startsWith('lightwheel') ? read(f, `wheel${f[10]}`, turning(+f[10])) : read(f, 'body', 1));
  const rolling = fit(fine.filter((m) => m.on !== 'body'), 2600 * wheels, false), still = fit(fine.filter((m) => m.on === 'body'), most.fine - rolling.n, false), a = { out: [...still.out, ...rolling.out], n: still.n + rolling.n, e: still.e };
  const wh = light.filter((m) => m.on !== 'body'), w = fit(wh, 260 * wheels, true), b = fit(light.filter((m) => m.on === 'body'), most.light - w.n, true);
  if (w.e > 0.03 || LIST[id]?.plain) { w.out = [...new Set(wh.map((m) => m.on))].map((on) => plainWheel(on, meta.radius, turning(+on[5]))); }
  const pictures = Object.fromEntries(files.filter((f) => f.endsWith('.webp') && !f.startsWith('light')).map((f) => [f.slice(0, -5), readFileSync(`${dir}/${f}`).toString('base64')]));
  const x = file({ meta }, [...a.out, ...lent.out], pictures, `${to}/${id}.js`, id, 'fine'), y = file({ meta }, [...b.out, ...w.out], Object.fromEntries(files.filter((f) => /^light-tex.*webp$/.test(f)).map((f) => [f.slice(6, -5), readFileSync(`${dir}/${f}`).toString('base64')])), `${to}/${id}-light.js`, id, 'light'), pic = Object.values(pictures).reduce((s, p) => s + p.length * 0.75, 0); all += (x + y + pic) * 1.334;
  console.log(id.padEnd(14), 'fine', Math.round(a.n), 'cabin', Math.round(lent.n), 'off', a.e.toFixed(4), `${(x / 1e3) | 0} kB + pictures ${(pic / 1e3) | 0} kB`, '| light', Math.round(b.n + w.n), 'off', b.e.toFixed(3), w.e > 0.03 || LIST[id]?.plain ? 'plain wheels' : w.e.toFixed(3), `${(y / 1e3) | 0} kB`);
}
console.log((all / 1e6).toFixed(1), 'MB');
