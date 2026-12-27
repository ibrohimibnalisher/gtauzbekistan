import type { SimEvent } from '../sim';
import { isTaxiCommand, Taxi, type TaxiCommand, type TaxiEvent } from '../taxi/taxi';
import type { Seen, Shell } from './mode';

export type ModeCommand = TaxiCommand;
export type ModeEvent = TaxiEvent;
export const isModeCommand = (c: { do: string }): c is ModeCommand => isTaxiCommand(c);

/** Every mode of the game. */
export class Modes {
  readonly taxi: Taxi;
  constructor(shell: Shell) { this.taxi = new Taxi(shell); }
  command(c: ModeCommand): SimEvent[] { return this.taxi.command(c); }
  step(seen: Seen): SimEvent[] { return this.taxi.on ? this.taxi.step(seen) : []; }
  moved(): SimEvent[] { return this.taxi.on ? this.taxi.moved() : []; }
}
