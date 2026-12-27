// node dev/economy.mjs: plays the real career rules with made-up drivers and tells when they can buy the next cars.
// The habits are guesses, not measurements: compare them with real play before trusting the minutes.
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { Career } = await vite.ssrLoadModule('/src/career/career.ts'), { CAR_COSTS, DAY_SECONDS } = await vite.ssrLoadModule('/src/career/rules.ts');

/** km/h on average with lights and turns; kilometres between offences and between hits; hit in m/s; throttle; km/h over the limit; share of red lights among the offences; pays fines at once or only to get the licence back. */
const DRIVERS = {
  careful: { kmh: 35, offence: 60, hit: 40, impact: 5, throttle: 0.4, over: 12, red: 0, prompt: true },
  average: { kmh: 42, offence: 12, hit: 10, impact: 7, throttle: 0.55, over: 18, red: 0.25, prompt: true },
  careless: { kmh: 48, offence: 5, hit: 5, impact: 8, throttle: 0.7, over: 25, red: 0.35, prompt: false },
  reckless: { kmh: 52, offence: 3, hit: 2.5, impact: 9, throttle: 0.8, over: 28, red: 0.4, prompt: false },
};
const STEP = 5;
const rng = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
function play(d, seed) {
  const rnd = rng(seed), c = new Career([]), out = { fuel: 0, repair: 0, fines: 0, clean: 0, salary: 0, noLicence: 0, km: 0 }, bought = {}, spend = (k, f) => { const m = c.state.money; f(); out[k] += m - c.state.money; };
  let t = 0; const next = ['naqsh', 'malibor'], note = (es) => { for (const e of es) if (e.type === 'cleanKm') out.clean += e.money; else if (e.type === 'salary') out.salary += e.money; };
  for (; t < 30 * 3600 && next.length; t += STEP) {
    const km = (d.kmh / 3600) * STEP, step = (impact) => c.advance({ seconds: STEP, days: STEP / DAY_SECONDS }, { x: 9000, z: 9000, kmh: d.kmh, impact, side: 'front', effort: { throttle: d.throttle, nitro: false } }, () => 'green');
    out.km += km; note(step(rnd() < km / d.hit ? d.impact * (0.6 + 0.8 * rnd()) : 0)); if (!c.state.licence) out.noLicence += STEP;
    if (rnd() < km / d.offence) { const red = rnd() < d.red; c.signalStop({ offence: red ? 'redLight' : 'speeding', kmh: 60 + d.over * (0.6 + 0.8 * rnd()), limit: 60, street: ['', '', ''] }); note(c.settleStop()); }
    if (c.range() < 3) spend('fuel', () => c.refuel('petrol')); if (c.car.damage > 0.3) spend('repair', () => c.repair());
    if (c.state.fines.length && (d.prompt || !c.state.licence)) spend('fines', () => c.payFines());
    // A careful buyer keeps enough for a tank and a repair.
    if (c.state.money >= CAR_COSTS[next[0]].price + 3000 && c.buyCar(next[0]).ok) { bought[next[0]] = t / 60; if (next[0] === 'naqsh') bought.level = c.level; next.shift(); }
  }
  return { ...bought, ...out, minutes: t / 60, noLicence: out.noLicence / t, owed: c.finesDue };
}
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1], rows = {};
for (const [name, d] of Object.entries(DRIVERS)) {
  const runs = Array.from({ length: 9 }, (_, i) => play(d, i * 7919 + 1)), mid = (k) => median(runs.map((r) => r[k] ?? Infinity)), hourly = (k) => Math.round(median(runs.map((r) => (r[k] / r.minutes) * 60)));
  rows[name] = { 'naqsh, min': Math.round(mid('naqsh')), 'malibor, h': +(mid('malibor') / 60).toFixed(1), 'clean/h': hourly('clean'), 'salary/h': hourly('salary'), 'fuel/h': hourly('fuel'), 'repair/h': hourly('repair'), 'fines paid/h': hourly('fines'), 'unpaid at end': Math.round(mid('owed')), 'no licence %': Math.round(mid('noLicence') * 100) };
}
console.table(rows);

// The same drivers at work for each service: what an hour brings, clean kilometres and salary included, before fuel and fines.
const { SERVICES, STARS, STOP, TRIP_XP } = await vite.ssrLoadModule('/src/taxi/rules.ts'), { CLEAN_KM, SALARY } = await vite.ssrLoadModule('/src/career/rules.ts');
/** Kilometres to the pickup and with the passenger, as test drives through the city gave them, and the mood a driver usually leaves behind. */
const TRIP = { pickup: 1.1, way: 2.1 }, MOOD = { careful: 95, average: 75, careless: 50, reckless: 20 }, work = {};
for (const [name, d] of Object.entries(DRIVERS)) {
  const free = (d.kmh * CLEAN_KM.money) + (SALARY.money * 3600) / DAY_SECONDS, row = (work[name] = { 'driving only/h': Math.round(free) }), { stars, tip } = STARS.find((r) => MOOD[name] >= r.mood);
  for (const [id, s] of Object.entries(SERVICES)) { const fare = s.base + s.perKm * TRIP.way, seconds = ((TRIP.pickup + TRIP.way) / d.kmh) * 3600 + (s.wait[0] + s.wait[1]) / 2 + 2 * STOP.seconds + 12; row[id] = Math.round(free + (3600 / seconds) * fare * (1 + (tip[0] + tip[1]) / 2)); }
  row.stars = stars; row['xp/order'] = Math.round(TRIP_XP.base + TRIP_XP.perKm * TRIP.way);
}
console.table(work);

// Races one after the other, by place among ten: what an hour brings. A race adds no clean kilometres and wears nothing down.
const { MAX_RIVALS, prize } = await vite.ssrLoadModule('/src/race/rules.ts'), { TRACKS } = await vite.ssrLoadModule('/src/race/track.ts');
/** km/h round a track, as the rivals drive it, and the seconds between two races: choice, countdown and results. */
const RACE = { kmh: 72, between: 40 }, races = {};
for (const track of TRACKS) for (const laps of [1, 5]) { const km = (track.len * laps) / 1000, hour = 3600 / ((km / RACE.kmh) * 3600 + RACE.between); races[`${track.id} x${laps}`] = Object.fromEntries([1, 5, 10].map((place) => { const p = prize(km, MAX_RIVALS + 1 - place); return [`place ${place}, so'm/h`, Math.round(p.money * hour)]; }).concat([['xp/h, first', Math.round(prize(km, MAX_RIVALS).xp * hour)]])); }
console.table(races); await vite.close();
