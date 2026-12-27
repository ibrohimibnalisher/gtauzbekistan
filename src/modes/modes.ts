import type { CarBody, Controls } from '../car/physics';
import { isRaceCommand, Race, type RaceCommand, type RaceEvent } from '../race/race';
import type { SimEvent } from '../sim';
import { isTaxiCommand, Taxi, type TaxiCommand, type TaxiEvent } from '../taxi/taxi';
import type { Hit } from '../traffic';
import type { Mode, Seen, Shell } from './mode';

export type ModeCommand = TaxiCommand | RaceCommand;
export type ModeEvent = TaxiEvent | RaceEvent;
export const isModeCommand = (c: { do: string }): c is ModeCommand => isTaxiCommand(c) || isRaceCommand(c);

/** Every mode of the game. One is on at a time: a race ends the taxi shift, and no shift begins during a race. */
export class Modes {
  readonly taxi: Taxi; readonly race: Race;
  constructor(shell: Shell) { this.taxi = new Taxi(shell); this.race = new Race(shell); }
  private get now(): Mode<never> | null { return this.race.on ? this.race : this.taxi.on ? this.taxi : null; }
  command(c: ModeCommand): SimEvent[] {
    if (isTaxiCommand(c)) return this.race.on ? [] : this.taxi.command(c);
    return [...(c.do === 'raceStart' && this.taxi.on ? this.taxi.command({ do: 'taxiEnd' }) : []), ...this.race.command(c)];
  }
  step(seen: Seen): SimEvent[] { return this.now?.step(seen) ?? []; }
  moved(): SimEvent[] { return this.now?.moved() ?? []; }
  drive(c: Controls): Controls { return this.now?.drive?.(c) ?? c; }
  move(dt: number, me: CarBody, grip: number): Hit | null { return this.now?.move?.(dt, me, grip) ?? null; }
}
