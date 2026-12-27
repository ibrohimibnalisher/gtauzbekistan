import { fill, li, sum, t } from '../i18n';
import { SERVICES } from '../taxi/rules';
import type { Order, TaxiView } from '../taxi/taxi';
import { MEALS, PEOPLE } from '../texts/taxi';

/** Green where somebody gets in, orange where they get out, on the road and on both maps. */
export const GOAL_COLORS = { pickup: '#53e08a', dropoff: '#ff9a3c' } as const;
export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);
export const person = (o: Order) => PEOPLE[o.who % PEOPLE.length][li()];
export const meal = (o: Order) => MEALS[o.meal % MEALS.length][li()];
/** 95 as 1:35. */
export const clock = (seconds: number) => { const s = Math.max(0, Math.floor(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const brandOf = ({ shift }: TaxiView) => shift?.service ? SERVICES[shift.service].brand : t('practice');
/** An order the player has said yes to. */
export const engaged = ({ shift }: TaxiView) => !!shift?.order && shift.phase !== 'offer';
/** What the player loses by changing the car or jumping across the map now; null when nothing is at stake. */
export const atStake = (taxi: TaxiView): string | null => engaged(taxi) ? fill('stake', { what: taxi.cancelStars === null ? t('stakeFree') : fill('stakeStars', { n: taxi.cancelStars }) }) : null;
export const plus = (n: number) => `+${sum(n)}`;
