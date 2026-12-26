import { t } from '../i18n';
import type { Stop } from '../patrol';
import { h } from './dom';
import { reason } from './career-notices';

const HOW = { signal: 'pullOverHow', waiting: 'waitForPatrol', writing: 'beingWritten' } as const;
/** Says why a patrol signals, what to do, and how much of the chance to stop is left. */
export class PatrolPrompt {
  readonly el: HTMLElement; private why = h('span'); private how = h('p'); private left = h('i'); private shown = '';
  constructor() { this.el = h('div', { class: 'panel patrol-prompt', role: 'alert', hidden: true }, h('b', {}, t('pullOver')), this.why, this.how, h('div', { class: 'left', 'aria-hidden': 'true' }, this.left)); }
  update(stop: Stop | null) {
    const key = stop ? `${stop.phase} ${stop.offence} ${stop.kmh}` : '';
    if (key !== this.shown) {
      this.shown = key; this.el.hidden = !stop; this.el.parentElement?.classList.toggle('pulled', !!stop); if (!stop) return;
      this.why.textContent = reason(stop); this.how.textContent = t(HOW[stop.phase]); this.el.classList.toggle('standing', stop.phase !== 'signal');
    }
    if (stop) this.left.style.width = `${stop.left * 100}%`;
  }
}
