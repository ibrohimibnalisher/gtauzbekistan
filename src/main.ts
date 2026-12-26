import { CARS } from './car/specs';
import { Game } from './game';
import { LANGS, setLang } from './i18n';
import { UI, type Settings } from './ui/ui';
import { CityMap, type RawMap } from './world/data';

const KEY = 'toshkent-kochalari';
function load(): Settings {
  const nav = navigator.language.slice(0, 2), d: Settings = { lang: nav === 'ru' ? 'ru' : 'uz', car: 'naqsh', colors: {}, time: 'now', traffic: 2, quality: 'auto', sound: true };
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); Object.assign(d, s); } catch { /* storage may be closed */ }
  if (!CARS.some((c) => c.id === d.car)) d.car = 'naqsh'; if (!LANGS.includes(d.lang)) d.lang = 'uz'; return d;
}
const settings = load(); setLang(settings.lang);
const ui = new UI(), paint = () => new Promise<void>((r) => setTimeout(r, 16));
(async () => {
  ui.progress(0.05); const inline = document.getElementById('map-data')?.textContent; let raw: RawMap; // the one-file build carries the map inside the page
  if (inline) raw = JSON.parse(inline); else { const r = await fetch('tashkent-center.json'); if (!r.ok) throw new Error(`map: ${r.status}`); raw = await r.json(); } ui.progress(0.25); await paint();
  const map = new CityMap(raw); ui.progress(0.35); await paint(); await document.fonts?.ready;
  const game = new Game(map, document.getElementById('view') as HTMLCanvasElement, ui, settings, () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* fine without it */ } });
  await game.build(async (v) => { ui.progress(v); await paint(); }); ui.ready(game); ui.menu(false); (window as unknown as { __game: Game }).__game = game; if (!location.hash.includes('still')) game.run();
})().catch((e) => ui.fail(String(e?.stack ?? e)));
