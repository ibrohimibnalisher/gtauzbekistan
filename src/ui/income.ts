import type { CareerView } from '../career/commands';
import { CAR_COSTS, CLEAN_KM, DAY_MINUTES, MAX_LEVEL, SALARY, type CarId } from '../career/rules';
import { carById } from '../car/specs';
import { fill, meters, sum, t } from '../i18n';
import { fact, h, veil } from './dom';

export const minutes = (days: number) => fill('driving', { n: Math.max(1, Math.ceil(days * DAY_MINUTES)) });
/** A way already driven is rounded down and one still to go up, so that no promise comes too early. */
const tidy = (m: number) => meters(m).replace(/\.0(?= )/, ''), done = (km: number) => tidy(Math.floor(km * 100) * 10), toGo = (km: number) => tidy(Math.max(10, Math.ceil(km * 100) * 10));
const km = (n: number) => `${n} ${t('km')}`;
const BY_LEVEL = (Object.keys(CAR_COSTS) as CarId[]).sort((a, b) => CAR_COSTS[a].level - CAR_COSTS[b].level);
/** Share of the way from this level to the next. */
export const levelShare = (c: CareerView) => { const { xp, from, next } = c.levelProgress; return next === null ? 1 : (xp - from) / (next - from); };

/** What a level brings: the cars it opens, or else the next car to look forward to. */
export function levelBrings(level: number, opens: CarId[]): string | undefined {
  if (opens.length > 2) return [fill('carsOpen', { n: opens.length, cars: opens.map((id) => carById(id).name).join(', ') }), t('wayToShowroom')].join('\n');
  if (opens.length) return [...opens.map((id) => fill('carOpens', { car: carById(id).name, sum: sum(CAR_COSTS[id].price) })), t('wayToShowroom')].join('\n');
  const next = BY_LEVEL.find((id) => CAR_COSTS[id].level > level);
  return next && fill('nextCar', { car: carById(next).name, n: CAR_COSTS[next].level });
}

const meter = (share: number) => h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(0, Math.min(1, share)) * 100}%` }));

function levelPart(c: CareerView) {
  const { xp, next } = c.levelProgress;
  return h('section', {}, h('h3', {}, `${t('level')}: ${c.level}`), meter(levelShare(c)),
    h('p', {}, `${t('experience')}: ${next === null ? xp : `${xp} / ${next}`}`), h('p', {}, next === null ? t('topLevel') : fill('xpToNext', { n: c.level + 1, km: km(Math.ceil((next - xp) / CLEAN_KM.xp)) })),
    h('h3', { class: 'cars' }, t('carsByLevel')), h('ul', {}, ...Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((level) => { const cars = BY_LEVEL.filter((id) => CAR_COSTS[id].level === level), open = c.level >= level; return h('li', { class: open ? 'open' : '' }, h('div', {}, h('b', {}, `${t('level')}: ${level}`), h('span', {}, cars.map((id) => carById(id).name).join(', '))), h('em', {}, open ? t('open') : t('locked'))); })), h('p', { class: 'note' }, t('whereSold')));
}
function salaryPart(c: CareerView) {
  const { km: driven, enoughKm, licence, daysLeft } = c.salary, away = licence === 'away';
  return h('section', {}, h('h3', {}, t('salaryToday'), h('b', {}, `+${sum(SALARY.money)}`)),
    h('p', { class: `status ${away ? 'bad' : enoughKm ? 'good' : ''}` }, away ? t('salaryNoLicence') : enoughKm ? fill('salaryComes', { time: minutes(daysLeft) }) : fill('salaryNeedsKm', { km: toGo(SALARY.minKm - driven) })), meter(driven / SALARY.minKm),
    h('dl', {}, fact(t('driven'), `${done(driven)} / ${km(SALARY.minKm)}`, enoughKm ? 'good' : ''), fact(t('licence'), licence === 'held' ? t('licenceHeld') : licence === 'returning' ? t('licenceReturning') : t('away'), away ? 'bad' : 'good'), fact(t('dayEnds'), minutes(daysLeft))),
    ...(away ? [h('p', {}, t('licenceHow'))] : []), h('p', { class: 'note' }, fill('dayMeaning', { n: DAY_MINUTES })));
}
function cleanPart(c: CareerView) {
  const { cleanKm } = c.state;
  return h('section', {}, h('h3', {}, t('cleanKm'), h('b', {}, `+${sum(CLEAN_KM.money)}`)), h('p', {}, t('cleanMeaning')), meter(cleanKm), h('dl', {}, fact(t('cleanNow'), `${done(cleanKm)} / ${km(1)}`), fact(t('experience'), `+${CLEAN_KM.xp}`)));
}

/** Where money and levels come from, and how far today's salary is. The game stands still behind it. */
export function incomeDialog(career: CareerView, close: () => void): HTMLElement {
  const box = h('div', { class: 'panel income', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('incomeAndLevel'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('incomeAndLevel')), h('span', {}, `${t('money')}: ${sum(career.state.money)}`)), levelPart(career), h('div', { class: 'earn' }, salaryPart(career), cleanPart(career)),
    h('footer', {}, h('button', { type: 'button', class: 'plain', click: close }, t('close'))));
  return veil(box, close);
}
