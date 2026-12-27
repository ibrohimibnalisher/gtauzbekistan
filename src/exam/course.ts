import type { ExerciseId } from './ids';

/**
 * The avtodrom, in metres of its own: x to the right, z down, with north at the top as on the city map. One way leads
 * through all fifteen exercises. Only its data stands here; what counts as a mistake is in exercises.ts.
 */
export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
export interface Pose { x: number; z: number; yaw: number }
const N = -Math.PI / 2, S = Math.PI / 2, E = 0, W = Math.PI;

/** The fence around everything. */
export const FENCE: Rect = [-6, -8, 168, 112];
/** Where the wheels may be. The white lines are the edge of all of these together. */
export const LANES: readonly Rect[] = [
  [7.5, 24, 12.5, 98], [7.5, 24, 27, 29], [22, 11.5, 27, 29], [22, 11.5, 43, 16.5], // start, crossing, hill, corners
  [43, 5, 57, 19], [43.5, 19, 53.5, 66], [43, 66, 57, 80], // first junction, slalom, second junction
  [37, 80, 66, 96], [50.7, 96, 53.7, 102], // garage
  [57, 73, 152, 77.5], [147.5, 7.5, 152, 77.5], [145, 32, 152, 56], [152, 40, 154.6, 47.5], // rails, speed, stop, parallel parking
  [111, 7.5, 152, 12], [97, 5, 111, 19], [99.5, 19, 104, 52], // third junction, finish
];
/** Asphalt that only makes the junctions look like junctions. */
export const DUMMIES: readonly Rect[] = [[45, -8, 55, 5], [57, 7, 66, 17], [30, 68, 43, 78], [90, 7, 97, 17], [99, -8, 109, 5], [104, 19, 109, 30]];
/** Garage and parallel bay: the wheels have to end up in here. */
export const GARAGE: Rect = [50.7, 96, 53.7, 102], BAY: Rect = [152, 40, 154.6, 47.5];

export const START_LINE = 88;
/** The zebra lies across the first lane between these; whoever crosses it walks along `z` from one side to the other. */
export const ZEBRA = { z0: 70, z1: 74, line: 75.5, z: 72, from: 5, to: 15 };
/** The hill across the first lane: foot, top, end of the top and foot again, all along z. The stop line is on the way up. */
export const HILL = { x0: 5.5, x1: 14.5, foot: 63, top: 52, over: 45, end: 34, height: 1.05, line: 54.5 };
export const CONES: readonly { x: number; z: number }[] = [26, 36, 46, 56].map((z) => ({ x: 48.5, z }));
export const POLES: readonly { x: number; z: number }[] = [
  ...[96.1, 99, 101.9].flatMap((z) => [{ x: 50.6, z }, { x: 53.8, z }]), { x: 52.2, z: 102.3 },
  ...[152.2, 153.4, 154.6].flatMap((x) => [{ x, z: 39.8 }, { x, z: 47.7 }]),
];
/** Everything that falls when it is touched: cones first, then poles. */
export const POSTS = [...CONES, ...POLES];
export const RAILS = { line: 66, x0: 72, x1: 75.4, clear: 79 };
/** Between these the driver speeds up; the word to stop comes somewhere in `stop`. */
export const FAST = { from: 84, to: 114, stop: [117, 126] as const };
/** Stop lines of the junctions with lights, and which way the driver comes. */
export const LIGHTS = { lights: { line: 42.4, x: 43.4, z: 17.6, yaw: E }, leftTurn: { line: 111.6, x: 110.6, z: 6.4, yaw: W } } as const;
export const STOP_SIGN = { line: 65.4, x: 42.6, z: 65 };
/** The nose has to stop between these at the finish. */
export const FINISH = { from: 40, to: 47 };

const inside = (r: Rect, x: number, z: number, slack = 0) => x >= r[0] - slack && x <= r[2] + slack && z >= r[1] - slack && z <= r[3] + slack;
export const within = inside;
export const onLane = (x: number, z: number) => LANES.some((r) => inside(r, x, z, 0.06));
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Height of the ground. */
export function heightAt(x: number, z: number): number {
  const h = HILL; if (x < h.x0 || x > h.x1 || z > h.foot || z < h.end) return 0;
  return h.height * (z > h.over ? smooth((h.foot - z) / (h.foot - h.top)) : smooth((z - h.end) / (h.over - h.end)));
}

/** The line through an exercise that a good driver takes: for the hints on the ground. `back`: driven in reverse. It is the line of the middle of the car, or of its `rear` axle where that matters. */
export interface Leg { back?: boolean; rear?: boolean; way: readonly (readonly [number, number])[] }
export interface Plan { id: ExerciseId; start: Pose; legs: readonly Leg[]; /** The exercise is over once the middle of the car is in here. */ end: Rect }
/** Part of a circle round (x, z) from one angle to another, in degrees. */
const arc = (x: number, z: number, r: number, from: number, to: number) => Array.from({ length: 9 }, (_, i) => { const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180; return [x + r * Math.cos(a), z + r * Math.sin(a)] as const; });
/** Into the parallel bay with the rear axle, and out of it the same way. */
const INTO_BAY = [...arc(153.8, 39.2, 3.9, 180, 124.3), ...arc(149.4, 45.6, 3.9, -55.7, 0)];
export const PLANS: readonly Plan[] = [
  { id: 'start', start: { x: 10, z: 92, yaw: N }, legs: [{ way: [[10, 92], [10, 83]] }], end: [7, 0, 13, 84] },
  { id: 'crossing', start: { x: 10, z: 86, yaw: N }, legs: [{ way: [[10, 86], [10, 67]] }], end: [7, 0, 13, 67.5] },
  { id: 'hill', start: { x: 10, z: 67, yaw: N }, legs: [{ way: [[10, 67], [10, 32]] }], end: [7, 0, 13, 33] },
  { id: 'corners', start: { x: 10, z: 34, yaw: N }, legs: [{ way: [[10, 34], [10, 30.5], [10.9, 27.8], [13.4, 26.5], [20.6, 26.5], [23.3, 25.4], [24.5, 22.8], [24.5, 18], [25.6, 15.2], [28.2, 14], [32, 14]] }], end: [29, 11, 43, 17] },
  { id: 'lights', start: { x: 30, z: 14, yaw: E }, legs: [{ way: [[30, 14], [43, 14], [46.6, 15.4], [48, 18.6], [48, 21]] }], end: [43, 20, 54, 66] },
  { id: 'slalom', start: { x: 47.6, z: 18.4, yaw: S }, legs: [{ way: [[47.6, 18.4], [46.8, 23], [46.7, 26], [48.5, 31], [50.3, 36], [48.5, 41], [46.7, 46], [48.5, 51], [50.3, 56], [49, 60]] }], end: [43, 59, 54, 66] },
  { id: 'junction', start: { x: 48, z: 58.5, yaw: S }, legs: [{ way: [[48, 58.5], [47, 65], [47, 82]] }], end: [37, 81, 66, 96] },
  { id: 'garage', start: { x: 46, z: 81, yaw: S }, legs: [{ way: [[46, 81], [46, 84.4], ...arc(50.6, 84.4, 4.6, 180, 90), [59.6, 89]] }, { back: true, rear: true, way: [[58.3, 89], ...arc(56.3, 93.1, 4.1, -90, -180), [52.2, 99.9]] }, { way: [[52.2, 98.6], [52.2, 82]] }], end: [50, 66, 57, 83.5] },
  { id: 'rightTurn', start: { x: 52.2, z: 85, yaw: N }, legs: [{ way: [[52.2, 85], [52.2, 79.6], [53.6, 76.5], [56.6, 75.2], [60, 75.2]] }], end: [58.5, 72, 80, 78] },
  { id: 'railway', start: { x: 58.6, z: 75.2, yaw: E }, legs: [{ way: [[58.6, 75.2], [81, 75.2]] }], end: [79, 72, 160, 78] },
  { id: 'speed', start: { x: 77, z: 75.2, yaw: E }, legs: [{ way: [[77, 75.2], [115, 75.2]] }], end: [114, 72, 160, 78] },
  { id: 'emergency', start: { x: 100, z: 75.2, yaw: E }, legs: [{ way: [[100, 75.2], [140, 75.2]] }], end: [138, 72, 160, 78] },
  { id: 'parallel', start: { x: 142, z: 75.2, yaw: E }, legs: [{ way: [[142, 75.2], ...arc(145.6, 71, 4.2, 90, 0), [149.8, 56], [149.9, 37.9]] }, { back: true, rear: true, way: INTO_BAY }, { rear: true, way: [...[...INTO_BAY].reverse(), [149.8, 34], [149.7, 27]] }], end: [147, 7, 153, 28] },
  { id: 'leftTurn', start: { x: 149.7, z: 26, yaw: N }, legs: [{ way: [[149.7, 26], ...arc(145.5, 14, 4.2, 0, -90), [110, 9.8], [104, 11.2], [101.8, 15], [101.8, 22]] }], end: [99, 21, 105, 52] },
  { id: 'finish', start: { x: 101.8, z: 23, yaw: S }, legs: [{ way: [[101.8, 23], [101.8, 41]] }], end: [0, 0, 0, 0] },
];
export const planOf = (id: ExerciseId) => PLANS.find((p) => p.id === id)!;
