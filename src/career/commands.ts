import type { Career, Result } from './career';
import type { PlaceKind } from '../places';
import type { CarId, FuelKind } from './rules';

/** What the player may ask of the career. */
export type CareerCommand = { do: 'take'; id: CarId } | { do: 'buy'; id: CarId } | { do: 'rent'; id: CarId } | { do: 'returnCar' } | { do: 'payFine'; id: number } | { do: 'payFines' } | { do: 'refuel'; kind: FuelKind } | { do: 'repair' } | { do: 'paint'; id: CarId; color: number } | { do: 'spend'; money: number };

const RUN: { [K in CareerCommand['do']]: (career: Career, c: Extract<CareerCommand, { do: K }>) => Result } = {
  take: (career, c) => career.takeCar(c.id),
  buy: (career, c) => career.buyCar(c.id),
  rent: (career, c) => career.rentCar(c.id),
  returnCar: (career) => career.returnCar(),
  payFine: (career, c) => career.payFine(c.id),
  payFines: (career) => career.payFines(),
  refuel: (career, c) => career.refuel(c.kind),
  repair: (career) => career.repair(),
  spend: (career, c) => career.spend(c.money),
  paint: (career, c) => career.paint(c.id, c.color),
};
/** Business that is only done while the car stands at a place of this kind. */
export const DONE_AT: Partial<Record<CareerCommand['do'], PlaceKind>> = { refuel: 'station', repair: 'workshop' };
export const isCareerCommand = (c: { do: string }): c is CareerCommand => c.do in RUN;
export const runCareerCommand = (career: Career, c: CareerCommand): Result => (RUN[c.do] as (career: Career, c: CareerCommand) => Result)(career, c);

/** The career as the view, the sound and the menus see it: they read it and change it only by commands. */
export type CareerView = Pick<Career, 'state' | 'checkpoints' | 'car' | 'carId' | 'borrowed' | 'level' | 'levelProgress' | 'power' | 'grip' | 'lost' | 'owns' | 'rents' | 'has' | 'lacks' | 'rentCost' | 'lacksToRent' | 'returnBill' | 'fuelPerKm' | 'fullRange' | 'fineDue' | 'fineDiscount' | 'finesDue' | 'salary' | 'refuelCost' | 'refuelRefusal' | 'fuelAfter' | 'tank' | 'range' | 'repairCost' | 'repairRefusal' | 'damageAfter' | 'paintCost'>;
export type Refusal = { type: 'refused'; command: CareerCommand['do']; reason: Extract<Result, { ok: false }>['reason'] | 'place' };
