import { RANKS, RATINGS_KEPT, type ServiceId } from './rules';

/** What the taxi services know of the player. Saved with the career. */
export interface TaxiRecord { practised: boolean; services: Partial<Record<ServiceId, { ratings: number[]; trips: number; /** With the passenger or the meal in the car, and what those orders brought, tips included. */ km: number; earned: number }>> }
export const newTaxiRecord = (): TaxiRecord => ({ practised: false, services: {} });

/** The player's standing with one service. `rating` is null until the first review; `rank` is a row of RANKS. */
export function standing(record: TaxiRecord, service: ServiceId): { rating: number | null; reviews: number; trips: number; rank: number } {
  const { ratings, trips } = record.services[service] ?? { ratings: [], trips: 0 }, rating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  let rank = 0; while (rank + 1 < RANKS.length && trips >= RANKS[rank + 1].trips && (rating ?? 0) >= RANKS[rank + 1].rating) rank++;
  return { rating, reviews: ratings.length, trips, rank };
}
/** Writes a review; `paid` tells how far a finished order went and what it brought, null when it was not finished. */
export function review(record: TaxiRecord, service: ServiceId, stars: number, paid: { km: number; money: number } | null) {
  const s = (record.services[service] ??= { ratings: [], trips: 0, km: 0, earned: 0 });
  s.ratings = [...s.ratings, stars].slice(-RATINGS_KEPT); if (paid) { s.trips++; s.km += paid.km; s.earned += paid.money; }
}
/** All finished orders together, and the services by their number, the busiest first. */
export function totals(record: TaxiRecord): { trips: number; km: number; earned: number; services: { id: ServiceId; trips: number }[] } {
  const all = Object.entries(record.services) as [ServiceId, NonNullable<TaxiRecord['services'][ServiceId]>][], add = (k: 'trips' | 'km' | 'earned') => all.reduce((n, [, s]) => n + s[k], 0);
  return { trips: add('trips'), km: add('km'), earned: add('earned'), services: all.filter(([, s]) => s.trips).map(([id, { trips }]) => ({ id, trips })).sort((a, b) => b.trips - a.trips) };
}
