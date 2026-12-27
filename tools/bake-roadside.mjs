// node tools/bake-roadside.mjs <dir>: runs the game's own rules over the whole baked city and adds to city.js what they place:
// cameras and radars, stop lines, taxi stops and cafés. Run it after tools/bake-city.py and after any change to those rules.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { createServer } from 'vite';
const dir = process.argv[2] ?? 'public/map', t0 = Date.now(), say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(5)}s`, ...a);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => vite.ssrLoadModule(p);
const { CityMap } = await load('/src/world/data.ts'), { fetchMapWith, loadStreets, squareFrom } = await load('/src/world/squares.ts'), { placeCheckpoints, stopLines } = await load('/src/career/checkpoints.ts'), { cityStops } = await load('/src/taxi/stops.ts');
const text = (name) => readFileSync(`${dir}/${name}.js`, 'utf8'); fetchMapWith(async (name) => { (0, eval)(text(name)); });
const raw = await loadStreets(), lots = raw.lots; raw.checkpoints = raw.lines = raw.stops = raw.cafes = []; const map = new CityMap(raw), T = raw.tile; say('streets', map.edges.length);

// Squares come when the rules look at them, and the ones not used for longest go.
const { inflateRawSync } = await import('node:zlib'), order = new Set();
const need = (x, z) => {
  const i = Math.floor(x / T), j = Math.floor(z / T), key = `${i}_${j}`; if (order.has(key)) { order.delete(key); order.add(key); return; } if (!map.exists(i, j)) return;
  map.attach(i, j, squareFrom(JSON.parse(inflateRawSync(Buffer.from(text(key).split('"')[3], 'base64'))))); order.add(key);
  if (order.size > 60) { const [old] = order; order.delete(old); map.detach(...old.split('_').map(Number)); }
};
for (const name of ['surface', 'contacts']) { const own = map[name].bind(map); map[name] = (x, z, ...more) => { need(x, z); return own(x, z, ...more); }; }
{ const own = map.sight.bind(map); map.sight = (x0, z0, x1, z1) => { need(x0, z0); need(x1, z1); return own(x0, z0, x1, z1); }; }

// The rules answer from the file once it holds an answer, so they are asked while the city still looks unfinished.
map.city.checkpoints = map.city.lines = map.city.stops = map.city.cafes = undefined;
const near = (a) => Math.floor(map.nodes[2 * a.from] / T) * 1000 + Math.floor(map.nodes[2 * a.from + 1] / T); map.arcs.sort((a, b) => near(a) - near(b) || a.id - b.id); map.edges.slice();
const checkpoints = placeCheckpoints(map); say('cameras', checkpoints.filter((c) => c.kind === 'camera').length, 'radars', checkpoints.filter((c) => c.kind === 'radar').length);
const lines = stopLines(map); say('stop lines', lines.length);
const { stops, cafes } = cityStops(map); say('stops', stops.length, 'cafés', cafes.length);

const short = (v) => JSON.parse(JSON.stringify(v, (_, q) => (typeof q === 'number' ? Math.round(q * 1000) / 1000 : q)));
const file = JSON.parse(inflateRawSync(Buffer.from(text('city').split('"')[3], 'base64'))); Object.assign(file, short({ checkpoints, lines, stops, cafes })); file.lots = lots;
writeFileSync(`${dir}/city.js`, `mapFile("city","${deflateRawSync(JSON.stringify(file), { level: 9 }).toString('base64')}")\n`); say('city.js', (text('city').length / 1e6).toFixed(1), 'MB'); await vite.close();
