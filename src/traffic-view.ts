import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBody, buildWheel, type Part } from './car/body';
import { carMaterials, paintMaterial } from './car/model';
import { CARS } from './car/specs';
import { BUS, type TrafficCar } from './traffic';
import { city, lit } from './world/light';
import { glowTexture } from './world/textures';

/** Draws the traffic with instanced meshes. */
export class TrafficView {
  readonly group = new THREE.Group(); private mats: ReturnType<typeof carMaterials>;
  private meshes: { part: string; mesh: THREE.InstancedMesh }[][] = []; private wheelM: THREE.InstancedMesh[][] = []; private pool: THREE.InstancedMesh;
  constructor(max: number, fine = true) {
    const base = carMaterials(), paint = () => paintMaterial(0xffffff);
    base.glass.opacity = 0.88; base.head.emissiveIntensity = 0;
    const stop = new THREE.MeshBasicMaterial(), lamp = { head: base.head, tail: base.tail, brake: stop } as Record<string, THREE.Material>;
    const wrapM = (g: THREE.BufferGeometry, m: THREE.Material, n: number, sh: boolean) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; this.group.add(o); return o; };
    for (const spec of CARS) {
      const parts = buildBody(spec, false), dark: THREE.BufferGeometry[] = [], list: { part: string; mesh: THREE.InstancedMesh }[] = [];
      for (const k of Object.keys(parts) as Part[]) { const g = parts[k]!; if (['trim', 'gap', 'inner', 'cabin'].includes(k)) { dark.push(g); continue; } if (k === 'plate' || k === 'plateRear') { g.deleteAttribute('uv'); list.push({ part: k, mesh: wrapM(g, base.lampBowl, max, false) }); continue; }
        const m = k === 'paint' ? paint() : lamp[k] ?? base[k as keyof typeof base]; const mesh = wrapM(g, m, max, k === 'paint' || (fine && k === 'glass')); if (k === 'glass') mesh.renderOrder = 2; if (k === 'paint' || k === 'brake') mesh.setColorAt(0, new THREE.Color(1, 1, 1)); list.push({ part: k, mesh }); }
      list.push({ part: 'dark', mesh: wrapM(mergeGeometries(dark)!, base.trim, max, fine) }); this.meshes.push(list);
      const w = buildWheel(spec, false); this.wheelM.push([wrapM(mergeGeometries([w.tyre, w.dark])!, base.tyre, max * 4, false), wrapM(w.rim, base.rim, max * 4, false)]);
    }
    // City bus: green and white, eleven metres.
    const B = (l: number, h: number, w: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(l, h, w).translate(x, y, z).toNonIndexed(); g.deleteAttribute('uv'); return g; };
    const busParts: [string, THREE.BufferGeometry, THREE.Material][] = [
      ['paint', mergeGeometries([B(11.4, 1.15, 2.5, 0, 0.95, 0), B(11.4, 0.42, 2.5, 0, 2.92, 0), B(3.6, 0.28, 1.6, -1.6, 3.24, 0)])!, lit(new THREE.MeshStandardMaterial({ color: 0x1f8a58, roughness: 0.35 }), { reach: 11 })],
      ['glass', B(11.3, 1.22, 2.44, 0, 2.12, 0), lit(new THREE.MeshStandardMaterial({ color: 0x141d21, roughness: 0.08, metalness: 0.5, emissive: 0xffe0a8, emissiveIntensity: 0.0 }), { reach: 11 })],
      ['white', mergeGeometries([B(11.42, 0.16, 2.52, 0, 1.44, 0), ...[-4.2, -1.4, 1.4, 4.2].map((x) => B(0.14, 1.24, 2.5, x, 2.12, 0))])!, lit(new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.4 }), { reach: 11 })],
      ['head', mergeGeometries([B(0.06, 0.2, 0.4, 5.7, 0.85, 0.9), B(0.06, 0.2, 0.4, 5.7, 0.85, -0.9)])!, base.head], ['brake', mergeGeometries([B(0.06, 0.36, 0.2, -5.71, 1.1, 1.05), B(0.06, 0.36, 0.2, -5.71, 1.1, -1.05)])!, stop],
      ['dark', mergeGeometries([B(11, 0.3, 2.3, 0, 0.36, 0), B(0.05, 0.3, 1.7, 5.71, 2.9, 0)])!, base.trim]];
    this.meshes.push(busParts.map(([part, g, m]) => { const mesh = wrapM(g, m, 12, part === 'paint'); if (part === 'paint' || part === 'brake') mesh.setColorAt(0, new THREE.Color(1, 1, 1)); return { part, mesh }; }));
    const bw = buildWheel({ ...CARS[0], wheelRadius: 0.48 }, false); this.wheelM.push([wrapM(mergeGeometries([bw.tyre, bw.dark])!, base.tyre, 48, false), wrapM(bw.rim, base.rim, 48, false)]);
    // Headlight pools on the asphalt after dark.
    const pg = new THREE.PlaneGeometry(13, 5.5).rotateX(-Math.PI / 2).translate(8.6, 0.05, 0); this.pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }), max + 12); this.pool.frustumCulled = false; this.pool.count = 0; this.group.add(this.pool);
    this.mats = base;
  }
  /** With `from`, only the cars that can be made out from there are drawn. */
  update(cars: readonly TrafficCar[], from?: { at: THREE.Vector3; dir: THREE.Vector3; reach: number }) {
    const night = city.night.value, n = this.meshes.map(() => 0), m = new THREE.Matrix4(), w = new THREE.Matrix4(), col = new THREE.Color(), e = new THREE.Euler(), l = new THREE.Matrix4(); let pools = 0;
    for (const c of cars) {
      if (from) { const dx = c.x - from.at.x, dz = c.z - from.at.z, d = Math.hypot(dx, dz); if (d > from.reach || (d > 18 && dx * from.dir.x + dz * from.dir.z < 0)) continue; }
      const k = c.kind, i = n[k]++; if (k === BUS && i >= 12) continue; m.makeRotationY(-c.yaw).setPosition(c.x, 0, c.z);
      for (const { part, mesh } of this.meshes[k]) { mesh.setMatrixAt(i, m); if (part === 'paint' && k !== BUS) mesh.setColorAt(i, col.set(c.color)); if (part === 'brake') mesh.setColorAt(i, c.brake ? col.setRGB(4.5, 0.12, 0.08) : col.setRGB(0.24 + night * 0.9, 0.012, 0.012)); }
      const wb = k === BUS ? 5.8 : CARS[k].wheelbase, tr = k === BUS ? 2.2 : CARS[k].track, wr = k === BUS ? 0.48 : CARS[k].wheelRadius; let j = 0;
      for (const fx of [1, -1]) for (const s of [1, -1]) { e.set(0, (fx > 0 ? -c.steer : 0) + (s < 0 ? Math.PI : 0), -c.roll * (s > 0 ? 1 : -1) * (0.3 / wr), 'YXZ'); w.makeRotationFromEuler(e).setPosition((fx * wb) / 2, wr, (s * tr) / 2); l.multiplyMatrices(m, w); for (const o of this.wheelM[k]) o.setMatrixAt(i * 4 + j, l); j++; }
      if (night > 0.2) this.pool.setMatrixAt(pools++, m);
    }
    this.meshes.forEach((list, k) => { for (const { mesh } of list) { mesh.count = n[k]; mesh.visible = n[k] > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } for (const o of this.wheelM[k]) { o.count = n[k] * 4; o.visible = n[k] > 0; o.instanceMatrix.needsUpdate = true; } });
    this.pool.count = pools; this.pool.instanceMatrix.needsUpdate = true; (this.pool.material as THREE.MeshBasicMaterial).opacity = night * 0.5;
    this.mats.head.emissiveIntensity = night * 6; this.mats.tail.emissiveIntensity = night * 1.6;
  }
}
