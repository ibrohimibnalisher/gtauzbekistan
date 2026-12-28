// The Windows program: one window around the built game in game/, without a browser or a server.
import { app, BrowserWindow, protocol, shell } from 'electron';
import { mkdtempSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = join(import.meta.dirname, 'game'), HOME = 'app://game/';
// Named here and not asked from Windows: its registry can call .js plain text, and then the game would not start.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
/** --check=<folder>: open the game, drive for some seconds, write what was seen into the folder and close. It must not pause when another window covers it, as a player's game does. */
const check = app.commandLine.getSwitchValue('check');
// The check drives and races: it must not touch the player's own save.
if (check) app.setPath('userData', mkdtempSync(join(tmpdir(), 'toshkent-kochalari-check-')));

// Laptops have two graphics cards and Windows hands out the weak one unless asked.
app.commandLine.appendSwitch('force_high_performance_gpu');
// The game's own address keeps the saved progress in one place, wherever the folder is moved.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

async function serve(request) {
  const file = normalize(join(ROOT, decodeURIComponent(new URL(request.url).pathname)));
  if (!file.startsWith(ROOT + sep)) return new Response(null, { status: 403 });
  try { return new Response(await readFile(file), { headers: { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' } }); } catch { return new Response(null, { status: 404 }); }
}

async function report(win, errors) {
  const run = (code) => win.webContents.executeJavaScript(code), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (code) => { for (const end = Date.now() + 120000; Date.now() < end; await wait(250)) if (await run(code)) return; throw new Error(`waited too long for ${code}`); };
  // The same sky every time, or two checks could not be compared.
  const set = (key, value) => `window.__game.settings.${key} = '${value}'; window.__game.change('${key}')`;
  const seen = { version: app.getVersion() }, from = Date.now(), since = () => Math.round((Date.now() - from) / 100) / 10;
  try {
    await until('!!window.__game'); seen.secondsToMenu = since(); await run(set('weather', 'clear')); await run(set('time', 'day')); await run("document.querySelector('#go').click()"); await until("window.__game.mode === 'drive'"); seen.secondsToDrive = since(); await wait(3000); win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'W' });
    const measure = (seconds = 10) => run(`(async () => {
      const times = []; let last = performance.now(); const end = last + ${seconds * 1000}; while (last < end) { await new Promise(requestAnimationFrame); const now = performance.now(); times.push(now - last); last = now; }
      return { framesPerSecond: Math.round(times.length / (times.reduce((a, b) => a + b, 0) / 1000)), slowestPercentMs: Math.round([...times].sort((a, b) => b - a)[Math.floor(times.length / 100)]), longestFrameMs: Math.round(Math.max(...times)), longestFrameAtMs: Math.round(times.slice(0, times.indexOf(Math.max(...times))).reduce((a, b) => a + b, 0)), kmh: Math.round(window.__game.sim.car.kmh), mode: window.__game.mode };
    })()`);
    seen.street = await measure();
    Object.assign(seen, await run(`(() => { const gl = window.__game.renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info'); return { card: gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER), visible: document.visibilityState, size: [innerWidth, innerHeight], weather: window.__game.sim.weather }; })()`));
    await mkdir(check, { recursive: true }); await writeFile(join(check, 'check.png'), (await win.webContents.capturePage()).toPNG());
    // Then for a minute, half by day and half by night, along the widest streets of the centre at 50 km/h. The car is led by hand here: with only W held it ends at the first lamp post.
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'W' });
    const lead = (x, z, from = `${x}, ${z}, 1500`) => run(`(() => {
      const { sim } = window.__game, { map, car } = sim, hit = map.nearest(${from}, (e) => e.lanes > 3), been = new Set(); let arc = map.arcsOf[hit.edge.id][0], along = arc.dir ? arc.edge.len - hit.s : hit.s, last = performance.now(); window.__tour = { metres: 0, on: true };
      const step = (now) => {
        if (!window.__tour.on) return; const go = Math.min(0.1, (now - last) / 1000) * 14; last = now; along += go; window.__tour.metres += go;
        while (along > arc.edge.len) { along -= arc.edge.len; been.add(arc.edge.id); const ways = arc.out.filter((o) => Math.hypot(map.nodes[o.to * 2] - ${x}, map.nodes[o.to * 2 + 1] - ${z}) < 1800); arc = (ways.length ? ways : arc.out).slice().sort((a, b) => been.has(a.edge.id) - been.has(b.edge.id) || b.lanes - a.lanes)[0] ?? arc.twin ?? arc; }
        const { pts, cum, len } = arc.edge, s = arc.dir ? len - along : along; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
        const x0 = pts[i * 2 - 2], z0 = pts[i * 2 - 1], x1 = pts[i * 2], z1 = pts[i * 2 + 1], t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), h = Math.atan2(z1 - z0, x1 - x0) + (arc.dir ? Math.PI : 0), side = arc.edge.oneway ? 0 : arc.edge.width / 4;
        car.place(x0 + (x1 - x0) * t - Math.sin(h) * side, z0 + (z1 - z0) * t + Math.cos(h) * side, h); car.u = 14; requestAnimationFrame(step);
      }; requestAnimationFrame(step);
    })()`);
    const picture = async (name) => writeFile(join(check, `${name}.png`), (await win.webContents.capturePage()).toPNG());
    await lead(0, 0, 'car.x, car.z, 200');
    for (const time of ['day', 'night']) { await run(set('time', time)); await wait(1000); seen[time] = await measure(30); await picture(time); }
    seen.metres = Math.round(await run('window.__tour.on = false, window.__tour.metres'));
    // The same among the tall new houses of Sergeli, 12 km away, after a moment for the place to appear.
    await run(set('time', 'day')); await lead(-5829, 10457); await wait(5000); seen.sergeli = await measure(30); await picture('sergeli'); await run('window.__tour.on = false');
    // The heaviest thing in the game: a race against as many rivals as there can be.
    await run("window.__game.toMenu(); document.querySelector('.race-open').click()"); await until("!!document.querySelector('.race-dialog .go')");
    await run("[...document.querySelectorAll('.race-dialog [data-value]')].filter((b) => Number(b.dataset.value) > 0).sort((a, b) => b.dataset.value - a.dataset.value)[0].click(); document.querySelector('.race-dialog .go').click()");
    await until("window.__game.sim.modes.race.heat?.clock > 1"); win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'W' });
    seen.race = { rivals: await run('window.__game.sim.modes.race.racers.length'), ...await measure() }; await picture('race');
  } catch (e) { errors.push(String(e)); }
  await mkdir(check, { recursive: true }); await writeFile(join(check, 'check.json'), JSON.stringify({ ...seen, errors }, null, 2)); win.close();
}

function open() {
  const win = new BrowserWindow({ width: 1280, height: 760, show: false, backgroundColor: '#0d1420', autoHideMenuBar: true, title: 'Toshkent Koʻchalari', webPreferences: { autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: !check } });
  // Without a menu its shortcuts are gone too: Ctrl+W or Ctrl+R while driving would end the game.
  win.removeMenu(); win.maximize(); win.show();
  win.webContents.on('before-input-event', (event, key) => { if (key.type === 'keyDown' && key.code === 'F11' && !key.isAutoRepeat) { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event) => { if (!event.url.startsWith(HOME)) event.preventDefault(); });
  // A closing page gets only a moment to save, and a busy one misses it: ask for the save first, then close.
  let saved = false;
  win.on('close', async (event) => {
    if (saved || win.webContents.isCrashed()) return; event.preventDefault();
    await Promise.race([win.webContents.executeJavaScript("dispatchEvent(new Event('pagehide')); 1").catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
    if (win.isDestroyed()) return; win.webContents.session.flushStorageData(); saved = true; win.close();
  });
  if (check) { const errors = []; win.webContents.on('console-message', (e) => { if (e.level === 'error') errors.push(e.message); }); win.webContents.once('did-finish-load', () => report(win, errors)); }
  win.loadURL(`${HOME}index.html`); return win;
}

// Two windows would write over each other's save.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win; app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => { protocol.handle('app', serve); win = open(); });
}
