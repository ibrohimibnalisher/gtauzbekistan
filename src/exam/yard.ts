import type { Controls } from '../car/physics';
import type { CareerEvent } from '../career/career';
import type { Contact, Ground, Mode, Point, Seen, Shell } from '../modes/mode';
import { FENCE, heightAt, onLane, planOf, POSTS, within, type Pose } from './course';
import { EXERCISES, limitNow, newGoing, touches, type Going, type Look } from './exercises';
import { EXERCISE_IDS, type ExerciseId } from './ids';
import { FAULT_PAUSE, FAULTS, PEDAL, YARD, YARD_CAR, YARD_TOLERANCE, type Fault } from './rules';

export interface Mark { exercise: ExerciseId; fault: Fault; points: number; /** Seconds since the start of the test. */ at: number }
/** What came of a test. `reason` tells why an exam ended early. */
export interface YardOutcome { passed: boolean; points: number; time: number; reason: 'points' | 'time' | null }
/** A driving exam, or one exercise by itself. */
export interface Test {
  kind: 'exam' | 'practice'; exercise: ExerciseId; going: Going; marks: Mark[]; points: number; clock: number;
  /** Cones and poles that lie on the ground, as places in POSTS. */
  fallen: Set<number>;
  outcome: YardOutcome | null;
}
export type YardCommand = { do: 'yardExam' } | { do: 'yardPractice'; exercise: ExerciseId } | { do: 'yardAgain' | 'yardSkip' | 'yardLeave' };
export type YardEvent =
  | { type: 'exerciseBegan'; exercise: ExerciseId } | { type: 'exerciseEnded'; exercise: ExerciseId; points: number }
  | { type: 'examFault'; mark: Mark }
  /** The word to stop at once. */
  | { type: 'examStop' }
  /** Parked as asked: time to drive out again. */
  | { type: 'examParked' }
  | { type: 'yardDone'; outcome: YardOutcome } | { type: 'yardOver' } | { type: 'yardRefused'; reason: 'unknown' | 'theory' };
const COMMANDS: Record<YardCommand['do'], true> = { yardExam: true, yardPractice: true, yardAgain: true, yardSkip: true, yardLeave: true };
export const isYardCommand = (c: { do: string }): c is YardCommand => c.do in COMMANDS;
/** How far outside the city the yard lies, in metres: too far for either to be seen from the other. */
const APART = 2500;

/** The driving exam: a yard of its own, a car of the centre, and a judge that counts. */
export class Yard implements Mode<YardCommand> {
  test: Test | null = null;
  /** Where the player goes back to afterwards. */
  home: (Point & { yaw: number }) | null = null;
  /** The corner of the yard on the map. */
  readonly origin: Point; readonly ground: Ground;
  private seen = new Map<Fault, number>(); private fresh = false; private back = false;
  constructor(private shell: Shell) {
    const o = (this.origin = { x: shell.map.half + APART, z: 0 }), [x0, z0, x1, z1] = FENCE;
    this.ground = {
      grip: () => 1, height: (x, z) => heightAt(x - o.x, z - o.z),
      contacts: (x, z, r) => { const out: Contact[] = [], add = (depth: number, nx: number, nz: number) => { if (depth > 0) out.push({ x: x - nx * (r - depth), z: z - nz * (r - depth), nx, nz, depth }); }; add(o.x + x0 + r - x, 1, 0); add(x + r - o.x - x1, -1, 0); add(o.z + z0 + r - z, 0, 1); add(z + r - o.z - z1, 0, -1); return out; },
    };
  }
  get on() { return !!this.test; }
  /** km/h allowed where the player is now. */
  get limit() { return this.test ? limitNow(this.test.exercise, this.test.going) : 0; }

  command(c: YardCommand): (YardEvent | CareerEvent)[] {
    const { test } = this;
    switch (c.do) {
      case 'yardExam': case 'yardPractice': { const reason = this.refusal(c); return reason ? [{ type: 'yardRefused', reason }] : c.do === 'yardExam' ? this.open('exam', EXERCISE_IDS[0]) : this.open('practice', c.exercise); }
      case 'yardAgain': return test ? this.open(test.kind, test.kind === 'exam' ? EXERCISE_IDS[0] : test.exercise) : [];
      case 'yardSkip': return test && test.kind === 'exam' && !test.outcome ? this.skip() : [];
      case 'yardLeave': return test ? this.leave() : [];
    }
  }
  /** Why the test cannot begin. The driving exam comes after the theory. */
  refusal(c: Extract<YardCommand, { do: 'yardExam' | 'yardPractice' }>): 'unknown' | 'theory' | null { return c.do === 'yardPractice' ? (EXERCISE_IDS.includes(c.exercise) ? null : 'unknown') : this.shell.career.state.exam.theory ? null : 'theory'; }
  private open(kind: Test['kind'], exercise: ExerciseId): YardEvent[] {
    const { shell } = this; this.home ??= shell.home(); shell.close(true); shell.sit(YARD_CAR); shell.stand(this.ground); shell.career.training = true;
    this.test = { kind, exercise, going: newGoing(), marks: [], points: 0, clock: 0, fallen: new Set(), outcome: null }; this.put(planOf(exercise).start); return this.begin(exercise);
  }
  private put(p: Pose) { this.shell.put({ x: p.x + this.origin.x, z: p.z + this.origin.z, yaw: p.yaw }); this.back = false; }
  private begin(exercise: ExerciseId): YardEvent[] { const t = this.test!; t.exercise = exercise; t.going = newGoing(); this.fresh = true; this.seen.clear(); return [{ type: 'exerciseBegan', exercise }]; }
  private leave(): YardEvent[] { const { home, shell } = this; this.test = null; this.home = null; shell.career.training = false; shell.stand(null); shell.sit(null); shell.close(false); if (home) shell.put(home); return [{ type: 'yardOver' }]; }
  /** Gives up on an exercise of the exam and goes to the start of the next one. */
  private skip(): (YardEvent | CareerEvent)[] {
    const t = this.test!, out: (YardEvent | CareerEvent)[] = this.mark('skipped'), next = EXERCISE_IDS[EXERCISE_IDS.indexOf(t.exercise) + 1]; if (t.outcome) return out; if (!next) return [...out, ...this.finish(null)];
    this.put(planOf(next).start); return [...out, ...this.end(false), ...this.begin(next)];
  }
  /** Back to the start of the exercise: free in practice, not in the exam. */
  recover(): (YardEvent | CareerEvent)[] {
    const t = this.test; if (!t || t.outcome) return []; if (t.kind === 'practice') return this.open('practice', t.exercise);
    const out = this.mark('returned'); if (t.outcome) return out; this.put(planOf(t.exercise).start); return [...out, ...this.begin(t.exercise)];
  }

  /** The brake never turns into reverse by itself: that takes a new press. And the pedal of a school car is soft. */
  drive(c: Controls): Controls {
    const t = this.test; if (!t) return c; const { u } = this.shell.car(), soft = { ...c, nitro: false, throttle: c.throttle * (this.limit > YARD.limit ? 0.75 : PEDAL) };
    if (t.outcome) return { throttle: 0, brake: u > 0.5 ? 0.5 : 0, steer: c.steer, handbrake: u <= 0.5, nitro: false };
    if (!c.brake || c.throttle) { this.wasBraking = false; if (c.throttle) this.back = false; return soft; }
    if (!this.wasBraking) { this.wasBraking = true; this.back = Math.abs(u) < 0.5 || u < 0 && this.back; }
    return this.back ? { ...soft, brake: c.brake * PEDAL } : u > 0.5 ? soft : { ...soft, brake: 0, handbrake: true };
  }
  private wasBraking = false;

  step(seen: Seen): (YardEvent | CareerEvent)[] {
    const t = this.test; if (!t || t.outcome) return []; const ex = EXERCISES[t.exercise], plan = planOf(t.exercise), g = t.going, c = this.look(seen), out: (YardEvent | CareerEvent)[] = [], fault = (f: Fault) => { if (!t.outcome) out.push(...this.mark(f)); };
    if (this.fresh) { this.fresh = false; ex.begin?.(g, c); } g.time += c.dt; t.clock += c.dt;
    if (c.wheels.some((w) => !onLane(w.x, w.z))) this.held('line', fault); if (c.kmh > limitNow(t.exercise, g) + YARD_TOLERANCE) this.held('overLimit', fault); if (seen.jolt > 0.5) this.held('hit', fault);
    POSTS.forEach((p, i) => { if (t.fallen.has(i) || Math.abs(p.x - c.x) > 4 || Math.abs(p.z - c.z) > 4 || !touches(c, p, 0.06)) return; t.fallen.add(i); this.held('hit', fault); });
    const { called, stood } = g, over = ex.step(g, c, fault); if (called === null && g.called !== null) out.push({ type: 'examStop' }); if (!stood && g.stood && (t.exercise === 'garage' || t.exercise === 'parallel')) out.push({ type: 'examParked' });
    if (!t.outcome && t.kind === 'exam' && t.clock >= YARD.minutes * 60) out.push(...this.finish('time'));
    if (t.outcome || !(over || (within(plan.end, c.x, c.z) && (t.exercise !== 'emergency' || g.passed)))) return out;
    ex.leave?.(g, fault); if (t.outcome) return out; out.push(...this.end(true)); const next = EXERCISE_IDS[EXERCISE_IDS.indexOf(t.exercise) + 1];
    out.push(...(t.kind === 'practice' || !next ? this.finish(null) : this.begin(next))); return out;
  }
  /** Closes the exercise. Done without a mistake, it counts as practised. */
  private end(driven: boolean): YardEvent[] { const t = this.test!, { exercise } = t, points = t.marks.filter((m) => m.exercise === exercise).reduce((all, m) => all + m.points, 0); if (driven && !points) this.shell.career.practised(exercise); return [{ type: 'exerciseEnded', exercise, points }]; }
  private finish(reason: YardOutcome['reason']): (YardEvent | CareerEvent)[] {
    const t = this.test!, { points, clock: time } = t, { passed, events } = t.kind === 'exam' ? this.shell.career.finishYard(reason === 'time' ? null : points) : { passed: !points, events: [] };
    t.outcome = { passed, points, time, reason }; return [{ type: 'yardDone', outcome: t.outcome }, ...events];
  }
  private mark(fault: Fault): (YardEvent | CareerEvent)[] {
    const t = this.test!, mark: Mark = { exercise: t.exercise, fault, points: FAULTS[fault], at: t.clock }; t.marks.push(mark); t.points += mark.points;
    return [{ type: 'examFault', mark }, ...(t.kind === 'exam' && t.points >= YARD.fail ? this.finish('points') : [])];
  }
  /** A mistake that goes on for a while is one mistake. */
  private held(f: Fault, fault: (f: Fault) => void) { const { clock } = this.test!, last = this.seen.get(f); this.seen.set(f, clock); if (last === undefined || clock - last > FAULT_PAUSE) fault(f); }
  private look(s: Seen): Look {
    const { x: ox, z: oz } = this.origin, car = this.shell.car(), { spec } = car, x = s.x - ox, z = s.z - oz, front = spec.wheelbase / 2 + spec.frontOverhang, side = spec.width / 2, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw), at = (a: number, b: number) => ({ x: x + cs * a - sn * b, z: z + sn * a + cs * b }), four = (a: number, b: number) => [at(a, -b), at(a, b), at(-a, -b), at(-a, b)];
    return { dt: s.dt, x, z, yaw: s.yaw, nose: at(front, 0), wheels: four(spec.wheelbase / 2, spec.track / 2), corners: [at(front, -side), at(front, side), at(front - spec.length, -side), at(front - spec.length, side)], kmh: s.kmh, u: car.u, lamps: s.lamps, rnd: () => this.shell.rnd() };
  }
  moved() { return []; }
}
/** The driving exam as the picture, the sound and the menus see it. */
export type YardView = Pick<Yard, 'on' | 'test' | 'limit' | 'origin' | 'home'>;
