import type { CareerCommand, CareerView, Refusal } from '../career/commands';
import type { Fine } from '../career/career';
import { DAY_SECONDS, LICENCE_RETURN_DAYS, POINTS_LIMIT, POINTS_WARNING, type Offence } from '../career/rules';
import { days, fill, li, sum, t, type Key } from '../i18n';
import { h } from './dom';

const KINDS: Record<Offence, Key> = { speeding: 'kindSpeeding', redLight: 'kindRedLight', ignoredStop: 'kindIgnoredStop' };
const DAY_MINUTES = DAY_SECONDS / 60;
/** Whole game days, rounded down so that nobody waits too long; the last day is counted in minutes at the wheel. */
const span = (d: number) => d >= 1 ? days(Math.floor(d)) : fill('driving', { n: Math.max(1, Math.ceil(d * DAY_MINUTES)) });

/** Opens the fines; shows how many wait to be paid. */
export class FinesButton {
  readonly el: HTMLElement; private count = h('b', { class: 'count' });
  constructor(open: () => void) { this.el = h('button', { class: 'plain fines-open', type: 'button', click: open }, t('finesAndLicence'), this.count); }
  update(c: CareerView) { const n = c.state.fines.length; this.count.hidden = !n; this.count.textContent = String(n); }
}

/** The list of open fines and the state of the licence. `command` returns why the core refused, or null. */
export function finesDialog(career: CareerView, command: (c: CareerCommand) => Refusal['reason'] | null, close: () => void): HTMLElement {
  const box = h('div', { class: 'panel fines', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('finesAndLicence'), tabindex: '-1' });
  // Esc goes one step back, not straight to the road.
  const veil = h('div', { class: 'veil', keydown: (e) => { if ((e as KeyboardEvent).code === 'Escape') { e.stopPropagation(); close(); } } }, box);
  const said = h('p', { class: 'said', role: 'status' });
  const pay = (c: CareerCommand, due: number) => { const no = command(c); said.textContent = no ? t('short') : fill('paid', { sum: sum(due) }); draw(); box.focus(); };
  const button = (label: string, cls: string, due: number, c: CareerCommand) => h('button', { type: 'button', class: cls, disabled: due > career.state.money, click: () => pay(c, due) }, label);
  const row = (f: Fine) => {
    const due = career.fineDue(f.id), off = career.fineDiscount(f.id), age = career.state.day - f.day, poor = due > career.state.money;
    return h('li', {},
      h('div', {}, h('b', {}, t(KINDS[f.offence])), h('span', {}, [f.street[li()], age < 1 ? t('writtenToday') : fill('writtenAgo', { time: days(Math.floor(age)) })].filter(Boolean).join(', ')),
        ...(f.offence === 'speeding' ? [h('span', {}, `${f.kmh} ${t('kmh')}, ${t('allowed')} ${f.limit}`)] : []),
        h('span', { class: off ? 'off' : '' }, off ? fill('discountLeft', { share: Math.round(off.share * 100), time: span(off.daysLeft) }) : t('noDiscount'))),
      h('div', { class: 'due' }, h('b', {}, sum(due)), ...(off ? [h('s', {}, sum(f.amount))] : []), button(t('pay'), 'plain', due, { do: 'payFine', id: f.id }), ...(poor ? [h('small', {}, t('short'))] : [])));
  };
  const licence = () => {
    const { licence: held, penaltyPoints: p } = career.state, back = career.licenceBackIn, risk = p >= POINTS_WARNING;
    const pips = h('div', { class: 'pips', 'aria-hidden': 'true' }, ...Array.from({ length: POINTS_LIMIT }, (_, i) => h('i', { class: i < p ? 'on' : '' })));
    return h('section', { class: `licence ${held && !risk ? '' : 'bad'}` }, h('h3', {}, t(!held ? 'licenceAway' : risk ? 'licenceAtRisk' : 'licenceHeld')), h('p', { class: 'points' }, `${t('penaltyPoints')}: ${p} / ${POINTS_LIMIT}`), pips,
      ...(held ? [h('p', {}, fill('limitMeaning', { n: POINTS_LIMIT }))] : [h('p', {}, t('awayMeaning')), h('p', {}, back === null ? fill('howBack', { n: LICENCE_RETURN_DAYS * DAY_MINUTES }) : fill('backIn', { time: fill('driving', { n: Math.max(1, Math.ceil(back * DAY_MINUTES)) }) }))]));
  };
  const draw = () => {
    const { fines, money } = career.state, all = career.finesDue;
    box.replaceChildren(h('header', {}, h('h2', {}, t('finesAndLicence')), h('span', {}, `${t('money')}: ${sum(money)}`)), licence(),
      h('section', { class: 'open' }, h('h3', {}, t('fines')), ...(fines.length ? [h('ul', {}, ...fines.map(row))] : [h('p', {}, t('noFines'))]), h('p', { class: 'note' }, fill('dayMeaning', { n: DAY_MINUTES }))),
      h('footer', {}, said, h('button', { type: 'button', class: 'plain', click: close }, t('close')), ...(fines.length > 1 ? [...(all > money ? [h('small', {}, t('short'))] : []), button(`${t('payAll')}: ${sum(all)}`, 'go', all, { do: 'payFines' })] : [])));
  };
  draw(); return veil;
}
