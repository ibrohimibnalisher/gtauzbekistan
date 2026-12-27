import { Autosave } from './career/autosave';
import { placeCheckpoints } from './career/checkpoints';
import { loadCareer, SETTINGS_KEY } from './career/save';
import { Game } from './game';
import { LANGS, setLang, t } from './i18n';
import { UI, type Settings } from './ui/ui';
import { CityMap } from './world/data';
import { loadStreets } from './world/squares';

function load(): Settings {
  const nav = navigator.language.slice(0, 2), d: Settings = { lang: nav === 'ru' ? 'ru' : 'uz', time: 'now', weather: 'real', traffic: 2, quality: 'auto', sound: true };
  try { const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}'); Object.assign(d, s); } catch { /* storage may be closed */ }
  if (!LANGS.includes(d.lang)) d.lang = 'uz'; return d;
}
const settings = load(); setLang(settings.lang);
/** Even naming localStorage throws where the browser forbids it, so each use asks again. */
const storage = { getItem: (k: string) => localStorage.getItem(k), setItem: (k: string, v: string) => localStorage.setItem(k, v) };
const ui = new UI(), paint = () => new Promise<void>((r) => setTimeout(r, 16));
(async () => {
  ui.progress(0.05); const raw = await loadStreets(); ui.progress(0.25); await paint();
  const map = new CityMap(raw); ui.progress(0.35); await paint(); await document.fonts?.ready;
  const { career, status } = loadCareer(storage, placeCheckpoints(map)), autosave = new Autosave(storage, career, (works) => ui.notices.push(works ? { title: t('saveWorks'), tone: 'good' } : { title: t('saveFails'), text: t('saveFailsMore'), tone: 'bad', seconds: 10 }));
  const game = new Game(map, document.getElementById('view') as HTMLCanvasElement, ui, settings, () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* fine without it */ } }, career, autosave);
  await game.build(async (v) => { ui.progress(v); await paint(); }); ui.ready(game); game.warm(); ui.menu(false); game.visit(); addEventListener('hashchange', () => game.visit()); if (status === 'unreadable') ui.notices.push({ title: t('saveUnreadable'), text: t('saveUnreadableMore'), tone: 'bad', seconds: 15 }); (window as unknown as { __game: Game }).__game = game; if (!location.hash.includes('still')) game.run();
})().catch((e) => ui.fail(String(e?.stack ?? e)));
