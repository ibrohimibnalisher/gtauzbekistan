import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carMaterials, paintMaterial, pictureMaterial } from './car/model';
import { crushed, dark } from './car/crushed';
import type { ReadyCar } from './car/ready';
import { CARS } from './car/specs';
import type { TrafficCar } from './traffic';
import { city } from './world/light';
import { glowTexture } from './world/textures';

/** One kind of car: a mesh for each part, which draws all the cars of the kind at once. */
interface Kind { body: { part: string; mesh: THREE.InstancedMesh }[]; /** Where each wheel is, in the car. */ wheels: { x: number; z: number; front: boolean; meshes: THREE.InstancedMesh[]; at: number }[]; rolling: { mesh: THREE.InstancedMesh; each: number }[]; radius: number; /** The marks of each car, see crushed.ts. */ hurt: THREE.InstancedBufferAttribute; half: [number, number] }
/** What has to be known of a car to draw it. */
export type Drawn = Pick<TrafficCar, 'kind' | 'x' | 'z' | 'yaw' | 'brake' | 'steer' | 'roll' | 'color'> & Partial<Pick<TrafficCar, 'marks' | 'turn' | 'stun' | 'y' | 'tilt' | 'empty'>>;
/** Draws the traffic, or the rivals of a race, with instanced meshes. */
export class TrafficView {
  readonly group = new THREE.Group(); private mats: ReturnType<typeof carMaterials>; private kinds = new Map<number, Kind>(); private pool: THREE.InstancedMesh; private blink: THREE.Points; private stop = new THREE.MeshBasicMaterial(); private plate = new THREE.MeshStandardMaterial({ color: 0xf0f0ea, roughness: 0.5 });
  /** `cars` holds the light model of every kind that can be on the road. */
  constructor(private max: number, cars: ReadonlyMap<number, ReadyCar>, private fine = true) {
    const base = (this.mats = carMaterials()), { stop, plate } = this; base.glass.opacity = 0.88; for (const [k, m] of Object.entries(base)) crushed(m as THREE.Material, k === 'glass'); crushed(stop); crushed(plate);
    for (const [kind, car] of cars) this.add(kind, car);
    // Headlight pools on the asphalt after dark.
    const pg = new THREE.PlaneGeometry(13, 5.5).rotateX(-Math.PI / 2).translate(8.6, 0.05, 0); this.pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }), max + 12); this.pool.frustumCulled = false; this.pool.count = 0; this.group.add(this.pool);
    // Turn signals, and all four at once on a car that was hit.
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((max + 12) * 12), 3)); this.blink = new THREE.Points(bg, new THREE.PointsMaterial({ map: glowTexture(), color: new THREE.Color(5, 1.9, 0.12), size: 0.62, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.blink.frustumCulled = false; this.blink.visible = false; this.group.add(this.blink);
  }
  has(kind: number) { return this.kinds.has(kind); }
  /** Learns to draw one more kind of car. */
  add(kind: number, { meta, pieces, pictures }: ReadyCar) {
    const { max, fine, mats: base, stop, plate } = this;
    const wrap = (g: THREE.BufferGeometry, m: THREE.Material, n: number, shadow: boolean) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; this.group.add(o); return o; };
    const maps = Object.fromEntries(Object.entries(pictures).map(([k, map]) => [k, crushed(pictureMaterial(map))])), of = (part: string): THREE.Material => part === 'paint' ? crushed(paintMaterial(0xffffff)) : part === 'brake' ? stop : maps[part] ?? base[part as keyof typeof base] ?? base.skin, few = Math.max(8, Math.ceil(max * 0.7)), hurt = new THREE.InstancedBufferAttribute(new Float32Array(few * 4), 4), half: [number, number] = [CARS[kind].length / 2, CARS[kind].width / 2], sizes = new THREE.InstancedBufferAttribute(new Float32Array(few * 2).map((_, i) => half[i % 2]), 2);
    /** The same shape, with room for the marks of each car beside it. */ const own = (g: THREE.BufferGeometry) => { const o = new THREE.BufferGeometry(); o.setIndex(g.index); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex); o.setAttribute('aHurt', hurt); o.setAttribute('aHalf', sizes); return o; };
    const body = pieces.filter((p) => p.on === 'body').map(({ part, geometry }) => { const mesh = wrap(own(geometry), of(part), few, part === 'paint' || part in pictures || (fine && (part === 'skin' || part === 'glass'))); if (part === 'glass') mesh.renderOrder = 2; if (part === 'paint' || part === 'brake') mesh.setColorAt(0, new THREE.Color(1, 1, 1)); return { part, mesh }; });
    body.push({ part: 'plate', mesh: wrap(own(mergeGeometries(meta.plates.map(([x, y], i) => new THREE.PlaneGeometry(0.5, 0.11).rotateY(i ? -Math.PI / 2 : Math.PI / 2).translate(x, y, 0)))!), plate, few, false) });
    const two = pieces.some((p) => p.on === 'wheel1'), sets = (two ? ['wheel0', 'wheel1'] : ['wheel0']).map((on, k) => { const axles = two ? (k ? meta.axles.length - 1 : 1) : meta.axles.length; return { each: axles * 2, meshes: pieces.filter((p) => p.on === on).map((p) => wrap(p.geometry, of(p.part), few * axles * 2, false)), used: 0 }; });
    const wheels = meta.axles.flatMap((x, i) => [1, -1].map((s) => { const set = sets[two && i ? 1 : 0]; return { x, z: (s * meta.track) / 2, front: i === 0, meshes: set.meshes, at: set.used++ }; }));
    this.kinds.set(kind, { body, wheels, rolling: sets.flatMap((q) => q.meshes.map((mesh) => ({ mesh, each: q.each }))), radius: meta.radius, hurt, half });
  }
  /** Lets go of the graphics memory; the models themselves stay loaded. */
  dispose() { this.group.traverse((o) => { if (o instanceof THREE.InstancedMesh) o.dispose(); }); this.pool.geometry.dispose(); this.blink.geometry.dispose(); }
  /** With `from`, only the cars that can be made out from there are drawn. */
  update(cars: readonly Drawn[], from?: { at: THREE.Vector3; dir: THREE.Vector3; reach: number }) {
    const night = city.night.value, n = new Map<number, number>(), m = new THREE.Matrix4(), w = new THREE.Matrix4(), col = new THREE.Color(), e = new THREE.Euler(), l = new THREE.Matrix4(), lamps = this.blink.geometry.attributes.position as THREE.BufferAttribute, on = performance.now() % 720 < 380; let pools = 0, lit = 0;
    for (const c of cars) {
      if (from) { const dx = c.x - from.at.x, dz = c.z - from.at.z, d = Math.hypot(dx, dz); if (d > from.reach || (d > 18 && dx * from.dir.x + dz * from.dir.z < 0)) continue; }
      const kind = this.kinds.get(c.kind), i = n.get(c.kind) ?? 0; if (!kind || i >= kind.body[0].mesh.instanceMatrix.count) continue; n.set(c.kind, i + 1); m.makeRotationFromEuler(e.set(0, -c.yaw, Math.atan(c.tilt ?? 0), 'YXZ')).setPosition(c.x, c.y ?? 0, c.z);
      for (const { part, mesh } of kind.body) { mesh.setMatrixAt(i, m); if (part === 'paint') mesh.setColorAt(i, col.set(c.color)); if (part === 'brake') mesh.setColorAt(i, c.brake && !c.empty ? col.setRGB(4.5, 0.12, 0.08) : col.setRGB(0.24 + (c.empty ? 0 : night) * 0.9, 0.012, 0.012)); }
      for (const { x, z, front, meshes, at } of kind.wheels) { e.set(0, (front ? -c.steer : 0) + (z < 0 ? Math.PI : 0), -c.roll * (z > 0 ? 1 : -1) * (0.3 / kind.radius), 'YXZ'); w.makeRotationFromEuler(e).setPosition(x, kind.radius, z); l.multiplyMatrices(m, w); const each = kind.rolling.find((r) => r.mesh === meshes[0])!.each; for (const o of meshes) o.setMatrixAt(i * each + at, l); }
      const { hurt, half } = kind, k = c.marks; hurt.setXYZW(i, c.empty ? dark(k?.front ?? 0) : k?.front ?? 0, k?.rear ?? 0, k?.left ?? 0, k?.right ?? 0);
      if (on && !c.empty && (c.turn || c.stun) && lit + 4 <= lamps.count) for (const side of [-1, 1]) if (c.stun || c.turn === side) for (const end of [-1, 1]) { const u = end * (half[0] - 0.12), v = side * (half[1] - 0.16), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); lamps.setXYZ(lit++, c.x + cs * u - sn * v, (c.y ?? 0) + (c.tilt ?? 0) * u + 0.72, c.z + sn * u + cs * v); }
      if (night > 0.2 && !c.empty) this.pool.setMatrixAt(pools++, m);
    }
    this.blink.visible = lit > 0; this.blink.geometry.setDrawRange(0, lit); if (lit) lamps.needsUpdate = true;
    for (const [k, { body, rolling, hurt }] of this.kinds) { if (n.has(k)) hurt.needsUpdate = true; for (const { mesh, each } of [...body.map((b) => ({ mesh: b.mesh, each: 1 })), ...rolling]) { const count = n.get(k) ?? 0; mesh.count = count * each; mesh.visible = count > 0; if (!count) continue; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } }
    this.pool.count = pools; this.pool.instanceMatrix.needsUpdate = true; (this.pool.material as THREE.MeshBasicMaterial).opacity = night * 0.5;
    this.mats.head.emissiveIntensity = night * 6;
  }
}
