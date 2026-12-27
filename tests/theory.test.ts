import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/exam/questions';
import { THEORY } from '../src/exam/rules';
import { isRight } from '../src/exam/theory';
import { Sim } from '../src/sim';
import { CityMap } from '../src/world/data';
import { rng } from './rng';

const map = new CityMap(JSON.parse(readFileSync('tests/fixtures/centre.json', 'utf8')));
const sit = (kind: 'exam' | 'practice' = 'exam', seed = 5) => { const sim = new Sim(map, rng(seed), { places: [] }); sim.command({ do: 'theoryStart', kind }); sim.drain(); return sim; };
const answer = (sim: Sim, n: number, right: boolean) => { const a = sim.modes.theory.paper!.asked[n]; sim.command({ do: 'theoryAnswer', n, choice: a.order.findIndex((o) => (o === 0) === right) }); };

describe('the questions', () => {
  it('each have three answers and an explanation, in three languages', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(60); expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) { expect(q.answers, q.id).toHaveLength(3); for (const text of [q.text, q.why, ...q.answers]) { expect(text, q.id).toHaveLength(3); for (const s of text) expect(s.trim().length, q.id).toBeGreaterThan(1); } for (const l of [0, 1, 2]) expect(new Set(q.answers.map((a) => a[l])).size, q.id).toBe(3); }
  });
  it('are Uzbek in the first place and Russian in the second, with the right apostrophe', () => { for (const q of QUESTIONS) for (const [uz, ru, en] of [q.text, q.why, ...q.answers]) { expect(uz, q.id).not.toMatch(/[а-яё'’‘]/i); expect(en, q.id).not.toMatch(/[а-яёʻ]/i); expect(/[а-яё]/i.test(ru), `${q.id}: ${ru}`).toBe(true); } });
});

describe('the theory exam', () => {
  it('asks twenty different questions, their answers in mixed order', () => {
    const { asked, clock } = sit().modes.theory.paper!; expect(new Set(asked.map((a) => a.question.id)).size).toBe(THEORY.questions); expect(clock).toBe(25 * 60); expect(new Set(asked.map((a) => a.order.indexOf(0))).size).toBe(3); expect(new Set(asked.map((a) => a.question.subject)).size).toBeGreaterThanOrEqual(6);
    expect(sit('exam', 6).modes.theory.paper!.asked.map((a) => a.question.id)).not.toEqual(asked.map((a) => a.question.id));
  });
  it('is passed with eighteen right answers and failed with seventeen', () => {
    for (const right of [18, 17]) { const sim = sit(); for (let n = 0; n < 20; n++) answer(sim, n, n < right); expect(sim.drain()).toEqual([{ type: 'theoryDone', right, passed: right === 18, late: false }]); expect(sim.career.state.exam).toMatchObject({ theory: right === 18, bestTheory: right }); }
  });
  it('takes the first answer as final and tells nothing until the end', () => {
    const sim = sit(); answer(sim, 3, false); expect(sim.drain()).toEqual([]); answer(sim, 3, true); const a = sim.modes.theory.paper!.asked[3]; expect(isRight(a, a.answer)).toBe(false);
  });
  it('is handed in when the time is up, with what is there', () => { const sim = sit(); for (let n = 0; n < 5; n++) answer(sim, n, true); sim.idle(25 * 60 - 1); expect(sim.drain()).toEqual([]); sim.idle(2); expect(sim.drain()).toEqual([{ type: 'theoryDone', right: 5, passed: false, late: true }]); });
  it('can be handed in early', () => { const sim = sit(); answer(sim, 0, true); sim.command({ do: 'theoryHandIn' }); expect(sim.drain()).toMatchObject([{ type: 'theoryDone', right: 1, passed: false }]); });
  it('tells at once in practice, has no clock there and counts for nothing', () => {
    const sim = sit('practice'); answer(sim, 0, false); expect(sim.drain()).toEqual([{ type: 'theoryAnswered', right: false }]); sim.idle(3600); expect(sim.modes.theory.paper!.result).toBeNull(); for (let n = 1; n < 20; n++) answer(sim, n, true); expect(sim.modes.theory.paper!.result).toMatchObject({ right: 19 }); expect(sim.career.state.exam).toMatchObject({ theory: false, bestTheory: null });
  });
});
