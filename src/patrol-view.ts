import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Inspector } from './patrol';
import { loadPerson } from './people/ready';
import { OFFICER, Person } from './person';
import type { TrafficCar } from './traffic';
import { lit } from './world/light';
import { box } from './world/painted';
import { glowTexture } from './world/textures';

const TEAL = 0x128a96, GOLD = 0xffb627, DARK = 0x14191c, MAX = 8;

/** What turns a white Naqsh of the traffic into a patrol: a livery of our own, and a light bar that flashes during a stop. */
export class PatrolView {
  readonly group = new THREE.Group(); private body: THREE.InstancedMesh; private lamps: THREE.InstancedMesh[]; private glow: THREE.InstancedMesh[]; private officer: Person | null = null; private hello = 0; private stuff = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), { reach: 11 });
  constructor() {
    const parts: THREE.BufferGeometry[] = [box(0.34, 0.05, 1.06, -0.42, 1.425, 0, DARK), box(0.24, 0.1, 0.16, -0.42, 1.48, 0, 0xf4f4f1)];
    // A teal band along the doors with gold checks above it.
    for (const s of [-1, 1]) { parts.push(box(1.84, 0.17, 0.03, 0, 0.665, s * 0.824, TEAL)); for (let i = 0; i < 20; i++) parts.push(box(0.092, 0.05, 0.03, -0.874 + i * 0.092, 0.775 + (i % 2) * 0.05, s * 0.821, GOLD)); }
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.InstancedMesh(g, m, MAX); o.count = 0; o.frustumCulled = false; this.group.add(o); return o; };
    this.body = mesh(mergeGeometries(parts)!, lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { reach: 11 }));
    const lamp = (z: number) => { const m = mesh(new THREE.BoxGeometry(0.26, 0.11, 0.42).translate(-0.42, 1.485, z), new THREE.MeshBasicMaterial()); m.setColorAt(0, new THREE.Color()); return m; };
    this.lamps = [lamp(-0.3), lamp(0.3)];
    const glow = (color: number, z: number) => mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(-0.42, 0.06, z), new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.glow = [glow(0x2a62ff, -2), glow(0xff2a1c, 2)];
  }
  /** The inspector who has got out of a patrol, if one has. They raise a hand to the cap when they greet. */
  walk(i: Inspector | null, coming: boolean, dt: number) {
    if (coming) loadPerson('officer').catch(() => {}); if (!i) { this.officer?.dispose(); this.officer = null; this.hello = 0; return; }
    if (!this.officer) this.group.add((this.officer = new Person(OFFICER, this.stuff)).group); if (i.doing === 'greet') this.hello += dt; this.officer.put(i, i.y, dt, i.yaw, false, i.doing === 'greet' && this.hello < 1.4 ? 1.745 : 0);
  }
  update(cars: readonly TrafficCar[], time: number) {
    const m = new THREE.Matrix4(), e = new THREE.Euler(), none = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(); let n = 0;
    for (const c of cars) {
      if (!c.patrol || n >= MAX) continue; m.makeRotationFromEuler(e.set(0, -c.yaw, Math.atan(c.tilt ?? 0), 'YXZ')).setPosition(c.x, c.y ?? 0, c.z); this.body.setMatrixAt(n, m);
      // Blue and red take turns, each with a quick double flash.
      const beat = (time * 1.6) % 1, on = (side: number) => { const q = (beat + side * 0.5) % 1; return c.chase && (q < 0.14 || (q > 0.22 && q < 0.4)); };
      this.lamps.forEach((l, i) => { l.setMatrixAt(n, m); l.setColorAt(n, i ? col.setRGB(on(1) ? 2.4 : 0.3, 0.01, 0.01) : col.setRGB(on(0) ? 0.06 : 0.01, on(0) ? 0.4 : 0.05, on(0) ? 6 : 0.34)); this.glow[i].setMatrixAt(n, on(i) ? m : none); });
      n++;
    }
    for (const o of [this.body, ...this.lamps, ...this.glow]) { o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}
