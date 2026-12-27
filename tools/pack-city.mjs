// node tools/pack-city.mjs <baked> [public/map]: the last step of the map. Puts the squares of the city, 4 by 4, into one file each, so that there are about a hundred files instead of 1 400.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const [from, to = 'public/map'] = process.argv.slice(2), PACK = 4, packs = new Map();
for (const f of readdirSync(from).sort()) { const m = /^(-?\d+)_(-?\d+)\.js$/.exec(f); if (!m) continue; const k = `p${Math.floor(m[1] / PACK)}_${Math.floor(m[2] / PACK)}`; packs.set(k, (packs.get(k) ?? '') + readFileSync(`${from}/${f}`, 'utf8').trim() + ';\n'); }
const city = readFileSync(`${from}/city.js`); rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); writeFileSync(`${to}/city.js`, city);
for (const [k, body] of packs) writeFileSync(`${to}/${k}.js`, body);
console.log(packs.size, 'packs, the largest', Math.round(Math.max(...[...packs.values()].map((b) => b.length)) / 1024), 'KB');
