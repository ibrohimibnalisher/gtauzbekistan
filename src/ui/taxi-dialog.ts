import { CARS } from '../car/specs';
import type { CareerView } from '../career/commands';
import { CAR_COSTS, type CarId } from '../career/rules';
import { carById } from '../car/specs';
import { fill, sum, t } from '../i18n';
import { PRACTICE_REWARD, RANKS, SERVICE_IDS, SERVICES, serves, type ServiceId } from '../taxi/rules';
import { standing, totals } from '../taxi/record';
import type { TaxiView } from '../taxi/taxi';
import { fact, h, veil } from './dom';
import { atStake, engaged } from './taxi-look';

export interface TaxiHost {
  readonly career: CareerView; readonly taxi: TaxiView;
  /** Gets behind the wheel for this service, or for the practice order with null; in `car` when the one the player sits in does not suit. */
  work(service: ServiceId | null, car?: CarId): void;
  endWork(): void; acceptOrder(): void; skipOrder(): void; cancelOrder(): void;
}
type Rank = 0 | 1 | 2 | 3 | 4;

/** The services side by side: what they pay, what they ask, and how the player stands with each. */
export function taxiDialog(host: TaxiHost, close: () => void): HTMLElement {
  const { career, taxi } = host, busy = engaged(taxi), { licence, current } = career.state, on = taxi.shift;
  const start = (label: string, cls: string, service: ServiceId | null, car?: CarId) => h('button', { type: 'button', class: cls, disabled: busy || (service !== null && !licence), click: () => host.work(service, car) }, label);
  const service = (id: ServiceId) => {
    const s = SERVICES[id], { rating, reviews, trips, rank } = standing(career.state.taxi, id), next = RANKS[rank + 1], working = on?.service === id;
    const own = CARS.filter((c) => career.has(c.id) && serves(id, c.id)).sort((a, b) => CAR_COSTS[b.id].price - CAR_COSTS[a.id].price), car = serves(id, current) ? undefined : own[0]?.id;
    // Without a car of their own that suits, the player rents the cheapest one there is.
    const hire = CARS.filter((c) => serves(id, c.id) && !career.lacksToRent(c.id).level).sort((a, b) => CAR_COSTS[a.id].price - CAR_COSTS[b.id].price)[0], short = hire ? career.lacksToRent(hire.id).money : 0;
    const wanted = CARS.filter((c) => serves(id, c.id)).sort((a, b) => CAR_COSTS[a.id].level - CAR_COSTS[b.id].level).slice(0, 3).map((c) => c.name).join(', ');
    return h('li', { style: `--brand:${s.color}`, 'data-service': id },
      h('div', { class: 'who' }, h('h3', {}, s.brand), h('small', {}, t(s.kind === 'food' ? 'foodKind' : 'rideKind')), h('p', {}, t(`about_${id}`))),
      h('dl', {}, fact(t('tariff'), fill('tariffIs', { base: sum(s.base), perKm: sum(s.perKm) })), fact(t('rating'), rating === null ? t('noRating') : `★ ${rating.toFixed(1)} (${reviews})`), fact(t(`rank${rank as Rank}`), `${t('trips')}: ${trips}`)),
      ...(next && trips ? [h('p', { class: 'next' }, fill('rankNext', { rank: t(`rank${(rank + 1) as Rank}`), trips: next.trips, rating: next.rating.toFixed(1) }))] : []),
      h('p', { class: 'terms' }, `${t('cancelTerms')}: ${s.cancel === null ? t('cancelFree') : fill('cancelCosts', { n: s.cancel })}.`),
      working ? h('p', { class: 'working' }, t('working')) : serves(id, current) ? start(t('startWork'), 'go', id) : car ? start(fill('startWith', { car: carById(car).name }), 'go', id, car) : h('div', { class: 'hire' }, h('p', { class: 'why' }, fill('needsCar', { cars: wanted })), ...(!hire ? [] : short ? [h('p', {}, `${fill('rentFor', { sum: sum(career.rentCost(hire.id)) })}. ${fill('lackMoney', { sum: sum(short) })}`)] : [...(career.returnBill ? [h('p', {}, fill('rentReplaces', { sum: sum(career.returnBill) }))] : []), start(fill('rentStart', { car: hire.name, sum: sum(career.rentCost(hire.id)) }), 'go', id, hire.id)])));
  };
  const all = totals(career.state.taxi), sums = all.trips ? [h('p', { class: 'totals' }, h('b', {}, fill('taxiTotals', { n: all.trips, km: Math.round(all.km * 10) / 10, sum: sum(all.earned) })), ` ${all.services.map((s, i) => `${i + 1}. ${SERVICES[s.id].brand}: ${s.trips}`).join('   ')}`)] : [];
  const { practised } = career.state.taxi, warn = busy ? t('endOrderFirst') : licence ? '' : t('taxiNoLicence');
  const box = h('div', { class: 'panel taxi-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('taxi'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('taxi')), h('p', {}, t('taxiIntro'))), ...sums, ...(warn ? [h('p', { class: 'warn' }, warn)] : []),
    h('div', { class: 'scroll' },
      h('section', { class: `practice ${practised ? '' : 'first'}` }, h('div', {}, h('h3', {}, t('practice')), h('p', {}, `${t('practiceIntro')} ${practised ? t('practiceDone') : fill('practiceReward', { sum: sum(PRACTICE_REWARD.money) })}`)), start(t(practised ? 'practiceAgain' : 'practiceStart'), practised ? 'plain' : 'go', null)),
      h('ul', {}, ...SERVICE_IDS.map(service))),
    h('footer', {}, ...(on && !busy ? [h('button', { type: 'button', class: 'plain end', click: () => host.endWork() }, t(on.service === null ? 'practiceSkip' : 'endWork'))] : []), h('button', { type: 'button', class: 'plain', click: close }, t('close'))));
  return veil(box, close);
}
/** Warns that an accepted order would be given up. Empty when none is. */
export const stakeNote = (taxi: TaxiView) => { const text = atStake(taxi); return text ? [h('p', { class: 'stake' }, text)] : []; };
