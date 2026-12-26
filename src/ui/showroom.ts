import { CARS, type CarSpec } from '../car/specs';
import type { CareerCommand, CareerView, Refusal } from '../career/commands';
import { CAR_COSTS, type CarId } from '../career/rules';
import { fill, sum, t } from '../i18n';
import { PLACE_LOOKS } from '../place-kinds';
import { h } from './dom';
import { distance } from './fuel-panel';
import type { Business } from './panels';

/** Every car there is, the first to reach first. */
export const FOR_SALE = [...CARS].sort((a, b) => CAR_COSTS[a.id].level - CAR_COSTS[b.id].level || CAR_COSTS[a.id].price - CAR_COSTS[b.id].price);

/** Why the player cannot have this car yet, one reason a line; empty when nothing is in the way. */
export function whyNot(c: CareerView, id: CarId): string[] {
  const { level, money } = c.lacks(id);
  return [...(level ? [fill('lackLevel', { n: CAR_COSTS[id].level })] : []), ...(money ? [fill('lackMoney', { sum: sum(money) })] : [])];
}

export interface ShowroomHost {
  readonly career: CareerView; command(c: CareerCommand): Refusal['reason'] | null;
  /** A picture of the car, in the player's colour. */
  picture(id: CarId): HTMLElement;
  /** Leaves the showroom in this car, which the player owns. */
  drive(id: CarId): void;
}

/** All cars side by side, one to a row, however many there are. `at` is the row to begin with. */
export function showroomDialog(host: ShowroomHost, at: CarId, close: () => void): HTMLElement {
  const { career } = host, said = h('p', { class: 'said', role: 'status' }), body = h('tbody'), purse = h('span');
  const box = h('div', { class: 'panel showroom', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('showroom'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('showroom')), purse),
    h('div', { class: 'cars' }, h('table', {}, h('thead', {}, h('tr', {}, ...[t('car'), t('power'), t('top'), t('accel'), t('consumption'), t('price')].map((label, i) => h('th', { scope: 'col', colspan: i ? undefined : '2' }, label)), h('th', {}))), body)),
    h('footer', {}, h('div', {}, said, h('p', { class: 'note' }, t('measured'))), h('button', { type: 'button', class: 'plain', click: close }, t('close'))));
  const buy = ({ id, name }: CarSpec) => { const no = host.command({ do: 'buy', id }); said.textContent = no ? whyNot(career, id).join(', ') : fill('bought', { car: name }); draw(); box.focus(); };
  const deal = (car: CarSpec) => {
    const { id } = car, why = whyNot(career, id), mine = career.state.current === id;
    if (career.owns(id)) return [...(mine ? [h('small', {}, t('inThisCar'))] : []), h('button', { type: 'button', class: mine ? 'go' : 'plain', click: () => host.drive(id) }, t('start'))];
    return why.length ? why.map((line) => h('p', { class: 'why' }, line)) : [h('button', { type: 'button', class: 'go', click: () => buy(car) }, t('buyCar'))];
  };
  const cell = (value: string, unit: string, more?: string) => h('td', {}, h('b', {}, value), ` ${unit}`, ...(more ? [h('small', {}, more)] : []));
  const row = (car: CarSpec) => {
    const { id } = car, { price, level } = CAR_COSTS[id];
    return h('tr', { class: career.owns(id) ? 'mine' : '', 'data-car': id }, h('td', { class: 'pic' }, host.picture(id)), h('th', { scope: 'row' }, h('small', {}, car.maker), car.name),
      cell(String(car.powerHp), t('hp')), cell(String(car.topSpeed), t('kmh')), cell(car.zeroTo100.toFixed(1), t('sec')), cell(career.fuelPerKm(id).toFixed(1), t('perKm'), fill('fullTank', { km: distance(career.fullRange(id)) })),
      h('td', { class: 'price' }, h('b', {}, sum(price)), h('small', {}, `${t('level')}: ${level}`)), h('td', { class: 'deal' }, ...deal(car)));
  };
  const draw = () => { purse.textContent = `${t('money')}: ${sum(career.state.money)}   ${t('level')}: ${career.level}`; body.replaceChildren(...FOR_SALE.map(row)); };
  draw(); requestAnimationFrame(() => body.querySelector(`[data-car=${at}]`)?.scrollIntoView({ block: 'nearest' }));
  // Esc goes one step back, not straight to the road.
  return h('div', { class: 'veil', keydown: (e) => { if ((e as KeyboardEvent).code === 'Escape') { e.stopPropagation(); close(); } } }, box);
}

/** Beside the road: what the player could buy now, or what the next car asks for. */
export function showroomPanel({ career, browse }: Business): HTMLElement {
  const wanted = FOR_SALE.filter((c) => !career.owns(c.id)), now = wanted.filter((c) => !whyNot(career, c.id).length), next = wanted[0];
  return h('div', { class: 'showroom-panel' }, h('h2', {}, PLACE_LOOKS.showroom.brand),
    ...(!next ? [h('p', {}, t('ownAll'))] : now.length ? [h('p', {}, fill('affordable', { cars: now.map((c) => c.name).join(', ') }))] : [h('p', {}, fill('wantedCar', { car: next.name })), ...whyNot(career, next.id).map((line) => h('p', { class: 'warn' }, line))]),
    h('button', { type: 'button', class: 'go', click: () => browse() }, t('compareCars')));
}
