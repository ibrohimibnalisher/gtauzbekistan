import { fill, t } from '../i18n';
import { TOUCH } from '../touch';
import type { RaceView } from '../race/race';
import { h } from './dom';
import { lapClock } from './race-look';

/** Seconds that "go" and the time of a lap stay on the screen. */
const GO = 1.3, LAP = 3.5;
/** Place, lap and time during a race, the countdown, and a word to those who are lost. */
export class RaceHud {
  private place = h('b'); private of = h('span'); private lap = h('div', { class: 'lap' }); private time = h('div', { class: 'time' }); private share = h('i'); private big = h('div', { class: 'race-big', role: 'status', hidden: true }); private shown = ''; private lostText = h('span'); private lostTitle = h('b');
  private lost = h('div', { class: 'panel race-lost', role: 'alert', hidden: true }, this.lostTitle, this.lostText, h('button', { type: 'button', class: 'plain', click: () => this.back() }, t(TOUCH ? 'toTrack' : 'toTrackNow')));
  private card = h('div', { class: 'panel race-card' }, h('div', { class: 'rank' }, this.place, this.of), h('div', {}, this.time, this.lap), h('div', { class: 'share' }, this.share));
  private tags = h('div', { class: 'race-tags', 'aria-hidden': 'true' });
  readonly els = [this.tags, this.card, this.big, this.lost];
  constructor(private race: RaceView, private back: () => void) {}
  /** Names over the cars of friends: where on the screen, in px. */
  names(all: readonly { name: string; x: number; y: number }[]) { while (this.tags.children.length < all.length) this.tags.append(h('b')); [...this.tags.children].forEach((e, i) => { const n = all[i], b = e as HTMLElement; b.hidden = !n; if (!n) return; if (b.textContent !== n.name) b.textContent = n.name; b.style.transform = `translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) translate(-50%,-100%)`; }); }
  update() {
    const s = this.race.standing, h1 = this.race.heat; if (!s || !h1) return;
    this.place.textContent = String(s.place); this.of.textContent = `/${s.of}`; this.time.textContent = lapClock(s.time); this.lap.textContent = fill(s.laps > 1 ? 'lapBoth' : 'lapShare', { lap: s.lap, of: s.laps, n: Math.floor(s.share * 100) }); this.share.style.width = `${s.share * 100}%`;
    const n = Math.ceil(h1.wait), waits = h1.phase === 'grid' && !!h1.setup.friends && h1.setup.friends.clock() === null, said = waits ? t('waitingAll') : h1.phase === 'grid' ? (n <= 3 ? String(n) : '') : h1.phase === 'finished' ? `${t('finished')} ${s.place}/${s.of}` : h1.clock < GO ? t('go321') : s.lastLap !== null && s.lapTime < LAP ? fill('lapDone', { n: s.lap - 1, time: lapClock(s.lastLap) }) : '';
    if (said !== this.shown) { this.shown = said; this.big.hidden = !said; this.big.classList.toggle('waits', waits); this.big.classList.toggle('small', h1.phase === 'race' && h1.clock > GO); this.big.replaceChildren(h('span', {}, said)); }
    const lost = h1.astray; this.lost.hidden = !lost; if (lost) { this.lostTitle.textContent = t(lost); this.lostText.textContent = lost === 'offTrack' ? fill('offTrackMore', { n: Math.ceil(h1.fetch) }) : ''; }
  }
}
