import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BONES, FILMS, PARENTS, Pose } from './people/moves';
import { loadPerson, personHere, type Body, type ReadyPerson } from './people/ready';
import { lit } from './world/light';
import { box } from './world/painted';
import { canvas, tex } from './world/textures';

export const DARK = 0x20262b;
/** Which ready-made person it is, the colour of the coat, and what they wear on the head; trousers and hair are for the portraits of the story. */
export interface Look { body: Body; coat: number; legs: number; hair: number; head: 'hair' | 'long' | 'doppi' | 'scarf'; woman: boolean }
export const LOOKS = [
  { body: 'shirt', coat: 0x2f6f8f, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false }, { body: 'blazer', coat: 0xb7472f, legs: 0x3a4250, hair: 0x2b1b12, head: 'long', woman: true }, { body: 'vest', coat: 0xc9b083, legs: 0x4a3b30, hair: 0x5d5a55, head: 'doppi', woman: false }, { body: 'cardigan', coat: 0x5b8a4e, legs: 0x23282d, hair: 0x5a3a1f, head: 'long', woman: true }, { body: 'scarf', coat: 0x6b4a8a, legs: 0x2d2f3a, hair: 0x3a2417, head: 'scarf', woman: true },
  { body: 'sweater', coat: 0xb9ad94, legs: 0x2c2620, hair: 0x1c1512, head: 'hair', woman: false }, { body: 'blouse', coat: 0x47589a, legs: 0x1d1d20, hair: 0x6b3f22, head: 'long', woman: true }, { body: 'clerk', coat: 0x7d8a80, legs: 0xb09a70, hair: 0x5d5a55, head: 'hair', woman: false }, { body: 'tee', coat: 0x9aa0a3, legs: 0x35506e, hair: 0x2b1b12, head: 'long', woman: true }, { body: 'hoodie', coat: 0x4b3327, legs: 0x2b3440, hair: 0x1c1512, head: 'hair', woman: false },
] satisfies Look[] as Look[];
/** An inspector of the traffic police: navy uniform, light green vest, peaked cap. */
export const OFFICER: Look = { body: 'officer', coat: 0x26345c, legs: 0x20262b, hair: 0x1c1512, head: 'hair', woman: false };
export interface Point { x: number; z: number }

const bone = (name: string) => BONES.indexOf(name), HEAD = bone('head'), ARMS = (['L', 'R'] as const).map((s) => ({ arm: bone(`${s}arm`), elbow: bone(`${s}elbow`), hand: bone(`${s}hand`) }));
const skins = new Map<string, Record<'skin' | 'hair', THREE.MeshStandardMaterial>>();
/** The skin of a person with the coat dyed; the alpha of the picture says where the coat is. */
function skinOf(body: Body, ready: ReadyPerson, coat: number, street: boolean) {
  const key = `${body}/${coat}/${street}`; let m = skins.get(key); if (m) return m;
  const std = (o: THREE.MeshStandardMaterialParameters) => { const s = new THREE.MeshStandardMaterial(o); return street ? lit(s, { reach: 10 }) : s; }, skin = std({ map: ready.pictures.skin, roughness: 0.78 }), city = skin.onBeforeCompile, dye = { uCoat: { value: new THREE.Color(coat) }, uGain: { value: 1 / ready.light } };
  skin.onBeforeCompile = (s, r) => {
    city.call(skin, s, r); Object.assign(s.uniforms, dye);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCoat; uniform float uGain;').replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, uCoat * .62 * min(dot(sampledDiffuseColor.rgb, vec3(.2126, .7152, .0722)) * uGain, 2.2), sampledDiffuseColor.a); diffuseColor.a = 1.;`);
  };
  skin.customProgramCacheKey = () => `person ${street}`; m = { skin, hair: std({ map: ready.pictures.hair ?? null, roughness: 0.7, alphaTest: 0.35, side: THREE.DoubleSide }) }; skins.set(key, m); return m;
}
let cloth: THREE.MeshStandardMaterial | null = null;
/** A doʻppi: a square cap with four white peppers. */
function doppi(): THREE.Mesh {
  cloth ??= lit(new THREE.MeshStandardMaterial({ roughness: 0.9, map: tex(canvas(256, 64, (g) => {
    g.fillStyle = '#15181b'; g.fillRect(0, 0, 256, 64); g.strokeStyle = g.fillStyle = '#efe9da'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 64 + 32, 27); g.beginPath(); g.moveTo(-9, 10); g.bezierCurveTo(-16, -8, 4, -16, 12, -10); g.bezierCurveTo(4, -9, 6, 8, -9, 10); g.fill(); g.restore(); g.strokeRect(i * 64 + 2, 5, 60, 41); }
    for (let i = 0; i < 32; i++) { g.beginPath(); g.arc(i * 8 + 4, 55, 3, Math.PI, 0); g.stroke(); }
  }), true, false) }), { reach: 10 });
  const side = new THREE.CylinderGeometry(0.095, 0.11, 0.08, 4, 1, true).toNonIndexed(), top = new THREE.ConeGeometry(0.095, 0.022, 4, 1, true).translate(0, 0.051, 0).toNonIndexed(), uv = top.attributes.uv; side.computeVertexNormals(); top.computeVertexNormals(); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.012, 0.95);
  const m = new THREE.Mesh(mergeGeometries([side, top])!.rotateY(Math.PI / 4), cloth); m.castShadow = true; return m;
}

/** Somebody with a real person's shape who moves as filmed people do, facing +x. Nothing is seen until the model has come. */
export class Person {
  readonly group = new THREE.Group(); private bones: THREE.Bone[] = []; private ready: ReadyPerson | null = null; private skeleton: THREE.Skeleton | null = null; private asked = false; private gone = false; private bag: THREE.Mesh; private pose = new Pose();
  /** Where in a stride, how much one walks and runs, 0 to 1, and how far into standing about. */
  private stride = 0; private going = 0; private running = 0; private quick = 0; private clock = Math.random() * 60; private hold = 0; private wave = 0;
  /** `mat` paints what they carry; a material of lit() also means that they are in the street and not in a room. */
  constructor(private readonly look: Look, private readonly mat: THREE.Material) {
    this.bag = new THREE.Mesh(mergeGeometries([box(0.3, 0.32, 0.3, 0.36, 1.06, 0, 0xff9a62), box(0.31, 0.05, 0.31, 0.36, 1.14, 0, 0xf3ecdc)])!, mat); this.bag.castShadow = true; this.bag.visible = false; this.group.add(this.bag); if (personHere(look.body)) this.come();
  }
  private come() {
    if (this.asked) return; this.asked = true; const { body } = this.look, dress = (r: ReadyPerson) => { if (this.gone) return; this.ready = r; this.dress(r); }, here = personHere(body); if (here) dress(here); else loadPerson(body).then(dress, () => { this.asked = false; });
  }
  private dress(r: ReadyPerson) {
    this.bones = r.joints.map((j, k) => { const b = new THREE.Bone(), up = PARENTS[k]; b.position.copy(j); if (up >= 0) { b.position.sub(r.joints[up]); this.bones[up]?.add(b); } return b; }); PARENTS.forEach((up, k) => { if (up >= 0) this.bones[up].add(this.bones[k]); });
    this.skeleton = new THREE.Skeleton(this.bones, r.joints.map((j) => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z))); const mats = skinOf(this.look.body, r, this.look.coat, Object.hasOwn(this.mat, 'customProgramCacheKey')), reach = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35); this.group.add(this.bones[0]);
    for (const { part, geometry } of r.pieces) { const m = new THREE.SkinnedMesh(geometry, mats[part]); m.bind(this.skeleton, new THREE.Matrix4()); m.boundingSphere = reach; m.castShadow = true; m.receiveShadow = part === 'skin'; this.group.add(m); }
    if (this.look.head === 'doppi') { const cap = doppi(); cap.position.copy(r.crown).sub(r.joints[HEAD]); cap.position.y -= 0.022; this.bones[HEAD].add(cap); } this.move();
  }
  /** Stands or walks there, `y` above the road. */
  put(at: Point, y: number, dt: number, face: number, bag: boolean, time: number) {
    this.come(); const g = this.group, d = Math.hypot(at.x - g.position.x, at.z - g.position.z), speed = g.visible && dt > 0 && d < 1.5 ? d / dt : 0, walking = speed > 0.2, turn = walking ? Math.atan2(at.z - g.position.z, at.x - g.position.x) : face; g.position.set(at.x, y, at.z); g.rotation.y = -turn; g.visible = true; this.bag.visible = bag;
    if (dt > 0) {
      const near = (from: number, to: number, pace: number) => from + (to - from) * Math.min(1, dt * pace), leg = this.ready?.joints[0].y ?? 0.93; this.going = near(this.going, walking ? 1 : 0, 9); if (walking) { this.running = near(this.running, speed > 3 ? 1 : 0, 7); this.quick = near(this.quick, Math.min(1, Math.max(0, (speed - 1.3) / 0.6)), 7); }
      const length = (FILMS.walk.length * (1 - this.quick) + FILMS.brisk.length * this.quick) * (1 - this.running) + FILMS.run.length * this.running; if (walking) this.stride += d / (length * leg); this.clock += dt; this.hold = near(this.hold, bag ? 1 : 0, 6); this.wave = near(this.wave, time ? Math.max(0, Math.sin(time * 0.9)) ** 0.5 : 0, 8);
    } else if (!this.going) this.hold = bag ? 1 : 0;
    this.move();
  }
  private move() {
    const { ready, bones, pose, stride, going, running, quick, clock } = this; if (!ready) return; const slow = going * (1 - running), leg = ready.joints[0].y;
    pose.start().add('stand', clock / FILMS.stand.seconds, 1 - going).add('walk', stride, slow * (1 - quick)).add('brisk', stride, slow * quick).add('run', stride, going * running); bones.forEach((b, k) => b.quaternion.copy(pose.turns[k])); bones[0].position.copy(ready.joints[0]).addScaledVector(pose.hips, leg);
    // Somebody waiting for a taxi holds up an arm now and then; a bag is carried in both.
    if (this.hold > 0.01) ARMS.forEach((a, i) => { const s = i ? 1 : -1; this.aim(a.arm, a.elbow, [0.3, -0.95, s * 0.16], this.hold); this.aim(a.elbow, a.hand, [0.96, 0.05, -s * 0.22], this.hold); }); else if (this.wave > 0.01) { const { arm, elbow, hand } = ARMS[1]; this.aim(arm, elbow, [0.45, 0.75, 0.5], this.wave); this.aim(elbow, hand, [0.2, 0.97, 0.05], this.wave); }
  }
  /** Turns a bone so that it points somewhere, seen from the person: ahead, up, to the right. */
  private aim(k: number, end: number, to: [number, number, number], much: number) {
    const { joints } = this.ready!, up = new THREE.Quaternion(); for (let p = PARENTS[k]; p >= 0; p = PARENTS[p]) up.premultiply(this.bones[p].quaternion);
    const want = new THREE.Quaternion().setFromUnitVectors(joints[end].clone().sub(joints[k]).normalize(), new THREE.Vector3(...to).normalize()); this.bones[k].quaternion.slerp(up.invert().multiply(want), much);
  }
  /** Leaves for good. The model itself stays for others of the same kind. */
  dispose() { this.gone = true; this.group.removeFromParent(); this.bag.geometry.dispose(); this.skeleton?.dispose(); }
}
