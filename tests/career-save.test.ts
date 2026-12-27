import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Career } from '../src/career/career';
import { loadCareer, saveCareer } from '../src/career/save';
import { standing } from '../src/taxi/record';
import { crash, drive } from './career-helpers';

/** localStorage keeps strings and gives null for what it does not have. */
const storage = (start: Record<string, string> = {}) => {
  const data = new Map(Object.entries(start));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, String(v)) };
};
const V1 = readFileSync('tests/fixtures/career-v1.json', 'utf8');
const KEY = 'toshkent-kochalari.career', SETTINGS = 'toshkent-kochalari';
const fixture = (version: number) => readFileSync(`tests/fixtures/career-v${version}.json`, 'utf8');

describe('saving', () => {
  it('starts a new career when nothing was saved', () => {
    const { career, status } = loadCareer(storage(), []);
    expect(status).toBe('new'); expect(career.state.current).toBe('mitti');
  });
  it('brings back everything the player had', () => {
    const s = storage(), c = new Career([]);
    c.earn({ money: 1e6, xp: 1e5 }); c.buyCar('malibor'); drive(c, 2.5, 1.5); crash(c, 9);
    expect(saveCareer(s, c)).toBe(true);
    const back = loadCareer(s, []);
    expect(back.status).toBe('loaded'); expect(back.career.state).toEqual(c.state);
  });
  it('opens a save written by version 1', () => {
    const { career, status } = loadCareer(storage({ [KEY]: V1 }), []);
    expect(status).toBe('loaded'); expect(career.level).toBe(4);
    expect(career.state).toMatchObject({ money: 48250, current: 'naqsh', penaltyPoints: 5, stop: null });
    expect(career.car.fuel).toBe(31); expect(career.fineDue(3)).toBe(2000);
  });
  it('opens a save written by version 2, in the middle of a patrol stop', () => {
    const { career, status } = loadCareer(storage({ [KEY]: readFileSync('tests/fixtures/career-v2.json', 'utf8') }), []);
    expect(status).toBe('loaded'); expect(career.state.stop).toMatchObject({ offence: 'speeding', kmh: 91 });
    expect(career.settleStop()).toMatchObject([{ type: 'fined', fine: { offence: 'speeding', amount: 3000 } }]); expect(career.state.penaltyPoints).toBe(7);
  });
  it('opens a save written by version 2 with a damaged car, and takes the damage to be in front', () => {
    const { career } = loadCareer(storage({ [KEY]: readFileSync('tests/fixtures/career-v2.json', 'utf8') }), []);
    expect(career.state.cars.mitti).toMatchObject({ damage: 0.2, marks: { front: 0.2, rear: 0, left: 0, right: 0 } });
  });
  it('opens a save written by version 3', () => {
    const { career, status } = loadCareer(storage({ [KEY]: readFileSync('tests/fixtures/career-v3.json', 'utf8') }), []);
    expect(status).toBe('loaded'); expect(career.car).toMatchObject({ fuel: 31, fuelKind: 'petrol', damage: 0.35, marks: { front: 0.1, rear: 0, left: 0.25, right: 0 } });
  });
  it('opens a save written by version 4, each car in its own paint', () => {
    const { career, status } = loadCareer(storage({ [KEY]: fixture(4), [SETTINGS]: '{"colors":{"naqsh":7020324}}' }), []);
    expect(status).toBe('loaded'); expect(career.state.cars.naqsh!.color).toBe(0x27485f); expect(career.state.cars.mitti!.color).toBe(0xe0a11b);
  });
  it('opens a save written by version 5, by a player who was refusing to stop for a patrol', () => {
    const { career, status } = loadCareer(storage({ [KEY]: fixture(5) }), []);
    expect(status).toBe('loaded'); expect(career.settleStop()).toMatchObject([{ fine: { offence: 'speeding', amount: 3000 } }, { fine: { offence: 'ignoredStop', amount: 10_000 } }, { type: 'pointsWarning' }]);
  });
  it('opens a save written by version 5 as one of a player who has never driven a taxi', () => {
    expect(loadCareer(storage({ [KEY]: fixture(5) }), []).career.state.taxi).toEqual({ practised: false, services: {} });
  });
  it('opens a save written by version 6, with the taxi reviews', () => {
    const { career, status } = loadCareer(storage({ [KEY]: fixture(6) }), []);
    expect(status).toBe('loaded'); expect(standing(career.state.taxi, 'toychoq')).toEqual({ rating: 4.75, reviews: 4, trips: 4, rank: 1 });
  });
  it('carries colours over that were still free settings, but only ones the car can have', () => {
    const colors = (text?: string) => { const { cars } = loadCareer(storage({ [KEY]: fixture(3), ...(text && { [SETTINGS]: text }) }), []).career.state; return [cars.mitti!.color, cars.naqsh!.color]; };
    expect(colors('{"lang":"ru","colors":{"mitti":3116934,"naqsh":7020324}}')).toEqual([0x2f8f86, 0x6b1f24]);
    expect(colors('{"colors":{"mitti":1,"naqsh":"red"}}')).toEqual([0xf2efe6, 0xf4f4f1]);
    for (const text of [undefined, '{"lang":"ru"}', '{broken', 'null']) expect(colors(text)).toEqual([0xf2efe6, 0xf4f4f1]);
  });
  it('gives the colour of stage 1 to a player who had no career yet', () => {
    const { career, status } = loadCareer(storage({ [SETTINGS]: '{"colors":{"mitti":3116934}}' }), []);
    expect(status).toBe('new'); expect(career.car.color).toBe(0x2f8f86);
  });
  it.each([
    ['cut-off text', '{"version":1,"sta'],
    ['a newer game', '{"version":99,"state":{}}'],
    ['a car nobody owns', '{"version":1,"state":{"money":1,"xp":0,"current":"naqsh","cars":{}}}'],
    ['money that is not a number', '{"version":1,"state":{"money":null,"xp":0}}'],
    ['something else entirely', '[]'],
    ['a car without fuel', V1.replace('"fuel":31,', '')],
    ['a car without marks', readFileSync('tests/fixtures/career-v3.json', 'utf8').replace('"left":0.25,', '')],
    ['a car without a colour', fixture(4).replace('"color":2574431,', '')],
    ['a patrol stop without its state', fixture(5).replace(',"refusing":true', '')],
    ['a taxi review that is not a grade', fixture(6).replace('[5,4,5,5]', '[5,9]')],
    ['a taxi service nobody knows', fixture(6).replace('"xurjun"', '"yoq"')],
    ['a fine without an amount', V1.replace('"amount":4000,', '')],
  ])('sets aside %s instead of crashing or losing it', (_, text) => {
    const s = storage({ [KEY]: text }), { career, status } = loadCareer(s, []);
    expect(status).toBe('unreadable'); expect(career.state.money).toBe(new Career([]).state.money);
    saveCareer(s, career);
    expect([...s.data.values()]).toContain(text);
  });
  it('keeps every unreadable save, not only the last', () => {
    const s = storage();
    for (const text of ['first', 'second']) { s.setItem(KEY, text); saveCareer(s, loadCareer(s, []).career); }
    expect([...s.data.values()]).toEqual(expect.arrayContaining(['first', 'second']));
  });
  it('leaves an unreadable save alone when there is no room to copy it', () => {
    const s = storage({ [KEY]: 'precious' }), full = { getItem: s.getItem, setItem: (k: string, v: string) => { if (k !== KEY) throw new DOMException('full', 'QuotaExceededError'); s.setItem(k, v); } };
    expect(saveCareer(full, loadCareer(full, []).career)).toBe(false);
    expect(s.data.get(KEY)).toBe('precious');
  });
  it('keeps playing when the browser refuses to store', () => {
    const blocked = { getItem: () => { throw new DOMException('denied', 'SecurityError'); }, setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } };
    const { career, status } = loadCareer(blocked, []);
    expect(status).toBe('new'); expect(saveCareer(blocked, career)).toBe(false);
  });
});
