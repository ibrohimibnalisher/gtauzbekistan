import type { Shell } from '../modes/mode';
import type { CareerEvent } from '../career/career';
import { QUESTIONS, type Question } from './questions';
import { THEORY } from './rules';

/** One question as it is put to the player: `order` tells which of the written answers stands in each place. */
export interface Asked { question: Question; order: readonly number[]; /** The place the player chose. */ answer: number | null }
export interface Paper {
  /** Practice tells at once whether an answer is right, and has no clock. */
  kind: 'exam' | 'practice';
  asked: readonly Asked[];
  /** Seconds left; for practice, seconds so far. */
  clock: number;
  /** Once handed in. */
  result: { right: number; passed: boolean; /** The time ran out. */ late: boolean } | null;
}
export type TheoryCommand = { do: 'theoryStart'; kind: Paper['kind'] } | { do: 'theoryAnswer'; n: number; choice: number } | { do: 'theoryHandIn' | 'theoryClose' };
export type TheoryEvent = { type: 'theoryDone'; right: number; passed: boolean; late: boolean } | { type: 'theoryAnswered'; right: boolean };
const COMMANDS: Record<TheoryCommand['do'], true> = { theoryStart: true, theoryAnswer: true, theoryHandIn: true, theoryClose: true };
export const isTheoryCommand = (c: { do: string }): c is TheoryCommand => c.do in COMMANDS;
/** Is the answer in this place the right one? The first answer written is always right. */
export const isRight = (a: Asked, choice: number | null) => choice !== null && a.order[choice] === 0;

function shuffled<T>(all: readonly T[], rnd: () => number): T[] { const a = [...all]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** The theory exam: questions drawn at random, final answers, one clock for all of them. */
export class Theory {
  paper: Paper | null = null;
  constructor(private shell: Pick<Shell, 'career' | 'rnd'>) {}
  command(c: TheoryCommand): (TheoryEvent | CareerEvent)[] {
    const { paper } = this, { rnd } = this.shell;
    switch (c.do) {
      case 'theoryStart': this.paper = { kind: c.kind, asked: this.draw().map((question) => ({ question, order: shuffled(question.answers.map((_, i) => i), rnd), answer: null })), clock: c.kind === 'exam' ? THEORY.minutes * 60 : 0, result: null }; return [];
      case 'theoryAnswer': {
        const a = paper?.asked[c.n]; if (!paper || !a || paper.result || a.answer !== null || !(c.choice in a.order)) return []; a.answer = c.choice;
        // During the exam nobody says whether it was right.
        const told: TheoryEvent[] = paper.kind === 'practice' ? [{ type: 'theoryAnswered', right: isRight(a, a.answer) }] : []; return [...told, ...(paper.asked.every((q) => q.answer !== null) ? this.handIn(false) : [])];
      }
      case 'theoryHandIn': return paper && !paper.result ? this.handIn(false) : [];
      case 'theoryClose': this.paper = null; return [];
    }
  }
  /** As many questions of each subject as its share of all questions, so that no exam is about signs alone. */
  private draw(): Question[] {
    const { rnd } = this.shell, subjects = shuffled([...new Set(QUESTIONS.map((q) => q.subject))], rnd), left = new Map(subjects.map((s) => [s, shuffled(QUESTIONS.filter((q) => q.subject === s), rnd)])), out: Question[] = [];
    for (const s of subjects) out.push(...left.get(s)!.splice(0, Math.floor((QUESTIONS.filter((q) => q.subject === s).length / QUESTIONS.length) * THEORY.questions)));
    return shuffled([...out, ...shuffled([...left.values()].flat(), rnd).slice(0, THEORY.questions - out.length)], rnd);
  }
  private handIn(late: boolean): (TheoryEvent | CareerEvent)[] {
    const p = this.paper!, right = p.asked.filter((a) => isRight(a, a.answer)).length, { passed, events } = p.kind === 'exam' ? this.shell.career.finishTheory(right) : { passed: right >= THEORY.pass, events: [] };
    p.result = { right, passed, late }; return [{ type: 'theoryDone', ...p.result }, ...events];
  }
  /** Time goes by while the paper is open. */
  tick(dt: number): (TheoryEvent | CareerEvent)[] {
    const p = this.paper; if (!p || p.result) return []; if (p.kind === 'practice') { p.clock += dt; return []; }
    p.clock = Math.max(0, p.clock - dt); return p.clock ? [] : this.handIn(true);
  }
}
