import type { Side } from '../career/career';
import type { CareerView } from '../career/commands';
import { BAD_DAMAGE, CLEAN_KM, DAMAGE_GRIP_LOSS, DAMAGE_POWER_LOSS } from '../career/rules';
import { fill, sum, t, type Key } from '../i18n';
import { h } from './dom';
import type { Business } from './panels';

/** 100 for a whole car. Any damage at all shows as less. */
const percent = (damage: number) => Math.floor((1 - damage) * 100);
export const condition = (c: CareerView) => ({ value: `${percent(c.car.damage)}%`, bad: c.car.damage >= BAD_DAMAGE });
const SIDES: Record<Side, Key> = { front: 'sideFront', rear: 'sideRear', left: 'sideLeft', right: 'sideRight' };

/** What is broken, what that does to the car, and one button that says its price. */
export function repairPanel({ career, ask }: Business): HTMLElement {
  const { car, state } = career, said = h('p', { class: 'said', role: 'status' }), cost = career.repairCost(), whole = cost === 0, broke = !whole && state.money <= 0, poor = !whole && !broke && cost > state.money;
  const where = (Object.keys(SIDES) as Side[]).filter((s) => car.marks[s] > 0).sort((a, b) => car.marks[b] - car.marks[a]).map((s) => t(SIDES[s])).join(', ');
  const fact = (label: string, value: string) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  const loss = (share: number) => (whole ? '100%' : `−${Math.ceil(share * car.damage * 100)}%`);
  const act = whole ? t('carIntact') : poor ? fill('repairFor', { sum: sum(state.money) }) : t('repairAll'), bill = whole ? '' : poor ? fill('repairedTo', { n: percent(career.damageAfter) }) : sum(cost);
  const buy = h('button', { type: 'button', class: 'buy', disabled: whole || broke, click: (e) => { (e.currentTarget as HTMLElement).blur(); const no = ask({ do: 'repair' }); if (no) said.textContent = no === 'place' ? t('stopAtWorkshop') : no === 'intact' ? t('carIntact') : t('short'); } }, h('span', {}, act), ...(bill ? [h('b', {}, bill)] : []));
  return h('div', { class: 'repair-panel' }, h('h2', {}, 'Sozgar'), h('p', {}, whole ? t('carIntact') : fill('carDamaged', { where })),
    ...(broke ? [h('p', { class: 'warn' }, fill('noMoneyRepair', { sum: sum(CLEAN_KM.money) }))] : []),
    h('ul', {}, h('li', {}, h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { class: car.damage >= BAD_DAMAGE ? 'bad' : '', style: `width:${percent(car.damage)}%` })),
      h('dl', {}, fact(t('condition'), condition(career).value), fact(t('power'), loss(DAMAGE_POWER_LOSS)), fact(t('grip'), loss(DAMAGE_GRIP_LOSS))), buy)),
    ...(poor ? [h('p', {}, fill('repairFullCost', { sum: sum(cost) }))] : []), said, h('p', { class: 'note' }, t('repairMeaning')));
}
