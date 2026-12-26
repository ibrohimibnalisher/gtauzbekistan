import type { Career, Result } from './career';
import type { CarId } from './rules';

/** What the player may ask of the career. Fuel, repairs, buying and paint join here. */
export type CareerCommand = { do: 'take'; id: CarId } | { do: 'payFine'; id: number } | { do: 'payFines' };

const RUN: { [K in CareerCommand['do']]: (career: Career, c: Extract<CareerCommand, { do: K }>) => Result } = {
  take: (career, c) => career.takeCar(c.id),
  payFine: (career, c) => career.payFine(c.id),
  payFines: (career) => career.payFines(),
};
export const isCareerCommand = (c: { do: string }): c is CareerCommand => c.do in RUN;
export const runCareerCommand = (career: Career, c: CareerCommand): Result => (RUN[c.do] as (career: Career, c: CareerCommand) => Result)(career, c);

/** The career as the view, the sound and the menus see it: they read it and change it only by commands. */
export type CareerView = Pick<Career, 'state' | 'checkpoints' | 'car' | 'level' | 'power' | 'owns' | 'fineDue' | 'fineDiscount' | 'finesDue' | 'licenceBackIn' | 'refuelCost' | 'repairCost'>;
export type Refusal = { type: 'refused'; command: CareerCommand['do']; reason: Extract<Result, { ok: false }>['reason'] };
