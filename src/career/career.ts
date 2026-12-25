import { crosses, type Checkpoint, type ReadSignal } from './checkpoints';
import { CHECKPOINT_PAUSE, DISCOUNTS, POINTS_LIMIT, POINTS_WARNING, RED_LIGHT, SPEEDING, START_MONEY, type Offence } from './rules';

export type SignalColor = 'red' | 'amber' | 'green';
/** What the player's car did during one step. `impact` is the hardest closing speed in m/s. */
export interface Motion { x: number; z: number; kmh: number; impact: number }
/** Playing time in seconds and the share of a game day that went by with it. */
export interface Elapsed { seconds: number; days: number }

export interface Fine { id: number; offence: Offence; kmh: number; limit: number; street: [string, string, string]; day: number; amount: number; points: number }
export interface CareerState {
  money: number;
  /** Game days since the career began. */
  day: number;
  penaltyPoints: number; licence: boolean;
  fines: Fine[]; nextFine: number;
}
export type CareerEvent =
  | { type: 'fined'; fine: Fine }
  | { type: 'pointsWarning'; penaltyPoints: number }
  | { type: 'licenceTaken' };
export type Result = { ok: true } | { ok: false; reason: 'unknown' | 'money' };

const newCareer = (): CareerState => ({ money: START_MONEY, day: 0, penaltyPoints: 0, licence: true, fines: [], nextFine: 1 });

/** The player's money, record and garage. Knows nothing about graphics, sound or the browser. */
export class Career {
  private data: CareerState;
  private clock = 0;
  private last: { x: number; z: number } | null = null;
  private quietUntil = new Map<string, number>();
  constructor(private checkpoints: Checkpoint[], saved: CareerState = newCareer()) { this.data = saved; }
  get state(): Readonly<CareerState> { return this.data; }

  advance(elapsed: Elapsed, motion: Motion, signal: ReadSignal): CareerEvent[] {
    const events: CareerEvent[] = [];
    this.clock += elapsed.seconds; this.data.day += elapsed.days;
    this.passCheckpoints(elapsed, motion, signal, events);
    this.last = { x: motion.x, z: motion.z };
    return events;
  }

  /** What paying this fine today costs, with the early discount. */
  fineDue(id: number): number {
    const fine = this.data.fines.find((f) => f.id === id);
    if (!fine) return 0;
    const age = this.data.day - fine.day;
    return Math.round(fine.amount * (DISCOUNTS.find((d) => age <= d.days)?.owed ?? 1));
  }
  payFine(id: number): Result {
    if (!this.data.fines.some((f) => f.id === id)) return { ok: false, reason: 'unknown' };
    const due = this.fineDue(id);
    if (due > this.data.money) return { ok: false, reason: 'money' };
    this.data.money -= due;
    this.data.fines = this.data.fines.filter((f) => f.id !== id);
    return { ok: true };
  }

  private passCheckpoints(elapsed: Elapsed, m: Motion, signal: ReadSignal, events: CareerEvent[]) {
    const from = this.last;
    // A jump longer than the car could drive means it was placed there, not driven.
    if (!from || Math.hypot(m.x - from.x, m.z - from.z) > (m.kmh / 3.6) * elapsed.seconds * 2 + 1) return;
    for (const c of this.checkpoints) {
      if (!crosses(c, from.x, from.z, m.x, m.z) || this.clock < (this.quietUntil.get(c.id) ?? 0)) continue;
      const over = m.kmh - c.limit, speeding = SPEEDING.find((s) => over > s.over);
      const ranRed = c.signal && signal(c.signal.group, c.signal.phase) === 'red';
      if (speeding) this.fine('speeding', speeding, m, c, events);
      if (ranRed) this.fine('redLight', RED_LIGHT, m, c, events);
      if (speeding || ranRed) this.quietUntil.set(c.id, this.clock + CHECKPOINT_PAUSE);
    }
  }
  private fine(offence: Offence, { amount, points }: { amount: number; points: number }, m: Motion, c: Checkpoint, events: CareerEvent[]) {
    const d = this.data, before = d.penaltyPoints;
    const fine: Fine = { id: d.nextFine++, offence, kmh: Math.round(m.kmh), limit: c.limit, street: c.street, day: d.day, amount, points };
    d.fines.push(fine); events.push({ type: 'fined', fine });
    d.penaltyPoints = Math.min(POINTS_LIMIT, before + points);
    if (d.penaltyPoints >= POINTS_LIMIT) { if (d.licence) { d.licence = false; events.push({ type: 'licenceTaken' }); } }
    else if (before < POINTS_WARNING && d.penaltyPoints >= POINTS_WARNING) events.push({ type: 'pointsWarning', penaltyPoints: d.penaltyPoints });
  }
}
