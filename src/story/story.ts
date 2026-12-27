import type { Controls } from '../car/physics';
import type { CareerEvent } from '../career/career';
import { LineWatch, stopLines } from '../career/checkpoints';
import type { CarId } from '../career/rules';
import type { Mode, Point, Seen, Shell } from '../modes/mode';
import { Feeling, type Felt } from '../taxi/feeling';
import { STOP } from '../taxi/rules';
import { stopAt, type Stop } from '../taxi/stops';
import type { CarBody } from '../car/physics';
import type { Race, RaceEvent } from '../race/race';
import type { Hit, TrafficCar } from '../traffic';
import type { Order, Phase, TaxiView } from '../taxi/taxi';
import { Surf } from '../world/data';
import { CAST, type CastId } from './cast';
import { EPISODES } from './episodes';
import { booksAt, carAt, instant, placeAt, type Books } from './record';
import { HURRY, TAIL, THRIFT, type Line, type Spot, type Step } from './script';

/** `mood`: the passenger got out; `care`: the load broke; `late`: the time ran out; `sour`: the passenger arrived in too bad a mood; `caught`: whoever followed caught up; `fuel`: the tank is empty; `beaten`: somebody else won the race. */
export type StoryFailure = 'mood' | 'care' | 'late' | 'sour' | 'caught' | 'fuel' | 'beaten';
/** `talk`: somebody speaks and nothing moves; `go`: to a place by car; `walk`: to somebody on foot; `race`: a race; `fix`: mends the car; the rest is a ride. */
export type StoryPhase = 'talk' | 'race' | 'fix' | 'go' | 'walk' | 'pickup' | 'boarding' | 'trip' | 'leaving' | 'quit' | 'failed' | 'done';
/** An episode being played. */
export interface Play {
  episode: number; step: number; phase: StoryPhase;
  /** The line of the talk that is being said, or the question that is asked. */
  line: number;
  /** The last answer was wrong. */
  slip: boolean;
  /** Seconds left, below zero is too late; null without a limit. */
  clock: number | null;
  /** 0 to 100: how the passenger feels or what is left of the load; null when nothing can be harmed. */
  mood: number | null;
  /** Percent left in the tank; null when nobody counts it. */
  fuel: number | null;
  /** Metres to whoever follows the player; null when nobody does. */
  tail: number | null;
  /** How far getting in or out is, 0 to 1. */
  progress: number;
  failure: StoryFailure | null;
  /** What finishing the episode brought; null when it was finished before. */
  reward: { money: number; xp: number; car: CarId | null } | null;
}
export type StoryCommand =
  /** Begins an episode, or goes on where the player left the newest one; `afresh`: from its beginning. */
  | { do: 'storyStart'; episode: number; afresh?: boolean }
  /** The next line, or past the whole talk. */
  | { do: 'storyNext' | 'storySkip' }
  /** An answer, counted from 0. */
  | { do: 'storyPick'; answer: number }
  /** The step that failed once more. */
  | { do: 'storyRetry' | 'storyLeave' };
export type StoryEvent =
  | { type: 'storyBegan'; episode: number } | { type: 'storyStep'; step: number } | { type: 'storyRefused' }
  /** Somebody follows the player from now on, or has been lost. */
  | { type: 'storyTailed' | 'storyShaken' }
  | { type: 'storyFixed'; right: boolean }
  | ({ type: 'storyMood' } & Felt)
  | { type: 'storyFailed'; failure: StoryFailure } | { type: 'storyDone'; episode: number; reward: Play['reward'] } | { type: 'storyOver' };
const COMMANDS: Record<StoryCommand['do'], true> = { storyStart: true, storyNext: true, storyPick: true, storySkip: true, storyRetry: true, storyLeave: true };
export const isStoryCommand = (c: { do: string }): c is StoryCommand => c.do in COMMANDS;

/** Metres at which one can talk to somebody on foot. */
const TALK = 2.4;
/** Seconds before the first word on a ride, between two lines, and for each letter of one. */
const CHAT = { first: 3, pause: 1.2, least: 2.5, letter: 0.06 };
/** Seconds from the finish of a race until the story goes on. */
const AFTER_RACE = 3;
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** The story: plays episodes, which are data. The car is lent, and the career rests meanwhile. */
export class Story implements Mode<StoryCommand> {
  play: Play | null = null;
  /** Where the player goes back to afterwards. */
  home: (Point & { yaw: number }) | null = null;
  private stops = new Map<Spot, Stop>(); private lines: LineWatch<ReturnType<typeof stopLines>[number]>; private feeling = new Feeling(); private retry = 0; private spoken = 0; private order: Order | null = null; private tail: { /** Where the player was, newest last. */ way: (Point & { yaw: number })[]; car: TrafficCar | null; far: number; near: number } | null = null; private meeting: { who: CastId; at: Point } | null = null;
  private tank = 0; private finished = 0;
  constructor(private shell: Shell, private race: Race) { this.lines = new LineWatch(stopLines(shell.map)); }
  get on() { return !!this.play; }
  get task(): Step | null { const p = this.play; return p && p.phase !== 'done' ? EPISODES[p.episode].steps[p.step] : null; }
  /** Nobody drives or walks while others speak or once it is over. */
  get still() { const p = this.play; return !!p && (p.phase === 'talk' || p.phase === 'fix' || p.phase === 'failed' || p.phase === 'done'); }
  get books(): Books { const p = this.play, r = this.shell.career.state.story; return p ? booksAt(p.episode, p.step) : booksAt(r.done, r.step); }
  /** What is being said: in a talk until the player goes on, on a ride for as long as it takes to read. */
  get said(): Line | null {
    const p = this.play, s = this.task; if (!p || !s) return null; if (s.do === 'talk') return p.phase === 'talk' ? s.lines[p.line] : null; if (s.do === 'fix') return p.phase === 'fix' ? s.asks[p.line][p.slip ? 'wrong' : 'ask'] : null;
    if (s.do !== 'ride' || p.phase !== 'trip') return null; let t = this.spoken - CHAT.first; for (const l of s.chat) { if (t < 0) return null; const long = CHAT.least + CHAT.letter * l[1].length; if (t < long) return l; t -= long + CHAT.pause; } return null;
  }
  /** Who stands at the kerb: the one the player talks to, or is on the way to. */
  get present(): { who: CastId; at: Point; /** They look at the car. */ talking: boolean } | null { const s = this.task; return this.meeting && { ...this.meeting, talking: s?.do === 'talk' && !!s.with }; }
  /** Where the player has to get to. */
  get goal(): Point | null {
    const p = this.play, s = this.task; if (!p || !s) return null;
    switch (p.phase) { case 'go': return s.do === 'drive' ? this.stopOf(s.to) : null; case 'walk': return this.meeting!.at; case 'pickup': case 'boarding': return this.order!.from; case 'trip': case 'leaving': return this.order!.to; default: return null; }
  }
  /** Where the step begins that would be tried again. */
  get again(): Stop | null { const p = this.play; return p && this.stopOf(placeAt(p.episode, p.step)); }
  /** The step as the taxi scene draws an order: people getting in and out, and the mark on the road. */
  get asTaxi(): TaxiView {
    const p = this.play!, { goal } = this, ride = this.order && !['talk', 'race', 'fix', 'go', 'walk', 'failed', 'done'].includes(p.phase), phase: Phase = ride ? (p.phase as Phase) : 'trip';
    return { goal: goal as Stop | null, held: false, cancelStars: null, shift: { service: null, phase, order: ride ? this.order : null, wait: 0, mood: p.mood ?? 100, clock: p.clock, progress: p.progress, earned: 0, done: 0 } };
  }

  /** The episode, and the step it would begin at; null when the player may not play it. */
  opening(episode: number, afresh = false): { step: number; car: CarId; at: Stop } | null {
    const { done, step } = this.shell.career.state.story, e = EPISODES[episode]; if (!e || episode > done) return null;
    const from = !afresh && episode === done && step < e.steps.length ? step : 0; return { step: from, car: carAt(episode, from), at: this.stopOf(placeAt(episode, from)) };
  }
  command(c: StoryCommand): (StoryEvent | CareerEvent | RaceEvent)[] {
    const p = this.play;
    switch (c.do) {
      case 'storyStart': { const o = this.opening(c.episode, c.afresh); return o ? this.begin(c.episode, o.step) : [{ type: 'storyRefused' }]; }
      case 'storyPick': { const s = this.task; if (p?.phase !== 'fix' || s?.do !== 'fix' || !s.asks[p.line].answers[c.answer]) return []; const right = c.answer === s.asks[p.line].right; p.slip = !right; return [{ type: 'storyFixed', right }, ...(right && ++p.line >= s.asks.length ? this.next() : [])]; }
      case 'storyRetry': return p?.failure ? this.begin(p.episode, p.step) : [];
      case 'storyNext': { const s = this.task; if (p?.phase !== 'talk' || s?.do !== 'talk') return []; return ++p.line < s.lines.length ? [] : this.next(); }
      case 'storySkip': return p?.phase === 'talk' ? this.next() : [];
      case 'storyLeave': return p ? this.leave() : [];
    }
  }
  private stopOf(s: Spot): Stop { let stop = this.stops.get(s); if (!stop) this.stops.set(s, (stop = stopAt(this.shell.map, s))); return stop; }
  private begin(episode: number, step: number): (StoryEvent | CareerEvent | RaceEvent)[] {
    const { shell } = this, e = EPISODES[episode], at = this.stopOf(placeAt(episode, step)); this.home ??= shell.home(); shell.career.training = true; this.race.clear();
    this.play = { episode, step, phase: 'go', line: 0, slip: false, clock: null, mood: null, fuel: null, tail: null, progress: 0, failure: null, reward: null }; this.meeting = null; this.order = null;
    shell.sit(carAt(episode, step)); shell.put({ x: at.x, z: at.z, yaw: at.heading });
    // Up to the first drive of such an episode the hero has not reached the car yet.
    const drive = e.steps.findIndex((s) => s.do === 'drive' || s.do === 'ride'); if (e.afoot && e.steps.slice(0, step + 1).every((s) => s.do !== 'drive' && s.do !== 'ride')) { const walked = e.steps.slice(0, Math.min(step, drive)).some((s) => s.do === 'walk'), p = this.pavement(at, walked ? 2 : e.afoot); shell.alight({ ...p, yaw: Math.atan2(at.kerb.z - p.z, at.kerb.x - p.x) }); }
    return [{ type: 'storyBegan', episode }, ...this.enter()];
  }
  /** Sets the scene for the step the player has come to. Steps that take no time are behind it at once. */
  private enter(): (StoryEvent | CareerEvent | RaceEvent)[] {
    const p = this.play!, { shell } = this, { steps } = EPISODES[p.episode]; while (p.step < steps.length && instant(steps[p.step])) p.step++;
    this.drop(); p.clock = p.mood = p.fuel = null; p.slip = false; p.line = p.progress = 0; this.order = null; this.retry = 0; shell.lead(null); if (p.step >= steps.length) return this.finish();
    const s = steps[p.step], { story } = shell.career.state; if (p.episode === story.done) shell.career.reachStory(p.step); shell.sit(carAt(p.episode, p.step));
    if (s.do === 'talk') { p.phase = 'talk'; const spot = placeAt(p.episode, p.step); if (!s.with) { const rode = steps.slice(0, p.step).filter((o) => !instant(o)).pop(); this.meeting = rode?.do === 'ride' ? { who: rode.who, at: this.stopOf(rode.to).kerb } : null; } else if (this.meeting?.who !== s.with) { const before = steps[p.step - 1]; this.meeting = { who: s.with, at: before?.do === 'walk' && before.who === s.with ? this.pavement(this.stopOf(spot), before.off) : this.stopOf(spot).kerb }; } }
    else if (s.do === 'walk') { p.phase = 'walk'; p.clock = s.seconds ?? null; this.meeting = { who: s.who, at: this.pavement(this.stopOf(s.to), s.off) }; }
    else if (s.do === 'drive') {
      const to = this.stopOf(s.to), after = steps.slice(p.step + 1).find((o) => !instant(o)); p.phase = 'go'; this.meeting = after?.do === 'talk' && after.with ? { who: after.with, at: to.kerb } : null;
      shell.lead(to); if (s.hurry) p.clock = this.timeFor(to); if (s.care) { p.mood = 100; this.feeling.reset(); } if (s.fuel !== undefined) { p.fuel = 100; this.tank = this.wayTo(to) * (1 + s.fuel); } if (s.tail) this.tail = { way: [], car: null, far: 0, near: 0 };
    } else if (s.do === 'fix') { p.phase = 'fix'; this.meeting = null; }
    else if (s.do === 'race') { p.phase = 'race'; this.meeting = null; this.finished = 0; return [{ type: 'storyStep', step: p.step }, ...this.race.stage({ track: s.track, laps: s.laps, car: carAt(p.episode, p.step), rivals: s.cars.length, cars: s.cars })]; }
    else if (s.do === 'ride') {
      const from = this.stopOf(s.from), to = this.stopOf(s.to); p.phase = 'pickup'; this.meeting = null;
      this.order = { id: p.step + 1, kind: 'ride', who: 0, meal: 0, look: CAST[s.who].look, wish: s.wish, from, to, toPickup: 0, way: 0, fare: s.fare, seconds: null }; shell.lead(from);
    }
    return [{ type: 'storyStep', step: p.step }];
  }
  private wayTo(to: Stop) { const c = this.shell.car(); return this.shell.way({ x: c.x, z: c.z, yaw: c.yaw }, to)?.len ?? away(c, to) * 1.5; }
  private timeFor(to: Stop) { return Math.round(this.wayTo(to) / HURRY.speed + HURRY.extra); }
  /** The race runs by itself. After the finish the story goes on, or the same race can be driven again. */
  private compete(seen: Seen, s: Step & { do: 'race' }): (StoryEvent | CareerEvent | RaceEvent)[] {
    const events: (StoryEvent | CareerEvent | RaceEvent)[] = this.race.step(seen), won = this.race.heat?.outcome; if (!won || (this.finished += seen.dt) < AFTER_RACE) return events;
    this.race.clear(); this.shell.lead(null); if (won.place > 1) return [...events, ...this.fail('beaten')]; const to = this.stopOf(s.to); this.shell.put({ x: to.x, z: to.z, yaw: to.heading }); return [...events, ...this.next()];
  }
  /** What is left in the tank after this step of driving. */
  private burn({ dt, kmh, ax, nitro }: Seen) { const T = THRIFT, fast = Math.max(0, (kmh - T.calm) / (T.twice - T.calm)); return (((kmh / 3.6) * dt * (1 + fast * fast + Math.max(0, ax - T.gentle) * T.push + (nitro ? T.nitro : 0))) / this.tank) * 100; }
  private next(): (StoryEvent | CareerEvent | RaceEvent)[] { this.play!.step++; return this.enter(); }
  private fail(failure: StoryFailure): StoryEvent[] { const p = this.play!; this.drop(); p.failure = failure; p.phase = 'failed'; this.shell.lead(null); return [{ type: 'storyFailed', failure }]; }
  private finish(): (StoryEvent | CareerEvent)[] {
    const p = this.play!, { career } = this.shell, { reward } = EPISODES[p.episode], first = p.episode === career.state.story.done; p.phase = 'done'; this.meeting = null;
    const events = first ? career.finishEpisode(reward) : []; if (first) p.reward = { money: reward.money, xp: reward.xp, car: reward.car ?? null }; return [{ type: 'storyDone', episode: p.episode, reward: p.reward }, ...events];
  }
  private leave(): StoryEvent[] { const { home, shell } = this; this.drop(); this.race.clear(); this.play = null; this.home = this.meeting = this.order = null; shell.career.training = false; shell.lead(null); shell.sit(null); if (home) shell.put(home); return [{ type: 'storyOver' }]; }
  /** Whoever follows the player goes their own way again. */
  private drop() { const { car } = this.tail ?? {}; if (car) { car.chase = false; delete car.pace; } this.tail = null; if (this.play) this.play.tail = null; }
  /** They appear where the player has just been, and are lost when far enough behind. Standing still lets them catch up. */
  private follow({ dt, x, z, yaw, kmh }: Seen): StoryEvent[] {
    const p = this.play!, o = this.tail!; if (!o.car) {
      const last = o.way[o.way.length - 1]; if (!last || away(last, { x, z }) > 5) o.way.push({ x, z, yaw }); if (o.way.length * 5 < TAIL.after) return [];
      o.car = this.shell.tail(o.way[o.way.length - 1 - TAIL.behind / 5], TAIL.pace); if (!o.car) { o.way.shift(); return []; } p.tail = TAIL.behind; return [{ type: 'storyTailed' }];
    }
    const d = (p.tail = away(o.car, { x, z })); o.far = d > TAIL.lost ? o.far + dt : 0; o.near = d < TAIL.near && kmh < STOP.creep ? o.near + dt : 0;
    if (o.far > TAIL.lostFor) { this.drop(); return [{ type: 'storyShaken' }]; } return o.near > TAIL.nearFor ? this.fail('caught') : [];
  }
  /** A free spot on the pavement about `off` metres along it from the stop. */
  private pavement(s: Stop, off: number): Point {
    if (!off) return s.kerb; const { map } = this.shell, c = Math.cos(s.heading), z = Math.sin(s.heading);
    for (let k = 0; k <= off - 3; k += 2) for (const d of [off - k, k - off]) for (const side of [0, 0.8, 1.6]) { const q = { x: s.kerb.x + c * d - z * side, z: s.kerb.z + z * d + c * side }, g = map.surface(q.x, q.z); if (g !== Surf.Road && g !== Surf.Water && !map.contacts(q.x, q.z, 0.6).length && map.sight(s.kerb.x, s.kerb.z, q.x, q.z) >= 1) return q; }
    return s.kerb;
  }

  moved(): StoryEvent[] { return []; }
  /** The rivals drive only during a race. */
  move(dt: number, me: CarBody, grip: number): Hit | null { return this.race.on ? this.race.move(dt, me, grip) : null; }
  drive(c: Controls): Controls { if (this.race.on) return this.race.drive(c); return this.still ? { throttle: 0, brake: this.shell.car().u > 1 ? 0.8 : 0, steer: 0, handbrake: true, nitro: false } : c; }

  step(seen: Seen): (StoryEvent | CareerEvent | RaceEvent)[] {
    const p = this.play!, s = this.task, { dt } = seen, ranRed = this.lines.step(dt, seen, seen.signal).some((l) => l.did === 'ranRed'); if (!s || this.still) return [];
    const walker = this.shell.walker(), getting = p.phase === 'boarding' || p.phase === 'leaving', events: (StoryEvent | CareerEvent | RaceEvent)[] = [];
    if (s.do === 'race') return this.compete(seen, s);
    if (p.phase === 'quit') { if (seen.kmh < STOP.still && (p.progress += dt / STOP.seconds) >= 1) return this.fail('mood'); return []; }
    if (p.clock !== null && !getting && (p.clock -= dt) <= 0 && s.do !== 'ride') return this.fail('late');
    if (p.phase === 'walk') return walker && !walker.inside && away(walker, this.meeting!.at) < TALK ? this.next() : [];

    if (this.tail) { events.push(...this.follow(seen)); if (p.failure) return events; }
    if (p.fuel !== null && !walker && (p.fuel -= this.burn(seen)) <= 0) { p.fuel = 0; return [...events, ...this.fail('fuel')]; }
    this.guide(seen); const goal = this.goal as Stop, there = away(goal, seen) < STOP.reach && !walker && !this.tail;
    if (p.mood !== null && !getting) {
      // Glass bears rough driving as badly as a passenger who has asked for a smooth ride.
      const kind = s.do === 'ride' ? 'ride' : 'food', route = this.shell.route(), { mood, felt } = this.feeling.step(seen, { kind, wish: s.do === 'ride' ? s.wish : 'smooth', clock: p.clock, going: true, ranRed, left: route ? route.left : null }, p.mood); p.mood = mood; events.push(...felt.map((f) => ({ type: 'storyMood' as const, ...f })));
      if (mood <= 0) { if (s.do !== 'ride') return [...events, ...this.fail('care')]; p.phase = 'quit'; p.progress = 0; this.shell.lead(null); return events; }
    }
    if (p.phase === 'trip') this.spoken += dt;
    if (!getting) {
      if (!there || seen.kmh >= STOP.still) return events; if (p.phase === 'go') return [...events, ...this.next()];
      p.phase = p.phase === 'pickup' ? 'boarding' : 'leaving'; p.progress = 0; return events;
    }
    if (!there || seen.kmh > STOP.creep) { p.phase = p.phase === 'boarding' ? 'pickup' : 'trip'; p.progress = 0; return events; }
    if ((p.progress += dt / STOP.seconds) < 1) return events;
    if (p.phase === 'leaving') return [...events, ...(s.do === 'ride' && p.mood! < (s.least ?? 0) ? this.fail('sour') : this.next())];
    p.phase = 'trip'; p.progress = 0; p.mood = 100; this.spoken = 0; this.feeling.reset(); const { to, wish } = this.order!; this.shell.lead(to); if (wish === 'hurry') p.clock = this.timeFor(to); return events;
  }
  /** Leads back to the goal when the way got lost. */
  private guide(seen: Seen) { const goal = this.goal!; this.retry -= seen.dt; if (this.shell.route() || this.retry > 0 || away(goal, seen) < 40) return; this.retry = 2; this.shell.lead(goal); }
}
/** The story as the view and the menus see it. */
export type StoryView = Pick<Story, 'play' | 'on' | 'task' | 'books' | 'said' | 'present' | 'goal' | 'asTaxi' | 'opening' | 'still' | 'again'>;
