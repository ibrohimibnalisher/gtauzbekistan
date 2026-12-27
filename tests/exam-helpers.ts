import { FINISH, HILL, LIGHTS, planOf, RAILS, STOP_SIGN, ZEBRA } from '../src/exam/course';
import { barrierDown, lightNow, walkerAt } from '../src/exam/exercises';
import type { ExerciseId } from '../src/exam/ids';
import type { Controls } from '../src/car/physics';
import type { Sim, SimEvent } from '../src/sim';

const STEP = 1 / 60;
/** How the driver of the tests errs, to see whether the judge notices. */
export interface Habits { signals?: boolean; stops?: boolean; hazards?: boolean; parks?: boolean; kmh?: number; until?: (events: readonly SimEvent[]) => boolean }
/** Drives the yard the way the hints show, until the test is over. Returns everything that happened. */
export function driveYard(sim: Sim, { signals = true, stops = true, hazards = true, parks = true, kmh = 13, until = () => false }: Habits = {}, longest = 1300): SimEvent[] {
  const { yard } = sim.modes, all: SimEvent[] = [], front = sim.car.spec.wheelbase / 2 + sim.car.spec.frontOverhang; let fresh = false, leg = 0, mile = 0, at: ExerciseId | null = null, still = 0;
  const lamp = (k: 'left' | 'right' | 'hazard', on: boolean) => { if (sim.lamps[k] !== on) sim.command({ do: k }); };
  for (let t = 0; t < longest && !yard.test?.outcome && !until(all); t += STEP) {
    const test = yard.test!, id = test.exercise, g = test.going, { legs } = planOf(id), car = sim.car, x = car.x - yard.origin.x, z = car.z - yard.origin.z, nose = { x: x + Math.cos(car.yaw) * front, z: z + Math.sin(car.yaw) * front };
    if (id !== at) { at = id; leg = mile = 0; still = 0; }
    if (signals) { const want = ({ start: 'left', lights: 'right', garage: leg === 2 ? 'right' : null, rightTurn: 'right', leftTurn: 'left', finish: 'right' } as Partial<Record<ExerciseId, 'left' | 'right' | null>>)[id]; if (want) lamp(want, true); else { lamp('left', false); lamp('right', false); } }
    const { way, back, rear } = legs[leg], half = car.spec.wheelbase / 2, rx = x - Math.cos(car.yaw) * half, rz = z - Math.sin(car.yaw) * half, px = rear ? rx : x, pz = rear ? rz : z, L = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), len = L.reduce((a, b) => a + b, 0);
    const point = (s: number): [number, number] => { let i = 0; while (i < L.length - 1 && s > L[i]) s -= L[i++]; const k = s / L[i]; return [way[i][0] + (way[i + 1][0] - way[i][0]) * k, way[i][1] + (way[i + 1][1] - way[i][1]) * k]; };
    for (let s = mile; s < mile + 3 && s <= len; s += 0.05) { const [a, b] = point(s), [c, d] = point(mile); if (Math.hypot(a - px, b - pz) < Math.hypot(c - px, d - pz)) mile = s; }
    const [ax, az] = point(mile + (rear ? 1.5 : 1.8)), a = Math.atan2(az - rz, ax - rx) - car.yaw - (back ? Math.PI : 0), aim = Math.atan2(Math.sin(a), Math.cos(a)), bend = (2 * Math.sin(aim) * car.spec.wheelbase) / Math.max(1.2, Math.hypot(ax - rx, az - rz));
    const steer = Math.max(-1, Math.min(1, (Math.atan(bend) / car.lock) * (back ? -1 : 1)));
    // Metres to the place where the driver has to wait now.
    let gap = Infinity; if (stops) {
      if (id === 'crossing' && !g.passed && (g.since === null || walkerAt(g) !== null)) gap = nose.z - ZEBRA.line; if (id === 'hill' && !g.stood) gap = nose.z - HILL.line; if (id === 'junction' && !g.stood) gap = STOP_SIGN.line - nose.z;
      if (id === 'lights' && !g.passed && lightNow(g) !== 'green') gap = LIGHTS.lights.line - nose.x; if (id === 'leftTurn' && !g.passed && x < 145 && lightNow(g) !== 'green') gap = nose.x - LIGHTS.leftTurn.line; if (id === 'railway' && !g.passed && (g.since === null || barrierDown(g))) gap = RAILS.line - nose.x; }
    if (id === 'finish') gap = (FINISH.from + FINISH.to) / 2 - nose.z; if (id === 'emergency' && g.called !== null && !g.passed) { gap = 0; if (hazards && car.kmh < 0.5) lamp('hazard', true); } if (id === 'emergency' && g.passed || id === 'parallel') lamp('hazard', false);
    const last = leg < legs.length - 1; if (last) gap = Math.min(gap, len - mile + 0.05); const turning = Math.abs(aim) > 0.12 || leg > 0, want = Math.min(id === 'speed' || id === 'emergency' && !g.stood ? 35 : turning ? Math.min(kmh, 7) : kmh, gap < 0.35 ? 0 : 3.6 * Math.sqrt(2 * 1.6 * Math.max(0, gap - 0.3)) + 1), v = car.kmh;
    const c: Controls = { throttle: 0, brake: 0, steer, handbrake: false, nitro: false };
    if (last && car.kmh < 0.3 && len - mile < 0.6) { still += STEP; if (still > (parks ? 1.3 : 0)) { leg++; mile = still = 0; fresh = true; continue; } } if (last && !parks && id !== 'emergency') { leg = legs.length - 1; mile = 0; }
    if (back) { if (car.gear > 0 && car.kmh > 0.5) c.brake = 1; else if (v > want + 0.6 || want <= 0.1) c.handbrake = true; else if (v < want) c.brake = 0.7; } else if (car.u < -0.3) c.handbrake = true; else if (want <= 0.1) c.brake = 0.6; else if (v < want - 1) c.throttle = 0.9; else if (v > want + 1) c.brake = 0.4; else c.throttle = car.slope < -0.3 ? 0.7 : 0.15;
    // Reverse takes a new press of the brake.
    if (fresh) { fresh = false; c.throttle = c.brake = 0; c.handbrake = true; }
    sim.step(STEP, c); all.push(...sim.drain());
  }
  return all;
}
