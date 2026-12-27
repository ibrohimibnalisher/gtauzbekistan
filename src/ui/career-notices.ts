import type { CareerEvent, Fine } from '../career/career';
import { DISCOUNTS, LOW_FUEL_KM, POINTS_LIMIT, SALARY } from '../career/rules';
import { fill, sum, t } from '../i18n';
import type { SimEvent } from '../sim';
import { carById } from '../car/specs';
import { levelBrings } from './income';
import type { Notice } from './notices';

export const reason = (f: Pick<Fine, 'offence' | 'kmh' | 'limit'>) => f.offence === 'ignoredStop' ? t('droveOn') : f.offence === 'speeding' ? `${Math.round(f.kmh)} ${t('kmh')}, ${t('allowed')} ${f.limit}` : t('ranRed');

/** What the player reads when something happens in the career: one entry for each event type. Null: nothing. */
const NOTICES: { [K in CareerEvent['type']]: (e: Extract<CareerEvent, { type: K }>) => Notice | null } = {
  fined: ({ fine }) => ({ title: `${t(fine.offence)}: ${sum(fine.amount)}`, text: `${reason(fine)}\n${t('penaltyPoints')}: +${fine.penaltyPoints}\n${fill('payEarly', { share: Math.round((1 - DISCOUNTS[0].owed) * 100) })}`, tone: 'bad', seconds: 9 }),
  pointsWarning: (e) => ({ title: `${t('penaltyPoints')}: ${e.penaltyPoints} / ${POINTS_LIMIT}`, text: fill('warnMore', { n: POINTS_LIMIT }), tone: 'bad', seconds: 9 }),
  licenceTaken: () => ({ title: t('licenceTaken'), text: t('takenMore'), tone: 'bad', seconds: 14 }),
  licenceReturned: () => ({ title: t('licenceReturned'), text: t('returnedMore'), tone: 'good', seconds: 8 }),
  licenceEarned: (e) => ({ title: `${t('licenceEarned')}: +${sum(e.money)}`, text: fill('earnedMore', { n: e.xp }), tone: 'good', seconds: 10 }),
  // It comes every minute or so: after the first time the money strip alone shows it.
  cleanKm: (e) => e.first ? { title: `+${sum(e.money)}`, text: t('firstClean'), tone: 'good', seconds: 10 } : null,
  salary: (e) => ({ title: `+${sum(e.money)}`, text: t('salary'), tone: 'good', seconds: 5 }),
  fleetPaid: (e) => ({ title: `+${sum(e.money)}`, text: t('fleetPaid'), tone: 'good', seconds: 5 }),
  noSalary: (e) => ({ title: t('noSalary'), text: e.reason === 'licence' ? t('noSalaryLicence') : fill('noSalaryDistance', { km: `${SALARY.minKm} ${t('km')}` }), seconds: 7 }),
  levelUp: (e) => ({ title: `${t('levelUp')}: ${e.level}`, text: levelBrings(e.level, e.opens), tone: 'level', seconds: e.opens.length ? 11 : 7 }),
  lowFuel: () => ({ title: t('lowFuel'), text: fill('lowFuelMore', { km: `${LOW_FUEL_KM} ${t('km')}` }), tone: 'bad', seconds: 9 }),
  badlyDamaged: () => ({ title: t('badlyDamaged'), text: t('badlyDamagedMore'), tone: 'bad', seconds: 11 }),
  rentPaid: (e) => ({ title: `−${sum(e.money)}`, text: fill('rentPaid', { car: carById(e.car).name }), seconds: 5 }),
  rentShort: (e) => ({ title: t('rentShort'), text: fill('rentShortMore', { car: carById(e.car).name, sum: sum(e.money) }), tone: 'bad', seconds: 11 }),
  rentEnded: (e) => ({ title: fill('rentEnded', { car: carById(e.car).name }), text: [...(e.short ? [t('rentNoMoney')] : []), ...(e.bill ? [fill('rentBill', { sum: sum(e.bill) })] : [])].join('\n') || undefined, tone: e.short ? 'bad' : undefined, seconds: 9 }),
  outOfFuel: () => ({ title: t('outOfFuel'), text: t('emptyMore'), tone: 'bad', seconds: 11 }),
};
export const isCareerEvent = (e: SimEvent): e is CareerEvent => e.type in NOTICES;
export const careerNotice = (e: CareerEvent): Notice | null => (NOTICES[e.type] as (e: CareerEvent) => Notice | null)(e);
