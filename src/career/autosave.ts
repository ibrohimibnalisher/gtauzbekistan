import type { Career } from './career';
import { saveCareer } from './save';

/** Seconds of play between two saves when nothing special happens. */
const EVERY = 10;

/** Keeps the stored career up to date. `report` hears when saving starts to fail and when it works again. */
export class Autosave {
  private wait = EVERY; private works = true; private last: string;
  constructor(private storage: Parameters<typeof saveCareer>[0], private career: Pick<Career, 'state'>, private report: (works: boolean) => void) { this.last = JSON.stringify(career.state); }
  tick(seconds: number) { if ((this.wait -= seconds) <= 0) this.now(); }
  /** An unchanged career is not written, so that a forgotten tab leaves the progress of another one alone. */
  now() {
    this.wait = EVERY; const state = JSON.stringify(this.career.state); if (state === this.last) return;
    const works = saveCareer(this.storage, this.career); if (works) this.last = state;
    if (works !== this.works) { this.works = works; this.report(works); }
  }
}
