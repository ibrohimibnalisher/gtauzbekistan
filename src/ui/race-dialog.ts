import { CARS } from '../car/specs';
import type { CareerView } from '../career/commands';
import type { CarId } from '../career/rules';
import { fill, sum, t } from '../i18n';
import type { RaceSetup, RaceView } from '../race/race';
import { canRace, LAPS, MAX_RIVALS, prize, USUAL, type Laps } from '../race/rules';
import { trackById, TRACKS, type TrackId } from '../race/track';
import type { TaxiView } from '../taxi/taxi';
import { h, veil } from './dom';
import { kilometres, lapClock, racerName, trackName, trackShape, trackWay } from './race-look';

/** What the player chose the last time. */
export interface RaceChoice { track: TrackId; rivals: number; laps: Laps }
export interface RaceHost {
  readonly race: RaceView; readonly career: CareerView; readonly taxi: TaxiView; raceChoice: RaceChoice; /** The car on view, or the player's own, or a small one: the first that may race. */ readonly raceCar: CarId;
  /** Brings the track in and puts everybody on the grid; false when it could not be loaded. */
  startRace(setup: RaceSetup): Promise<boolean>;
  restartRace(): void;
  /** Ends the race and shows the main menu, or the choice of another race over it. From a race with friends it leads back to their room, unless the player leaves that too. */
  leaveRace(another?: boolean, room?: boolean): void;
}

/** Buttons of which one is pressed. */
export function choice<T extends string | number>(label: string, cls: string, all: readonly { value: T; face: (Node | string)[] }[], now: T, set: (v: T) => void) { const box = h('div', { class: cls, role: 'group', 'aria-label': label }); for (const { value, face } of all) box.append(h('button', { type: 'button', 'data-value': String(value), 'aria-pressed': String(value === now), click: (e) => { box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); set(value); } }, ...face)); return box; }
export const few = <T extends number>(ns: readonly T[]) => ns.map((n) => ({ value: n, face: [String(n)] }));
/** Every track with its shape, its length and the player's best lap. */
export const trackFaces = (career: CareerView) => TRACKS.map((track) => { const best = career.state.races[track.id]; return { value: track.id, face: [trackShape(track, 190, 118), h('b', {}, trackName(track)), h('em', {}, kilometres(track.len)), h('small', {}, trackWay(track)), h('small', { class: 'best' }, `${t('bestLap')}: ${best ? lapClock(best.bestLap) : t('noBest')}${best?.wins ? `. ${fill('wins', { n: best.wins })}` : ''}`)] }; });
/** Any car that may race, the slowest first. */
export const carSelect = (now: CarId, set: (id: CarId) => void) => h('select', { 'aria-label': t('raceCar'), change: (e) => set((e.target as HTMLSelectElement).value) }, ...CARS.filter((c) => canRace(c.id)).sort((a, b) => a.powerHp / a.mass - b.powerHp / b.mass).map((c) => h('option', { value: c.id, selected: c.id === now }, `${c.maker} ${c.name}, ${c.powerHp} ${t('hp')}`)));
/** Against whom: leads from one of the two dialogs to the other. */
export const rivalSwitch = (now: 'computer' | 'friends', other: () => void) => h('div', { class: 'seg rival-switch', role: 'group' }, ...(['computer', 'friends'] as const).map((k) => h('button', { type: 'button', class: `with-${k}`, 'aria-pressed': String(k === now), click: () => { if (k !== now) other(); } }, t(k === 'computer' ? 'withComputer' : 'withFriends'))));

/** Track, rivals, laps and car. */
export function raceDialog(host: RaceHost, close: () => void, friends: () => void): HTMLElement {
  const { career } = host, pick: RaceChoice & { car: CarId } = { ...USUAL, ...host.raceChoice, car: host.raceCar }; if (!trackById(pick.track)) pick.track = TRACKS[0].id;
  const win = h('p', { class: 'win' }), note = h('p', { class: 'warn', role: 'status', hidden: !host.taxi.shift }, t('raceEndsShift')), tell = () => { const p = prize((trackById(pick.track)!.len * pick.laps) / 1000, pick.rivals); win.textContent = fill('prizeUpTo', { sum: sum(p.money), xp: p.xp }); };
  const count = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i), then = <T>(set: (v: T) => void) => (v: T) => { set(v); tell(); };
  const tracks = choice(t('track'), 'tracks', trackFaces(career), pick.track, then((v) => (pick.track = v))), cars = carSelect(pick.car, (id) => (pick.car = id));
  const go = h('button', { type: 'button', class: 'go', click: async () => { go.disabled = true; go.textContent = t('comingToTrack'); const { car, ...rest } = pick; host.raceChoice = rest; if (await host.startRace({ ...pick })) return; go.disabled = false; go.textContent = t('toGrid'); note.textContent = t('raceFailed'); note.hidden = false; } }, t('toGrid')) as HTMLButtonElement;
  tell(); return veil(h('div', { class: 'panel race-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('race'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('race')), rivalSwitch('computer', friends), h('p', {}, t('raceIntro'))), h('div', { class: 'scroll' }, tracks,
      h('div', { class: 'terms' }, h('div', {}, h('span', {}, t('rivals')), choice(t('rivals'), 'seg', few(count(1, MAX_RIVALS)), pick.rivals, then((v) => (pick.rivals = v)))), h('div', {}, h('span', {}, t('laps')), choice(t('laps'), 'seg', few(LAPS), pick.laps, then((v) => (pick.laps = v)))), h('div', { class: 'car' }, h('span', {}, t('raceCar')), cars, h('small', {}, t('anyCar'))))),
    note, h('footer', {}, win, h('button', { type: 'button', class: 'plain', click: close }, t('close')), go)), close);
}

/** Everybody's place and time, the prize, and another go. Among friends it goes on changing until the last one is in. */
export class ResultsDialog {
  readonly el: HTMLElement; private shown = ''; private title = h('h2'); private rows = h('tbody'); private guess = h('p', { class: 'note' }, t('stillDriving'));
  constructor(private host: RaceHost) {
    const { outcome, track, setup } = host.race.heat!, { bestLap, record, money, xp } = outcome!, leave = () => host.leaveRace(), plain = (label: string, click: () => void, cls = '') => h('button', { type: 'button', class: `plain ${cls}`, click }, label), go = (label: string, click: () => void) => h('button', { type: 'button', class: 'go again', click }, label);
    this.el = veil(h('div', { class: 'panel race-results', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('finished'), tabindex: '-1' },
      h('header', {}, this.title, h('p', {}, trackName(track)), h('b', { class: 'prize' }, fill('prizeGot', { sum: sum(money), xp }))),
      ...(record ? [h('p', { class: 'record-lap' }, fill('newBest', { time: lapClock(bestLap) }))] : []),
      h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ...[t('placeNow'), t('driver'), t('raceCar'), t('bestLap'), t('raceTime')].map((k) => h('th', {}, k)))), this.rows)), this.guess,
      h('footer', {}, ...(setup.friends ? [plain(t('leaveRoom'), () => host.leaveRace(false, true), 'room-leave'), go(t('backToRoom'), leave)] : [plain(t('menu'), leave), plain(t('otherRace'), () => host.leaveRace(true), 'other'), go(t('again'), () => host.restartRace())]))), leave); this.update();
  }
  update() {
    const all = this.host.race.results(), place = all.findIndex((r) => r.who === null) + 1, rows = all.map((r) => ({ me: r.who === null, gone: r.gone, cells: [racerName(r.who), CARS.find((c) => c.id === r.car)!.name, r.best === null ? '' : lapClock(r.best), r.gone ? t('leftRace') : `${r.guess ? '≈ ' : ''}${lapClock(r.time)}`] })), now = JSON.stringify(rows); if (!place || now === this.shown) return; this.shown = now;
    this.title.className = place === 1 ? 'won' : ''; this.title.textContent = place === 1 ? t('resultWon') : fill('resultPlace', { n: place }); this.guess.hidden = !all.some((r) => r.guess && !r.gone);
    this.rows.replaceChildren(...rows.map(({ me, gone, cells }, i) => h('tr', { class: me ? 'me' : gone ? 'left' : undefined }, ...[String(i + 1), ...cells].map((c) => h('td', {}, c)))));
  }
}
