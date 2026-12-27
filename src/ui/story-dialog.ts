import { carById } from '../car/specs';
import type { CareerView } from '../career/commands';
import { CAST } from '../story/cast';
import { COMING, EPISODES } from '../story/episodes';
import { booksAt, type Books } from '../story/record';
import { DEBT, FLEET_PAY } from '../story/script';
import type { StoryView } from '../story/story';
import { fill, sum, t } from '../i18n';
import type { TaxiView } from '../taxi/taxi';
import { fact, h, veil } from './dom';
import { nameOf, portrait, say } from './story-look';
import type { StoryRoad } from './story-hud';

export interface StoryHost extends StoryRoad {
  readonly career: CareerView; readonly story: StoryView; readonly taxi: TaxiView;
  /** Stops the game to choose an episode. */
  chooseStory(): void;
  /** Brings the player to an episode; false when the city or the car could not be loaded. */
  startStory(episode: number, afresh?: boolean): Promise<boolean>;
  retryStory(): Promise<void>;
  /** Back to the main menu, or to the list of episodes over it. */
  leaveStory(list?: boolean): void;
}
const button = (cls: string, label: string, click: () => void) => h('button', { type: 'button', class: cls, click }, label) as HTMLButtonElement;
const reward = (i: number) => { const r = EPISODES[i].reward; return fill(r.car ? 'storyRewardCar' : 'storyReward', { sum: sum(r.money), n: r.xp, car: r.car ? carById(r.car).name : '' }); };
/** Debt, till and the fleet with its drivers. */
function books(b: Books) {
  const paid = 1 - b.debt / DEBT, fleet = b.fleet.map((f) => `${carById(f.car).name} (${nameOf(f.driver)})`).join(', ');
  return h('section', { class: 'story-books' }, h('dl', {}, fact(t('debt'), sum(b.debt)), fact(t('till'), sum(b.till)), fact(t('fleet'), fleet || t('fleetNone'))), h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${paid * 100}%` })), ...(b.fleet.length ? [h('small', {}, fill('fleetPays', { sum: sum(b.fleet.length * FLEET_PAY) }))] : []));
}

/** The episodes, how far the player is, and what the uncle still owes. */
export function storyDialog(host: StoryHost, close: () => void): HTMLElement {
  const { story } = host.career.state, note = h('p', { class: 'warn', role: 'status', hidden: !host.taxi.shift }, t('storyEndsShift')), next = Math.min(story.done, EPISODES.length - 1); let shown = next;
  const go = button('go', '', () => void start(false)), fresh = button('plain', t('freshEpisode'), () => void start(true)), about = h('div', { class: 'about' });
  const start = async (afresh: boolean) => { go.disabled = fresh.disabled = true; if (await host.startStory(shown, afresh)) return; go.disabled = fresh.disabled = false; note.textContent = t('storyFailedLoad'); note.hidden = false; };
  const list = h('ol', { class: 'episodes', 'aria-label': t('episodes') }, ...EPISODES.map((e, i) => { const state = i < story.done ? 'done' : i === story.done ? 'open' : 'locked'; return h('li', {}, h('button', { type: 'button', class: state, 'data-n': String(i), disabled: state === 'locked', click: () => show(i) }, h('i', {}, state === 'done' ? '✓' : String(i + 1)), h('span', {}, say(e.title)), ...(state === 'locked' ? [h('small', {}, t('episodeLocked'))] : i === story.done && story.step ? [h('small', {}, t('episodeUnderWay'))] : []))); }),
    ...COMING.map((title, i) => h('li', {}, h('div', { class: 'coming' }, h('i', {}, String(EPISODES.length + i + 1)), h('span', {}, say(title)), ...(i ? [] : [h('small', {}, t('comingSoon'))])))));
  const show = (i: number) => {
    shown = i; list.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n === String(i)))); const e = EPISODES[i], had = i < story.done, going = !had && story.step > 0, cast = [...new Set(e.steps.flatMap((s) => 'who' in s ? [s.who] : s.do === 'talk' ? s.lines.flatMap(([who]) => (who ? [who] : [])) : []))];
    about.replaceChildren(h('small', {}, fill('episodeN', { n: i + 1 })), h('h3', {}, say(e.title)), h('p', {}, say(e.about)), h('ul', { class: 'cast' }, ...cast.map((id) => h('li', {}, portrait(id), h('span', {}, nameOf(id), h('small', {}, say(CAST[id].role)))))), h('p', { class: 'win' }, had ? t('storyRewardHad') : reward(i)));
    go.textContent = t(had ? 'againEpisode' : going ? 'goOnEpisode' : 'beginEpisode'); fresh.hidden = !going;
  };
  show(next);
  return veil(h('div', { class: 'panel story-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('story'), tabindex: '-1' }, h('header', {}, h('h2', {}, t('story')), h('p', {}, t('storyIntro')), note), h('div', { class: 'scroll' }, h('div', { class: 'both' }, h('div', {}, list), h('div', { class: 'side' }, books(host.story.books), about))), h('footer', {}, h('p', {}, t('storySolo')), button('plain', t('menu'), close), fresh, go)), close);
}
/** The step was not done: once more from there, or from the beginning of the episode. */
export function storyFailedDialog(host: StoryHost): HTMLElement {
  const p = host.story.play!, s = host.story.task!, title = p.failure === 'late' ? t('storyLate') : p.failure === 'mood' ? t('passengerLeft') : p.failure === 'sour' ? t('storySour') : p.failure === 'caught' ? t('storyCaught') : p.failure === 'fuel' ? t('storyDry') : p.failure === 'beaten' ? t('storyBeaten') : s.do === 'drive' && s.care ? `${say(s.care)}: ${t('storyBroken').toLowerCase()}` : t('storyBroken');
  return veil(h('div', { class: 'panel story-end', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' }, h('small', {}, fill('episodeN', { n: p.episode + 1 })), h('h2', { class: 'lost' }, title), h('p', {}, t(p.failure === 'late' ? 'storyLateMore' : p.failure === 'caught' ? 'storyCaughtMore' : p.failure === 'fuel' ? 'storyDryMore' : p.failure === 'beaten' ? 'storyBeatenMore' : 'storyMoodMore')),
    h('footer', {}, button('plain', t('leaveStory'), () => host.leaveStory()), button('plain', t('freshEpisode'), () => void host.startStory(p.episode, true)), button('go', t('retryStep'), () => void host.retryStory()))), () => host.leaveStory());
}
/** The episode is over: what it brought, and on to the next one. */
export function storyDoneDialog(host: StoryHost): HTMLElement {
  const { episode, reward: got } = host.story.play!, last = episode + 1 >= EPISODES.length, title = say(EPISODES[episode].title);
  return veil(h('div', { class: 'panel story-end', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('episodeOver'), tabindex: '-1' }, h('small', {}, `${fill('episodeN', { n: episode + 1 })}: ${title}`), h('h2', {}, t('episodeOver')), ...(got ? [h('p', { class: 'won' }, `+${sum(got.money)}, +${got.xp} XP`)] : []), ...(got?.car ? [h('p', {}, fill('carGiven', { car: carById(got.car).name }))] : []), books(booksAt(episode + 1, 0)), h('p', {}, last ? t(COMING.length ? 'storySoFar' : 'storyAll') : say(EPISODES[episode + 1].about)),
    h('footer', {}, button('plain', t('menu'), () => host.leaveStory()), last ? button('go', t('episodes'), () => host.leaveStory(true)) : button('go', `${t('nextEpisode')}: ${say(EPISODES[episode + 1].title)}`, () => void host.startStory(episode + 1)))), () => host.leaveStory());
}
