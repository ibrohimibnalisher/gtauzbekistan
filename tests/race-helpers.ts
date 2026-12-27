import { readFileSync } from 'node:fs';
import type { Controls } from '../src/car/physics';
import { Racer } from '../src/race/racer';
import type { Track } from '../src/race/track';
import type { Sim } from '../src/sim';
import { CityMap } from '../src/world/data';
import { fetchMapWith, loadSquare, loadStreets } from '../src/world/squares';

/** Whole Tashkent, with the houses along these tracks. */
export async function cityAlong(tracks: readonly Track[]) {
  fetchMapWith(async (name) => { new Function('mapFile', readFileSync(`public/map/${name}.js`, 'utf8'))((globalThis as unknown as { mapFile: unknown }).mapFile); });
  const map = new CityMap(await loadStreets()), T = map.city!.tile, want = new Set<string>();
  for (const t of tracks) for (let i = 0; i < t.n; i++) for (const dx of [-60, 60]) for (const dz of [-60, 60]) want.add(`${Math.floor((t.x[i] + dx) / T)}_${Math.floor((t.z[i] + dz) / T)}`);
  for (const k of want) { const [i, j] = k.split('_').map(Number); if (map.exists(i, j)) map.attach(i, j, await loadSquare(i, j)); } return map;
}
/** Drives the player's car the way the drivers of the game drive theirs. */
export function pilot(sim: Sim, skill: number) {
  const { race } = sim.modes, { setup, track } = race.heat!, bot = new Racer(0, setup.car, 0, skill, track); (bot as { body: unknown }).body = sim.car; const s = race.standing!; bot.s = s.at - (s.at > track.len / 2 ? track.len : 0);
  return (dt: number): Controls => { bot.think(dt, [bot, ...race.racers], bot, 1, false); return bot.controls; };
}
