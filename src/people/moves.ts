import * as THREE from 'three';
import data from './moves.json';

/** The bones every person has, each after its parent. At rest none of them is turned. */
export const BONES = data.bones, PARENTS = data.parents;
export type Move = keyof typeof data.moves;
/** A loop of a filmed person, made by tools/people/moves.py: turns of the bones against their parents, and where the hips are. */
interface Film { seconds: number; /** Way walked in one loop, in lengths of a leg. */ length: number; frames: number; hips: number[]; turns: Float32Array }
export const FILMS = Object.fromEntries(Object.entries(data.moves).map(([k, m]) => [k, { seconds: m.seconds, length: 'length' in m ? m.length : 0, frames: m.hips.length / 3, hips: m.hips, turns: Float32Array.from(m.turns, (v) => v / 9999) }])) as Record<Move, Film>;

/** The body at one moment, mixed from several moves. */
export class Pose {
  readonly turns = BONES.map(() => new THREE.Quaternion()); readonly hips = new THREE.Vector3(); private a = new THREE.Quaternion(); private b = new THREE.Quaternion(); private sum = 0;
  start() { this.sum = 0; this.hips.set(0, 0, 0); return this; }
  /** Adds a move at `phase`, 0 to 1 through its loop, with a share of `weight`. */
  add(move: Move, phase: number, weight: number) {
    if (weight < 0.001) return this; const { frames, turns, hips } = FILMS[move], at = (phase - Math.floor(phase)) * frames, i = Math.floor(at) % frames, j = (i + 1) % frames, u = at - Math.floor(at), n = BONES.length; this.sum += weight; const share = weight / this.sum;
    for (let k = 0; k < n; k++) { this.a.fromArray(turns, (i * n + k) * 4).slerp(this.b.fromArray(turns, (j * n + k) * 4), u); if (share === 1) this.turns[k].copy(this.a); else this.turns[k].slerp(this.a, share); }
    const h = (k: number) => hips[i * 3 + k] * (1 - u) + hips[j * 3 + k] * u; this.hips.x += (h(0) - this.hips.x) * share; this.hips.y += (h(1) - this.hips.y) * share; this.hips.z += (h(2) - this.hips.z) * share; return this;
  }
}
