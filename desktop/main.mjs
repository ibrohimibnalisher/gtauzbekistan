// The Windows program: one window around the built game in game/, without a browser or a server.
import { app, BrowserWindow, protocol, shell } from 'electron';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = join(import.meta.dirname, 'game'), HOME = 'app://game/';
// Named here and not asked from Windows: its registry can call .js plain text, and then the game would not start.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
/** --check=<folder>: open the game, drive for some seconds, write what was seen into the folder and close. It must not pause when another window covers it, as a player's game does. */
const check = app.commandLine.getSwitchValue('check');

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
  const seen = { version: app.getVersion() }, from = Date.now(), since = () => Math.round((Date.now() - from) / 100) / 10;
  try {
    await until('!!window.__game'); seen.secondsToMenu = since(); await run("document.querySelector('#go').click()"); await until("window.__game.mode === 'drive'"); seen.secondsToDrive = since(); await wait(3000); win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'W' });
    Object.assign(seen, await run(`(async () => {
      const gl = window.__game.renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info');
      const times = []; let last = performance.now(); const end = last + 10000; while (last < end) { await new Promise(requestAnimationFrame); const now = performance.now(); times.push(now - last); last = now; }
      return { visible: document.visibilityState, card: gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER), framesPerSecond: Math.round(times.length / 10), longestFrameMs: Math.round(Math.max(...times)), kmh: Math.round(window.__game.sim.car.kmh), size: [innerWidth, innerHeight], weather: window.__game.sim.weather, mode: window.__game.mode };
    })()`));
    await mkdir(check, { recursive: true }); await writeFile(join(check, 'check.png'), (await win.webContents.capturePage()).toPNG());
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
