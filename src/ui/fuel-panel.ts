import { carById } from '../car/specs';
import { CLEAN_KM, FUELS, type FuelKind } from '../career/rules';
import { fill, sum, t } from '../i18n';
import { PLACE_LOOKS } from '../place-kinds';
import { h } from './dom';
import type { Business } from './panels';

const unit = (kind: FuelKind) => t(kind === 'methane' ? 'cubic' : 'litre');
const amount = (n: number, kind: FuelKind) => `${n < 10 ? Math.floor(n * 10) / 10 : Math.round(n)} ${unit(kind)}`;
export const distance = (km: number) => `${km < 10 ? Math.floor(km * 10) / 10 : Math.round(km)} ${t('km')}`;

/** What each kind of fuel costs, holds and does to the car, with one button to buy it. */
export function fuelPanel({ career, ask }: Business): HTMLElement {
  const { car, state } = career, hp = carById(state.current).powerHp, said = h('p', { class: 'said', role: 'status' });
  const offer = (kind: FuelKind) => {
    const { price, power } = FUELS[kind], cost = career.refuelCost(kind), denied = career.refuelRefusal(kind), full = denied === 'full', after = career.fuelAfter(kind), part = !denied && after < career.tank(kind);
    const act = full ? t('tankFull') : cost <= 0 ? t('swapBack') : part ? fill('fillFor', { sum: sum(state.money) }) : t('fillUp'), bill = full ? '' : part ? fill('partly', { left: amount(after, kind), km: distance((career.range(kind) * after) / career.tank(kind)) }) : cost < 0 ? fill('getBack', { sum: sum(-cost) }) : sum(cost);
    const buy = h('button', { type: 'button', class: 'buy', disabled: !!denied, click: (e) => { (e.currentTarget as HTMLElement).blur(); const no = ask({ do: 'refuel', kind }); if (no) said.textContent = no === 'place' ? t('stopAtStation') : no === 'full' ? t('tankFull') : t('short'); } }, h('span', {}, act), ...(bill ? [h('b', {}, bill)] : []));
    const fact = (label: string, value: string) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
    return h('li', { class: kind }, h('div', { class: 'kind' }, h('b', {}, t(kind)), h('span', {}, `${sum(price)} / ${unit(kind)}`)),
      h('dl', {}, fact(t('tank'), amount(career.tank(kind), kind)), fact(t('power'), `${Math.round(hp * power)} ${t('hp')}`), fact(t('range'), distance(career.range(kind)))), buy);
  };
  const kinds = Object.keys(FUELS) as FuelKind[];
  return h('div', { class: 'fuel-panel' }, h('h2', {}, PLACE_LOOKS.station.brand), h('p', {}, fill('inTank', { kind: t(car.fuelKind).toLowerCase(), left: amount(car.fuel, car.fuelKind), km: distance(career.range()) })),
    ...(kinds.some((kind) => career.refuelRefusal(kind) === 'money') ? [h('p', { class: 'warn' }, fill('noMoney', { sum: sum(CLEAN_KM.money) }))] : []), h('ul', {}, ...kinds.map(offer)), said, h('p', { class: 'note' }, t('swapMeaning')));
}
