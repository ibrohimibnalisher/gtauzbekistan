import type { TrackId } from './track';

/** How the player has done on each track: races driven to the end, wins, and the best lap in seconds. */
export type RaceRecord = Partial<Record<TrackId, { runs: number; wins: number; bestLap: number }>>;
export const newRaceRecord = (): RaceRecord => ({});
/** Adds a finished race and tells whether its best lap is the best ever on this track. */
export function noteRace(record: RaceRecord, track: TrackId, won: boolean, lap: number): boolean {
  const old = record[track], better = !old || lap < old.bestLap; record[track] = { runs: (old?.runs ?? 0) + 1, wins: (old?.wins ?? 0) + (won ? 1 : 0), bestLap: better ? lap : old!.bestLap }; return better;
}
