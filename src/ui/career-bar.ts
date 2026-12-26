import type { CareerView } from '../career/commands';
import { LOW_FUEL_KM, POINTS_LIMIT, POINTS_WARNING } from '../career/rules';
import { sum, t } from '../i18n';
import { h } from './dom';
import { condition } from './repair-panel';

export interface Readout { label: string; value: string; tone?: 'bad' }
/** What the strip shows, left to right, while driving and in the menu. */
const READOUTS: ((c: CareerView) => Readout)[] = [
  (c) => ({ label: t('money'), value: sum(c.state.money) }),
  (c) => ({ label: t('level'), value: String(c.level) }),
  (c) => !c.state.licence ? { label: t('licence'), value: t('away'), tone: 'bad' } : ({ label: t('penaltyPoints'), value: `${c.state.penaltyPoints} / ${POINTS_LIMIT}`, tone: c.state.penaltyPoints >= POINTS_WARNING ? 'bad' : undefined }),
  (c) => ({ label: t('fuel'), value: `${Math.ceil((c.car.fuel / c.tank(c.car.fuelKind)) * 100)}%`, tone: c.range() < LOW_FUEL_KM ? 'bad' : undefined }),
  (c) => { const { value, bad } = condition(c); return { label: t('condition'), value, tone: bad ? 'bad' : undefined }; },
];

/** One strip, moved between the menu and the driving screen. */
export class CareerBar {
  readonly el = h('dl', { class: 'panel career' }); private shown = '';
  update(c: CareerView) {
    const all = READOUTS.map((r) => r(c)), key = JSON.stringify(all); if (key === this.shown) return; this.shown = key;
    this.el.replaceChildren(...all.map((r) => h('div', { class: r.tone }, h('dt', {}, r.label), h('dd', {}, r.value))));
  }
}
