import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TrafficCar } from './traffic';
import { lit } from './world/light';
import { glowTexture } from './world/textures';

const TEAL = 0x128a96, GOLD = 0xffb627, DARK = 0x14191c, MAX = 8;
const box = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => {
  const g = new THREE.BoxGeometry(l, h, w).translate(x, y, z).toNonIndexed(), c = new THREE.Color(hex); g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return g;
};

/** What turns a white Naqsh of the traffic into a patrol: a livery of our own, and a light bar that flashes during a stop. */
export class PatrolView {
  readonly group = new THREE.Group(); private body: THREE.InstancedMesh; private lamps: THREE.InstancedMesh[]; private glow: THREE.InstancedMesh[];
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
  update(cars: readonly TrafficCar[], time: number) {
    const m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(); let n = 0;
    for (const c of cars) {
      if (!c.patrol || n >= MAX) continue; m.makeRotationY(-c.yaw).setPosition(c.x, 0, c.z); this.body.setMatrixAt(n, m);
      // Blue and red take turns, each with a quick double flash.
      const beat = (time * 1.6) % 1, on = (side: number) => { const q = (beat + side * 0.5) % 1; return c.chase && (q < 0.14 || (q > 0.22 && q < 0.4)); };
      this.lamps.forEach((l, i) => { l.setMatrixAt(n, m); l.setColorAt(n, i ? col.setRGB(on(1) ? 2.4 : 0.3, 0.01, 0.01) : col.setRGB(on(0) ? 0.06 : 0.01, on(0) ? 0.4 : 0.05, on(0) ? 6 : 0.34)); this.glow[i].setMatrixAt(n, on(i) ? m : none); });
      n++;
    }
    for (const o of [this.body, ...this.lamps, ...this.glow]) { o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}
