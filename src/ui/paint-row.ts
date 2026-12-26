import { carById } from '../car/specs';
import type { CareerCommand, CareerView, Refusal } from '../career/commands';
import type { CarId } from '../career/rules';
import { fill, sum, t } from '../i18n';
import { h } from './dom';

export interface PaintHost {
  readonly career: CareerView; readonly viewed: CarId; command(c: CareerCommand): Refusal['reason'] | null;
  /** The colour the car on show only tries on, not paid for; null when it wears its own. */
  readonly tried: number | null; tryColor(color: number | null): void;
}

/** The colours for the player's car. A click shows one on the car, a second button pays for it. */
export class PaintRow {
  readonly el = h('div', { class: 'row paint' });
  private swatches: { color: number; button: HTMLElement }[]; private deal = h('div', { class: 'deal', role: 'status' }); private drawn = ''; private done = false;
  constructor(private host: PaintHost) {
    this.swatches = carById(host.viewed).colors.map((color) => ({ color, button: h('button', { type: 'button', style: `background:#${color.toString(16).padStart(6, '0')}`, click: () => { this.done = false; host.tryColor(color === this.own ? null : color); this.update(); } }) }));
    this.el.append(h('span', {}, t('color')), h('div', { class: 'swatches', role: 'group', 'aria-label': t('color') }, ...this.swatches.map((s) => s.button)), this.deal); this.update();
  }
  private get own() { const { career, viewed } = this.host; return career.state.cars[viewed]?.color; }
  /** Money may change while the menu is open, as when a fine is paid. */
  update() {
    const { career, tried, viewed } = this.host, { own } = this, { money } = career.state, key = [own, tried, money, this.done].join(); if (key === this.drawn) return; this.drawn = key;
    this.swatches.forEach(({ color, button }, i) => { button.setAttribute('aria-pressed', String(color === (tried ?? own))); button.classList.toggle('own', color === own); button.setAttribute('aria-label', `${t('color')} ${i + 1}${color === own ? `, ${t('colorNow')}` : ''}`); });
    const cost = career.paintCost(viewed), short = cost - money;
    this.deal.replaceChildren(...(tried === null ? [h('p', { class: this.done ? 'good' : '' }, this.done ? t('painted') : fill('paintHint', { sum: sum(cost) }))]
      : short > 0 ? [h('p', { class: 'warn' }, `${fill('priceIs', { sum: sum(cost) })}. ${fill('lackMoney', { sum: sum(short) })}`)]
      : [h('p', {}, t('paintTried')), h('button', { type: 'button', class: 'pay', click: () => this.pay(tried) }, fill('paintCar', { sum: sum(cost) }))]));
  }
  private pay(color: number) {
    this.done = this.host.command({ do: 'paint', id: this.host.viewed, color }) === null; this.update();
    // The button is gone; the keyboard goes on from the new colour.
    this.swatches.find((s) => s.color === color)?.button.focus();
  }
}
