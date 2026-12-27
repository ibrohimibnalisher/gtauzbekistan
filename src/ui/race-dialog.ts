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
  readonly race: RaceView; readonly career: CareerView; readonly taxi: TaxiView; readonly viewed: CarId; raceChoice: RaceChoice;
  /** Brings the track in and puts everybody on the grid; false when it could not be loaded. */
  startRace(setup: RaceSetup): Promise<boolean>;
  restartRace(): void;
  /** Ends the race and shows the main menu, or the choice of another race over it. */
  leaveRace(another?: boolean): void;
}

/** Track, rivals, laps and car. */
export function raceDialog(host: RaceHost, close: () => void): HTMLElement {
  const { career } = host, pick: RaceChoice & { car: CarId } = { ...USUAL, ...host.raceChoice, car: canRace(host.viewed) ? host.viewed : career.state.current }; if (!trackById(pick.track)) pick.track = TRACKS[0].id; if (!canRace(pick.car)) pick.car = 'tikan';
  const win = h('p', { class: 'win' }), note = h('p', { class: 'warn', role: 'status', hidden: !host.taxi.shift }, t('raceEndsShift')), tell = () => { const p = prize((trackById(pick.track)!.len * pick.laps) / 1000, pick.rivals); win.textContent = fill('prizeUpTo', { sum: sum(p.money), xp: p.xp }); };
  /** Buttons of which one is pressed. */
  const choice = <T extends string | number>(label: string, cls: string, all: readonly { value: T; face: (Node | string)[] }[], now: T, set: (v: T) => void) => { const box = h('div', { class: cls, role: 'group', 'aria-label': label }); for (const { value, face } of all) box.append(h('button', { type: 'button', 'data-value': String(value), 'aria-pressed': String(value === now), click: (e) => { set(value); box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); tell(); } }, ...face)); return box; };
  const tracks = choice(t('track'), 'tracks', TRACKS.map((track) => { const best = career.state.races[track.id]; return { value: track.id, face: [trackShape(track, 190, 118), h('b', {}, trackName(track)), h('em', {}, kilometres(track.len)), h('small', {}, trackWay(track)), h('small', { class: 'best' }, `${t('bestLap')}: ${best ? lapClock(best.bestLap) : t('noBest')}${best?.wins ? `. ${fill('wins', { n: best.wins })}` : ''}`)] }; }), pick.track, (v) => (pick.track = v));
  const count = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i), few = <T extends number>(ns: readonly T[]) => ns.map((n) => ({ value: n, face: [String(n)] }));
  const cars = h('select', { 'aria-label': t('raceCar'), change: (e) => { pick.car = (e.target as HTMLSelectElement).value; } }, ...CARS.filter((c) => canRace(c.id)).sort((a, b) => a.powerHp / a.mass - b.powerHp / b.mass).map((c) => h('option', { value: c.id, selected: c.id === pick.car }, `${c.maker} ${c.name}, ${c.powerHp} ${t('hp')}`)));
  const go = h('button', { type: 'button', class: 'go', click: async () => { go.disabled = true; go.textContent = t('comingToTrack'); const { car, ...rest } = pick; host.raceChoice = rest; if (await host.startRace({ ...pick })) return; go.disabled = false; go.textContent = t('toGrid'); note.textContent = t('raceFailed'); note.hidden = false; } }, t('toGrid')) as HTMLButtonElement;
  tell(); return veil(h('div', { class: 'panel race-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('race'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('race')), h('p', {}, t('raceIntro'))), h('div', { class: 'scroll' }, tracks,
      h('div', { class: 'terms' }, h('div', {}, h('span', {}, t('rivals')), choice(t('rivals'), 'seg', few(count(1, MAX_RIVALS)), pick.rivals, (v) => (pick.rivals = v))), h('div', {}, h('span', {}, t('laps')), choice(t('laps'), 'seg', few(LAPS), pick.laps, (v) => (pick.laps = v))), h('div', { class: 'car' }, h('span', {}, t('raceCar')), cars, h('small', {}, t('anyCar'))))),
    note, h('footer', {}, win, h('button', { type: 'button', class: 'plain', click: close }, t('close')), go)), close);
}

/** Everybody's place and time, the prize, and another go. */
export function resultsDialog(host: RaceHost): HTMLElement {
  const { race } = host, { outcome, track } = race.heat!, all = race.results(), leave = () => host.leaveRace(), { place, bestLap, record, money, xp } = outcome!;
  const again = h('button', { type: 'button', class: 'go again', click: () => host.restartRace() }, t('again'));
  return veil(h('div', { class: 'panel race-results', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('finished'), tabindex: '-1' },
    h('header', {}, h('h2', { class: place === 1 ? 'won' : '' }, place === 1 ? t('resultWon') : fill('resultPlace', { n: place })), h('p', {}, trackName(track)), h('b', { class: 'prize' }, fill('prizeGot', { sum: sum(money), xp }))),
    ...(record ? [h('p', { class: 'record-lap' }, fill('newBest', { time: lapClock(bestLap) }))] : []),
    h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ...[t('placeNow'), t('driver'), t('raceCar'), t('bestLap'), t('raceTime')].map((k) => h('th', {}, k)))), h('tbody', {}, ...all.map((r, i) => h('tr', { class: r.who === null ? 'me' : undefined }, h('td', {}, String(i + 1)), h('td', {}, racerName(r.who)), h('td', {}, CARS.find((c) => c.id === r.car)!.name), h('td', {}, r.best === null ? '' : lapClock(r.best)), h('td', {}, `${r.guess ? '≈ ' : ''}${lapClock(r.time)}`)))))),
    ...(all.some((r) => r.guess) ? [h('p', { class: 'note' }, t('stillDriving'))] : []),
    h('footer', {}, h('button', { type: 'button', class: 'plain', click: leave }, t('menu')), h('button', { type: 'button', class: 'plain other', click: () => host.leaveRace(true) }, t('otherRace')), again)), leave);
}
