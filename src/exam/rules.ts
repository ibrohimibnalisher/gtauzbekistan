/** Tuning of the exams. The theory exam is as long and as strict as the real one in Uzbekistan; the penalty points of the yard are ours. */
export const THEORY = { questions: 20, minutes: 25, pass: 18 };
/** The driving exam is failed at this many penalty points, or when the time is up. */
export const YARD = { fail: 100, minutes: 18, limit: 20 };

export type Fault = 'line' | 'hit' | 'noStop' | 'redLight' | 'overLimit' | 'noSignal' | 'rollback' | 'noHazard' | 'lateStop' | 'notInBay' | 'tooSlow' | 'tooLong' | 'pedestrian' | 'wrongSide' | 'skipped' | 'returned';
/** Penalty points for each mistake. */
export const FAULTS: Record<Fault, number> = { line: 20, hit: 35, noStop: 35, redLight: 100, overLimit: 20, noSignal: 20, rollback: 35, noHazard: 20, lateStop: 35, notInBay: 35, tooSlow: 20, tooLong: 35, pedestrian: 100, wrongSide: 35, skipped: 50, returned: 20 };
/** The same mistake counts once more only after this many seconds without it. */
export const FAULT_PAUSE = 2;
/** For the first licence earned at the centre. */
export const EXAM_REWARD = { money: 10_000, xp: 100 };
/** km/h over the limit of the yard that are let pass. */
export const YARD_TOLERANCE = 3;
/** The car of the exam centre, and how much of its pedal is left: full throttle has no place on a yard. */
export const YARD_CAR = 'naqsh', PEDAL = 0.45;
