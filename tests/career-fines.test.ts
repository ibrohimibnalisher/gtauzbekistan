import { describe, expect, it } from 'vitest';
import { Career, type Motion } from '../src/career/career';
import type { Checkpoint, LocalName, SignalColor } from '../src/career/checkpoints';
import { wait } from './career-helpers';

const street: LocalName = ['Amir Temur koʻchasi', 'улица Амира Темура', 'Amir Temur Street'];
// Both watch eastbound traffic crossing x = 0. The limit is 60.
const camera: Checkpoint = { id: 'cam', kind: 'camera', x: 0, z: 0, heading: 0, halfWidth: 4, limit: 60, street, signal: { group: 1, phase: 0 } };
const radar: Checkpoint = { id: 'rad', kind: 'radar', x: 0, z: 0, heading: 0, halfWidth: 4, limit: 60, street };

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
  it('writes one fine for rocking back and forth over the line', () => {
    const career = new Career([camera]);
    for (let i = 0; i < 6; i++) career.advance({ seconds: 0.5, days: 0 }, { x: i % 2 ? 0.5 : -0.5, z: 0, kmh: 7, impact: 0 }, () => 'red');
    expect(career.state.fines).toHaveLength(1);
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
    expect(career.payFine(id)).toEqual({ ok: true });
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
