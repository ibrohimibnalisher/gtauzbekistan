import { t } from '../i18n';
import type { Stop } from '../patrol';
import { h } from './dom';
import { reason } from './career-notices';

const HOW = { signal: 'pullOverHow', hunt: 'huntHow', waiting: 'waitForPatrol', walking: 'inspectorComes', greeting: 'inspectorGreets', writing: 'beingWritten' } as const;
/** Says why a patrol signals, what to do, and how much of the chance to stop is left. */
export class PatrolPrompt {
  readonly el: HTMLElement; private title = h('b', {}, t('pullOver')); private why = h('span'); private how = h('p'); private left = h('i'); private shown = '';
  constructor() { this.el = h('div', { class: 'panel patrol-prompt', role: 'alert', hidden: true }, this.title, this.why, this.how, h('div', { class: 'left', 'aria-hidden': 'true' }, this.left)); }
  update(stop: Stop | null) {
    const key = stop ? `${stop.phase} ${stop.offence} ${stop.kmh}` : '';
    if (key !== this.shown) {
      this.shown = key; this.el.hidden = !stop; this.el.parentElement?.classList.toggle('pulled', !!stop); if (!stop) return;
      this.title.textContent = t(stop.phase === 'hunt' ? 'hunted' : stop.phase === 'signal' ? 'pullOver' : 'pulledOver'); this.why.textContent = reason(stop); this.how.textContent = t(HOW[stop.phase]); this.el.classList.toggle('standing', stop.phase !== 'signal' && stop.phase !== 'hunt');
    }
    if (stop) this.left.style.width = `${stop.left * 100}%`;
  }
}
