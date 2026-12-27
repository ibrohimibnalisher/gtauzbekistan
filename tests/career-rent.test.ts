import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { CAR_COSTS, RENT_LEVELS_AHEAD } from '../src/career/rules';
import { crash, drive, wait } from './career-helpers';

const rich = (money = 1e5) => { const c = new Career([]); c.earn({ money: money - c.state.money, xp: 0 }); return c; };

describe('renting a car', () => {
  it('takes the first day and puts the player into the car, which is still not theirs', () => {
    const c = rich(), cost = c.rentCost('naqsh'); expect(cost).toBe(2700);
    expect(c.rentCar('naqsh').ok).toBe(true); expect(c.state).toMatchObject({ money: 1e5 - cost, current: 'naqsh' });
    expect([c.has('naqsh'), c.rents('naqsh'), c.owns('naqsh')]).toEqual([true, true, false]); expect(c.paint('naqsh', 0)).toEqual({ ok: false, reason: 'notOwned' });
    expect(c.rentCar('naqsh')).toEqual({ ok: false, reason: 'owned' }); expect(c.rentCar('tikan')).toEqual({ ok: false, reason: 'owned' });
  });
  it('opens cars a few levels before they can be bought, and asks for the money', () => {
    const c = rich(1e6), far = Object.keys(CAR_COSTS).find((id) => CAR_COSTS[id].level === 2 + RENT_LEVELS_AHEAD)!;
    expect(c.rentCar(far)).toEqual({ ok: false, reason: 'level' }); c.earn({ money: 0, xp: 100 }); expect(c.rentCar(far).ok).toBe(true);
    expect(rich(100).rentCar('naqsh')).toEqual({ ok: false, reason: 'money' });
  });
  it('charges each game day as it begins, and takes the car back when the money is gone', () => {
    const c = rich(6000); c.rentCar('naqsh'); expect(wait(c, 0.7)).toEqual([]);
    expect(wait(c, 0.35)).toEqual([{ type: 'rentPaid', car: 'naqsh', money: 2700 }]); expect(c.state.money).toBe(600);
    expect(wait(c, 0.8)).toEqual([{ type: 'rentShort', car: 'naqsh', money: 2700 }]); expect(wait(c, 0.05)).toEqual([]);
    expect(wait(c, 0.15)).toEqual([{ type: 'rentEnded', car: 'naqsh', bill: 0, short: true }]); expect(c.state).toMatchObject({ rent: null, current: 'tikan', money: 600 }); expect(c.has('naqsh')).toBe(false);
  });
  it('bills missing fuel and damage on return, so that a rented tank or a wreck is no gift', () => {
    const c = rich(); c.rentCar('naqsh'); expect(c.returnBill).toBe(0); const before = c.state.money;
    c.refuel('methane'); expect(c.state.money).toBeGreaterThan(before); expect(c.state.money - c.returnBill).toBeLessThanOrEqual(before); c.refuel('petrol');
    drive(c, 8); crash(c, 12); const bill = c.returnBill, { money } = c.state; expect(bill).toBeGreaterThan(c.repairCost());
    expect(c.returnCar()).toEqual({ ok: true, events: [{ type: 'rentEnded', car: 'naqsh', bill, short: false }] }); expect(c.state.money).toBe(money - bill); expect(c.returnCar().ok).toBe(false);
  });
  it('keeps one rented car at a time', () => {
    const c = rich(); c.rentCar('naqsh'); const other = Object.keys(CAR_COSTS).find((id) => CAR_COSTS[id].level === 3 && id !== 'naqsh')!;
    expect(c.rentCar(other)).toMatchObject({ ok: true, events: [{ type: 'rentEnded', car: 'naqsh' }] }); expect(Object.keys(c.state.cars).sort()).toEqual(['tikan', other].sort());
  });
  it('lets the player buy the car they rent, as it stands', () => {
    const c = rich(1e6); c.earn({ money: 0, xp: 1e5 }); c.rentCar('naqsh'); crash(c, 12); const hurt = c.car.damage;
    expect(c.buyCar('naqsh').ok).toBe(true); expect(c.owns('naqsh')).toBe(true); expect(c.state.rent).toBeNull(); expect(c.car.damage).toBe(hurt); expect(wait(c, 3).filter((e) => e.type === 'rentPaid')).toEqual([]);
  });
  it('costs nothing while the player practises', () => { const c = rich(); c.rentCar('naqsh'); c.training = true; expect(wait(c, 5)).toEqual([]); expect(c.rents('naqsh')).toBe(true); });
});
