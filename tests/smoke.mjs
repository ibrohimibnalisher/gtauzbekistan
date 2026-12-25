// npm run smoke: opens the built game in a real browser and plays it with the keyboard for a moment.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? '/')('playwright'), root = 'dist', type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); const f = join(root, p === '/' ? 'index.html' : p); r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise((r) => srv.once('listening', r)); const bad = [], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ok = (name, v) => { console.log(v ? 'ok  ' : 'FAIL', name); if (!v) bad.push(name); };
try {
  const p = await b.newPage({ viewport: { width: 900, height: 560 } }); p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) bad.push(m.text()); });
  const st = () => p.evaluate(() => { const g = window.__game, c = g.sim.car; return { mode: g.mode, view: g.view, kmh: c.kmh, x: c.x, z: c.z, high: g.sim.lamps.high, route: !!g.sim.route, time: g.sim.time }; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.__game', null, { timeout: 60000 }); await p.evaluate(() => { window.__game.settings.quality = 'eco'; window.__game.change('quality'); });
  ok('menu opens', (await st()).mode === 'menu'); await p.click('#go'); const a = await st(); ok('start drives', a.mode === 'drive');
  await p.keyboard.down('KeyW'); await p.waitForFunction((t) => window.__game.sim.time > t + 2.5, a.time, { timeout: 40000 }); await p.keyboard.up('KeyW'); const c = await st(); ok(`W moves the car (${c.kmh.toFixed(0)} km/h)`, Math.hypot(c.x - a.x, c.z - a.z) > 2);
  await p.keyboard.press('KeyV'); await p.keyboard.press('KeyF'); const d = await st(); ok('cabin and high beam', d.view === 'cabin' && d.high);
  await p.keyboard.press('KeyM'); await p.fill('.mside input', 'oloy'); await p.click('.list button'); await p.click('.mside .go'); const e = await st(); ok('map sets a route', e.route && e.mode === 'drive');
  await p.keyboard.press('Escape'); ok('Esc pauses', (await st()).mode === 'pause'); await p.keyboard.press('Escape'); ok('Esc resumes', (await st()).mode === 'drive');
} catch (e) { bad.push(String(e)); } finally { await b.close(); srv.close(); }
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
