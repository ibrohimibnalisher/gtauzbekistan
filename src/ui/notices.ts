import { h } from './dom';

export interface Notice { title: string; text?: string; tone?: 'good' | 'bad' | 'level'; seconds?: number }
const VISIBLE = 3, SECONDS = 3.5;

/** Short messages at the top of the screen. Those that do not fit wait for their turn. */
export class Notices {
  readonly el = h('div', { class: 'notices', role: 'status' }); private queue: Notice[] = []; private shown: { notice: Notice; left: number; el: HTMLElement }[] = [];
  push(notice: Notice) {
    const same = (n: Notice) => n.title === notice.title && n.text === notice.text, up = this.shown.find((s) => same(s.notice));
    if (up) up.left = notice.seconds ?? SECONDS; else if (!this.queue.some(same)) this.queue.push(notice);
    this.tick(0);
  }
  /** Time that the player could read them; the game does not pass time while a dialog covers them. */
  tick(dt: number) {
    for (const s of this.shown) if ((s.left -= dt) <= 0) s.el.remove();
    this.shown = this.shown.filter((s) => s.left > 0);
    while (this.shown.length < VISIBLE && this.queue.length) { const notice = this.queue.shift()!, el = h('div', { class: `panel notice ${notice.tone ?? ''}` }, h('b', {}, notice.title), ...(notice.text ? [h('span', {}, notice.text)] : [])); this.shown.push({ notice, left: notice.seconds ?? SECONDS, el }); this.el.append(el); }
  }
}
