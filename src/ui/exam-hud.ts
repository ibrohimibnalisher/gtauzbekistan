import { EXERCISE_IDS, type ExerciseId } from '../exam/ids';
import { YARD } from '../exam/rules';
import type { YardView } from '../exam/yard';
import { fill, t } from '../i18n';
import { TOUCH } from '../touch';
import { h } from './dom';
import { exerciseName, exerciseRule, minutes, skipLabel } from './exam-dialog';

/** Seconds that a word about a mistake or about parking stays. */
const SAID = 2.6;
/** Keys that an exercise needs beyond driving. */
const KEYS: Partial<Record<ExerciseId, string>> = { start: 'Z', hill: 'Space', lights: 'B', garage: 'S', rightTurn: 'B', emergency: 'X', parallel: 'S', leftTurn: 'Z', finish: 'B' };
/** Which exercise it is, its rule, the mistakes so far, and the word of the examiner. */
export class ExamHud {
  private count = h('small'); private name = h('b'); private rule = h('p'); private points = h('span', { class: 'points' }); private time = h('span', { class: 'time' }); private share = h('i'); private big = h('div', { class: 'exam-big', role: 'status', hidden: true }); private shown = ''; private last = ''; private marks = 0; private until = 0; private word = ''; private parked = false; private exam: boolean;
  readonly els: HTMLElement[];
  constructor(private yard: YardView, skip: () => void) {
    this.exam = yard.test!.kind === 'exam'; this.marks = yard.test!.marks.length;
    this.els = [h('div', { class: `panel exam-card ${this.exam ? 'whole' : ''}` }, h('header', {}, this.count, this.name), this.rule, h('footer', {}, this.points, this.time, ...(this.exam ? [h('button', { type: 'button', class: 'plain skip', click: (e) => { (e.currentTarget as HTMLElement).blur(); skip(); } }, skipLabel())] : [])), ...(this.exam ? [h('div', { class: 'share' }, this.share)] : [])), this.big];
  }
  update() {
    const x = this.yard.test; if (!x) return; const { going: g, exercise, marks, clock } = x;
    if (exercise !== this.last) { this.last = exercise; this.parked = false; this.count.textContent = `${EXERCISE_IDS.indexOf(exercise) + 1} / ${EXERCISE_IDS.length}`; this.name.textContent = exerciseName(exercise); this.rule.replaceChildren(exerciseRule(exercise), ...(!TOUCH && KEYS[exercise] ? [' ', h('kbd', {}, KEYS[exercise]!)] : [])); }
    this.points.textContent = this.exam ? fill('pointsShare', { n: x.points, of: YARD.fail }) : fill('pointsNow', { n: x.points }); this.points.classList.toggle('some', x.points > 0); this.time.textContent = minutes(this.exam ? Math.max(0, YARD.minutes * 60 - clock) : clock); this.share.style.width = `${Math.min(100, (x.points / YARD.fail) * 100)}%`;
    if (marks.length > this.marks) { const m = marks[marks.length - 1]; this.word = `${t(`fault_${m.fault}`)} +${m.points}`; this.until = clock + SAID; } this.marks = marks.length;
    if ((exercise === 'garage' || exercise === 'parallel') && g.stood && !this.parked) { this.parked = true; this.word = t('parkedNow'); this.until = clock + SAID; }
    const stop = exercise === 'emergency' && g.called !== null && !g.passed, fault = clock < this.until, said = x.outcome ? '' : fault ? this.word : stop ? t(g.stood ? 'hazardNow' : 'stopNow') : '', cls = `exam-big ${said && stop && !g.stood && !fault ? 'stop' : fault && this.word !== t('parkedNow') ? 'fault' : ''}`;
    if (said !== this.shown) { this.shown = said; this.big.className = cls; this.big.hidden = !said; this.big.replaceChildren(h('span', {}, said)); }
  }
}
