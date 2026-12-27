import type { Lamps } from '../sim';
import { BAY, CONES, FAST, FINISH, GARAGE, HILL, LIGHTS, RAILS, START_LINE, STOP_SIGN, within, ZEBRA, type Rect } from './course';
import type { ExerciseId } from './ids';
import { YARD, type Fault } from './rules';

/** What an exercise sees of the car, in the metres of the avtodrom. */
export interface Look {
  dt: number; x: number; z: number; yaw: number; nose: { x: number; z: number }; wheels: readonly { x: number; z: number }[]; corners: readonly { x: number; z: number }[];
  kmh: number; /** Forward speed in m/s, below zero in reverse. */ u: number; lamps: Readonly<Lamps>; rnd(): number;
}
/** What is going on in the exercise. One record serves them all; each uses the parts it needs. */
export interface Going {
  /** Seconds since it began, and since the driver came near the thing it is about; null before that. */
  time: number; since: number | null;
  /** The car has stood where it had to, and for how many seconds it stands there now. */
  stood: boolean; standing: number; passed: boolean;
  /** Farthest up the hill since the stop. */
  best: number;
  /** Highest speed so far. */
  top: number;
  /** Side on which the last cone was passed, and how many were. */
  side: number; cones: number;
  /** Where the word to stop comes, and when it came. */
  mark: number; called: number | null;
}
export const newGoing = (): Going => ({ time: 0, since: null, stood: false, standing: 0, passed: false, best: 0, top: 0, side: 0, cones: 0, mark: Infinity, called: null });
export type LightColor = 'red' | 'amber' | 'green';

/** Metres before a line within which a stop counts as one at this line. */
const REACH = 4.5;
/** Below this speed in km/h a car stands. */
const STILL = 0.6;
/** Seconds the car has to stand. */
const STAND = { line: 0.5, hill: 2, bay: 1, finish: 1 };
/** Metres a car may roll back when starting on the hill. */
export const ROLL = 0.3;
/** The walker steps out when the car is this near, at this pace in m/s, after a moment of looking. */
export const WALKER = { near: 16, pace: 1.5, wait: 0.6 };
/** The barrier comes down when the car is this near, and stays down for so many seconds. */
export const TRAIN = { near: 20, seconds: 9 };
/** The lights: red until the driver is near and a while longer, then round and round. */
const PHASES = { near: 13, wait: 4, green: 12, amber: 3, red: 8 };
/** Seconds the driver has from the word to stop until the car stands, and from then until the hazard lights are on. */
export const QUICK = { stop: 3, hazard: 6 };

/** Where the walker is on the zebra: metres along it, or null when nobody is on it. */
export function walkerAt(g: Going): number | null { if (g.since === null) return null; const s = (g.since - WALKER.wait) * WALKER.pace; return s > ZEBRA.to - ZEBRA.from ? null : Math.max(0, s); }
export const barrierDown = (g: Going) => g.since !== null && g.since < TRAIN.seconds;
export function lightNow(g: Going): LightColor {
  if (g.since === null || g.since < PHASES.wait) return 'red';
  const t = (g.since - PHASES.wait) % (PHASES.green + PHASES.amber + PHASES.red); return t < PHASES.green ? 'green' : t < PHASES.green + PHASES.amber ? 'amber' : 'red';
}

interface Exercise {
  /** km/h allowed here; see limitNow. */
  limit: number;
  begin?(g: Going, c: Look): void;
  /** Looks at one step and names the mistakes in it. True when the exercise ends here, whatever the plan says. */
  step(g: Going, c: Look, fault: (f: Fault) => void): boolean | void;
  /** The last look, as the car leaves the exercise. */
  leave?(g: Going, fault: (f: Fault) => void): void;
}
const still = (c: Look) => c.kmh < STILL;
/** `left` metres to the line, below zero past it. Notes a stop in front of it; true in the step in which the nose crosses. */
function atLine(g: Going, c: Look, left: number, seconds = STAND.line): boolean {
  if (g.passed) return false; if (left < 0) { g.passed = true; return true; }
  g.standing = still(c) && left < REACH ? g.standing + c.dt : 0; if (g.standing >= seconds) g.stood = true; return false;
}
const near = (g: Going, c: Look, left: number, reach: number) => { if (g.since !== null) g.since += c.dt; else if (left < reach) g.since = 0; };
const parked = (c: Look, bay: Rect) => c.wheels.every((w) => within(bay, w.x, w.z, 0.05));
function crossLight(g: Going, c: Look, left: number, side: 'left' | 'right', fault: (f: Fault) => void) {
  near(g, c, left, PHASES.near); if (!atLine(g, c, left)) return; if (lightNow(g) === 'red') fault('redLight'); if (!c.lamps[side]) fault('noSignal');
}
/** Stands with all wheels in the bay for a moment. */
function parkIn(g: Going, c: Look, bay: Rect) { g.standing = still(c) && parked(c, bay) ? g.standing + c.dt : 0; if (g.standing >= STAND.bay) g.stood = true; }

export const EXERCISES: Record<ExerciseId, Exercise> = {
  start: { limit: YARD.limit, step(g, c, fault) { if (atLine(g, c, c.nose.z - START_LINE) && !c.lamps.left) fault('noSignal'); } },
  crossing: { limit: YARD.limit, step(g, c, fault) {
    const left = c.nose.z - ZEBRA.line; near(g, c, left, WALKER.near); const at = walkerAt(g), crossed = atLine(g, c, left); if (crossed && (at !== null || g.since === null)) fault('noStop');
    if (at !== null && at > 0) { const w = { x: ZEBRA.from + at, z: ZEBRA.z }; if (touches(c, w, 0.45) && c.kmh > 1) fault('pedestrian'); }
  } },
  hill: { limit: YARD.limit, step(g, c, fault) {
    // Down is a growing z: the best place is the smallest one since the stop.
    if (atLine(g, c, c.nose.z - HILL.line, STAND.hill) && !g.stood) fault('noStop'); if (!g.stood) { g.best = c.z; return; }
    g.best = Math.min(g.best, c.z); if (c.z - g.best > ROLL && c.z > HILL.top) { fault('rollback'); g.best = c.z; }
  } },
  corners: { limit: YARD.limit, step() {} },
  lights: { limit: YARD.limit, step(g, c, fault) { crossLight(g, c, LIGHTS.lights.line - c.nose.x, 'right', fault); } },
  slalom: { limit: YARD.limit, step(g, c, fault) {
    const next = CONES[g.cones]; if (!next || c.z < next.z) return; const side = Math.sign(c.x - next.x) || 1; if (side === g.side) fault('wrongSide'); g.side = side; g.cones++;
  } },
  junction: { limit: YARD.limit, step(g, c, fault) { if (atLine(g, c, STOP_SIGN.line - c.nose.z) && !g.stood) fault('noStop'); } },
  garage: { limit: YARD.limit, step(g, c) { parkIn(g, c, GARAGE); }, leave(g, fault) { if (!g.stood) fault('notInBay'); } },
  rightTurn: { limit: YARD.limit, step(g, c, fault) { if (!g.passed && c.nose.z < 79) { g.passed = true; if (!c.lamps.right) fault('noSignal'); } } },
  railway: { limit: YARD.limit, step(g, c, fault) { const left = RAILS.line - c.nose.x; near(g, c, left, TRAIN.near); if (atLine(g, c, left) && (barrierDown(g) || g.since === null)) fault('redLight'); } },
  speed: { limit: 40, step(g, c) { if (c.x > FAST.from) g.top = Math.max(g.top, c.kmh); }, leave(g, fault) { if (g.top < 30) fault('tooSlow'); } },
  emergency: { limit: 40, begin(g, c) { const [a, b] = FAST.stop; g.mark = a + (b - a) * c.rnd(); }, step(g, c, fault) {
    if (g.called === null) { if (c.nose.x > g.mark) g.called = g.time; return; }
    const t = g.time - g.called; if (!g.stood) { if (still(c)) { g.stood = true; g.standing = 0; if (t > QUICK.stop) fault('lateStop'); } else if (t > QUICK.stop * 3) { fault('lateStop'); g.passed = true; g.stood = true; } return; }
    // The hazard lights have to come on while the car stands.
    g.standing += c.dt; if (g.passed) return; if (c.lamps.hazard) g.passed = true; else if (g.standing > QUICK.hazard || c.kmh > 3) { fault('noHazard'); g.passed = true; }
  } },
  parallel: { limit: YARD.limit, step(g, c) { parkIn(g, c, BAY); }, leave(g, fault) { if (!g.stood) fault('notInBay'); } },
  leftTurn: { limit: YARD.limit, step(g, c, fault) { crossLight(g, c, c.x < 145 ? c.nose.x - LIGHTS.leftTurn.line : 99, 'left', fault); } },
  finish: { limit: YARD.limit, step(g, c, fault) {
    if (c.nose.z > FINISH.to) { fault('noStop'); return true; } g.standing = still(c) && c.nose.z >= FINISH.from ? g.standing + c.dt : 0; if (g.standing < STAND.finish) return false; if (!c.lamps.right) fault('noSignal'); return true;
  } },
};
/** km/h allowed at this moment. After the sudden stop the yard is slow again. */
export const limitNow = (id: ExerciseId, g: Going) => (id === 'emergency' && g.stood ? YARD.limit : EXERCISES[id].limit);
/** Does the car touch something round there? */
export function touches(c: Pick<Look, 'x' | 'z' | 'yaw' | 'corners'>, p: { x: number; z: number }, r: number): boolean {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), local = (q: { x: number; z: number }) => ({ a: (q.x - c.x) * cs + (q.z - c.z) * sn, b: -(q.x - c.x) * sn + (q.z - c.z) * cs }), q = local(p), k = c.corners.map(local);
  return q.a > Math.min(...k.map((i) => i.a)) - r && q.a < Math.max(...k.map((i) => i.a)) + r && q.b > Math.min(...k.map((i) => i.b)) - r && q.b < Math.max(...k.map((i) => i.b)) + r;
}
