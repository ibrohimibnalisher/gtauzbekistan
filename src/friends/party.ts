import type { CarId } from '../career/rules';
import type { Field, Run, Seat } from '../race/guest';
import { LAPS, type Laps } from '../race/rules';
import { TRACKS, trackById, type TrackId } from '../race/track';
import { otherVersion, readCard, VERSION, type Card, type Choice, type Plan } from './card';
import type { Heard, Line } from './line';
import { EVERY, LEAD, LISTEN, LOADING, MOST, SILENT } from './rules';

export interface Member { seat: Seat; me: boolean; host: boolean; here: boolean; /** Is out on the track of the race going on. */ driving: boolean }
/** What a player keeps, to find their place again after closing the page: the start is on the clock of the device. */
export interface Keep { seat: number; no: number; start: number | null; run: Run | null }
interface Friend { card: Card; at: number; id: string; /** Smallest difference between their clock and ours, in this stretch of time and in the last. */ lag: [number, number]; since: number }
/** The smallest difference is looked for anew this often: clocks drift. In milliseconds. */
const STRETCH = 20_000;

/**
 * Friends in one room, without a screen or a network: cards in, cards out. Nobody is the server. The first
 * who is here is the host, whose plan counts; when they go, the next one carries it on.
 */
export class Party {
  private friends = new Map<string, Friend>(); private seat: number; private opened: number | null = null; private sent = -1e9; private changed = true; private plan: Plan; private planned = 0;
  /** The start on our clock. */
  private start: number | null = null; private ready = 0; private run: Run | null = null; private back: Run | null;
  /** The race that was already called when this player came: whoever left it on purpose is not pulled back in. */
  private missed = 0; private fresh: boolean;
  /** Somebody in the room plays another version. */
  strangers = false;
  constructor(private line: Line, private me: Seat, private now: () => number, { founder = false, keep = null, track = TRACKS[0].id, laps = LAPS[0], wall = Date.now }: { founder?: boolean; keep?: Keep | null; track?: TrackId; laps?: Laps; wall?: () => number } = {}, private rnd: () => number = Math.random) {
    this.seat = keep?.seat ?? (founder ? 1 : 0); this.plan = { no: 0, track, laps, grid: [], go: null, next: { track, laps } }; this.back = this.run = keep?.run ?? null; this.wall = wall; this.fresh = !keep; if (keep) this.kept = keep;
  }
  private wall: () => number; private kept: Keep | null = null;

  /** Call it often: it listens, decides what the host decides, and talks. */
  tick() {
    const now = this.now(), { line } = this; if (line.open) this.opened ??= now; this.listen(now);
    if (!this.seat && this.opened !== null && now - this.opened > LISTEN) { this.seat = 1 + Math.max(0, ...[...this.friends.values()].map((f) => f.card.seat)); this.changed = true; }
    this.agree(now); if (this.hosting) this.lead(now);
    const wait = this.changed ? EVERY.change : this.racing ? EVERY.race : EVERY.room; if (line.open && now - this.sent >= wait) { this.sent = now; this.changed = false; line.send(this.card(now)); }
  }
  private listen(now: number) {
    this.strangers = false; const seen = new Map<string, Heard & { card: Card }>();
    // After a break somebody may be there twice for a while: the later word counts.
    for (const h of this.line.others()) { const card = readCard(h.card); if (!card) { this.strangers ||= otherVersion(h.card) && now - h.at < SILENT; continue; } if (card.who !== this.me.who && (seen.get(card.who)?.at ?? -1e12) < h.at) seen.set(card.who, { ...h, card }); }
    for (const [who, { id, card, at }] of seen) {
      const f = this.friends.get(who), lag = at - card.beat; if (!f || f.id !== id) { this.friends.set(who, { id, card, at, lag: [lag, lag], since: now }); continue; }
      if (at === f.at) continue; f.card = card; f.at = at; if (now - f.since > STRETCH) { f.lag = [lag, f.lag[0]]; f.since = now; } else f.lag[0] = Math.min(f.lag[0], lag);
    }
    for (const [who, f] of this.friends) if (now - f.at > SILENT && !seen.has(who) && !this.plan.grid.some((s) => s.who === who)) this.friends.delete(who);
  }
  /** Our clock when theirs shows `t`. Each side sees the difference plus the way of the word; half of what the two see apart is the difference. */
  private ours(f: Friend, t: number) { const there = Math.min(...f.lag), back = f.card.hears[this.me.who]; return t + (back === undefined ? there : (there - back) / 2); }
  /** The plan of the later race counts, and for the same race that of the host. */
  private agree(now: number) {
    const host = this.host, all = [...this.friends.values()].filter((f) => f.card.plan && now - f.at <= SILENT).sort((a, b) => b.card.plan!.no - a.card.plan!.no || Number(b.card.who === host) - Number(a.card.who === host)), f = all[0]; if (!f) return; const p = f.card.plan!;
    if (this.fresh) { this.fresh = false; this.missed = p.no; }
    if (p.no > this.plan.no) { this.adopt(p, now); this.start = p.go === null ? null : this.ours(f, p.go); }
    else if (p.no === this.plan.no) { if (f.card.who === host) this.plan = { ...p }; if (this.start === null && p.go !== null) this.start = this.ours(f, p.go); }
    const k = this.kept; if (k && k.no === this.plan.no && k.start !== null) { this.start = this.now() + k.start - this.wall(); this.kept = null; }
  }
  private adopt(p: Plan, now: number) { this.plan = { ...p }; this.planned = now; this.start = null; if (this.run?.no !== p.no) this.run = null; if (this.back?.no !== p.no) this.back = null; this.changed = true; }
  private lead(now: number) {
    const { grid, no } = this.plan; if (!grid.length || this.start !== null) return;
    const waiting = grid.some((s) => (s.who === this.me.who ? this.ready < no : this.here(s.who) && this.friends.get(s.who)!.card.ready < no)); if (!waiting || now - this.planned > LOADING) { this.start = now + LEAD; this.changed = true; }
  }
  private card(now: number): Card {
    const { me, plan, seat } = this, theirs = this.host && this.friends.get(this.host)?.card.plan, round = (n: number) => Math.round(n * 1000) / 1000;
    // Whoever knows of a later race than the host says so: the host may have come back from a break.
    return { v: VERSION, ...me, seat, beat: round(now), hears: Object.fromEntries([...this.friends].map(([who, f]) => [who, round(Math.min(...f.lag))])), ready: this.ready, plan: this.hosting || seat && theirs && theirs.no < plan.no ? { ...plan, go: this.start === null ? null : round(this.start) } : null, run: this.run };
  }

  private here(who: string) { const f = this.friends.get(who); return !!f && this.now() - f.at <= SILENT; }
  private get order() { return [{ who: this.me.who, seat: this.seat }, ...[...this.friends.values()].filter((f) => this.here(f.card.who)).map((f) => ({ who: f.card.who, seat: f.card.seat }))].filter((m) => m.seat).sort((a, b) => a.seat - b.seat || (a.who < b.who ? -1 : 1)); }
  private get host(): string | null { return this.order[0]?.who ?? null; }
  get hosting() { return this.host === this.me.who; }
  /** Has this player a place in the room yet? */
  get settled() { return this.seat > 0; }
  get open() { return this.line.open; }
  get closed() { return this.line.refused === 'closed'; }
  /** More came than can race together, and this player is one too many. */
  get full() { return this.line.refused === 'full' || this.settled && this.order.findIndex((m) => m.who === this.me.who) >= MOST; }
  get members(): Member[] {
    const { host, plan } = this, on = (r: Run | null) => !!r && r.no === plan.no && !r.quit && r.splits.length < plan.laps;
    return this.order.map(({ who }) => { const f = this.friends.get(who), c = f?.card; return { seat: c ? { who, name: c.name, car: c.car, color: c.color } : this.me, me: !c, host: who === host, here: true, driving: on(c ? c.run : this.run) }; });
  }
  get choice(): Choice { return this.plan.next; }
  /** The race everybody should be in now, if this player has a place in it. */
  get called(): { no: number; track: TrackId; laps: Laps; grid: readonly Seat[]; car: CarId } | null { const { no, track, laps, grid } = this.plan, mine = grid.find((s) => s.who === this.me.who); return mine && no !== this.missed ? { no, track, laps, grid, car: mine.car } : null; }
  private get racing() { return this.run?.no === this.plan.no && !this.run.quit && this.start !== null; }
  /** Has this player driven the race now on to its end, or given it up? */
  get done() { const r = this.run; return !!r && r.no === this.plan.no && (r.quit || r.splits.length >= this.plan.laps); }

  // ── what the player does ──
  dress(more: Partial<Pick<Seat, 'name' | 'car' | 'color'>>) { this.me = { ...this.me, ...more }; this.changed = true; }
  /** Only the host chooses, and the next race, not the one on the way. */
  choose(more: Partial<Choice>) { if (!this.hosting || more.track && !trackById(more.track)) return; this.plan = { ...this.plan, next: { ...this.plan.next, ...more } }; this.changed = true; }
  get canCall() { const n = this.order.length; return this.hosting && n > 1; }
  /** Calls everybody who is here to the grid, in an order drawn by lot. */
  call() {
    if (!this.canCall) return; const grid = this.members.slice(0, MOST).map((m) => m.seat); for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; }
    this.adopt({ ...this.plan, ...this.plan.next, no: this.plan.no + 1, grid, go: null }, this.now());
  }
  /** The track is loaded. */
  arrive(no: number) { this.ready = no; this.changed = true; }
  drive(run: Run) { if (run.no === this.plan.no) this.run = run; }
  quit() { if (!this.done && this.run) { this.run = { ...this.run, quit: true }; this.changed = true; } }
  leave() { this.line.close(); }

  field(): Field {
    const { no, grid } = this.plan, r = this.back; return {
      no, grid, me: this.me.who, clock: () => (this.start === null ? null : (this.now() - this.start) / 1000), here: (who) => this.here(who),
      run: (who) => { const run = this.friends.get(who)?.card.run; return run?.no === no ? run : null; }, back: r && r.no === no && !r.quit ? { s: r.s, splits: r.splits } : undefined,
    };
  }
  keep(): Keep { return { seat: this.seat, no: this.plan.no, start: this.start === null ? null : this.wall() + this.start - this.now(), run: this.run }; }
}
