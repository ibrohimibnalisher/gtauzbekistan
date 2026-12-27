import { fill, li, meters, sum, t, type Key } from '../i18n';
import { OFFER_SECONDS, SERVICES } from '../taxi/rules';
import { standing } from '../taxi/record';
import type { Order, Phase, Shift } from '../taxi/taxi';
import { h } from './dom';
import type { TaxiHost } from './taxi-dialog';
import { brandOf, clock, engaged, meal, person } from './taxi-look';

/** Steps of the practice order, in the order they come. */
const STEPS: Phase[] = ['waiting', 'offer', 'pickup', 'boarding', 'trip', 'leaving'];
const button = (label: string, cls: string, click: () => void, key?: string) => h('button', { type: 'button', class: cls, click: (e) => { (e.currentTarget as HTMLElement).blur(); click(); } }, ...(key ? [h('kbd', {}, key)] : []), label);

/** The order on the driving screen: what is asked, what it pays, and how the passenger feels. */
export class TaxiCard {
  readonly el = h('div', { class: 'panel taxi-card', hidden: true }); private drawn = ''; private asking = false; private bar: HTMLElement | null = null; private clock: HTMLElement | null = null; private mood: HTMLElement | null = null;
  constructor(private host: TaxiHost, private choose: () => void) {}
  /** Draws the card anew when what it says has changed; the bars and the clock move without that. */
  update() {
    const { taxi, career } = this.host, s = taxi.shift; this.el.hidden = !s; if (!s) { this.drawn = ''; return; }
    if (!engaged(taxi)) this.asking = false;
    const pause = s.phase === 'waiting' && s.wait > 20 ? Math.ceil(s.wait) : 0, key = [s.service, s.phase, s.order?.id, taxi.held, this.asking, taxi.cancelStars, pause, s.done, career.state.licence].join();
    if (key !== this.drawn) { this.drawn = key; this.draw(s, pause); }
    if (this.bar) this.bar.style.width = `${100 * (s.phase === 'offer' ? s.wait / OFFER_SECONDS : s.progress)}%`;
    if (this.clock && s.clock !== null) { const late = s.clock < 0; this.clock.textContent = `${t(late ? 'lateBy' : 'timeLeft')}: ${clock(Math.abs(s.clock))}`; this.clock.className = `clock ${late ? 'bad' : s.clock < 20 ? 'near' : ''}`; }
    if (this.mood) { const m = Math.round(s.mood); this.mood.style.setProperty('--share', `${m}%`); this.mood.dataset.tone = m >= 65 ? 'good' : m >= 45 ? 'fair' : 'bad'; this.mood.querySelector('b')!.textContent = String(m); }
  }
  private draw(s: Shift, pause: number) {
    this.bar = this.clock = this.mood = null; this.el.style.setProperty('--brand', s.service ? SERVICES[s.service].color : '#f3ead7'); this.el.dataset.phase = s.phase;
    const { rating } = s.service ? standing(this.host.career.state.taxi, s.service) : { rating: null };
    this.el.replaceChildren(h('header', {}, h('b', {}, brandOf(this.host.taxi)), ...(rating === null ? [] : [h('span', {}, `★ ${rating.toFixed(1)}`)])), ...this.body(s, pause), ...(s.service === null ? this.lesson(s) : []));
  }
  private body(s: Shift, pause: number): HTMLElement[] {
    const o = s.order, title = (k: Key) => h('h3', {}, t(k)), food = o?.kind === 'food', progress = () => h('div', { class: 'meter', 'aria-hidden': 'true' }, (this.bar = h('i')));
    switch (s.phase) {
      case 'waiting': return [title('waitingOrder'), ...(s.service ? [h('p', {}, this.host.taxi.held ? t('heldMore') : pause ? fill('pausedMore', { n: pause }) : t('waitingMore'))] : []), ...(s.done ? [h('p', {}, fill('shiftTotal', { n: s.done, sum: sum(s.earned) }))] : []), ...(s.service ? [button(t('endWork'), 'plain', () => this.host.endWork())] : [])];
      case 'offer': return [h('div', { class: 'fare' }, title('newOrder'), h('strong', {}, sum(o!.fare))), this.customer(o!), this.way(o!), progress(), h('div', { class: 'two' }, button(t('accept'), 'go', () => this.host.acceptOrder(), 'Y'), button(t('another'), 'plain', () => this.host.skipOrder(), 'N'))];
      case 'pickup': return [title(food ? 'toCafe' : 'toPassenger'), this.customer(o!), h('p', { class: 'at green' }, o!.from.name[li()]), ...(s.service ? [h('p', {}, t('stopAtGreen'))] : []), ...this.cancel()];
      case 'boarding': return [title(food ? 'loadingMeal' : 'gettingIn'), progress(), ...(s.service ? [h('p', {}, t('standStill'))] : [])];
      case 'trip': return [title('onTheWay'), h('p', { class: 'at orange' }, o!.to.name[li()]), (this.mood = h('div', { class: 'mood' }, h('span', {}, t(food ? 'mealState' : 'mood')), h('b'), h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i')))), ...(o!.seconds === null ? [] : [(this.clock = h('p', { class: 'clock' }))]), ...(o!.wish ? [h('p', { class: 'wish' }, `${person(o!)}: ${t(`wish_${o!.wish}`)}`)] : []), ...(s.service ? [h('p', {}, t('stopAtOrange'))] : []), ...this.cancel()];
      case 'leaving': return [title(food ? 'handing' : 'gettingOut'), progress(), ...(s.service ? [h('p', {}, t('standStill'))] : [])];
      case 'quit': return [title('wantsOut'), h('p', {}, t('wantsOutMore')), progress()];
      case 'practised': return [title('practiceOver'), button(t('chooseService'), 'go', this.choose), button(t('practiceAgain'), 'plain', () => this.host.work(null)), button(t('endWork'), 'plain', () => this.host.endWork())];
    }
  }
  private customer(o: Order) { return h('p', { class: 'wish' }, o.kind === 'food' ? meal(o) : `${person(o)}. ${t(`wish_${o.wish!}`)}`); }
  private way(o: Order) {
    const line = (k: Key, name: string, m: number, tone: string) => h('div', { class: `at ${tone}` }, h('span', {}, t(k)), h('b', {}, name), h('em', {}, meters(m)));
    return h('div', { class: 'way' }, line('fromPlace', o.from.name[li()], o.toPickup, 'green'), line('toPlace', o.to.name[li()], o.way, 'orange'), ...(o.seconds === null ? [] : [h('p', {}, `${t('inTime')}: ${clock(o.seconds)}`)]));
  }
  /** The first press says what giving up costs, the second does it. */
  private cancel(): HTMLElement[] {
    const ask = (on: boolean) => { this.asking = on; this.update(); }, n = this.host.taxi.cancelStars;
    if (this.host.taxi.shift!.service === null) return [];
    if (!this.asking) return [button(t('cancelOrder'), 'plain small', () => ask(true))];
    return [h('p', { class: 'warn', role: 'alert' }, n === null ? t('cancelNowFree') : fill('cancelNow', { n })), h('div', { class: 'two' }, button(t('yesCancel'), 'plain danger', () => { this.asking = false; this.host.cancelOrder(); }), button(t('noKeep'), 'plain', () => ask(false)))];
  }
  private lesson(s: Shift): HTMLElement[] {
    if (s.phase === 'practised') return [h('p', { class: 'lesson' }, t('learn_done'))];
    const n = STEPS.indexOf(s.phase); return [h('p', { class: 'lesson' }, ...(n < 0 ? [] : [h('b', {}, fill('step', { n: n + 1 }))]), t(`learn_${s.phase}`)), button(t('practiceSkip'), 'plain small', () => this.host.endWork())];
  }
}
