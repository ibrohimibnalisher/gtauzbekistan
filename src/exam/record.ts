import { THEORY, YARD } from './rules';
import { EXERCISE_IDS, type ExerciseId } from './ids';

/** What the player has done at the exam centre. */
export interface ExamRecord {
  /** The two exams, passed for the licence of today: taking the licence away takes them, too. */
  theory: boolean; yard: boolean;
  /** Most right answers in a theory exam and fewest penalty points in a driving one; null before the first. */
  bestTheory: number | null; bestYard: number | null;
  /** Exercises done without a mistake, by themselves or within the exam. */
  practised: ExerciseId[];
  /** Has the player ever earned a licence here? The reward for it comes once. */
  earned: boolean;
}
export const newExamRecord = (): ExamRecord => ({ theory: false, yard: false, bestTheory: null, bestYard: null, practised: [], earned: false });

/** Notes a theory exam taken to the end; true when it is passed. A failed one takes nothing away. */
export function noteTheory(r: ExamRecord, right: number): boolean {
  const passed = right >= THEORY.pass; r.bestTheory = Math.max(r.bestTheory ?? 0, right); r.theory ||= passed; return passed;
}
/** Notes a driving exam: `points` are the penalty points, null when it was not driven to the end. */
export function noteYard(r: ExamRecord, points: number | null): boolean {
  if (points === null) return false; const passed = points < YARD.fail; if (passed) r.bestYard = Math.min(r.bestYard ?? Infinity, points); r.yard ||= passed; return passed;
}
export function notePractised(r: ExamRecord, id: ExerciseId) { if (!r.practised.includes(id)) r.practised.push(id); }
export const isExamRecord = (r: any): r is ExamRecord => ['theory', 'yard', 'earned'].every((k) => typeof r[k] === 'boolean') && ['bestTheory', 'bestYard'].every((k) => r[k] === null || Number.isFinite(r[k])) && r.practised.every((id: any) => EXERCISE_IDS.includes(id));
