import { crosses, past, type Checkpoint, type LocalName, type ReadSignal } from './checkpoints';
import {
  CAR_COSTS, CHECKPOINT_PAUSE, CLEAN_KM, DAMAGE_POWER_LOSS, DAMAGE_RATE, DISCOUNTS, EMPTY_TANK_POWER, FIRST_CAR, FUEL_BURN, FUELS, LICENCE_RETURN_DAYS, MAX_LEVEL, POINTS_LIMIT,
  POINTS_WARNING, RED_LIGHT, RED_LIGHT_ROLL, RED_LIGHT_SURE, REPAIR_SHARE, SALARY, SOFT_HIT, SPEEDING, START_MONEY, xpForLevel, type CarId, type FuelKind, type Offence,
} from './rules';

/**
 * What the player's car did during one step. `nose` is the front bumper, which is what crosses a line first;
 * without it the centre counts. `impact` is the hardest closing speed in m/s.
 */
export interface Motion { x: number; z: number; nose?: { x: number; z: number }; kmh: number; impact: number }
/** Playing time in seconds and the share of a game day that went by with it. */
export interface Elapsed { seconds: number; days: number }

export interface Fine { id: number; offence: Offence; kmh: number; limit: number; street: LocalName; day: number; amount: number; penaltyPoints: number }
/** `fuel` is in litres of petrol equivalent, `damage` runs from 0 to 1. */
export interface OwnedCar { fuel: number; fuelKind: FuelKind; damage: number }
export interface CareerState {
  money: number; xp: number;
  current: CarId; cars: Partial<Record<CarId, OwnedCar>>;
  /** Game days since the career began. */
  day: number;
  penaltyPoints: number; licence: boolean;
  /** Day the last open fine was paid while the licence was away. */
  settledOn: number | null;
  fines: Fine[]; nextFine: number;
  /** Kilometres since the last fine, crash or reward, and since the last salary. */
  cleanKm: number; salaryKm: number;
}
export type CareerEvent =
  /** `checkpoint` names the camera or radar that saw it. */
  | { type: 'fined'; fine: Fine; checkpoint?: string }
  | { type: 'pointsWarning'; penaltyPoints: number }
  | { type: 'licenceTaken' }
  | { type: 'licenceReturned' }
  | { type: 'cleanKm'; money: number; xp: number }
  | { type: 'salary'; money: number }
  | { type: 'levelUp'; level: number }
  | { type: 'outOfFuel' };
export type Result = { ok: true } | { ok: false; reason: 'unknown' | 'money' | 'level' | 'owned' | 'notOwned' | 'full' | 'intact' };

const tankSize = (id: CarId, kind: FuelKind) => CAR_COSTS[id].tank * FUELS[kind].tank;
const newCar = (id: CarId): OwnedCar => ({ fuel: tankSize(id, 'petrol'), fuelKind: 'petrol', damage: 0 });
const newCareer = (): CareerState => ({ money: START_MONEY, xp: 0, current: FIRST_CAR, cars: { [FIRST_CAR]: newCar(FIRST_CAR) }, day: 0, penaltyPoints: 0, licence: true, settledOn: null, fines: [], nextFine: 1, cleanKm: 0, salaryKm: 0 });

/** The player's money, record and garage. Knows nothing about graphics, sound or the browser. */
export class Career {
  private data: CareerState;
  private clock = 0;
  private last: { x: number; z: number; nose: { x: number; z: number } } | null = null;
  private noFineUntil = new Map<string, number>();
  /** Cameras whose stop line the car is rolling over: where it was then and whether it set off on red. */
  private entering = new Map<Checkpoint, { x: number; z: number; onRed: boolean }>();
  constructor(readonly checkpoints: Checkpoint[], saved: CareerState = newCareer()) { this.data = saved; }
  get state(): Readonly<CareerState> { return this.data; }
  /** The car being driven now. */
  get car(): Readonly<OwnedCar> { return this.driven; }
  private get driven(): OwnedCar { return this.data.cars[this.data.current]!; }
  get level(): number { let n = 1; while (n < MAX_LEVEL && this.data.xp >= xpForLevel(n + 1)) n++; return n; }
  /** Share of the engine's power that the car's fuel and condition leave. */
  get power(): number {
    const c = this.driven;
    return (c.fuel > 0 ? FUELS[c.fuelKind].power : EMPTY_TANK_POWER) * (1 - DAMAGE_POWER_LOSS * c.damage);
  }

  advance(elapsed: Elapsed, motion: Motion, signal: ReadSignal): CareerEvent[] {
    const events: CareerEvent[] = [];
    const km = (motion.kmh / 3600) * elapsed.seconds;
    this.clock += elapsed.seconds;
    this.wear(km, motion.impact, events);
    this.passCheckpoints(elapsed, motion, signal, events);
    this.reward(km, motion.impact, events);
    this.passTime(elapsed.days, events);
    this.last = { x: motion.x, z: motion.z, nose: motion.nose ?? motion };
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
  /** Game days until a taken licence returns; null while the player has it or still owes fines. */
  get licenceBackIn(): number | null { const { settledOn, day } = this.data; return settledOn === null ? null : Math.max(0, settledOn + LICENCE_RETURN_DAYS - day); }
  payFine(id: number): Result {
    if (!this.data.fines.some((f) => f.id === id)) return { ok: false, reason: 'unknown' };
    const due = this.fineDue(id);
    if (due > this.data.money) return { ok: false, reason: 'money' };
    this.data.money -= due;
    this.data.fines = this.data.fines.filter((f) => f.id !== id);
    if (!this.data.licence && !this.data.fines.length) this.data.settledOn = this.data.day;
    return { ok: true };
  }

  /** Pays every open fine, or none when the money does not cover them all. */
  payFines(): Result {
    if (!this.data.fines.length) return { ok: false, reason: 'unknown' };
    if (this.finesDue > this.data.money) return { ok: false, reason: 'money' };
    for (const { id } of this.data.fines) this.payFine(id);
    return { ok: true };
  }

  /** Pay or reward from a mode. */
  earn({ money, xp }: { money: number; xp: number }): CareerEvent[] {
    const before = this.level;
    this.data.money += money; this.data.xp += xp;
    return this.level > before ? [{ type: 'levelUp', level: this.level }] : [];
  }

  /** Price of a full tank less the worth of the fuel already in it. Below zero, the player gets money back. */
  refuelCost(kind: FuelKind): number { return Math.ceil(tankSize(this.data.current, kind) * FUELS[kind].price - this.fuelWorth()); }
  /** Fills the tank, or as much of it as the money buys. A new kind of fuel replaces the old one. */
  refuel(kind: FuelKind): Result {
    const car = this.driven, d = this.data, cost = this.refuelCost(kind);
    if (cost <= 0 && kind === car.fuelKind) return { ok: false, reason: 'full' };
    if (cost > 0 && d.money <= 0) return { ok: false, reason: 'money' };
    if (d.money >= cost) { d.money -= cost; car.fuel = tankSize(d.current, kind); }
    else { car.fuel = (this.fuelWorth() + d.money) / FUELS[kind].price; d.money = 0; }
    car.fuelKind = kind;
    return { ok: true };
  }
  private fuelWorth() { return this.driven.fuel * FUELS[this.driven.fuelKind].price; }

  repairCost(): number { return Math.ceil(this.driven.damage * CAR_COSTS[this.data.current].price * REPAIR_SHARE); }
  repair(): Result {
    const cost = this.repairCost();
    if (!cost) return { ok: false, reason: 'intact' };
    if (cost > this.data.money) return { ok: false, reason: 'money' };
    this.data.money -= cost; this.driven.damage = 0;
    return { ok: true };
  }

  owns(id: CarId): boolean { return !!this.data.cars[id]; }
  /** Buys the car and moves the player into it. */
  buyCar(id: CarId): Result {
    const { price, level } = CAR_COSTS[id];
    if (this.owns(id)) return { ok: false, reason: 'owned' };
    if (this.level < level) return { ok: false, reason: 'level' };
    if (this.data.money < price) return { ok: false, reason: 'money' };
    this.data.money -= price; this.data.cars[id] = newCar(id); this.data.current = id;
    return { ok: true };
  }
  takeCar(id: CarId): Result {
    if (!this.owns(id)) return { ok: false, reason: 'notOwned' };
    this.data.current = id;
    return { ok: true };
  }

  private wear(km: number, impact: number, events: CareerEvent[]) {
    const car = this.driven, burnt = (km * CAR_COSTS[this.data.current].litresPer100 * FUEL_BURN) / 100;
    if (car.fuel > 0 && burnt >= car.fuel) events.push({ type: 'outOfFuel' });
    car.fuel = Math.max(0, car.fuel - burnt);
    if (impact > SOFT_HIT) car.damage = Math.min(1, car.damage + DAMAGE_RATE * (impact - SOFT_HIT) ** 2);
  }
  private reward(km: number, impact: number, events: CareerEvent[]) {
    const d = this.data;
    d.salaryKm += km;
    d.cleanKm = impact > SOFT_HIT || events.some((e) => e.type === 'fined') ? 0 : d.cleanKm + km;
    for (; d.cleanKm >= 1; d.cleanKm--) events.push({ type: 'cleanKm', ...CLEAN_KM }, ...this.earn(CLEAN_KM));
  }
  private passTime(days: number, events: CareerEvent[]) {
    const d = this.data, today = Math.floor(d.day);
    d.day += days;
    if (Math.floor(d.day) > today) {
      if (d.licence && d.salaryKm >= SALARY.minKm) { this.earn({ money: SALARY.money, xp: 0 }); events.push({ type: 'salary', money: SALARY.money }); }
      d.salaryKm = 0;
    }
    if (d.settledOn !== null && d.day - d.settledOn >= LICENCE_RETURN_DAYS) {
      d.licence = true; d.penaltyPoints = 0; d.settledOn = null; events.push({ type: 'licenceReturned' });
    }
  }
  private passCheckpoints(elapsed: Elapsed, m: Motion, signal: ReadSignal, events: CareerEvent[]) {
    const from = this.last, nose = m.nose ?? m, moved = from ? Math.hypot(m.x - from.x, m.z - from.z) : 0;
    // A jump longer than the car could drive means it was placed there, not driven.
    if (!from || moved > (m.kmh / 3.6) * elapsed.seconds * 2 + 1) return this.entering.clear();
    const before = this.data.penaltyPoints, isRed = (c: Checkpoint) => !!c.signal && signal(c.signal.group, c.signal.phase) === 'red';
    for (const [c, entry] of this.entering) {
      // Whoever stops past the line sets off anew, on whatever the light shows then.
      if (m.kmh < 1) entry.onRed = isRed(c);
      const backedOut = past(c, nose.x, nose.z) < 0, rolledOn = Math.hypot(m.x - entry.x, m.z - entry.z) >= RED_LIGHT_ROLL;
      if (backedOut || rolledOn) this.entering.delete(c);
      if (entry.onRed && rolledOn && !backedOut) this.fine('redLight', RED_LIGHT, m, c, events);
    }
    for (const c of this.checkpoints) {
      if (!crosses(c, from.nose.x, from.nose.z, nose.x, nose.z) || this.clock < (this.noFineUntil.get(c.id) ?? 0)) continue;
      const over = m.kmh - c.limit, speeding = SPEEDING.find((s) => over > s.over), onRed = isRed(c);
      if (speeding) this.fine('speeding', speeding, m, c, events);
      if (onRed && m.kmh > RED_LIGHT_SURE) this.fine('redLight', RED_LIGHT, m, c, events);
      else if (c.signal) this.entering.set(c, { x: m.x, z: m.z, onRed });
    }
    if (this.data.penaltyPoints > before) this.checkLicence(events);
  }
  private fine(offence: Offence, { amount, penaltyPoints }: { amount: number; penaltyPoints: number }, m: Motion, c: Checkpoint, events: CareerEvent[]) {
    const d = this.data;
    const fine: Fine = { id: d.nextFine++, offence, kmh: Math.round(m.kmh), limit: c.limit, street: c.street, day: d.day, amount, penaltyPoints };
    this.noFineUntil.set(c.id, this.clock + CHECKPOINT_PAUSE);
    d.fines.push(fine); d.settledOn = null; events.push({ type: 'fined', fine, checkpoint: c.id });
    d.penaltyPoints = Math.min(POINTS_LIMIT, d.penaltyPoints + penaltyPoints);
  }
  private checkLicence(events: CareerEvent[]) {
    const d = this.data;
    if (d.penaltyPoints >= POINTS_LIMIT) { if (d.licence) { d.licence = false; events.push({ type: 'licenceTaken' }); } }
    else if (d.penaltyPoints >= POINTS_WARNING) events.push({ type: 'pointsWarning', penaltyPoints: d.penaltyPoints });
  }
}
