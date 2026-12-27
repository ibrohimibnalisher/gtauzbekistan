import type { CarBody, Controls } from '../car/physics';
import { carById } from '../car/specs';
import type { CareerEvent } from '../career/career';
import type { CarId } from '../career/rules';
import type { Mode, Point, Seen, Shell } from '../modes/mode';
import type { Hit } from '../traffic';
import type { Route } from '../world/route';
import { touch } from './contact';
import { Guest, type Field, type Run } from './guest';
import { Racer, type Runner } from './racer';
import { BEHIND, canRace, COUNTDOWN, FETCH, fieldFor, GRID, LAPS, MAX_RIVALS, OFF_TRACK, PATIENCE, prize, SETTLE, SKILL, type Laps } from './rules';
import { trackById, type Track, type TrackId } from './track';

/** `cars`: what the rivals drive, in turn; without it the core picks an even field. */
export interface RaceSetup { track: TrackId; car: CarId; rivals: number; laps: Laps; cars?: CarId[]; /** Part of the story: it brings no prize of its own and leaves no record. */ told?: boolean; /** Friends instead of drivers of the game. */ friends?: Field }
export type RaceCommand = ({ do: 'raceStart' } & RaceSetup) | { do: 'raceRestart' | 'raceEnd' };
/** One row of the results. `who` is null for the player and the name for a friend; `guess`: still on the way, the time is worked out from the pace so far; `gone`: a friend who left. */
export interface Result { who: number | string | null; gone: boolean; car: CarId; time: number; best: number | null; guess: boolean }
export interface Outcome { place: number; time: number; bestLap: number; record: boolean; money: number; xp: number }
export type Phase = 'grid' | 'race' | 'finished';
export interface Heat {
  setup: RaceSetup; track: Track; phase: Phase;
  /** Seconds until the start, and since then. */
  wait: number; clock: number;
  /** What the driver should be told: turned round, or off the track. */
  astray: 'wrongWay' | 'offTrack' | null;
  /** Seconds until a car off the track is put back on it. */
  fetch: number;
  outcome: Outcome | null;
}
export type RaceEvent =
  | { type: 'raceCount'; left: number } | { type: 'raceGo' }
  /** The player ended a lap that is not the last one. */
  | { type: 'raceLap'; lap: number; time: number }
  /** Too long off the track: the car was put back. */
  | { type: 'raceFetched' }
  | { type: 'raceDone'; outcome: Outcome }
  | { type: 'raceOver' } | { type: 'raceRefused'; reason: 'unknown' };
const COMMANDS: Record<RaceCommand['do'], true> = { raceStart: true, raceRestart: true, raceEnd: true };
export const isRaceCommand = (c: { do: string }): c is RaceCommand => c.do in COMMANDS;
/** Seconds between two steps of the rivals. */
const STEP = 1 / 60;
/** Names there are to pick from: the rows of RACERS in src/texts/race.ts. */
export const NAMES = 12;

/** A race against drivers of the game on closed streets. */
export class Race implements Mode<RaceCommand> {
  heat: Heat | null = null; racers: (Racer | Guest)[] = [];
  /** Where the player goes back to afterwards. */
  home: (Point & { yaw: number }) | null = null;
  private me!: Runner; private wrong = 0; private lost = 0; private settle = 0; private away = false; private way: Route | null = null; private braking = false;
  constructor(private shell: Shell) {}
  get on() { return !!this.heat; }

  command(c: RaceCommand): (RaceEvent | CareerEvent)[] {
    switch (c.do) {
      case 'raceStart': { const { do: _, ...setup } = c; return this.start(setup); }
      case 'raceRestart': return this.heat && !this.heat.setup.friends ? this.line(this.heat.setup) : [];
      case 'raceEnd': return this.heat ? this.end() : [];
    }
  }
  private start(setup: RaceSetup): RaceEvent[] {
    const { track, car, rivals, laps } = setup;
    if (!trackById(track) || !canRace(car) || !LAPS.includes(laps) || !Number.isInteger(rivals) || rivals < 1 || rivals > MAX_RIVALS || setup.cars?.some((id) => !canRace(id)) || setup.friends && setup.friends.grid.length !== rivals + 1) return [{ type: 'raceRefused', reason: 'unknown' }];
    this.home ??= this.shell.home(); this.shell.close(true); this.shell.sit(car); this.shell.career.training = true; return this.line(setup);
  }
  /** A race of the story, which lends the car and brings the player back by itself. */
  stage(setup: RaceSetup): RaceEvent[] { this.shell.close(true); this.shell.sit(setup.car); return this.line({ ...setup, told: true }); }
  /** Clears the track after it. */
  clear() { if (!this.heat) return; this.heat = null; this.racers = []; this.shell.close(false); }
  /** Everybody to the grid. */
  private line(setup: RaceSetup): RaceEvent[] {
    const { rnd } = this.shell, track = trackById(setup.track)!, n = setup.rivals, cars = setup.cars?.length ? setup.cars : fieldFor(setup.car, 4, rnd), shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const { friends } = setup, grid = friends?.grid.filter((s) => s.who !== friends.me);
    const names = shuffle(Array.from({ length: NAMES }, (_, i) => i)), skills = shuffle(Array.from({ length: n }, (_, i) => SKILL.best - ((SKILL.best - SKILL.worst) * i) / Math.max(1, n - 1))); if (n === 1) skills[0] = (SKILL.best + SKILL.worst) / 2;
    this.racers = grid ? grid.map((seat) => new Guest(seat, track)) : skills.map((skill, i) => { const car = cars[i % cars.length], { colors } = carById(car); return new Racer(names[i], car, colors[Math.floor(rnd() * colors.length)], skill, track); });
    this.heat = { setup, track, phase: 'grid', wait: COUNTDOWN, clock: 0, astray: null, fetch: FETCH, outcome: null }; this.wrong = this.lost = 0; this.settle = SETTLE; this.away = false; if (!this.way || this.way.tx !== track.x[0]) this.way = track.route();
    const mine = friends ? friends.grid.findIndex((s) => s.who === friends.me) : n - (n > BEHIND ? BEHIND : 0), row = Math.max(GRID.row, GRID.gap + Math.max(carById(setup.car).length, ...this.racers.map((r) => r.body.spec.length))); let k = 0;
    for (let i = 0; i <= n; i++) {
      const s = -GRID.line - Math.floor(i / 2) * row - (i % 2) * 2, { left, right } = track.room(s), half = (left + right) / 2, off = (right - left) / 2 + (i % 2 ? 1 : -1) * Math.min(GRID.column, half);
      if (i === mine) { const p = track.at(s, off); this.shell.put({ x: p.x, z: p.z, yaw: p.h }); this.me = { body: this.shell.car(), s, off, splits: [] }; } else this.racers[k++].put(s, off);
    }
    if (friends?.back) this.resume(friends.back); return [{ type: 'raceCount', left: Math.ceil(COUNTDOWN) }];
  }
  /** Back into a race that went on without the player. */
  private resume({ s, splits }: NonNullable<Field['back']>) { const { me } = this, { track } = this.heat!, off = track.lineAt(s), p = track.at(s, off); me.s = s; me.off = off; me.splits = [...splits]; this.shell.put({ x: p.x, z: p.z, yaw: p.h }); }
  private end(): RaceEvent[] { const { home } = this; this.heat = null; this.racers = []; this.home = null; this.shell.career.training = false; this.shell.sit(null); this.shell.close(false); if (home) this.shell.put(home); return [{ type: 'raceOver' }]; }

  /** Held on the grid, and brought to a stop after the finish. */
  drive(c: Controls): Controls {
    this.braking = c.brake > 0 || c.handbrake; const h = this.heat; if (!h || h.phase === 'race') return c;
    return h.phase === 'grid' ? { throttle: 0, brake: 0, steer: c.steer, handbrake: true, nitro: false } : { throttle: 0, brake: this.me.body.u > 0.5 ? 0.4 : 0, steer: c.steer, handbrake: this.me.body.u <= 0.5, nitro: false };
  }
  /** Moves the rivals and settles who touches whom. Returns the hardest hit on the player. */
  move(dt: number, me: CarBody, grip: number): Hit | null {
    const h = this.heat; if (!h) return null; this.me.body !== me && (this.me = { ...this.me, body: me }); const all: Runner[] = [this.me, ...this.racers], n = Math.max(1, Math.ceil(dt / STEP)), t = dt / n; let hard: Hit | null = null; const { friends } = h.setup, shared = friends?.clock() ?? null;
    for (let i = 0; i < n; i++) {
      for (const r of this.racers) { if (r instanceof Guest) { if (!i) r.follow(dt, shared, friends!, h.setup.laps); continue; } if (h.phase === 'grid') r.hold(); else r.think(t, all, this.me, grip, r.splits.length >= h.setup.laps); const before = r.s; r.body.update(t, r.controls, grip); r.fence(); if (h.phase !== 'grid') this.split(r, before, h.clock + i * t, t); }
      // Friends settle among themselves who touches whom.
      for (let a = 0; a < (friends ? 1 : all.length); a++) for (let b = a + 1; b < all.length; b++) { if ((all[b] as Partial<Guest>).gone) continue; const hit = touch(all[a].body, all[b].body); if (hit && !a && (!hard || hit.jolt > hard.jolt)) hard = hit; }
    }
    return hard;
  }
  /** Notes a lap that ended between `before` and now, to the moment. */
  private split(r: Runner, before: number, clock: number, dt: number) {
    const h = this.heat!, next = (r.splits.length + 1) * h.track.len; if (r.splits.length >= h.setup.laps || r.s < next) return false;
    r.splits.push(Math.round((clock + dt * Math.max(0, Math.min(1, (next - before) / (r.s - before || 1)))) * 1000) / 1000); return true;
  }

  step(seen: Seen): (RaceEvent | CareerEvent)[] {
    const h = this.heat; if (!h) return []; const { me } = this, { track } = h, { dt } = seen, out: (RaceEvent | CareerEvent)[] = [];
    const { friends } = h.setup, shared = friends?.clock() ?? null;
    if (h.phase === 'grid') { const before = Math.ceil(h.wait); h.wait = friends ? (shared === null ? COUNTDOWN : Math.min(h.wait, -shared)) : h.wait - dt; const left = Math.ceil(h.wait); if (h.wait <= 0) { h.wait = 0; h.phase = 'race'; h.clock = Math.max(0, shared ?? 0); out.push({ type: 'raceGo' }); } else if (left < before) out.push({ type: 'raceCount', left }); return out; }
    const spot = track.spot(seen.x, seen.z, me.s), { left, right } = track.room(spot.s), out2 = Math.max(0, spot.off - right, -left - spot.off, spot.away - Math.max(left, right)), before = me.s; this.away = out2 > OFF_TRACK;
    // Whoever leaves the track goes on from where they left it: a short cut brings nothing.
    if (!this.away) { me.s = spot.s; me.off = spot.off; }
    const was = h.clock; h.clock = Math.max(was, shared ?? was + dt); const lap = this.split(me, before, was, h.clock - was);
    if (h.phase === 'finished' && !h.outcome && (this.settle -= dt) <= 0) out.push(...this.award()); if (h.phase !== 'race') return out;
    const against = seen.kmh > 10 && Math.cos(seen.yaw - track.at(spot.s).h) < -0.3; this.wrong = against ? this.wrong + dt : 0; this.lost = this.away ? this.lost + dt : 0; h.astray = this.lost > PATIENCE ? 'offTrack' : this.wrong > PATIENCE ? 'wrongWay' : null; h.fetch = Math.max(0, FETCH + PATIENCE - this.lost);
    if (h.astray === 'offTrack' && !h.fetch) { this.recover(); out.push({ type: 'raceFetched' }); }
    if (lap && me.splits.length < h.setup.laps) out.push({ type: 'raceLap', lap: me.splits.length, time: lapTimes(me.splits).at(-1)! });
    // Among friends the word of a close finish may still be on its way.
    if (lap && me.splits.length === h.setup.laps) { h.phase = 'finished'; h.astray = null; if (!friends) out.push(...this.award()); }
    return out;
  }
  private award(): (RaceEvent | CareerEvent)[] {
    const h = this.heat!, { track } = h, { splits } = this.me, place = this.results().findIndex((r) => r.who === null) + 1, bestLap = Math.min(...lapTimes(splits)), { career } = this.shell, { told } = h.setup, gain = told ? { money: 0, xp: 0 } : prize((track.len * h.setup.laps) / 1000, h.setup.rivals + 1 - place);
    h.outcome = { place, time: splits.at(-1)!, bestLap, record: !told && career.finishRace(track.id, place === 1, bestLap), ...gain }; return [{ type: 'raceDone', outcome: h.outcome }, ...(told ? [] : career.earn(gain))];
  }
  /** What friends have to know of this player's drive; null before the start. */
  get mine(): Run | null {
    const h = this.heat, no = h?.setup.friends?.no; if (!h || no === undefined || h.phase === 'grid') return null; const { body: b, s, off, splits } = this.me, r3 = (n: number) => Math.round(n * 1000) / 1000;
    return { no, t: r3(h.clock), x: r3(b.x), z: r3(b.z), yaw: r3(b.yaw), u: r3(b.u), v: r3(b.v), r: r3(b.r), steer: r3(b.steer), brake: this.braking, s: r3(s), off: r3(off), splits: splits.map(r3), quit: false };
  }
  moved() { return []; }
  /** Puts the player back on the track where the race goes on for them. */
  recover() {
    const h = this.heat; if (!h || h.phase !== 'race') return; const { me } = this; let s = me.s;
    for (const back of [0, 7, 14, 21, 28]) { const p = h.track.at(me.s - back, h.track.lineAt(me.s - back)); if (this.racers.every((r) => Math.hypot(r.body.x - p.x, r.body.z - p.z) > 6)) { s = me.s - back; break; } }
    const off = h.track.lineAt(s), p = h.track.at(s, off); this.shell.put({ x: p.x, z: p.z, yaw: p.h }); this.wrong = this.lost = 0; h.astray = null;
  }

  /** What the screen shows of the player's race. */
  get standing() {
    const h = this.heat; if (!h) return null; const { me } = this, L = h.track.len, s = Math.max(0, me.s), lap = Math.min(h.setup.laps, Math.floor(s / L) + 1), done = me.splits.length >= h.setup.laps;
    return { place: (!h.setup.friends && h.outcome?.place) || 1 + this.racers.filter((r) => !(r instanceof Guest && r.gone && r.splits.length < h.setup.laps) && ahead(r, me, h.setup.laps)).length, of: this.racers.length + 1, lap, laps: h.setup.laps, share: done ? 1 : Math.max(0, Math.min(1, s / L - lap + 1)), at: ((me.s % L) + L) % L, time: done ? me.splits.at(-1)! : h.clock, lapTime: h.clock - (me.splits.at(-1) ?? 0), lastLap: lapTimes(me.splits).at(-1) ?? null };
  }
  /** Everybody by place. Those still driving get the time their pace so far leads to. */
  results(): Result[] {
    const h = this.heat; if (!h) return []; const { laps, car } = h.setup, L = h.track.len, now = h.clock;
    const row = (r: Runner, who: number | string | null, id: CarId): Result => { const done = r.splits.length >= laps, left = laps * L - r.s, best = r.splits.length ? Math.min(...lapTimes(r.splits)) : null; return { who, car: id, time: done ? r.splits[laps - 1] : now + left / Math.max(3, Math.max(0, r.s) / Math.max(1, now)), best, guess: !done, gone: !done && r instanceof Guest && r.gone }; };
    return [row(this.me, null, car), ...this.racers.map((r) => row(r, r.who, r.car))].sort((a, b) => Number(a.gone) - Number(b.gone) || Number(a.guess) - Number(b.guess) || a.time - b.time);
  }
  /** The lap as the map and the road show it. */
  get route() { return this.heat && this.way; }
}
const lapTimes = (splits: readonly number[]) => splits.map((t, i) => t - (splits[i - 1] ?? 0));
const ahead = (a: Runner, b: Runner, laps: number) => { const x = a.splits.length >= laps, y = b.splits.length >= laps; return x && y ? a.splits[laps - 1] < b.splits[laps - 1] : x !== y ? x : a.s > b.s; };
/** The race as the picture, the sound and the menus see it. */
export type RaceView = Pick<Race, 'on' | 'heat' | 'racers' | 'standing' | 'results' | 'home'>;
