import { Career } from '../src/career/career';
import type { Heard, Line } from '../src/friends/line';
import { Party, type Keep } from '../src/friends/party';
import type { Controls } from '../src/car/physics';
import type { Seat } from '../src/race/guest';
import { Sim, type SimEvent } from '../src/sim';
import type { CityMap } from '../src/world/data';
import { pilot } from './race-helpers';
import { rng } from './rng';

const DT = 1 / 30, REST: Controls = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };
/** A room in one process: words take time, some get lost, and connections break when the test says so. */
export class Hall {
  time = 0; private rnd = rng(11); private ends = new Map<string, { clock: () => number; all: Map<string, Heard>; up: boolean }>(); private post: { due: number; to: string; id: string; text: string | null }[] = []; private count = 0;
  constructor(readonly delay = [30, 90], readonly loss = 0) {}
  line(clock: () => number): Line & { up: boolean } {
    let id = ''; const { ends } = this, all = new Map<string, Heard>(), say = (text: string | null) => { for (const [to, e] of ends) if (to !== id && e.up && (text === null || this.rnd() >= this.loss)) this.post.push({ due: this.time + this.delay[0] + this.rnd() * (this.delay[1] - this.delay[0]), to, id, text }); };
    const enter = () => { id = `p${++this.count}`; all.clear(); ends.set(id, { clock, all, up: true }); }; enter();
    return { refused: null, get open() { return ends.get(id)!.up; }, get up() { return ends.get(id)!.up; }, set up(v) { if (v === ends.get(id)!.up) return; if (v) enter(); else { ends.get(id)!.up = false; say(null); } }, others: () => [...all.values()], send: (card) => say(JSON.stringify(card)), close() { ends.get(id)!.up = false; say(null); } };
  }
  pass(ms: number) { this.time += ms; const due = this.post.filter((p) => p.due <= this.time); this.post = this.post.filter((p) => p.due > this.time); for (const { to, id, text } of due) { const e = this.ends.get(to)!; if (!e.up) continue; if (text === null) e.all.delete(id); else e.all.set(id, { id, card: JSON.parse(text), at: e.clock() }); } }
}
/** A player with a game of their own, whose clock shows something else than those of the others. */
export class Player {
  sim: Sim; career = new Career([]); party!: Party; line!: ReturnType<Hall['line']>; log: SimEvent[] = []; entered = 0; frozen = false; private drives: ((dt: number) => Controls) | null = null; readonly seat: Seat; private off: number;
  constructor(readonly hall: Hall, map: CityMap, k: number, private skill = 0.95, car = 'naqsh') { this.off = k * 73_511; this.seat = { who: `player${k}aaa`, name: `P${k}`, car, color: k }; this.sim = new Sim(map, rng(k + 1), { career: this.career, places: [] }); }
  clock = () => this.hall.time + this.off;
  join(founder = false, keep: Keep | null = null) { this.line = this.hall.line(this.clock); this.party = new Party(this.line, this.seat, this.clock, { founder, keep, wall: () => this.hall.time + 5e8 }, rng(3)); return this; }
  get race() { return this.sim.modes.race; }
  /** One frame, as src/game.ts does it. */
  frame() {
    if (this.frozen) return; const { party, race } = this; party.tick(); const c = party.called;
    if (c && c.no !== this.entered && !party.done) { this.entered = c.no; party.arrive(c.no); this.sim.command({ do: 'raceStart', track: c.track, laps: c.laps, car: c.car, rivals: c.grid.length - 1, friends: party.field() }); this.drives = pilot(this.sim, this.skill); }
    this.sim.step(DT, race.heat?.phase === 'race' ? this.drives!(DT) : REST); if (race.mine) party.drive(race.mine); this.log.push(...this.sim.drain());
  }
}
export function run(players: readonly Player[], seconds: number, until: () => boolean = () => false) { for (let i = 0; i < seconds / DT && !until(); i++) { players[0].hall.pass(DT * 1000); for (const p of players) p.frame(); } }
