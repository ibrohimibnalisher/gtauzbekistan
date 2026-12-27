/** Slower than this is worth a plainer picture, faster leaves room for a finer one. Milliseconds a frame. */
const SLOW = 21, FAST = 17.6;
/** Seconds of play each judgement rests on, and how long a finer picture waits after a coarser one was needed. */
const WINDOW = 1.2, HOLD = 25;
/** The plainest city `plain` leads to. */
export const PLAINEST = 2;

/**
 * Keeps play smooth in the "auto" quality: first by a less sharp picture, but only while that really helps.
 * Where the time goes into the number of things drawn, sharpness is given back and the city gets plainer instead.
 */
export class Pace {
  /** Pixels drawn for each pixel of the page, and how much of the far city is left out: 0 none, PLAINEST most. */
  ratio: number; plain = 0;
  private frames: number[] = []; private spent = 0; private hold = 0; private ceiling = Infinity; private tried: { ratio: number; ms: number } | null = null; private helps = true; private skip = 1;
  constructor(private readonly least: number, private readonly most: number) { this.ratio = most; }
  /** The city was just loaded or the game stood: what comes next says nothing about the speed. */
  settle() { this.frames = []; this.spent = 0; this.skip = 2; this.tried = null; }
  /** Takes the seconds one frame took. True when the picture has to change. */
  tick(dt: number): boolean {
    this.hold -= dt; this.frames.push(dt); if ((this.spent += dt) < WINDOW) return false;
    // Without the slowest tenth: a stutter while a street loads is no reason for a blurred picture.
    const all = this.frames.sort((a, b) => a - b), kept = all.slice(0, Math.max(1, Math.ceil(all.length * 0.9))), ms = (kept.reduce((s, v) => s + v, 0) / kept.length) * 1000; this.frames = []; this.spent = 0;
    if (this.skip > 0) { this.skip--; return false; }
    const { tried } = this; this.tried = null;
    if (tried && ms > SLOW && ms > tried.ms * 0.95) { this.ratio = tried.ratio; this.helps = false; if (this.plain < PLAINEST) this.plain++; this.skip = 1; return true; }
    if (ms > SLOW) {
      if (this.helps && this.ratio > this.least) { this.tried = { ratio: this.ratio, ms }; this.ceiling = this.ratio; this.ratio = Math.max(this.least, this.ratio * 0.84); this.hold = HOLD; return true; }
      if (this.plain < PLAINEST) { this.plain++; this.helps = true; this.skip = 1; return true; }
      return false;
    }
    if (ms < FAST && this.ratio < this.most && (this.hold <= 0 || this.ratio * 1.12 < this.ceiling)) { this.ratio = Math.min(this.most, this.ratio * 1.12); return true; }
    return false;
  }
}
