import { beforeAll, describe, expect, it } from 'vitest';
import { readCard, VERSION } from '../src/friends/card';
import { cleanName, newCode, readCode, SILENT } from '../src/friends/rules';
import { TRACKS } from '../src/race/track';
import type { CityMap } from '../src/world/data';
import { Hall, Player, run } from './friends-helpers';
import { cityAlong } from './race-helpers';

let map: CityMap; beforeAll(async () => { map = await cityAlong(TRACKS.slice(0, 1)); }, 60_000);
const room = (n: number, hall = new Hall()) => { const all = Array.from({ length: n }, (_, k) => new Player(hall, map, k, 0.97 - k * 0.012)); all[0].join(true); run(all.slice(0, 1), 1); for (const p of all.slice(1)) p.join(); run(all, 3); return all; };
const over = (all: Player[]) => () => all.every((p) => p.race.heat?.outcome);
/** The results without who is "you": names in order, with their times. */
const table = (p: Player) => p.race.results().map((r) => `${r.who ?? p.seat.name} ${r.time.toFixed(3)}`);

describe('a room', () => {
  it('has one host, the one who opened it, and everybody sees the same people', () => {
    const all = room(3); for (const p of all) { expect(p.party.members.map((m) => m.seat.name).sort()).toEqual(['P0', 'P1', 'P2']); expect(p.party.members.find((m) => m.host)!.seat.name).toBe('P0'); expect(p.party.members.find((m) => m.me)!.seat.name).toBe(p.seat.name); }
    all[1].party.choose({ laps: 3 }); all[1].party.call(); all[0].party.choose({ laps: 4 }); run(all, 1); for (const p of all) { expect(p.party.choice.laps).toBe(4); expect(p.party.called).toBeNull(); }
  });
  it('goes on with the next host when the first one leaves', () => {
    const all = room(3); all[0].party.choose({ laps: 3 }); run(all, 1); all[0].party.leave(); all[0].frozen = true; run(all, SILENT / 1000 + 1);
    for (const p of all.slice(1)) { expect(p.party.members).toHaveLength(2); expect(p.party.choice.laps).toBe(3); } expect(all.slice(1).filter((p) => p.party.hosting)).toHaveLength(1);
  });
  it('cannot race alone', () => { const [p] = room(1); p.party.call(); run([p], 2); expect(p.party.called).toBeNull(); expect(p.race.on).toBe(false); });
  it('takes ten; the eleventh is told that it is full', () => { const all = room(11); expect(all.filter((p) => p.party.full)).toHaveLength(1); all[0].party.call(); run(all, 2); expect(all.filter((p) => p.party.called)).toHaveLength(10); });
});

describe('a race with friends', () => {
  it('starts at the same moment for both, whose clocks differ, and ends with the same places and times', () => {
    const all = room(2), [a, b] = all; a.party.call(); let goA = 0, goB = 0; run(all, 20, () => { goA ||= a.race.heat?.phase === 'race' ? a.hall.time : 0; goB ||= b.race.heat?.phase === 'race' ? b.hall.time : 0; return !!goA && !!goB; }); expect(goA).toBeGreaterThan(0); expect(Math.abs(goA - goB)).toBeLessThan(70);
    let far = 0; run(all, 300, () => { const g = b.race.racers[0].body, c = a.sim.car; if (a.race.heat!.phase === 'race' && a.race.heat!.clock > 2) far = Math.max(far, Math.hypot(g.x - c.x, g.z - c.z)); return over(all)(); }); run(all, 2);
    expect(over(all)()).toBe(true); expect(far).toBeLessThan(3); expect(table(a)).toEqual(table(b)); expect([a, b].map((p) => p.race.heat!.outcome!.place).sort()).toEqual([1, 2]); for (const p of all) expect(p.career.state.money).toBeGreaterThan(0);
  });
  it('is seen moving evenly, without jumps, when a tenth of the words is lost', () => {
    const all = room(2, new Hall([20, 140], 0.1)), [a, b] = all; a.party.call(); let last: { x: number; z: number } | null = null, worst = 0;
    run(all, 40, () => { const g = b.race.racers[0]?.body; if (g && b.race.heat!.clock > 3) { if (last) worst = Math.max(worst, Math.hypot(g.x - last.x, g.z - last.z) - (Math.hypot(a.sim.car.u, a.sim.car.v)) / 30); last = { x: g.x, z: g.z }; } return false; }); expect(last).not.toBeNull(); expect(worst).toBeLessThan(0.7);
  });
  it('is finished by ten', () => { const all = room(10); all[0].party.call(); run(all, 400, over(all)); run(all, 2); expect(over(all)()).toBe(true); const want = table(all[0]); expect(want).toHaveLength(10); for (const p of all) expect(table(p)).toEqual(want); expect(all.map((p) => p.race.heat!.outcome!.place).sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); }, 120_000);
  it('waits for nobody who is gone, and goes on without them', () => {
    const all = room(3), [a, b, c] = all; a.party.call(); run(all, 15); c.line.up = false; c.frozen = true; run(all, 6); const ghost = a.race.racers.find((r) => r.who === 'P2')!; expect(ghost).toHaveProperty('gone', true);
    run(all, 300, over([a, b])); run(all, 2); expect(over([a, b])()).toBe(true); expect(table(a).slice(0, 2)).toEqual(table(b).slice(0, 2)); expect(a.race.results()[2]).toMatchObject({ who: 'P2', gone: true });
  });
  it('does not end when the host leaves', () => { const all = room(3), [a, b, c] = all; a.party.call(); run(all, 15); a.party.leave(); a.frozen = true; run(all, 300, over([b, c])); expect(over([b, c])()).toBe(true); });
  it('takes a player back who lost the connection for a while: their own drive counts on', () => {
    const all = room(2), [a, b] = all; a.party.call(); run(all, 15); b.line.up = false; run(all, 6); expect(a.race.racers[0]).toHaveProperty('gone', true); b.line.up = true; run(all, 3); expect(a.race.racers[0]).toHaveProperty('gone', false); expect(Math.hypot(a.race.racers[0].body.x - b.sim.car.x, a.race.racers[0].body.z - b.sim.car.z)).toBeLessThan(5);
    run(all, 300, over(all)); run(all, 2); expect(table(a)).toEqual(table(b));
  });
  it.each([0, 1])('takes player %i back to their place after they closed the page', (k) => {
    const all = room(2), other = all[1 - k]; all[0].party.call(); run(all, 25); const keep = JSON.parse(JSON.stringify(all[k].party.keep())), { s } = all[k].race.mine!; all[k].party.leave(); all[k].frozen = true; run(all, 6);
    const again = new Player(all[k].hall, map, k, 0.9).join(false, keep), now = [other, again].sort((p) => (p === again ? 1 : -1)); run(now, 4); expect(again.race.on).toBe(true); expect(again.race.heat!.phase).toBe('race'); expect(again.race.mine!.s).toBeGreaterThanOrEqual(s - 5); expect(Math.abs(again.race.heat!.clock - other.race.heat!.clock)).toBeLessThan(0.1);
    run(now, 300, over(now)); run(now, 2); expect(over(now)()).toBe(true); expect(table(again)).toEqual(table(other));
  });
  it('can be followed by another one', () => { const all = room(2); all[0].party.call(); run(all, 300, over(all)); all[0].party.call(); run(all, 3); for (const p of all) { expect(p.race.heat!.phase).toBe('grid'); expect(p.race.heat!.setup.friends!.no).toBe(2); } run(all, 300, over(all)); run(all, 2); expect(table(all[0])).toEqual(table(all[1])); });
  it('shows a friend who gave up as gone', () => { const all = room(2), [a, b] = all; a.party.call(); run(all, 15); b.party.quit(); b.sim.command({ do: 'raceEnd' }); run(all, 1); expect(a.race.racers[0]).toHaveProperty('gone', true); expect(b.race.on).toBe(false); });
  it('does not pull back whoever left the room and comes again, but takes them to the next one', () => { const all = room(2), [a, b] = all; a.party.call(); run(all, 15); b.party.leave(); b.sim.command({ do: 'raceEnd' }); run([a], 1); b.entered = 0; b.join(); run(all, 3); expect(b.party.members).toHaveLength(2); expect(b.race.on).toBe(false); a.party.call(); run(all, 3); expect(b.race.on).toBe(true); });
  it('cannot be started anew by one alone', () => { const all = room(2); all[0].party.call(); run(all, 12); const { clock } = all[0].race.heat!; all[0].sim.command({ do: 'raceRestart' }); expect(all[0].race.heat!.clock).toBe(clock); });
});

describe('what comes from outside', () => {
  const good = { v: VERSION, who: 'abcdefgh12', name: 'Ali', car: 'naqsh', color: 0xff0000, seat: 1, beat: 5, hears: {}, ready: 0, plan: null, run: null };
  it('is read only when it is a card', () => { expect(readCard(good)).toMatchObject({ name: 'Ali' }); for (const bad of [null, 'x', [], {}, { ...good, v: 99 }, { ...good, car: 'moon' }, { ...good, car: 'townbus' }, { ...good, who: '__proto__' }, { ...good, color: -1 }, { ...good, beat: Infinity }, { ...good, seat: 1.5 }]) expect(readCard(bad)).toBeNull(); });
  it('loses a plan or a drive that makes no sense', () => {
    const seat = { who: 'abcdefgh12', name: 'Ali', car: 'naqsh', color: 1 }, next = { track: 'square', laps: 1 }, plan = { no: 1, ...next, grid: [seat, { ...seat, who: 'abcdefgh13' }], go: null, next }, drive = { no: 1, t: 1, x: 0, z: 0, yaw: 0, u: 0, v: 0, r: 0, steer: 0, brake: false, s: 0, off: 0, splits: [], quit: false };
    expect(readCard({ ...good, plan, run: drive })).toMatchObject({ plan: { no: 1 }, run: { no: 1 } }); for (const bad of [{ track: 'moon' }, { laps: 2 }, { grid: [seat, seat] }, { grid: [seat] }, { next: null }]) expect(readCard({ ...good, plan: { ...plan, ...bad } })!.plan).toBeNull(); for (const bad of [{ x: NaN }, { u: 1e5 }, { splits: [3, 2] }, { splits: [1, 2, 3, 4, 5, 6] }]) expect(readCard({ ...good, run: { ...drive, ...bad } })!.run).toBeNull();
  });
  it('is a code, however it was typed, or a link', () => { const c = newCode(); expect(readCode(c)).toBe(c); expect(readCode(` ${c.slice(0, 3).toLowerCase()}-${c.slice(3)} `)).toBe(c); expect(readCode(`https://example.com/#xona=${c}`)).toBe(c); for (const bad of ['', 'ABC', 'ABCDE0', 'https://example.com/']) expect(readCode(bad)).toBeNull(); });
  it('is a name of sensible length', () => { expect(cleanName('  A\u202Eli \n Vali  ')).toBe('Ali Vali'); expect(cleanName('x'.repeat(99))).toHaveLength(16); });
});
