// Writes src/car/measured.json: the sizes of the packed models, and how fast each finished car is in the game's own physics.
// node tools/cars/measure.mjs   Run it after packing models or changing src/car/catalog.ts.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const OUT = 'src/car/measured.json', all = {}, r = (v, n = 3) => +v.toFixed(n), save = () => writeFileSync(OUT, `{\n${Object.entries(all).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
const srgb = (c) => Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255), WIDEST = { truck: 2.6, bus: 2.6, van: 2.1 };
const { default: list } = await import('./list.json', { with: { type: 'json' } });
for (const f of readdirSync('public/cars').sort()) {
  if (!f.endsWith('-light.js')) continue; const id = f.slice(0, -9), { meta } = JSON.parse(readFileSync(`public/cars/${f}`, 'utf8').match(/^carFile\("[^"]+",(\{.*\}),"[A-Za-z0-9+\/=]+",\{/)[1]);
  // Mirrors do not count.
  all[id] = { length: r(meta.length), width: r(Math.min(meta.width, WIDEST[list[id]?.kind] ?? 2.05)), height: r(meta.height), wheelbase: r(meta.wheelbase), frontOverhang: r(meta.nose - meta.wheelbase / 2), wheelRadius: r(meta.radius), track: r(meta.track), hue: meta.paint ? null : meta.hue.reduce((n, c) => n * 256 + srgb(Math.min(1, c)), 0) };
}
save();
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { CARS } = await vite.ssrLoadModule('/src/car/specs.ts'), { CarBody } = await vite.ssrLoadModule('/src/car/physics.ts');
for (const spec of CARS) {
  const c = new CarBody(spec), go = { throttle: 1, brake: 0, steer: 0, handbrake: false, nitro: false }; let to100 = null, best = 0;
  for (let t = 1 / 60; t < 150; t += 1 / 60) { c.update(1 / 60, go); if (to100 === null && c.kmh >= 100 && t < 100) to100 = t; best = Math.max(best, c.kmh); }
  Object.assign(all[spec.id], { zeroTo100: to100 && r(to100, 1), topSpeed: Math.min(Math.round(best), spec.topSpeed) }); console.log(spec.id.padEnd(13), spec.powerHp, 'hp', to100?.toFixed(1), 's', best.toFixed(0), 'of', spec.topSpeed, 'final', spec.final);
}
save(); await vite.close();
