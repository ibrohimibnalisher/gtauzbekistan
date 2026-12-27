import { describe, expect, it } from 'vitest';
import { Career, type Motion } from '../src/career/career';
import type { Checkpoint, LocalName, SignalColor } from '../src/career/checkpoints';
import { wait } from './career-helpers';

const street: LocalName = ['Amir Temur koʻchasi', 'улица Амира Темура', 'Amir Temur Street'];
// Both watch eastbound traffic crossing x = 0. The limit is 60.
const camera: Checkpoint = { id: 'cam', kind: 'camera', x: 0, z: 0, heading: 0, halfWidth: 4, post: { x: 6, z: 6 }, limit: 60, street, signal: { group: 1, phase: 0 } };
const radar: Checkpoint = { id: 'rad', kind: 'radar', x: 0, z: 0, heading: 0, halfWidth: 4, post: { x: 6, z: 6 }, limit: 60, street };

/** Drives a straight 40 m past the checkpoint and returns every event. */
function pass(career: Career, kmh: number, { light = 'green' as SignalColor, z = 0, west = false } = {}) {
  const events = [], step = kmh / 3.6 / 60, dir = west ? -1 : 1;
  for (let x = -20; x <= 20; x += step) {
    const m: Motion = { x: x * dir, z, kmh, impact: 0 };
    events.push(...career.advance({ seconds: 1 / 60, days: 0 }, m, () => light));
  }
  return events;
}

describe('fines', () => {
  it('writes a fine that says what happened when a radar sees speeding', () => {
    const career = new Career([radar]);
    const [event] = pass(career, 90).filter((e) => e.type === 'fined');
    expect(event).toMatchObject({ fine: { offence: 'speeding', kmh: 90, limit: 60, street, penaltyPoints: 2 } });
    expect(career.state.fines).toHaveLength(1);
    expect(career.state.penaltyPoints).toBe(2);
  });
  it.each([
    ['at the limit', 60, {}],
    ['a hair over the limit', 64, {}],
    ['in the opposite direction', 90, { west: true }],
    ['on the next street over', 90, { z: 12 }],
  ])('stays quiet %s', (_, kmh, how) => {
    const career = new Career([radar]);
    expect(pass(career, kmh, how)).toEqual([]);
  });
  it('fines harder the faster the car goes', () => {
    const amounts = [70, 90, 130].map((kmh) => { const c = new Career([radar]); pass(c, kmh); return c.state.fines[0].amount; });
    expect(amounts[1]).toBeGreaterThan(amounts[0]); expect(amounts[2]).toBeGreaterThan(amounts[1]);
  });
  it('fines crossing on red, but not on amber or green', () => {
    const run = (light: SignalColor) => { const c = new Career([camera]); pass(c, 40, { light }); return c.state.fines.map((f) => f.offence); };
    expect(run('red')).toEqual(['redLight']); expect(run('amber')).toEqual([]); expect(run('green')).toEqual([]);
  });
  it('writes one fine for driving back and forth through the red light', () => {
    const career = new Career([camera]);
    for (const turn of [0, 1]) for (let i = -20; i <= 20; i++) career.advance({ seconds: 0.5, days: 0 }, { x: turn ? -i : i, z: 0, kmh: 7, impact: 0 }, () => 'red');
    for (let i = -20; i <= -5; i++) career.advance({ seconds: 0.5, days: 0 }, { x: i, z: 0, kmh: 7, impact: 0 }, () => 'red');
    expect(career.state.fines).toHaveLength(1);
  });
  describe('at the stop line', () => {
    /** Drives a car whose nose is 2 m ahead of its centre through [centre x, km/h, light] in half-second steps. */
    const drive = (steps: [number, number, SignalColor][]) => { const career = new Career([camera]); for (const [x, kmh, light] of steps) career.advance({ seconds: 0.5, days: 0 }, { x, z: 0, nose: { x: x + 2, z: 0 }, kmh, impact: 0 }, () => light); return career.state.fines.map((f) => f.offence); };
    const roll = (from: number, to: number, light: SignalColor, kmh = 14) => { const out: [number, number, SignalColor][] = []; for (let x = from; x <= to; x += 2) out.push([x, kmh, light]); return out; };
    const wait = (x: number, light: SignalColor): [number, number, SignalColor][] => [[x, 0, light], [x, 0, light]];
    it('lets a car through whose nose crossed on amber, though the light turned red under it', () => expect(drive([...roll(-9, -1, 'amber'), ...roll(1, 15, 'red')])).toEqual([]));
    it('forgives a car that stops a little past the line and waits for green', () => expect(drive([...roll(-9, 1, 'red'), ...wait(1, 'red'), ...wait(1, 'green'), ...roll(3, 15, 'green')])).toEqual([]));
    it('forgives a car that stops past the line and backs up behind it', () => expect(drive([...roll(-9, 1, 'red'), ...wait(1, 'red'), [-1, 14, 'red'], [-3, 14, 'red'], ...wait(-3, 'green'), ...roll(-1, 15, 'green')])).toEqual([]));
    it('fines a car that stopped past the line and then left on red', () => expect(drive([...roll(-9, 1, 'amber'), ...wait(1, 'red'), ...roll(3, 15, 'red')])).toEqual(['redLight']));
    it('fines a car that creeps through on red', () => expect(drive(roll(-9, 15, 'red'))).toEqual(['redLight']));
  });
  it('ignores being put back on the road across a checkpoint', () => {
    const career = new Career([camera]);
    career.advance({ seconds: 1 / 60, days: 0 }, { x: -50, z: 0, kmh: 0, impact: 0 }, () => 'red');
    career.advance({ seconds: 1 / 60, days: 0 }, { x: 50, z: 0, kmh: 0, impact: 0 }, () => 'red');
    expect(career.state.fines).toEqual([]);
  });
  it('halves the fine for 15 days, takes 30% off until day 30, then asks for all of it', () => {
    const career = new Career([radar]); pass(career, 90);
    const { id, amount } = career.state.fines[0];
    expect(amount).toBe(3000);
    expect(career.fineDue(id)).toBe(1500);
    wait(career, 15); expect(career.fineDue(id)).toBe(1500);
    wait(career, 1); expect(career.fineDue(id)).toBe(2100);
    wait(career, 14); expect(career.fineDue(id)).toBe(2100);
    wait(career, 1); expect(career.fineDue(id)).toBe(3000);
  });
  it('takes the money once and keeps the points when a fine is paid', () => {
    const career = new Career([radar]); pass(career, 90);
    const before = career.state.money, { id } = career.state.fines[0];
    expect(career.payFine(id)).toMatchObject({ ok: true });
    expect(career.state.money).toBe(before - 1500);
    expect(career.state.fines).toEqual([]); expect(career.state.penaltyPoints).toBe(2);
    expect(career.payFine(id)).toEqual({ ok: false, reason: 'unknown' });
  });
  it('warns near 12 penalty points and takes the licence at 12', () => {
    const career = new Career([radar]), seen: string[] = [];
    for (let i = 0; i < 3; i++) { seen.push(...pass(career, 130).map((e) => e.type)); career.advance({ seconds: 60, days: 0 }, { x: -20, z: 0, kmh: 0, impact: 0 }, () => 'green'); }
    expect(seen).toEqual(['fined', 'fined', 'pointsWarning', 'fined', 'licenceTaken']);
    expect(career.state).toMatchObject({ penaltyPoints: 12, licence: false });
  });
  it('repeats the warning for every fine that leaves the licence hanging', () => {
    const career = new Career([radar]), again = () => career.advance({ seconds: 60, days: 0 }, { x: -20, z: 0, kmh: 0, impact: 0 }, () => 'green');
    pass(career, 130); again(); pass(career, 130); again();
    expect(pass(career, 70)).toContainEqual({ type: 'pointsWarning', penaltyPoints: 9 });
  });
  it('does not warn when the same moment takes the licence', () => {
    const both = { ...camera, limit: 60 }, career = new Career([both]);
    const again = () => career.advance({ seconds: 60, days: 0 }, { x: -20, z: 0, kmh: 0, impact: 0 }, () => 'green');
    pass(career, 130); again(); pass(career, 70); again();
    expect(pass(career, 130, { light: 'red' }).map((e) => e.type)).toEqual(['fined', 'fined', 'licenceTaken']);
  });
});
