import { fill, sum, t } from '../i18n';
import type { SimEvent } from '../sim';
import { SERVICES, type Cause } from '../taxi/rules';
import type { TaxiEvent } from '../taxi/taxi';
import type { Notice } from './notices';
import { plus, stars } from './taxi-look';

/** What was done wrong, and what it cost the passenger's mood or the load. */
export const harmNotice = (cause: Cause, lost: number, what: string): Notice => ({ title: t(`cause_${cause}`), text: fill('moodLost', { what, n: Math.round(lost) }), tone: 'bad', seconds: 2.6 });
/** What the player reads when something happens at work. Null: the taxi card shows it already. */
const NOTICES: { [K in TaxiEvent['type']]: (e: Extract<TaxiEvent, { type: K }>) => Notice | null } = {
  taxiOffer: () => null, taxiAccepted: () => null, taxiBoarded: () => null, taxiQuit: () => null, taxiPractised: ({ money }) => money ? { title: plus(money), text: t('practice'), tone: 'good', seconds: 6 } : null,
  taxiMood: ({ cause, lost, order }) => harmNotice(cause, lost, t(order.kind === 'food' ? 'mealState' : 'mood')),
  taxiPaid: ({ fare, tip, stars: n, late, order }) => ({ title: plus(fare + tip), text: [fill('paidParts', { fare: sum(fare), tip: sum(tip), stars: stars(n) }), ...(order.kind === 'food' && fare < order.fare ? [fill('paidLate', { n: Math.ceil(late) })] : [])].join('\n'), tone: 'good', seconds: 8 }),
  taxiDropped: ({ stars: n, by }) => ({ title: t(by === 'driver' ? 'dropped' : 'passengerLeft'), text: n === null ? undefined : fill('droppedStars', { stars: stars(n) }), tone: n === null ? undefined : 'bad', seconds: 6 }),
  taxiPaused: ({ seconds }) => ({ title: t('taxiPaused'), text: fill('taxiPausedMore', { n: seconds }), tone: 'bad', seconds: 9 }),
  taxiCarRefused: ({ service }) => ({ title: fill('carRefused', { brand: SERVICES[service].brand }), text: t('carRefusedMore'), seconds: 7 }),
  taxiRefused: ({ reason }) => ({ title: t(reason === 'car' ? 'carRefusedMore' : 'heldMore'), tone: 'bad', seconds: 7 }),
};
export const isTaxiEvent = (e: SimEvent): e is TaxiEvent => e.type in NOTICES;
export function taxiNotices(e: TaxiEvent): Notice[] {
  const n = (NOTICES[e.type] as (e: TaxiEvent) => Notice | null)(e), up = e.type === 'taxiPaid' && e.rankUp !== null ? [{ title: fill('rankUp', { rank: t(`rank${e.rankUp as 1 | 2 | 3 | 4}`) }), text: fill('rankUpMore', { brand: SERVICES[e.service].brand }), tone: 'level' as const, seconds: 7 }] : [];
  return [...(n ? [n] : []), ...up];
}
