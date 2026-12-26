import type { CareerEvent, Fine } from '../career/career';
import { POINTS_LIMIT } from '../career/rules';
import { sum, t } from '../i18n';
import type { SimEvent } from '../sim';
import type { Notice } from './notices';

const reason = (f: Fine) => f.offence === 'speeding' ? `${f.kmh} ${t('kmh')}, ${t('allowed')} ${f.limit}` : t('ranRed');

/** What the player reads when something happens in the career: one entry for each event type. */
const NOTICES: { [K in CareerEvent['type']]: (e: Extract<CareerEvent, { type: K }>) => Notice } = {
  fined: ({ fine }) => ({ title: `${t(fine.offence)}: ${sum(fine.amount)}`, text: `${reason(fine)}\n${t('penaltyPoints')}: +${fine.penaltyPoints}`, tone: 'bad', seconds: 8 }),
  pointsWarning: (e) => ({ title: `${t('penaltyPoints')}: ${e.penaltyPoints} / ${POINTS_LIMIT}`, tone: 'bad', seconds: 6 }),
  licenceTaken: () => ({ title: t('licenceTaken'), tone: 'bad', seconds: 8 }),
  licenceReturned: () => ({ title: t('licenceReturned'), tone: 'good' }),
  cleanKm: (e) => ({ title: `+${sum(e.money)}`, text: t('cleanKm'), tone: 'good' }),
  salary: (e) => ({ title: `+${sum(e.money)}`, text: t('salary'), tone: 'good', seconds: 5 }),
  levelUp: (e) => ({ title: `${t('levelUp')}: ${e.level}`, tone: 'good', seconds: 5 }),
  outOfFuel: () => ({ title: t('outOfFuel'), tone: 'bad', seconds: 6 }),
};
export const isCareerEvent = (e: SimEvent): e is CareerEvent => e.type in NOTICES;
export const careerNotice = (e: CareerEvent): Notice => (NOTICES[e.type] as (e: CareerEvent) => Notice)(e);
