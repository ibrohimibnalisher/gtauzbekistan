import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, paint } from './world/painted';

const SKIN = 0xc99a74;
export const DARK = 0x20262b;
/** Coat, trousers, hair, and what the person wears on the head: nothing, a doʻppi, or a scarf. */
export const LOOKS = [
  { coat: 0x2f6f8f, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false }, { coat: 0xb7472f, legs: 0x3a4250, hair: 0x2b1b12, head: 'long', woman: true }, { coat: 0xe3cfa4, legs: 0x4a3b30, hair: 0x1c1512, head: 'doppi', woman: false }, { coat: 0x5b8a4e, legs: 0x23282d, hair: 0x5a3a1f, head: 'long', woman: true }, { coat: 0x6b4a8a, legs: 0x2d2f3a, hair: 0x3a2417, head: 'scarf', woman: true },
] satisfies Look[] as Look[];
export interface Look { coat: number; legs: number; hair: number; head: 'hair' | 'long' | 'doppi' | 'scarf'; woman: boolean }
export interface Point { x: number; z: number }

/** Somebody made of simple rounded parts, 1.72 m tall, facing +x. */
export class Person {
  readonly group = new THREE.Group(); private limbs: THREE.Mesh[]; private bag: THREE.Mesh; private walked = 0;
  constructor(look: Look, mat: THREE.Material) {
    const { coat, legs, hair, head } = look, round = (r: number, len: number, hex: number, x: number, y: number, z: number) => paint(new THREE.CapsuleGeometry(r, len, 5, 10).translate(x, y, z), hex), ball = (r: number, hex: number, x: number, y: number, z: number, sy = 1) => paint(new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1).translate(x, y, z), hex);
    const torso = paint(new THREE.CapsuleGeometry(0.17, 0.36, 6, 12).scale(0.8, 1, 1.18).translate(0, 1.13, 0), coat), parts = [torso, round(0.055, 0.06, SKIN, 0, 1.47, 0), ball(0.115, SKIN, 0.01, 1.6, 0, 1.14), ball(0.018, SKIN, 0.125, 1.59, 0), ...[-0.04, 0.04].map((z) => ball(0.014, DARK, 0.112, 1.62, z))];
    if (head === 'doppi') parts.push(ball(0.12, hair, -0.02, 1.625, 0, 1.05), paint(new THREE.CylinderGeometry(0.095, 0.122, 0.085, 4).rotateY(Math.PI / 4).translate(0, 1.735, 0), DARK), paint(new THREE.CylinderGeometry(0.099, 0.103, 0.02, 4).rotateY(Math.PI / 4).translate(0, 1.72, 0), 0xf3ecdc));
    else parts.push(ball(0.127, hair, -0.028, 1.635, 0, 1.1), ...(head === 'long' ? [round(0.085, 0.16, hair, -0.07, 1.5, 0)] : head === 'scarf' ? [ball(0.135, 0x9c2f3f, -0.03, 1.62, 0, 1.16), round(0.09, 0.05, 0x9c2f3f, -0.01, 1.45, 0)] : []));
    const body = new THREE.Mesh(mergeGeometries(parts)!, mat); body.castShadow = true; this.group.add(body);
    const limb = (geos: THREE.BufferGeometry[], y: number, z: number) => { const m = new THREE.Mesh(mergeGeometries(geos)!, mat); m.position.set(0, y, z); m.castShadow = true; this.group.add(m); return m; };
    this.limbs = [-1, 1].flatMap((s) => [limb([round(0.075, 0.6, legs, 0, -0.38, 0), box(0.24, 0.09, 0.1, 0.05, -0.8, 0, DARK)], 0.85, s * 0.09), limb([round(0.05, 0.4, coat, 0, -0.24, 0), ball(0.05, SKIN, 0.01, -0.52, 0)], 1.36, s * 0.245)]);
    this.bag = new THREE.Mesh(mergeGeometries([box(0.3, 0.32, 0.3, 0.3, 1.02, 0, 0xff9a62), box(0.31, 0.05, 0.31, 0.3, 1.1, 0, 0xf3ecdc)])!, mat); this.bag.castShadow = true; this.group.add(this.bag);
  }
  /** Stands or walks there, `y` above the road. */
  put(at: Point, y: number, dt: number, face: number, bag: boolean, time: number) {
    const g = this.group, d = Math.hypot(at.x - g.position.x, at.z - g.position.z), walking = g.visible && dt > 0 && d / dt > 0.2 && d < 1.5; if (walking) this.walked += d;
    const turn = walking ? Math.atan2(at.z - g.position.z, at.x - g.position.x) : face, run = walking && d / dt > 3, swing = walking ? Math.sin(this.walked * (run ? 2.6 : 4.2)) * (run ? 0.95 : 0.55) : 0; g.position.set(at.x, y, at.z); g.rotation.y = -turn; g.visible = true; this.bag.visible = bag;
    // Legs and arms in turn; somebody waiting for a taxi holds up an arm now and then.
    const [legL, armL, legR, armR] = this.limbs; legL.rotation.z = swing; legR.rotation.z = -swing; armL.rotation.z = bag ? 1.15 : -swing * 0.8; armR.rotation.z = bag ? 1.15 : walking ? swing * 0.8 : Math.max(0, Math.sin(time * 0.9)) ** 0.5 * 2.5;
  }
}
