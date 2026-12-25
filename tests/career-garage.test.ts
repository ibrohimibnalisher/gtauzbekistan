import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { drive, crash } from './career-helpers';

describe('fuel', () => {
  it('burns with distance, faster in the thirstier car', () => {
    const used = (id: 'mitti' | 'malibor') => { const c = new Career([]); c.earn({ money: 1e6, xp: 1e5 }); c.buyCar('malibor'); c.takeCar(id); const full = c.car.fuel; drive(c, 5); return full - c.car.fuel; };
    expect(used('mitti')).toBeGreaterThan(0); expect(used('malibor')).toBeGreaterThan(used('mitti'));
  });
  it('announces an empty tank once and leaves just enough power to crawl', () => {
    const c = new Career([]), events = drive(c, 400).filter((e) => e.type === 'outOfFuel');
    expect(events).toHaveLength(1);
    expect(c.car.fuel).toBe(0);
    expect(c.power).toBeGreaterThan(0); expect(c.power).toBeLessThan(0.4);
  });
  it('fills the tank for exactly the quoted price', () => {
    const c = new Career([]), full = c.car.fuel; drive(c, 20);
    const money = c.state.money, quote = c.refuelCost('petrol');
    expect(quote).toBeGreaterThan(0);
    expect(c.refuel('petrol')).toEqual({ ok: true });
    expect(c.car.fuel).toBeCloseTo(full); expect(c.state.money).toBe(money - quote);
    expect(c.refuel('petrol')).toEqual({ ok: false, reason: 'full' });
  });
  it('sells as much as the money buys, and nothing to an empty wallet', () => {
    const c = new Career([]); drive(c, 100);
    c.earn({ money: 50 - c.state.money, xp: 0 }); const before = c.car.fuel;
    expect(c.refuel('petrol')).toEqual({ ok: true });
    expect(c.state.money).toBe(0); expect(c.car.fuel).toBeGreaterThan(before);
    expect(c.refuel('petrol')).toEqual({ ok: false, reason: 'money' });
  });
  it('makes gas cheaper per litre but smaller in the tank and weaker than petrol', () => {
    const at = (kind: 'petrol' | 'propane' | 'methane') => { const c = new Career([]); drive(c, 400); const cost = c.refuelCost(kind); c.refuel(kind); return { perLitre: cost / c.car.fuel, fuel: c.car.fuel, power: c.power }; };
    const [petrol, propane, methane] = [at('petrol'), at('propane'), at('methane')];
    expect(methane.perLitre).toBeLessThan(propane.perLitre); expect(propane.perLitre).toBeLessThan(petrol.perLitre);
    expect(methane.fuel).toBeLessThan(propane.fuel); expect(propane.fuel).toBeLessThan(petrol.fuel);
    expect(methane.power).toBeLessThan(propane.power); expect(propane.power).toBeLessThan(petrol.power);
  });
  it('gives the old fuel its worth when the kind changes, so switching is neither a trick nor a loss', () => {
    const c = new Career([]), money = c.state.money;
    c.refuel('methane'); expect(c.state.money).toBeGreaterThan(money);
    c.refuel('petrol'); expect(c.state.money).toBe(money);
    drive(c, 400); const empty = c.state.money, direct = c.refuelCost('petrol');
    c.refuel('methane'); c.refuel('petrol'); expect(empty - c.state.money).toBe(direct);
  });
  it('does not turn cheap gas into petrol for a poor player', () => {
    const c = new Career([]); drive(c, 400); c.refuel('methane');
    const litres = c.car.fuel; c.earn({ money: 1 - c.state.money, xp: 0 });
    c.refuel('petrol'); expect(c.car.fuel).toBeLessThan(litres / 2); expect(c.state.money).toBe(0);
  });
});

describe('damage and repair', () => {
  it('ignores a parking tap and weakens the car after real crashes', () => {
    const c = new Career([]); crash(c, 1); expect(c.car.damage).toBe(0);
    crash(c, 12); const once = c.car.damage; expect(once).toBeGreaterThan(0); expect(c.power).toBeLessThan(1);
    for (let i = 0; i < 50; i++) crash(c, 20);
    expect(c.car.damage).toBe(1); expect(c.power).toBeGreaterThan(0.3);
  });
  it('repairs for the quoted price and refuses when there is nothing to fix or to pay with', () => {
    const c = new Career([]);
    expect(c.repair()).toEqual({ ok: false, reason: 'intact' });
    crash(c, 12); const quote = c.repairCost(), money = c.state.money;
    expect(c.repair()).toEqual({ ok: true });
    expect(c.car.damage).toBe(0); expect(c.power).toBe(1); expect(c.state.money).toBe(money - quote);
    crash(c, 12); c.earn({ money: -c.state.money, xp: 0 });
    expect(c.repair()).toEqual({ ok: false, reason: 'money' }); expect(c.car.damage).toBeGreaterThan(0);
  });
});

describe('buying cars', () => {
  it('starts with the small car only', () => {
    const c = new Career([]);
    expect(c.state.current).toBe('mitti'); expect(c.owns('mitti')).toBe(true); expect(c.owns('naqsh')).toBe(false);
    expect(c.takeCar('naqsh')).toEqual({ ok: false, reason: 'notOwned' });
  });
  it('asks for the level first, then the money', () => {
    const c = new Career([]);
    expect(c.buyCar('malibor')).toEqual({ ok: false, reason: 'level' });
    c.earn({ money: 0, xp: 1e5 }); expect(c.buyCar('malibor')).toEqual({ ok: false, reason: 'money' });
    c.earn({ money: 1e6, xp: 0 }); const money = c.state.money;
    expect(c.buyCar('malibor')).toEqual({ ok: true });
    expect(c.state.money).toBe(money - 320_000); expect(c.state.current).toBe('malibor');
    expect(c.buyCar('malibor')).toEqual({ ok: false, reason: 'owned' });
  });
  it('remembers fuel and damage per car', () => {
    const c = new Career([]); crash(c, 12); const hurt = c.car.damage;
    c.earn({ money: 1e6, xp: 1e5 }); c.buyCar('naqsh'); expect(c.car.damage).toBe(0);
    c.takeCar('mitti'); expect(c.car.damage).toBe(hurt);
  });
});
