import { fill, meters, sum, t } from '../i18n';
import type { Chance, Walker } from '../walk/walker';
import { EPISODES } from '../story/episodes';
import type { Line } from '../story/script';
import type { StoryView } from '../story/story';
import { h } from './dom';
import { nameOf, portrait, roleOf, say, words } from './story-look';
import { clock } from './taxi-look';

export interface StoryRoad { readonly story: StoryView; readonly walker: Walker | null; readonly chance: Chance | null; me(): { x: number; z: number }; storyNext(): void; storyPick(answer: number): void; storySkip(): void }
/** Milliseconds before the next line may be asked for: a key held down does not run through the talk. */
const PAUSE = 220;

/** An episode on the driving screen: what to do now, how it is going, and what people say. */
export class StoryHud {
  readonly card = h('div', { class: 'panel taxi-card story-card' });
  private who = h('div', { class: 'face' }); private name = h('b'); private role = h('small'); private text = h('p'); private next: HTMLElement; private skip: HTMLElement; private since = 0;
  readonly talk: HTMLElement; private drawn = ''; private line: Line | null = null; private picks = h('div', { class: 'picks' }); private fuel: HTMLElement | null = null; private far: HTMLElement | null = null; private clock: HTMLElement | null = null; private tail: HTMLElement | null = null; private meter: HTMLElement | null = null;
  constructor(private host: StoryRoad) {
    this.next = h('button', { type: 'button', class: 'go next', click: () => this.onward() }, t('sayNext')); this.skip = h('button', { type: 'button', class: 'skip', click: (e) => { e.stopPropagation(); host.storySkip(); } }, t('saySkip'));
    this.talk = h('div', { class: 'panel story-talk', role: 'dialog', 'aria-live': 'polite', hidden: true, click: (e) => { if (e.target !== this.next) this.onward(); } }, this.who, h('div', { class: 'said' }, h('header', {}, this.name, this.role), this.text), h('div', { class: 'acts' }, this.skip, this.next), this.picks);
  }
  private onward() { if (this.host.story.play?.phase !== 'talk' || performance.now() - this.since < PAUSE) return; this.host.storyNext(); }
  update(paused = false) {
    const { story } = this.host, p = story.play; if (!p) return; const hud = this.card.parentElement; hud?.classList.toggle('talking', story.still); this.say(story.said, story.still, paused);
    const { debt, till } = story.books, w = this.host.walker, ride = p.phase === 'pickup' || p.phase === 'boarding' || p.phase === 'trip' || p.phase === 'leaving' || p.phase === 'quit', needs = !story.goal ? '' : w && p.phase !== 'walk' ? 'getInCar' : !w && p.phase === 'walk' ? 'getOutCar' : '';
    const key = [p.episode, p.step, p.phase, needs, debt, till, p.tail !== null].join(); if (key !== this.drawn) { this.drawn = key; this.draw(needs, ride); }
    if (this.far && story.goal) { const at = this.host.me(); this.far.textContent = meters(Math.hypot(story.goal.x - at.x, story.goal.z - at.z)); }
    if (this.tail && p.tail !== null) this.tail.textContent = fill('tailAway', { far: meters(p.tail) });
    if (this.clock && p.clock !== null) { this.clock.textContent = `${t(p.clock < 0 ? 'lateBy' : 'timeLeft')}: ${clock(Math.abs(p.clock))}`; this.clock.className = `clock ${p.clock < 0 ? 'bad' : p.clock < 20 ? 'near' : ''}`; }
    if (this.fuel && p.fuel !== null) this.fill(this.fuel, p.fuel, 40, 20);
    if (this.meter && p.mood !== null) this.fill(this.meter, p.mood, 65, 45);
  }
  private fill(el: HTMLElement, share: number, good: number, fair: number) {
    const m = Math.round(share); el.style.setProperty('--share', `${m}%`); el.dataset.tone = m >= good ? 'good' : m >= fair ? 'fair' : 'bad'; el.querySelector('b')!.textContent = String(m);
  }
  /** What is said now: in a box that waits for an answer, or on the way as a line that passes by. */
  private say(line: Line | null, waits: boolean, paused: boolean) {
    this.talk.hidden = !line; if (line && waits && !paused && document.activeElement === document.body) this.next.focus({ preventScroll: true });
    if (line === this.line) return; this.line = line; if (!line) return; const [who] = line, { story } = this.host; this.since = performance.now();
    this.talk.classList.toggle('passing', !waits); this.talk.classList.toggle('told', !who); this.ask(); this.who.replaceChildren(...(who ? [portrait(who)] : [])); this.name.textContent = who ? nameOf(who) : ''; this.role.textContent = who ? roleOf(who, !waits || story.present?.who === who || !story.present?.talking && who === 'jahongir') : ''; this.text.textContent = words(line);
  }
  /** The answers to a question of a repair, each under its number. */
  private ask() {
    const { story } = this.host, s = story.task, fix = s?.do === 'fix' && story.play!.phase === 'fix' ? s : null; this.talk.classList.toggle('asking', !!fix); this.picks.replaceChildren(...(fix ? fix.asks[story.play!.line].answers.map((a, i) => h('button', { type: 'button', click: (e) => { e.stopPropagation(); if (performance.now() - this.since >= PAUSE) this.host.storyPick(i); } }, h('kbd', {}, String(i + 1)), say(a))) : []));
  }
  private draw(needs: '' | 'getInCar' | 'getOutCar', ride: boolean) {
    const { story } = this.host, p = story.play!, s = story.task, { debt, till } = story.books; this.far = this.fuel = this.clock = this.meter = this.tail = null; this.card.hidden = !s || story.still; if (!s) return; this.card.dataset.phase = 'story';
    const body: HTMLElement[] = [], title = (x: string) => body.push(h('h3', {}, x)), at = (tone: string, x: string) => body.push(h('p', { class: `at ${tone}` }, x, ' ', (this.far = h('em'))));
    if (needs) { title(t(needs)); body.push(h('p', {}, h('kbd', {}, 'E'), t(needs === 'getInCar' ? 'doGetIn' : 'doLeaveCar'))); }
    else if (s.do === 'drive' || s.do === 'walk') { title(p.tail === null ? say(s.task) : t('loseTail')); at('orange', s.do === 'walk' ? nameOf(s.who) : say(s.to.name)); }
    else if (s.do === 'ride') {
      const name = nameOf(s.who); if (p.phase === 'quit') { title(t('wantsOut')); body.push(h('p', { class: 'warn' }, t('wantsOutMore'))); }
      else if (p.phase === 'boarding' || p.phase === 'leaving') { title(t(p.phase === 'boarding' ? 'gettingIn' : 'gettingOut')); body.push(h('p', {}, t('standStill'))); }
      else { const there = p.phase === 'trip'; title(fill(there ? 'bringTo' : 'fetch', { who: name })); at(there ? 'orange' : 'green', say((there ? s.to : s.from).name)); body.push(h('p', { class: 'wish' }, `${t(`wish_${s.wish}`)}.${s.fare ? ` ${sum(s.fare)}` : ''}`)); }
    }
    if (p.tail !== null) body.push((this.tail = h('p', { class: 'clock near' })));
    if (p.clock !== null && !(ride && p.phase === 'pickup')) body.push((this.clock = h('p', { class: 'clock' })));
    const meter = (label: string) => { const el = h('div', { class: 'mood' }, h('span', {}, label), h('b'), h('div', { class: 'meter' }, h('i'))); body.push(el); return el; }; if (p.fuel !== null) this.fuel = meter(t('fuelLeft'));
    if (p.mood !== null && p.phase !== 'quit') this.meter = meter(s.do === 'drive' && s.care ? say(s.care) : s.do === 'ride' && s.least ? fill('leastMood', { n: s.least }) : t('mood'));
    this.card.replaceChildren(h('header', {}, h('b', {}, fill('episodeN', { n: p.episode + 1 })), h('span', {}, say(EPISODES[p.episode].title))), ...body, h('dl', { class: 'books' }, ...[[t('debt'), sum(debt)], [t('till'), sum(till)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))));
  }
}
