import type { CarBody, Controls } from '../car/physics';
import { isTheoryCommand, Theory, type TheoryCommand, type TheoryEvent } from '../exam/theory';
import { isYardCommand, Yard, type YardCommand, type YardEvent } from '../exam/yard';
import { isRaceCommand, Race, type RaceCommand, type RaceEvent } from '../race/race';
import type { SimEvent } from '../sim';
import { isTaxiCommand, Taxi, type TaxiCommand, type TaxiEvent } from '../taxi/taxi';
import type { Hit } from '../traffic';
import type { Mode, Seen, Shell } from './mode';

export type ModeCommand = TaxiCommand | RaceCommand | TheoryCommand | YardCommand;
export type ModeEvent = TaxiEvent | RaceEvent | TheoryEvent | YardEvent;
export const isModeCommand = (c: { do: string }): c is ModeCommand => isTaxiCommand(c) || isRaceCommand(c) || isTheoryCommand(c) || isYardCommand(c);

/** Every mode of the game. One is on at a time: a race or a driving exam ends the taxi shift, and nothing else begins during one. */
export class Modes {
  readonly taxi: Taxi; readonly race: Race; readonly yard: Yard; readonly theory: Theory;
  constructor(shell: Shell) { this.taxi = new Taxi(shell); this.race = new Race(shell); this.yard = new Yard(shell); this.theory = new Theory(shell); }
  /** The mode that has taken the player away from the city and its business, if any. */
  get away(): Race | Yard | null { return this.race.on ? this.race : this.yard.on ? this.yard : null; }
  private get now(): Mode<never> | null { return this.away ?? (this.taxi.on ? this.taxi : null); }
  command(c: ModeCommand): SimEvent[] {
    if (isTheoryCommand(c)) return this.theory.command(c);
    if (isTaxiCommand(c)) return this.away ? [] : this.taxi.command(c);
    const other = isRaceCommand(c) ? this.yard : this.race; if (other.on) return [];
    // Whoever leaves for a race or the exam gives up the shift.
    const quit = this.taxi.on && (c.do === 'raceStart' || (c.do === 'yardExam' || c.do === 'yardPractice') && !this.yard.refusal(c)) ? this.taxi.command({ do: 'taxiEnd' }) : [];
    return [...quit, ...(isRaceCommand(c) ? this.race.command(c) : this.yard.command(c))];
  }
  step(seen: Seen): SimEvent[] { return this.now?.step(seen) ?? []; }
  /** Time in the menu. */
  idle(dt: number): SimEvent[] { return this.theory.tick(dt); }
  moved(): SimEvent[] { return this.now?.moved() ?? []; }
  drive(c: Controls): Controls { return this.now?.drive?.(c) ?? c; }
  move(dt: number, me: CarBody, grip: number): Hit | null { return this.now?.move?.(dt, me, grip) ?? null; }
}
