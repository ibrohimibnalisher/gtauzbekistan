import * as THREE from 'three';
import { lit } from './world/light';

const BITS = 260, SPARKS = 90, GRAVITY = 9.8, FAR = 160;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; b: number; va: number; vb: number; size: number; long: number; floor: number; lies: boolean; used: boolean }
interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; left: number }
const GLASS = [0xbfd6d4, 0x9fbdbb, 0xdbe8e6], PLASTIC = [0x16181a, 0x25282b, 0xb3221a, 0xd98a1c];

/** What flies off cars when they hit something: splinters of glass and bits of lamps and bumpers, which stay on the road, and sparks. */
export class CrashView {
  readonly group = new THREE.Group(); private bits: Bit[] = Array.from({ length: BITS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0, size: 0, long: 1, floor: 0, lies: true, used: false })); private sparks: Spark[] = Array.from({ length: SPARKS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, left: 0 }));
  private mesh: THREE.InstancedMesh; private lines: THREE.LineSegments; private at = new THREE.BufferAttribute(new Float32Array(SPARKS * 6), 3); private glow = new THREE.BufferAttribute(new Float32Array(SPARKS * 6), 3); private nextBit = 0; private nextSpark = 0;
  constructor() {
    // A flat, uneven splinter.
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.35, 0.55, 0, -0.2, 0.1, 0.12, 0.05, -0.2, 0, 0.5]), 3)); g.setIndex([0, 2, 1, 1, 2, 3, 3, 2, 0, 0, 1, 3]);
    this.mesh = new THREE.InstancedMesh(g.toNonIndexed(), lit(new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.1, side: THREE.DoubleSide, flatShading: true }), { reach: 11 }), BITS); this.mesh.geometry.computeVertexNormals(); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.setColorAt(0, new THREE.Color());
    const s = new THREE.BufferGeometry(); s.setAttribute('position', this.at); s.setAttribute('color', this.glow); this.lines = new THREE.LineSegments(s, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.lines.frustumCulled = false; this.lines.visible = false; this.group.add(this.mesh, this.lines);
  }
  /** Something was hit here at `speed` m/s; what comes off flies on with `vx`, `vz`. */
  burst(x: number, z: number, speed: number, vx: number, vz: number, floor: number) {
    if (speed < 2.2) return; const some = (n: number) => (Math.random() - 0.5) * n, col = new THREE.Color();
    for (let i = Math.min(60, Math.round((speed - 1.5) * 5)); i > 0; i--) {
      const k = this.nextBit, b = this.bits[k], glass = Math.random() < (speed > 5 ? 0.6 : 0.25), set = glass ? GLASS : PLASTIC, wild = 1.2 + speed * 0.32; this.nextBit = (k + 1) % BITS;
      Object.assign(b, { x: x + some(0.7), y: floor + 0.35 + Math.random() * 0.5, z: z + some(0.7), vx: vx * (0.3 + Math.random() * 0.6) + some(wild * 2), vy: 0.6 + Math.random() * (1 + speed * 0.16), vz: vz * (0.3 + Math.random() * 0.6) + some(wild * 2), a: Math.random() * 6, b: Math.random() * 6, va: some(24), vb: some(24), size: glass ? 0.015 + Math.random() * 0.03 : 0.03 + Math.random() ** 3 * 0.12, long: 1 + Math.random() * 1.6, floor, lies: false, used: true }); this.mesh.setColorAt(k, col.set(set[(Math.random() * (glass || Math.random() < 0.3 ? set.length : 2)) | 0]));
    }
    this.mesh.instanceColor!.needsUpdate = true;
    if (speed > 4) this.spark(x, floor + 0.4, z, Math.min(34, Math.round(speed * 2)), vx, vz, 2 + speed * 0.35);
  }
  /** Metal drags along stone. */
  spark(x: number, y: number, z: number, n: number, vx: number, vz: number, wild: number) { for (; n > 0; n--) { const s = this.sparks[(this.nextSpark = (this.nextSpark + 1) % SPARKS)], a = Math.random() * 6.283, r = Math.random() * wild; Object.assign(s, { x, y, z, vx: vx * 0.6 + Math.cos(a) * r, vy: 0.5 + Math.random() * wild * 0.6, vz: vz * 0.6 + Math.sin(a) * r, left: 0.15 + Math.random() * 0.4 }); } }
  clear() { for (const b of this.bits) b.used = false; for (const s of this.sparks) s.left = 0; }
  update(dt: number, x: number, z: number) {
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), size = new THREE.Vector3(); let some = 0, moved = false;
    this.bits.forEach((b, k) => {
      if (b.used && Math.hypot(b.x - x, b.z - z) > FAR) { b.used = false; moved = true; } if (b.used) some = k + 1; if (b.used && b.lies) return;
      if (b.used) { b.vy -= GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.va * dt; b.b += b.vb * dt; if (b.y < b.floor + 0.012) { b.y = b.floor + 0.012; const v = Math.hypot(b.vx, b.vz), slow = Math.max(0, 1 - (0.35 + dt * 7) / Math.max(0.01, v)); b.vx *= slow; b.vz *= slow; b.vy = b.vy < -1.2 ? -b.vy * 0.28 : 0; b.va *= 0.6; b.vb *= 0.6; if (!slow && !b.vy) { b.lies = true; b.b = 0; } } moved = true; }
      this.mesh.setMatrixAt(k, b.used ? m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.b, b.a, 0, 'YXZ')), size.set(b.size * b.long, b.size, b.size)) : m.makeScale(0, 0, 0));
    });
    this.mesh.count = some; this.mesh.visible = some > 0; if (moved) this.mesh.instanceMatrix.needsUpdate = true;
    let hot = false; this.sparks.forEach((s, k) => {
      if (s.left > 0) { s.left -= dt; s.vy -= GRAVITY * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; hot = true; } const on = Math.max(0, Math.min(1, s.left * 5)), tail = 0.022;
      this.at.setXYZ(2 * k, s.x, s.y, s.z); this.at.setXYZ(2 * k + 1, s.x - s.vx * tail, s.y - s.vy * tail, s.z - s.vz * tail); this.glow.setXYZ(2 * k, 6 * on, 3.4 * on, 1.1 * on); this.glow.setXYZ(2 * k + 1, 1.6 * on, 0.4 * on, 0);
    }); this.lines.visible = hot; if (hot) this.at.needsUpdate = this.glow.needsUpdate = true;
  }
}
