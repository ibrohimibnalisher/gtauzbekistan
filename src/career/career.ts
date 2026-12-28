import { carById } from '../car/specs';
import { newExamRecord, notePractised, noteTheory, noteYard, type ExamRecord } from '../exam/record';
import type { ExerciseId } from '../exam/ids';
import { EXAM_REWARD } from '../exam/rules';
import { newRaceRecord, noteRace, type RaceRecord } from '../race/record';
import { fleetPay, newStoryRecord, type StoryRecord } from '../story/record';
import { newTaxiRecord, type TaxiRecord } from '../taxi/record';
import { LineWatch, type Checkpoint, type LocalName, type ReadSignal } from './checkpoints';
import {
  BAD_DAMAGE, CAR_COSTS, CHECKPOINT_PAUSE, CLEAN_KM, DAMAGE_GRIP_LOSS, DAMAGE_POWER_LOSS, DAMAGE_RATE, DISCOUNTS, DRIVING_STYLE, EMPTY_TANK_POWER, FIRST_CAR, FUEL_BURN, FUELS, HIT_PAUSE, IGNORED_STOP, LOW_FUEL_KM, MAX_LEVEL, PAINT_SHARE, PARKED_KM, POINTS_LIMIT, RENT_LEVELS_AHEAD, RENT_SHARE, RENT_WARNING_DAYS,
  POINTS_WARNING, RED_LIGHT, REPAIR_SHARE, SALARY, SOFT_HIT, SPEEDING, START_MONEY, xpForLevel, type CarId, type FuelKind, type Offence,
} from './rules';

/**
 * What the player's car did during one step. `nose` is the front bumper, which is what crosses a line first;
 * without it the centre counts. `impact` is the hardest hit, as the speed in m/s at which a wall would hit as hard,
 * and `side` where it landed. `effort` is what the driver asks of the engine; without it the car is driven the usual way.
 */
export interface Motion { x: number; z: number; nose?: { x: number; z: number }; kmh: number; impact: number; side?: Side; effort?: { throttle: number; nitro: boolean } }
export type Side = 'front' | 'rear' | 'left' | 'right';
/** Playing time in seconds and the share of a game day that went by with it. */
export interface Elapsed { seconds: number; days: number }

export interface Fine { id: number; offence: Offence; kmh: number; limit: number; street: LocalName; day: number; amount: number; penaltyPoints: number }
/** What a patrol wants to fine the player for once the car stands. `kmh` is as driven, not rounded: the price depends on it. */
export interface StopReason { offence: 'speeding' | 'redLight'; kmh: number; limit: number; street: LocalName }
/** `refusing`: the player drives on and has used up so much of the chance to stop that breaking the stop off now counts as not stopping. */
export interface PendingStop extends StopReason { refusing: boolean }
/** `fuel` is in litres, or cubic metres of methane; `damage` runs from 0 to 1, and `marks` tell where it was done, each from 0 to 1. `color` is one of the car's `colors`. */
export interface OwnedCar { color: number; fuel: number; fuelKind: FuelKind; damage: number; marks: Record<Side, number> }
/** The one car the player may rent at a time. It stands in `cars` with the player's own. `until`: the game day up to which it is paid. */
export interface Rental { id: CarId; until: number }
export interface CareerState {
  money: number; xp: number;
  current: CarId; cars: Partial<Record<CarId, OwnedCar>>; rent: Rental | null;
  /** Game days since the career began. */
  day: number;
  penaltyPoints: number; licence: boolean;
  fines: Fine[]; nextFine: number;
  /** A patrol has signalled and the player has not settled it yet. Saved, so that closing the game is no way out. */
  stop: PendingStop | null;
  /** Kilometres since the last fine, crash or reward, and since the last salary. */
  cleanKm: number; salaryKm: number;
  /** Reviews and orders of taxi work. */
  taxi: TaxiRecord;
  /** Races driven to the end, by track. */
  races: RaceRecord;
  /** Exams passed and exercises practised at the exam centre. */
  exam: ExamRecord;
  /** Episodes of the story, which also tell how large the taxi fleet is. */
  story: StoryRecord;
}
export type CareerEvent =
  /** `checkpoint` names the camera or radar that saw it. */
  | { type: 'fined'; fine: Fine; checkpoint?: string }
  | { type: 'pointsWarning'; penaltyPoints: number }
  | { type: 'licenceTaken' }
  | { type: 'licenceReturned' }
  /** The first licence that the player earned at the exam centre, and the reward for it. */
  | { type: 'licenceEarned'; money: number; xp: number }
  /** `first`: the player has never earned experience before, so the reward needs explaining. */
  | { type: 'cleanKm'; money: number; xp: number; first: boolean }
  | { type: 'salary'; money: number }
  /** What the drivers of the player's taxi fleet brought in a game day. */
  | { type: 'fleetPaid'; money: number }
  /** A game day ended without the salary, though the player drove. */
  | { type: 'noSalary'; reason: 'licence' | 'distance' }
  /** `opens`: the cars that need exactly this level. */
  | { type: 'levelUp'; level: number; opens: CarId[] }
  | { type: 'lowFuel' }
  | { type: 'outOfFuel' }
  | { type: 'badlyDamaged' }
  /** Another day of rent was paid. */
  | { type: 'rentPaid'; car: CarId; money: number }
  /** The next day of rent costs more than the player has. */
  | { type: 'rentShort'; car: CarId; money: number }
  /** The rented car went back: `bill` for its fuel and damage; `short` when there was no money to go on. */
  | { type: 'rentEnded'; car: CarId; bill: number; short: boolean };
export type Result = { ok: true; events?: CareerEvent[] } | { ok: false; reason: 'unknown' | 'money' | 'level' | 'owned' | 'notOwned' | 'full' | 'intact' | 'sameColor' };

const tankSize = (id: CarId, kind: FuelKind) => CAR_COSTS[id].tank * FUELS[kind].tank;
/** Units of fuel for a kilometre of usual driving. */
const usePerKm = (id: CarId, kind: FuelKind) => (CAR_COSTS[id].litresPer100 * FUEL_BURN * FUELS[kind].use) / 100;
const speedingRow = (over: number) => SPEEDING.find((s) => over > s.over);
const unmarked = (): OwnedCar['marks'] => ({ front: 0, rear: 0, left: 0, right: 0 });
/** Every hit adds as much to the car as to one of its sides. */
const harmed = (marks: OwnedCar['marks']) => Math.min(1, Object.values(marks).reduce((all, m) => all + m, 0));
const harm = (impact: number) => (impact > SOFT_HIT ? DAMAGE_RATE * (impact - SOFT_HIT) ** 2 : 0);
const carsAt = (level: number) => (Object.keys(CAR_COSTS) as CarId[]).filter((id) => CAR_COSTS[id].level === level);
const newCar = (id: CarId): OwnedCar => ({ color: carById(id).colors[0], fuel: tankSize(id, 'petrol'), fuelKind: 'petrol', damage: 0, marks: unmarked() });
const newCareer = (): CareerState => ({ money: START_MONEY, xp: 0, current: FIRST_CAR, cars: { [FIRST_CAR]: newCar(FIRST_CAR) }, rent: null, day: 0, penaltyPoints: 0, licence: true, fines: [], nextFine: 1, stop: null, cleanKm: 0, salaryKm: 0, taxi: newTaxiRecord(), races: newRaceRecord(), exam: newExamRecord(), story: newStoryRecord() });

/** The player's money, record and garage. Knows nothing about graphics, sound or the browser. */
export class Career {
  private data: CareerState;
  /** While the player practises or races, driving costs and brings nothing: no fines, no wear, no rewards, and no game day passes. */
  training = false;
  private clock = 0;
  /** A car of somebody else that the player sits in. It is not saved: whoever comes back to the game sits in their own. */
  private other: { id: CarId; car: OwnedCar } | null = null;
  /** The hit going on now: its hardest moment, and when it was last felt. */
  private hit = { peak: 0, at: -Infinity };
  private noFineUntil = new Map<string, number>();
  private watch: LineWatch<Checkpoint>;
  constructor(readonly checkpoints: Checkpoint[], saved: CareerState = newCareer()) { this.data = saved; this.watch = new LineWatch(checkpoints); }
  get state(): Readonly<CareerState> { return this.data; }
  /** The car being driven now. */
  get car(): Readonly<OwnedCar> { return this.driven; }
  private get driven(): OwnedCar { return this.other?.car ?? this.data.cars[this.data.current]!; }
  /** Which car that is. */
  get carId(): CarId { return this.other?.id ?? this.data.current; }
  /** Does the car belong to somebody else? */
  get borrowed(): boolean { return !!this.other; }
  /** The player gets into a car of somebody else: one they left earlier, or one with some petrol in it. */
  borrow(id: CarId, was: OwnedCar | { color: number; tank: number }, marks: OwnedCar['marks']) {
    const car: OwnedCar = 'tank' in was ? { ...newCar(id), color: was.color, fuel: tankSize(id, 'petrol') * was.tank } : was;
    this.other = { id, car: { ...car, marks: { ...marks }, damage: harmed(marks) } }; this.hit = { peak: 0, at: -Infinity };
  }
  /** The player sits in their own car again. `marks`: what it looks like after standing in the street. */
  giveBack(marks?: OwnedCar['marks']) { this.other = null; this.hit = { peak: 0, at: -Infinity }; if (marks) Object.assign(this.driven, { marks: { ...marks }, damage: harmed(marks) }); }
  get level(): number { let n = 1; while (n < MAX_LEVEL && this.data.xp >= xpForLevel(n + 1)) n++; return n; }
  /** The experience so far, where this level began and where the next one does; null at the highest level. */
  get levelProgress(): { xp: number; from: number; next: number | null } { const { level } = this; return { xp: this.data.xp, from: xpForLevel(level), next: level < MAX_LEVEL ? xpForLevel(level + 1) : null }; }
  /** Share of the engine's power that the car's fuel and condition leave. */
  get power(): number {
    const c = this.driven;
    return (c.fuel > 0 ? FUELS[c.fuelKind].power : EMPTY_TANK_POWER) * (1 - this.lost.power);
  }

  /** Share of the tyres' grip that the car's condition leaves. */
  get grip(): number { return 1 - this.lost.grip; }
  /** The shares of power and grip that damage has taken. */
  get lost(): { power: number; grip: number } { const { damage } = this.driven; return { power: DAMAGE_POWER_LOSS * damage, grip: DAMAGE_GRIP_LOSS * damage }; }

  advance(elapsed: Elapsed, motion: Motion, signal: ReadSignal): CareerEvent[] {
    const events: CareerEvent[] = [];
    const km = (motion.kmh / 3600) * elapsed.seconds;
    this.clock += elapsed.seconds;
    // The lines are still followed, so that the first step after the practice is not a jump.
    if (this.training) { this.watch.step(elapsed.seconds, motion, signal); return events; }
    this.wear(km, motion, events);
    this.passCheckpoints(elapsed, motion, signal, events);
    this.reward(km, motion.impact, events);
    this.passTime(elapsed.days, events);
    return events;
  }

  /** A patrol signals to stop for this. */
  signalStop(reason: StopReason) { this.data.stop = { ...reason, refusing: false }; }
  /** Notes whether the player is refusing to stop now. Saved with the stop, so that closing the game is no way out. */
  refuseStop(refusing: boolean) { if (this.data.stop) this.data.stop.refusing = refusing; }
  /** Writes the fine the patrol stopped the player for, and one more if the player was refusing to stop. */
  settleStop(): CareerEvent[] {
    const { stop } = this.data, events: CareerEvent[] = [];
    if (!stop) return events;
    this.data.stop = null;
    const price = stop.offence === 'redLight' ? RED_LIGHT : speedingRow(stop.kmh - stop.limit);
    if (price) this.fine(stop.offence, price, stop, events);
    if (stop.refusing) this.fine('ignoredStop', IGNORED_STOP, stop, events);
    this.checkLicence(events);
    return events;
  }

  /** What paying this fine today costs, with the early discount. */
  fineDue(id: number): number {
    const fine = this.data.fines.find((f) => f.id === id);
    if (!fine) return 0;
    return Math.round(fine.amount * (this.discountOf(fine)?.owed ?? 1));
  }
  private discountOf(fine: Fine) { const age = this.data.day - fine.day; return DISCOUNTS.find((d) => age <= d.days); }
  /** The share taken off this fine now and the game days until that gets smaller; null when it is owed in full. */
  fineDiscount(id: number): { share: number; daysLeft: number } | null {
    const fine = this.data.fines.find((f) => f.id === id), d = fine && this.discountOf(fine);
    return d ? { share: 1 - d.owed, daysLeft: d.days - (this.data.day - fine.day) } : null;
  }
  /** What paying every open fine today costs. */
  get finesDue(): number { return this.data.fines.reduce((all, f) => all + this.fineDue(f.id), 0); }
  /** Today's way to the salary, which is paid as the game day ends to a player who holds a licence. */
  get salary(): { km: number; enoughKm: boolean; licence: boolean; daysLeft: number } {
    const { day, salaryKm: km, licence } = this.data; return { km, enoughKm: km >= SALARY.minKm, licence, daysLeft: Math.floor(day) + 1 - day };
  }
  payFine(id: number): Result {
    if (!this.data.fines.some((f) => f.id === id)) return { ok: false, reason: 'unknown' };
    const due = this.fineDue(id);
    if (due > this.data.money) return { ok: false, reason: 'money' };
    this.data.money -= due;
    this.data.fines = this.data.fines.filter((f) => f.id !== id);
    return { ok: true, events: this.issueLicence() };
  }

  /** Pays every open fine, or none when the money does not cover them all. */
  payFines(): Result {
    if (!this.data.fines.length) return { ok: false, reason: 'unknown' };
    if (this.finesDue > this.data.money) return { ok: false, reason: 'money' };
    const events: CareerEvent[] = []; for (const { id } of this.data.fines) { const r = this.payFine(id); if (r.ok) events.push(...(r.events ?? [])); }
    return { ok: true, events };
  }

  /** Notes a theory exam taken to the end. */
  finishTheory(right: number): { passed: boolean; events: CareerEvent[] } { const passed = noteTheory(this.data.exam, right); return { passed, events: this.issueLicence() }; }
  /** Notes a driving exam and its penalty points; null when it was not driven to the end. */
  finishYard(points: number | null): { passed: boolean; events: CareerEvent[] } { const passed = noteYard(this.data.exam, points); return { passed, events: this.issueLicence() }; }
  practised(id: ExerciseId) { notePractised(this.data.exam, id); }
  /** With both exams passed the player gets the licence; one that was taken also waits until every fine is paid. */
  private issueLicence(): CareerEvent[] {
    const d = this.data, { exam } = d, events: CareerEvent[] = []; if (!exam.theory || !exam.yard) return events;
    if (!d.licence) { if (d.fines.length) return events; d.licence = true; d.penaltyPoints = 0; events.push({ type: 'licenceReturned' }); }
    if (!exam.earned) { exam.earned = true; events.push({ type: 'licenceEarned', ...EXAM_REWARD }, ...this.earn(EXAM_REWARD)); }
    return events;
  }

  /** Notes the step of the newest episode that the player goes on from next time. */
  reachStory(step: number) { this.data.story.step = step; }
  /** Notes the newest episode as finished and gives its reward. A car of it joins the player's own. */
  finishEpisode({ money, xp, car }: { money: number; xp: number; car?: CarId }): CareerEvent[] {
    const d = this.data; d.story = { done: d.story.done + 1, step: 0 }; if (car) { if (this.rents(car)) d.rent = null; else d.cars[car] ??= newCar(car); } return this.earn({ money, xp });
  }
  /** Notes a race driven to the end, and tells whether its best lap is the best ever on this track. */
  finishRace(track: string, won: boolean, lap: number): boolean { return noteRace(this.data.races, track, won, lap); }
  /** Pays for something small, such as food. */
  spend(money: number): Result { if (!(money > 0)) return { ok: false, reason: 'unknown' }; if (money > this.data.money) return { ok: false, reason: 'money' }; this.data.money -= money; return { ok: true }; }
  /** Pay or reward from a mode. */
  earn({ money, xp }: { money: number; xp: number }): CareerEvent[] {
    const before = this.level;
    this.data.money += money; this.data.xp += xp;
    return Array.from({ length: this.level - before }, (_, i) => ({ type: 'levelUp', level: before + 1 + i, opens: carsAt(before + 1 + i) }));
  }

  /** How much of this fuel the car's tank holds. */
  tank(kind: FuelKind): number { return tankSize(this.carId, kind); }
  /** Kilometres of usual driving on a full tank of this kind, or on what is in the tank now. */
  range(kind?: FuelKind): number { const { fuel, fuelKind } = this.driven; return (kind ? this.tank(kind) : fuel) / usePerKm(this.carId, kind ?? fuelKind); }
  /** How much of this fuel `refuel` would leave in the tank with the money there is. */
  fuelAfter(kind: FuelKind): number { return this.data.money >= this.refuelCost(kind) ? this.tank(kind) : (this.fuelWorth() + this.data.money) / FUELS[kind].price; }
  /** Price of a full tank less the worth of the fuel already in it. Below zero, the player gets money back, but not for somebody else's fuel. */
  refuelCost(kind: FuelKind): number { const cost = Math.ceil(tankSize(this.carId, kind) * FUELS[kind].price - this.fuelWorth()); return this.other ? Math.max(0, cost) : cost; }
  /** Why `refuel` would refuse this fuel now, money and tank alone; null when it would not. */
  refuelRefusal(kind: FuelKind): 'full' | 'money' | null {
    const cost = this.refuelCost(kind);
    return cost <= 0 ? (kind === this.driven.fuelKind ? 'full' : null) : this.data.money <= 0 ? 'money' : null;
  }
  /** Fills the tank, or as much of it as the money buys. A new kind of fuel replaces the old one. */
  refuel(kind: FuelKind): Result {
    const car = this.driven, d = this.data, cost = this.refuelCost(kind), reason = this.refuelRefusal(kind);
    if (reason) return { ok: false, reason };
    car.fuel = this.fuelAfter(kind); car.fuelKind = kind; d.money -= Math.min(cost, d.money);
    return { ok: true };
  }
  private fuelWorth() { return this.driven.fuel * FUELS[this.driven.fuelKind].price; }

  repairCost(): number { return Math.ceil(this.driven.damage * CAR_COSTS[this.carId].price * REPAIR_SHARE); }
  /** The damage `repair` would leave with the money there is. */
  get damageAfter(): number { const cost = this.repairCost(), { money } = this.data; return money >= cost ? 0 : this.driven.damage * (1 - Math.max(0, money) / cost); }
  /** Why `repair` would refuse now, money and damage alone; null when it would not. */
  get repairRefusal(): 'intact' | 'money' | null { return !this.repairCost() ? 'intact' : this.data.money <= 0 ? 'money' : null; }
  /** Mends the car, or as much of it as the money buys. */
  repair(): Result {
    const cost = this.repairCost(), car = this.driven, d = this.data, left = this.damageAfter, reason = this.repairRefusal;
    if (reason) return { ok: false, reason };
    for (const side of Object.keys(car.marks) as Side[]) car.marks[side] *= left / car.damage;
    car.damage = left; d.money -= Math.min(cost, d.money);
    return { ok: true };
  }

  paintCost(id: CarId): number { return Math.round(CAR_COSTS[id].price * PAINT_SHARE); }
  /** Paints a car the player owns in one of the colours made for it. */
  paint(id: CarId, color: number): Result {
    const car = this.data.cars[id], cost = this.paintCost(id);
    if (!car || this.rents(id)) return { ok: false, reason: 'notOwned' };
    if (!carById(id).colors.includes(color)) return { ok: false, reason: 'unknown' };
    if (car.color === color) return { ok: false, reason: 'sameColor' };
    if (this.data.money < cost) return { ok: false, reason: 'money' };
    this.data.money -= cost; car.color = color;
    return { ok: true };
  }

  /** Litres of petrol for a kilometre of usual driving in this car, owned or not. */
  fuelPerKm(id: CarId): number { return usePerKm(id, 'petrol'); }
  /** Kilometres of usual driving on a full tank of petrol in this car. */
  fullRange(id: CarId): number { return tankSize(id, 'petrol') / usePerKm(id, 'petrol'); }
  /** The levels and the money the player is short of for this car; zeros when both are there. */
  lacks(id: CarId): { level: number; money: number } { const { price, level } = CAR_COSTS[id]; return { level: Math.max(0, level - this.level), money: Math.max(0, price - this.data.money) }; }
  /** Is the car the player's own? A rented one is not. */
  owns(id: CarId): boolean { return this.has(id) && !this.rents(id); }
  rents(id: CarId): boolean { return this.data.rent?.id === id; }
  /** May the player drive it now, as its owner or for rent? */
  has(id: CarId): boolean { return !!this.data.cars[id]; }
  /** Buys the car and moves the player into it. */
  buyCar(id: CarId): Result {
    const { price, level } = CAR_COSTS[id];
    if (this.owns(id)) return { ok: false, reason: 'owned' };
    if (this.level < level) return { ok: false, reason: 'level' };
    if (this.data.money < price) return { ok: false, reason: 'money' };
    this.data.money -= price; this.data.current = id; this.other = null;
    // Whoever buys the car they rent keeps it as it is.
    if (this.rents(id)) this.data.rent = null; else this.data.cars[id] = newCar(id);
    return { ok: true };
  }
  /** What a game day of rent costs. */
  rentCost(id: CarId): number { return Math.round((CAR_COSTS[id].price * RENT_SHARE) / 100) * 100; }
  /** The levels and the money the player is short of to rent this car, the bill for the one it replaces included. */
  lacksToRent(id: CarId): { level: number; money: number } { return { level: Math.max(0, CAR_COSTS[id].level - RENT_LEVELS_AHEAD - this.level), money: Math.max(0, this.rentCost(id) + this.returnBill - this.data.money) }; }
  /** What giving the rented car back now costs: the fuel missing from a full tank of petrol, and its damage. */
  get returnBill(): number {
    const { rent, cars } = this.data; if (!rent) return 0;
    const car = cars[rent.id]!, fuel = tankSize(rent.id, 'petrol') * FUELS.petrol.price - car.fuel * FUELS[car.fuelKind].price;
    return Math.ceil(Math.max(0, fuel)) + Math.ceil(car.damage * CAR_COSTS[rent.id].price * REPAIR_SHARE);
  }
  /** Pays for the first day and moves the player into the car. The car rented before goes back. */
  rentCar(id: CarId): Result {
    if (this.has(id)) return { ok: false, reason: 'owned' };
    const short = this.lacksToRent(id);
    if (short.level) return { ok: false, reason: 'level' };
    if (short.money) return { ok: false, reason: 'money' };
    const events = this.data.rent ? this.endRent(false) : [];
    this.data.money -= this.rentCost(id); this.data.cars[id] = newCar(id); this.data.current = id; this.other = null;
    this.data.rent = { id, until: this.data.day + 1 };
    return { ok: true, events };
  }
  returnCar(): Result { return this.data.rent ? { ok: true, events: this.endRent(false) } : { ok: false, reason: 'notOwned' }; }
  /** The car goes back, and the player into a car of their own. The bill takes no more than there is. */
  private endRent(short: boolean): CareerEvent[] {
    const d = this.data, { id } = d.rent!, bill = Math.max(0, Math.min(this.returnBill, d.money));
    d.money -= bill; delete d.cars[id]; d.rent = null;
    if (d.current === id) d.current = d.cars[FIRST_CAR] ? FIRST_CAR : (Object.keys(d.cars)[0] as CarId);
    return [{ type: 'rentEnded', car: id, bill, short }];
  }
  /** Each game day of rent is paid as it begins; without the money the car goes back. */
  private payRent(before: number, events: CareerEvent[]) {
    for (let { rent } = this.data; rent; { rent } = this.data) {
      const money = this.rentCost(rent.id), left = rent.until - this.data.day;
      if (left > 0) { if (left <= RENT_WARNING_DAYS && rent.until - before > RENT_WARNING_DAYS && this.data.money < money) events.push({ type: 'rentShort', car: rent.id, money }); return; }
      if (this.data.money < money) { events.push(...this.endRent(true)); return; }
      this.data.money -= money; rent.until += 1; events.push({ type: 'rentPaid', car: rent.id, money });
    }
  }
  takeCar(id: CarId): Result {
    if (!this.has(id)) return { ok: false, reason: 'notOwned' };
    this.data.current = id; this.other = null;
    return { ok: true };
  }

  private wear(km: number, { impact, side, effort }: Motion, events: CareerEvent[]) {
    const car = this.driven, { coasting, throttle, nitro } = DRIVING_STYLE, before = this.range();
    const style = effort ? coasting + throttle * effort.throttle + (effort.nitro ? nitro : 0) : 1, burnt = km * usePerKm(this.carId, car.fuelKind) * style;
    const ranOut = car.fuel > 0 && burnt >= car.fuel;
    car.fuel = Math.max(0, car.fuel - burnt);
    // Only the moment of getting low counts, so one tank gives one warning.
    if (ranOut) events.push({ type: 'outOfFuel' });
    else if (before >= LOW_FUEL_KM && this.range() < LOW_FUEL_KM) events.push({ type: 'lowFuel' });
    if (impact > SOFT_HIT) this.hurt(car, impact, side ?? 'front', events);
  }
  private hurt(car: OwnedCar, impact: number, side: Side, events: CareerEvent[]) {
    const { hit } = this, before = car.damage;
    if (this.clock - hit.at > HIT_PAUSE) hit.peak = 0;
    // The same hit only adds what it does beyond its hardest moment so far.
    const more = Math.max(0, harm(impact) - harm(hit.peak));
    hit.peak = Math.max(hit.peak, impact); hit.at = this.clock;
    car.damage = Math.min(1, before + more); car.marks[side] = Math.min(1, car.marks[side] + more);
    if (before < BAD_DAMAGE && car.damage >= BAD_DAMAGE) events.push({ type: 'badlyDamaged' });
  }
  private reward(km: number, impact: number, events: CareerEvent[]) {
    const d = this.data;
    d.salaryKm += km;
    // Between a patrol's signal and its fine the player is not driving cleanly, whatever comes of it.
    d.cleanKm = impact > SOFT_HIT || events.some((e) => e.type === 'fined') ? 0 : d.stop ? d.cleanKm : d.cleanKm + km;
    for (; d.cleanKm >= 1; d.cleanKm--) events.push({ type: 'cleanKm', ...CLEAN_KM, first: d.xp === 0 }, ...this.earn(CLEAN_KM));
  }
  private passTime(days: number, events: CareerEvent[]) {
    const d = this.data, before = d.day, today = Math.floor(before);
    d.day += days; this.payRent(before, events);
    if (Math.floor(d.day) > today) {
      if (d.licence && d.salaryKm >= SALARY.minKm) events.push({ type: 'salary', money: SALARY.money }, ...this.earn({ money: SALARY.money, xp: 0 }));
      else if (d.salaryKm > PARKED_KM) events.push({ type: 'noSalary', reason: d.licence ? 'distance' : 'licence' });
      d.salaryKm = 0;
      const brought = fleetPay(d.story); if (brought) events.push({ type: 'fleetPaid', money: brought }, ...this.earn({ money: brought, xp: 0 }));
    }
  }
  private passCheckpoints(elapsed: Elapsed, m: Motion, signal: ReadSignal, events: CareerEvent[]) {
    const before = this.data.penaltyPoints, { stop } = this.data;
    // While a patrol stops the player for speeding, no checkpoint fines the same again; faster driving is a new offence.
    const cited = stop?.offence === 'speeding' ? stop.kmh - stop.limit : 0, covered = speedingRow(cited)?.over ?? 0;
    for (const { line, did } of this.watch.step(elapsed.seconds, m, signal, (c) => this.clock < (this.noFineUntil.get(c.id) ?? 0))) {
      const speeding = speedingRow(m.kmh - line.limit);
      if (did === 'ranRed') this.fineAt(line, 'redLight', RED_LIGHT, m, events);
      else if (speeding && speeding.over > covered) this.fineAt(line, 'speeding', speeding, m, events);
    }
    if (this.data.penaltyPoints > before) this.checkLicence(events);
  }
  private fineAt(c: Checkpoint, offence: Offence, price: typeof RED_LIGHT, m: Motion, events: CareerEvent[]) {
    this.noFineUntil.set(c.id, this.clock + CHECKPOINT_PAUSE);
    this.fine(offence, price, { kmh: m.kmh, limit: c.limit, street: c.street }, events, c.id);
  }
  private fine(offence: Offence, { amount, penaltyPoints }: typeof RED_LIGHT, at: { kmh: number; limit: number; street: LocalName }, events: CareerEvent[], checkpoint?: string) {
    const d = this.data;
    const fine: Fine = { id: d.nextFine++, offence, kmh: Math.round(at.kmh), limit: at.limit, street: at.street, day: d.day, amount, penaltyPoints };
    d.fines.push(fine); d.cleanKm = 0; events.push({ type: 'fined', fine, ...(checkpoint !== undefined && { checkpoint }) });
    d.penaltyPoints = Math.min(POINTS_LIMIT, d.penaltyPoints + penaltyPoints);
  }
  private checkLicence(events: CareerEvent[]) {
    const d = this.data;
    if (d.penaltyPoints >= POINTS_LIMIT) { if (d.licence) { d.licence = d.exam.theory = d.exam.yard = false; events.push({ type: 'licenceTaken' }); } }
    else if (d.penaltyPoints >= POINTS_WARNING) events.push({ type: 'pointsWarning', penaltyPoints: d.penaltyPoints });
  }
}
