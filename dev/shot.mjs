// node dev/shot.mjs <out> <json views>: renders the car studio headlessly
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const [out, views] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 300))); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:5173/dev/car.html?cars=${[...new Set(JSON.parse(views).map((v) => v[0]))]}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
const d = await p.evaluate((v) => { window.shot(v); return document.querySelector('canvas').toDataURL('image/jpeg', 0.9); }, JSON.parse(views));
(await import('node:fs')).writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close();
