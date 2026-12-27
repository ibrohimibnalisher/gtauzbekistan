import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import type { Checkpoint } from '../src/career/checkpoints';
import { crash, drive, wait, opened } from './career-helpers';

const camera: Checkpoint = { id: 'cam', kind: 'camera', x: 0, z: 0, heading: 0, halfWidth: 4, limit: 60, street: ['', '', ''], post: { x: 0, z: 6 }, signal: { group: 0, phase: 0 } };
/** Runs the red light: 4000 so'm and 3 penalty points. */
const runRed = (c: Career) => {
  c.advance({ seconds: 60, days: 0 }, { x: -5, z: 0, kmh: 0, impact: 0 }, () => 'red');
  c.advance({ seconds: 1, days: 0 }, { x: 5, z: 0, kmh: 40, impact: 0 }, () => 'red');
};

describe('income', () => {
  it('rewards every kilometre driven cleanly with money and experience', () => {
    const c = new Career([]), money = c.state.money, events = drive(c, 3);
    expect(events.filter((e) => e.type === 'cleanKm')).toHaveLength(3);
    expect(c.state.money).toBe(money + 3000); expect(c.state.xp).toBe(60);
  });
  it('starts the clean kilometre over after a crash or a fine', () => {
    const c = new Career([camera]);
    drive(c, 0.9); crash(c, 10); drive(c, 0.9); runRed(c); drive(c, 0.9);
    expect(c.state.xp).toBe(0);
  });
  it('pays a salary for each game day the player drove, and none for idling', () => {
    const c = new Career([]), money = c.state.money;
    expect(wait(c, 3).filter((e) => e.type === 'salary')).toEqual([]);
    drive(c, 1); expect(wait(c, 1).filter((e) => e.type === 'salary')).toHaveLength(1);
    expect(c.state.money).toBe(money + 1000 + 5000);
    wait(c, 1); expect(c.state.money).toBe(money + 1000 + 5000);
  });
});

describe('levels', () => {
  it('rises with experience and says so', () => {
    const c = new Career([]); expect(c.level).toBe(1);
    expect(c.earn({ money: 0, xp: 99 })).toEqual([]);
    expect(opened(2)).toContain('damdor'); expect(c.earn({ money: 0, xp: 1 })).toEqual([{ type: 'levelUp', level: 2, opens: opened(2) }]);
    expect(c.earn({ money: 0, xp: 200 })).toEqual([{ type: 'levelUp', level: 3, opens: opened(3) }]);
  });
  it('announces a level reached by driving', () => {
    expect(drive(new Career([]), 5)).toContainEqual({ type: 'levelUp', level: 2, opens: opened(2) });
  });
  it('stops at level 20', () => { const c = new Career([]); c.earn({ money: 0, xp: 1e9 }); expect(c.level).toBe(20); });
});

describe('getting the licence back', () => {
  const lose = () => { const c = new Career([camera]); for (let i = 0; i < 4; i++) runRed(c); expect(c.state.licence).toBe(false); return c; };
  const payAll = (c: Career) => { for (const f of [...c.state.fines]) expect(c.payFine(f.id)).toEqual({ ok: true }); };
  it('pays no salary while the licence is away, but clean driving still earns the fines back', () => {
    const c = lose(), money = c.state.money, events = [...drive(c, 2), ...wait(c, 1)];
    expect(events.map((e) => e.type)).toEqual(['cleanKm', 'cleanKm', 'noSalary']); expect(c.state.money).toBe(money + 2000);
  });
  it('returns it with a clean record one game day after the last fine is paid', () => {
    const c = lose(); wait(c, 5); expect(c.state.licence).toBe(false);
    payAll(c); wait(c, 0.9); expect(c.state.licence).toBe(false);
    expect(wait(c, 0.2)).toContainEqual({ type: 'licenceReturned' });
    expect(c.state).toMatchObject({ licence: true, penaltyPoints: 0 });
  });
  it('starts the wait over when a new fine arrives', () => {
    const c = lose(); payAll(c); wait(c, 0.9); runRed(c); wait(c, 0.5); expect(c.state.licence).toBe(false);
    payAll(c); wait(c, 0.9); expect(c.state.licence).toBe(false);
    wait(c, 0.2); expect(c.state.licence).toBe(true);
  });
});
