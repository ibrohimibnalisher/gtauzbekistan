// node dev/bakes.mjs <folder> <car ...>: a picture of each packed car from the front, the back, as in the traffic, and from the driver's seat. Vite must run.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; const { chromium } = createRequire('/')('playwright');
const [out, ...ids] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all([0, 1, 2].map(async (k) => { const p = await b.newPage({ viewport: { width: 1920, height: 260 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://localhost:5173/dev/bakes.html'); await p.waitForFunction('window.ready');
  for (const [i, id] of ids.entries()) if (i % 3 === k) try { const u = await p.evaluate(([id, c]) => window.sheet(id, c), [id, [0xb3121d, 0x2456a8, 0xf0f0ec, 0x7d8489, 0x1f4a3a][i % 5]]); writeFileSync(`${out}/${id}.jpg`, Buffer.from(u.split(',')[1], 'base64')); } catch (e) { console.log(id, String(e.message).slice(0, 200)); } }));
await b.close();
