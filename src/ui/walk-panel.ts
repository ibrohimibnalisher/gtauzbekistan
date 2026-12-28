import type { CareerView } from '../career/commands';
import type { SimEvent } from '../sim';
import { fill, li, sum, t, type Key } from '../i18n';
import { CARS, carById } from '../car/specs';
import { GOODS } from '../walk/goods';
import type { Chance, Walker } from '../walk/walker';
import { h } from './dom';
import type { Notice } from './notices';

export interface WalkHost { act(a: 'door'): void; readonly walker: Walker | null; readonly chance: Chance | null; /** Null when it was bought, otherwise why not. */ buyGood(id: string): string | null; readonly career: CareerView }
const DO: Record<Exclude<Chance['do'], 'buy' | 'takeCar'>, Key> = { leaveCar: 'doLeaveCar', getIn: 'doGetIn', goIn: 'doGoIn', goOut: 'doGoOut', goUp: 'doGoUp', goDown: 'doGoDown' };

/** On foot: what the door key would do now, how much strength is left, and what is for sale at the till. */
export class WalkPanel {
  readonly el: HTMLElement; private word = h('span'); private act: HTMLElement; private bar = h('i'); private strength: HTMLElement; private shop: HTMLElement; private hint: HTMLElement; private shown = ''; private stock = ''; private still = 0; private buttons: HTMLButtonElement[] = [];
  constructor(private host: WalkHost) {
    this.act = h('button', { class: 'door', type: 'button', hidden: true, click: (e) => { (e.currentTarget as HTMLElement).blur(); host.act('door'); } }, h('kbd', {}, 'E'), this.word);
    this.strength = h('div', { class: 'strength', hidden: true }, h('small', {}, t('strength')), h('div', { 'aria-hidden': 'true' }, this.bar)); this.shop = h('div', { class: 'panel till', hidden: true }); this.hint = h('p', { class: 'hint', hidden: true }, t('shopHint'));
    this.el = h('div', { class: 'walk' }, this.act, this.hint, this.strength, this.shop);
  }
  /** `kmh` keeps the way out of the car off the screen while it only waits at a light. */
  update(dt: number, kmh: number) {
    const { walker: w, chance: c } = this.host; this.still = w || kmh > 1 ? 0 : this.still + dt; const say = c && c.do !== 'buy' && (w || this.still > 1.2) ? c : null, key = say ? say.do + (say.do === 'goIn' ? say.venue.id : say.do === 'takeCar' ? `${say.car.kind}${!!say.car.own}` : '') : '';
    if (key !== this.shown) { this.shown = key; this.act.hidden = !say; if (say) this.word.textContent = say.do === 'goIn' ? fill('doGoIn', { place: say.venue.name }) : say.do === 'takeCar' ? say.car.own ? t('doTakeOwn') : fill('doTakeCar', { car: CARS[say.car.kind].name }) : t(DO[say.do as 'getIn']); }
    this.el.parentElement?.classList.toggle('afoot', !!w); this.strength.hidden = !w; if (w) this.bar.style.width = `${w.breath * 100}%`;
    const kind = w?.inside?.venue.kind, sells = !!kind && !!GOODS[kind], stock = c?.do === 'buy' && sells ? `${kind} ${this.host.career.state.money}` : ''; this.hint.hidden = !sells || !!stock || !!say; if (stock !== this.stock) { this.stock = stock; this.fill(w?.inside?.venue.name ?? '', stock ? GOODS[kind!]! : []); }
  }
  /** The number keys buy too. */
  pick(n: number) { if (this.stock) this.buttons[n - 1]?.click(); }
  private fill(name: string, goods: NonNullable<(typeof GOODS)['food']>) {
    const { money } = this.host.career.state; this.shop.hidden = !goods.length; this.buttons = goods.map((g, i) => h('button', { type: 'button', disabled: g.price > money, click: (e) => { (e.currentTarget as HTMLElement).blur(); this.host.buyGood(g.id); } }, h('kbd', {}, String(i + 1)), h('span', {}, g.name[li()], h('small', {}, t(g.coat === undefined ? 'givesStrength' : 'newClothes'))), h('b', {}, sum(g.price))) as HTMLButtonElement);
    this.shop.replaceChildren(...(goods.length ? [h('h2', {}, name), ...this.buttons, ...(goods[0].price > money ? [h('p', {}, t('short'))] : [])] : []));
  }
}
/** The words for what happened on foot. */
export function walkNotice(e: SimEvent): Notice | null {
  if (e.type === 'tookCar') return e.own ? null : { title: fill('tookCar', { car: carById(e.car).name }), text: t('tookCarMore'), seconds: 5 }; if (e.type === 'carGone') return { title: t('carGone'), seconds: 2.6 };
  if (e.type === 'tooFast') return { title: t('stopFirst'), seconds: 2.6 }; if (e.type === 'doorsBlocked') return { title: t('doorsBlocked'), seconds: 3 }; return e.type === 'bought' ? { title: fill('bought', { what: e.good.name[li()] }), seconds: 2.6 } : null;
}
