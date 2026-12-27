import type { CareerView } from '../career/commands';
import { EXERCISE_IDS, type ExerciseId } from '../exam/ids';
import { EXAM_REWARD, FAULTS, THEORY, YARD } from '../exam/rules';
import { isRight, type Paper, type TheoryCommand } from '../exam/theory';
import type { YardView } from '../exam/yard';
import { fill, li, sum, t } from '../i18n';
import type { TaxiView } from '../taxi/taxi';
import { h, veil } from './dom';
import { signSvg } from './road-signs';

export interface ExamHost {
  readonly career: CareerView; readonly taxi: TaxiView; readonly yard: YardView; readonly paper: Paper | null;
  theory(c: TheoryCommand): void;
  /** Drives out to the yard for the whole exam or for one exercise; false when the car could not be loaded. */
  enterYard(what: 'exam' | ExerciseId): Promise<boolean>;
  yardAgain(): void; yardSkip(): void;
  /** Ends the test and shows the main menu, or the exam centre over it. */
  leaveYard(centre?: boolean): void;
}
export const exerciseName = (id: ExerciseId) => t(`ex_${id}`);
export const exerciseRule = (id: ExerciseId) => t(`do_${id}`);
export const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const button = (cls: string, label: string, click: () => void) => h('button', { type: 'button', class: cls, click }, label) as HTMLButtonElement;

/** Both exams, and every exercise with its rule. */
export function centreDialog(host: ExamHost, close: () => void, paper: (kind: Paper['kind']) => void): HTMLElement {
  const { exam, licence } = host.career.state, note = h('p', { class: 'warn', role: 'status', hidden: !host.taxi.shift }, t('examEndsShift')); let shown: ExerciseId = EXERCISE_IDS.find((id) => !exam.practised.includes(id)) ?? EXERCISE_IDS[0];
  const enter = async (what: 'exam' | ExerciseId) => { const all = [...box.querySelectorAll<HTMLButtonElement>('.go')], was = all.map((b) => b.disabled); all.forEach((b) => (b.disabled = true)); if (await host.enterYard(what)) return; all.forEach((b, i) => (b.disabled = was[i])); note.textContent = t('yardFailed'); note.hidden = false; };
  const state = (done: boolean) => h('em', { class: done ? 'done' : '' }, done ? `✓ ${t('passedMark')}` : t('notPassed'));
  const yard = button('go yard-exam', t('takeExam'), () => void enter('exam')); yard.disabled = !exam.theory;
  const exams = h('div', { class: 'exams' },
    h('section', {}, h('h3', {}, '1. ', t('theoryExam')), state(exam.theory), h('p', {}, fill('theoryTerms', { n: THEORY.questions, min: THEORY.minutes, pass: THEORY.pass })), h('small', {}, exam.bestTheory === null ? '' : fill('bestRight', { n: exam.bestTheory, of: THEORY.questions })), h('div', { class: 'acts' }, button('plain theory-practice', t('practise'), () => paper('practice')), button('go theory-exam', t('takeExam'), () => paper('exam')))),
    h('section', {}, h('h3', {}, '2. ', t('yardExam')), state(exam.yard), h('p', {}, fill('yardTerms', { n: EXERCISE_IDS.length, min: YARD.minutes, fail: YARD.fail })), h('small', {}, !exam.theory ? t('theoryFirst') : exam.bestYard === null ? '' : fill('bestYard', { n: exam.bestYard })), h('div', { class: 'acts' }, yard)));
  const rule = h('div', { class: 'rule' }), list = h('div', { class: 'exercises', role: 'group', 'aria-label': t('exercises') });
  const show = (id: ExerciseId) => { shown = id; list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === id))); rule.replaceChildren(h('b', {}, `${EXERCISE_IDS.indexOf(id) + 1}. ${exerciseName(id)}`), h('p', {}, exerciseRule(id)), button('go practise', t('practiseThis'), () => void enter(shown))); };
  EXERCISE_IDS.forEach((id, i) => { const done = exam.practised.includes(id); list.append(h('button', { type: 'button', 'data-value': id, class: done ? 'done' : '', title: done ? t('doneClean') : undefined, click: () => show(id) }, h('i', {}, done ? '✓' : String(i + 1)), exerciseName(id))); });
  const box = h('div', { class: 'panel exam-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('examCentre'), tabindex: '-1' },
    h('header', {}, h('h2', {}, t('examCentre')), h('p', { class: licence ? '' : 'away' }, licence ? `${t('examIntro')} ${t('licenceIn')}` : t('licenceOut'))),
    h('div', { class: 'scroll' }, exams, h('div', { class: 'yard-list' }, h('h3', {}, t('exercises'), h('span', {}, fill('practisedOf', { n: exam.practised.length, of: EXERCISE_IDS.length }))), h('div', { class: 'both' }, list, rule))),
    note, h('footer', {}, h('p', { class: 'win' }, exam.earned ? '' : fill('examReward', { sum: sum(EXAM_REWARD.money), xp: EXAM_REWARD.xp })), button('plain', t('close'), close)));
  show(shown); return veil(box, close);
}

/** The paper of the theory exam: one question at a time, then every mistake with its explanation. */
export class PaperDialog {
  readonly el: HTMLElement; private box = h('div', { class: 'panel paper', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('theoryExam'), tabindex: '-1', keydown: (e) => this.key(e as KeyboardEvent) }); private clock = h('b'); private n = 0; private ask: 'leave' | 'hand' | null = null; private done = false;
  constructor(private host: ExamHost, private close: () => void) { this.el = veil(this.box, () => this.back()); this.draw(); }
  /** Esc on a running exam asks first. */
  back() { const p = this.host.paper; if (p && !p.result && p.kind === 'exam' && this.ask !== 'leave') { this.ask = 'leave'; this.draw(); return; } this.leave(); }
  private leave() { this.host.theory({ do: 'theoryClose' }); this.close(); }
  private again(kind: Paper['kind']) { this.host.theory({ do: 'theoryStart', kind }); this.n = 0; this.ask = null; this.done = false; this.draw(); }
  private key(e: KeyboardEvent) { const p = this.host.paper, k = Number(e.key); if (!p || p.result || this.ask || !(k >= 1 && k <= p.asked[this.n].order.length)) return; e.preventDefault(); this.answer(k - 1); }
  private answer(choice: number) {
    const p = this.host.paper!, { n } = this; if (p.asked[n].answer !== null) return; this.host.theory({ do: 'theoryAnswer', n, choice }); if (p.kind === 'exam') this.next(); this.draw();
  }
  /** To the next question without an answer. */
  private next() { const { asked } = this.host.paper!, all = asked.map((_, i) => (this.n + 1 + i) % asked.length); this.n = all.find((i) => asked[i].answer === null) ?? this.n; }
  /** The clock; and the result, when the time ran out by itself. */
  update() { const p = this.host.paper; if (!p) return; if (p.result && !this.done) this.draw(); const now = minutes(p.kind === 'exam' ? Math.ceil(p.clock) : p.clock); if (this.clock.textContent !== now) { this.clock.textContent = now; this.clock.classList.toggle('late', p.kind === 'exam' && p.clock < 60); } }
  private draw() {
    const p = this.host.paper!; this.done = !!p.result; this.box.replaceChildren(...(p.result ? this.result(p) : this.question(p))); this.update(); this.box.focus(); if (!p.result) this.box.querySelector('.why')?.scrollIntoView({ block: 'nearest' });
  }
  private question(p: Paper): HTMLElement[] {
    const i = li(), a = p.asked[this.n], q = a.question, told = p.kind === 'practice' && a.answer !== null, left = p.asked.filter((x) => x.answer === null).length;
    const grid = h('div', { class: 'grid', role: 'group', 'aria-label': t('theoryExam') }, ...p.asked.map((x, k) => h('button', { type: 'button', class: x.answer === null ? '' : p.kind === 'exam' ? 'given' : isRight(x, x.answer) ? 'right' : 'wrong', 'aria-current': k === this.n ? 'true' : undefined, 'aria-label': fill('questionOf', { n: k + 1, of: p.asked.length }), click: () => { this.n = k; this.ask = null; this.draw(); } }, String(k + 1))));
    const answers = h('div', { class: 'answers' }, ...a.order.map((o, k) => h('button', { type: 'button', disabled: a.answer !== null, class: told && isRight(a, k) ? 'right' : a.answer === k ? (told ? 'wrong' : 'given') : '', click: () => this.answer(k) }, h('i', {}, String(k + 1)), h('span', {}, q.answers[o][i]))));
    const ask = this.ask === 'leave' ? [h('p', { class: 'warn', role: 'alert' }, t('leaveAsk')), button('plain leave-yes', t('leaveYes'), () => this.leave()), button('go', t('stayHere'), () => { this.ask = null; this.draw(); })] : this.ask === 'hand' ? [h('p', { class: 'warn', role: 'alert' }, fill('handAsk', { n: left })), button('plain', t('stayHere'), () => { this.ask = null; this.draw(); }), button('go hand-yes', t('handIn'), () => this.hand())] : null;
    return [h('header', {}, h('h2', {}, fill('questionOf', { n: this.n + 1, of: p.asked.length })), h('span', { class: 'clock' }, p.kind === 'exam' ? `${t('timeLeft')} ` : '', this.clock)), grid,
      h('div', { class: 'scroll' }, h('div', { class: `ask-box ${q.sign ? 'with-sign' : ''}` }, ...(q.sign ? [h('div', { class: 'sign', html: signSvg(q.sign, 120) })] : []), h('p', { class: 'text' }, q.text[i])), answers, ...(told ? [this.why(a.question, isRight(a, a.answer))] : [])),
      h('footer', {}, ...(ask ?? [h('p', {}, p.kind === 'exam' ? t('answersFinal') : ''), button('plain hand-in', t(p.kind === 'exam' ? 'handIn' : 'finishPractice'), () => { if (left && p.kind === 'exam') { this.ask = 'hand'; this.draw(); } else this.hand(); }), ...(p.kind === 'exam' ? [] : [button('go next', t('nextQuestion'), () => { this.next(); this.draw(); })])]))];
  }
  private hand() { this.host.theory({ do: 'theoryHandIn' }); this.draw(); }
  private why(q: Paper['asked'][number]['question'], right: boolean | null) { return h('div', { class: `why ${right === null ? '' : right ? 'right' : 'wrong'}`, role: 'status' }, ...(right === null ? [] : [h('b', {}, t(right ? 'rightAnswer' : 'wrongAnswer'))]), h('p', {}, q.why[li()]), ...(q.rule ? [h('small', {}, fill('clause', { n: q.rule }))] : [])); }
  private result(p: Paper): HTMLElement[] {
    const { right, passed, late } = p.result!, i = li(), exam = p.kind === 'exam', { state } = this.host.career, wrong = p.asked.filter((a) => (exam || a.answer !== null) && !isRight(a, a.answer)), next = !exam || !passed ? '' : !state.exam.yard ? t('nextYard') : !state.licence && state.fines.length ? t('payLeft') : '';
    return [h('header', {}, h('h2', { class: passed ? 'won' : exam ? 'lost' : '' }, exam ? t(passed ? 'examPassed' : 'examFailed') : t('theoryExam')), h('b', { class: 'score' }, fill('rightOf', { n: right, of: p.asked.length })), h('p', {}, [late ? t('endedTime') : '', fill('passMark', { n: THEORY.pass }), next].filter(Boolean).join(exam ? ' · ' : ' '))),
      h('div', { class: 'scroll' }, h('h3', {}, t(wrong.length ? 'yourMistakes' : 'allRight')), ...wrong.map((a) => h('article', {}, h('div', { class: `ask-box ${a.question.sign ? 'with-sign' : ''}` }, ...(a.question.sign ? [h('div', { class: 'sign', html: signSvg(a.question.sign, 64) })] : []), h('p', { class: 'text' }, `${p.asked.indexOf(a) + 1}. ${a.question.text[i]}`)), h('p', { class: 'mine' }, `${t('yourAnswer')}: ${a.answer === null ? t('noAnswer') : a.question.answers[a.order[a.answer]][i]}`), h('p', { class: 'correct' }, `${t('correctIs')}: ${a.question.answers[0][i]}`), this.why(a.question, null)))),
      h('footer', {}, button('plain centre', t('toCentre'), () => this.leave()), button('go again', t('again'), () => this.again(p.kind)))];
  }
}

/** What came of the exam or of one exercise: every mistake and its points. */
export function yardResults(host: ExamHost): HTMLElement {
  const test = host.yard.test!, { outcome, marks, kind, exercise } = test, { passed, points, time, reason } = outcome!, exam = kind === 'exam', { state } = host.career, leave = () => host.leaveYard(), next = EXERCISE_IDS[EXERCISE_IDS.indexOf(exercise) + 1];
  const said = [...(reason ? [t(reason === 'time' ? 'endedTime' : 'endedPoints')] : []), exam ? fill('pointsShare', { n: points, of: YARD.fail }) : fill('pointsNow', { n: points }), fill('usedTime', { time: minutes(time) }), ...(exam && passed && !state.licence && state.fines.length ? [t('payLeft')] : []), ...(!exam && !passed ? [t('needClean')] : [])].join(' · ');
  return veil(h('div', { class: 'panel yard-results', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('yardName'), tabindex: '-1' },
    h('header', {}, h('h2', { class: passed ? 'won' : exam ? 'lost' : '' }, t(exam ? (passed ? 'examPassed' : 'examFailed') : passed ? 'cleanDone' : 'withFaults')), ...(exam ? [] : [h('b', {}, exerciseName(exercise))]), h('p', {}, said)),
    h('div', { class: 'scroll' }, marks.length ? h('ul', {}, ...marks.map((m) => h('li', {}, h('span', {}, t(`fault_${m.fault}`)), h('small', {}, `${EXERCISE_IDS.indexOf(m.exercise) + 1}. ${exerciseName(m.exercise)}, ${minutes(m.at)}`), h('b', {}, `+${m.points}`)))) : h('p', { class: 'none' }, t('noFaults'))),
    h('footer', {}, button('plain leave', t('menu'), leave), button('plain centre', t('toCentre'), () => host.leaveYard(true)), button(`${!exam && passed && next ? 'plain' : 'go'} again`, t('again'), () => host.yardAgain()), ...(!exam && passed && next ? [button('go next', t('nextExercise'), () => void host.enterYard(next))] : []))), leave);
}
export const skipLabel = () => fill('skipExercise', { n: FAULTS.skipped });
export const returnLabel = (exam: boolean) => (exam ? fill('backCosts', { n: FAULTS.returned }) : t('backToStart'));
