import type { CarBody, Controls } from '../car/physics';
import { isTheoryCommand, Theory, type TheoryCommand, type TheoryEvent } from '../exam/theory';
import { isYardCommand, Yard, type YardCommand, type YardEvent } from '../exam/yard';
import { isStoryCommand, Story, type StoryCommand, type StoryEvent } from '../story/story';
import { isRaceCommand, Race, type RaceCommand, type RaceEvent } from '../race/race';
import type { SimEvent } from '../sim';
import { isTaxiCommand, Taxi, type TaxiCommand, type TaxiEvent } from '../taxi/taxi';
import type { Hit } from '../traffic';
import type { Mode, Seen, Shell } from './mode';

export type ModeCommand = TaxiCommand | RaceCommand | TheoryCommand | YardCommand | StoryCommand;
export type ModeEvent = TaxiEvent | RaceEvent | TheoryEvent | YardEvent | StoryEvent;
export const isModeCommand = (c: { do: string }): c is ModeCommand => isTaxiCommand(c) || isRaceCommand(c) || isTheoryCommand(c) || isYardCommand(c) || isStoryCommand(c);

/** Every mode of the game. One is on at a time: a race, a driving exam or the story ends the taxi shift, and nothing else begins during one. */
export class Modes {
  readonly taxi: Taxi; readonly race: Race; readonly yard: Yard; readonly theory: Theory; readonly story: Story;
  constructor(shell: Shell) { this.taxi = new Taxi(shell); this.race = new Race(shell); this.yard = new Yard(shell); this.theory = new Theory(shell); this.story = new Story(shell, this.race); }
  /** The mode that has taken the player away from the city and its business, if any. */
  get away(): Race | Yard | Story | null { return [this.story, this.race, this.yard].find((m) => m.on) ?? null; }
  /** Nobody moves now, on foot either. */
  get still(): boolean { return this.story.still; }
  /** Does this command take the player away from the city, to a race, the exam or the story? */
  leaves(c: ModeCommand): boolean { return c.do === 'raceStart' || (c.do === 'yardExam' || c.do === 'yardPractice') && !this.yard.refusal(c) || c.do === 'storyStart' && !!this.story.opening(c.episode, c.afresh); }
  private get now(): Mode<never> | null { return this.away ?? (this.taxi.on ? this.taxi : null); }
  command(c: ModeCommand): SimEvent[] {
    if (isTheoryCommand(c)) return this.theory.command(c);
    if (isTaxiCommand(c)) return this.away ? [] : this.taxi.command(c);
    const mode = isRaceCommand(c) ? this.race : isYardCommand(c) ? this.yard : this.story; if (this.away && this.away !== mode) return [];
    // Whoever leaves the city gives up the shift.
    const quit = this.taxi.on && this.leaves(c) ? this.taxi.command({ do: 'taxiEnd' }) : [];
    return [...quit, ...(isRaceCommand(c) ? this.race.command(c) : isYardCommand(c) ? this.yard.command(c) : this.story.command(c))];
  }
  step(seen: Seen): SimEvent[] { return this.now?.step(seen) ?? []; }
  /** Time in the menu. */
  idle(dt: number): SimEvent[] { return this.theory.tick(dt); }
  moved(): SimEvent[] { return this.now?.moved() ?? []; }
  drive(c: Controls): Controls { return this.now?.drive?.(c) ?? c; }
  move(dt: number, me: CarBody, grip: number): Hit | null { return this.now?.move?.(dt, me, grip) ?? null; }
}
