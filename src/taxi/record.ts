import { RANKS, RATINGS_KEPT, type ServiceId } from './rules';

/** What the taxi services know of the player. Saved with the career. */
export interface TaxiRecord { practised: boolean; services: Partial<Record<ServiceId, { ratings: number[]; trips: number }>> }
export const newTaxiRecord = (): TaxiRecord => ({ practised: false, services: {} });

/** The player's standing with one service. `rating` is null until the first review; `rank` is a row of RANKS. */
export function standing(record: TaxiRecord, service: ServiceId): { rating: number | null; reviews: number; trips: number; rank: number } {
  const { ratings, trips } = record.services[service] ?? { ratings: [], trips: 0 }, rating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  let rank = 0; while (rank + 1 < RANKS.length && trips >= RANKS[rank + 1].trips && (rating ?? 0) >= RANKS[rank + 1].rating) rank++;
  return { rating, reviews: ratings.length, trips, rank };
}
/** Writes a review; `paid` when the order was finished, too. */
export function review(record: TaxiRecord, service: ServiceId, stars: number, paid: boolean) {
  const s = (record.services[service] ??= { ratings: [], trips: 0 });
  s.ratings = [...s.ratings, stars].slice(-RATINGS_KEPT); if (paid) s.trips++;
}
