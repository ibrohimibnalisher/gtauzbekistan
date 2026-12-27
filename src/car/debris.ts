import * as THREE from 'three';

const MOST = 6, FAR = 220, GRAVITY = 9.8;
interface Bit { group: THREE.Group; vx: number; vy: number; vz: number; turn: number; lie: number; floor: number; low: number; still: boolean }

/** Parts that came off a car: they fall, slide on and stay on the road until the player is far away. */
export class Debris {
  readonly group = new THREE.Group(); private bits: Bit[] = [];
  /** Lets go of a part that hung in `from`, which moved with the speed `vx`, `vz` over a road at the height `floor`. */
  add(part: THREE.Group, from: THREE.Object3D, vx: number, vz: number, floor: number) {
    from.updateWorldMatrix(true, false); part.updateMatrix(); const placed = from.matrixWorld.clone().multiply(part.matrix), box = new THREE.Box3(), inner = new THREE.Group();
    for (const o of [...part.children]) if (o instanceof THREE.Mesh) { o.updateMatrix(); const g = onlyUsed(o.geometry).applyMatrix4(o.matrix); g.computeBoundingBox(); box.union(g.boundingBox!); const m = new THREE.Mesh(g, o.material); m.castShadow = m.receiveShadow = true; inner.add(m); }
    const middle = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()); inner.position.copy(middle).negate(); const group = new THREE.Group(); group.add(inner); placed.decompose(group.position, group.quaternion, group.scale); group.position.copy(middle.applyMatrix4(placed)); group.rotation.reorder('YXZ');
    // It ends up on its back: what was its depth is now its height.
    this.group.add(group); this.bits.push({ group, vx: vx * 0.7, vy: 0.6, vz: vz * 0.7, turn: (Math.random() - 0.5) * 3, lie: group.rotation.z + Math.sign(middle.x || 1) * 1.35, floor, low: Math.min(size.x, size.y) / 2, still: false });
    if (this.bits.length > MOST) this.drop(this.bits[0]);
  }
  update(dt: number, x: number, z: number) {
    for (const b of [...this.bits]) {
      const { position: p, rotation: r } = b.group; if (Math.hypot(p.x - x, p.z - z) > FAR) { this.drop(b); continue; } if (b.still) continue;
      b.vy -= GRAVITY * dt; p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt; r.y += b.turn * dt; r.z += (b.lie - r.z) * Math.min(1, dt * 5); r.x -= r.x * Math.min(1, dt * 5);
      if (p.y < b.floor + b.low) { p.y = b.floor + b.low; b.vy = b.vy < -1.5 ? -b.vy * 0.25 : 0; const slow = Math.max(0, 1 - (dt * 6) / Math.max(0.01, Math.hypot(b.vx, b.vz))); b.vx *= slow; b.vz *= slow; b.turn *= Math.max(0, 1 - dt * 3); b.still = !slow && !b.vy && Math.abs(b.lie - r.z) < 0.02; }
    }
  }
  clear() { for (const b of [...this.bits]) this.drop(b); }
  private drop(b: Bit) { this.bits.splice(this.bits.indexOf(b), 1); this.group.remove(b.group); b.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
}

/** A copy that holds only the vertices its triangles use, as a part shares those of the whole car. */
function onlyUsed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const I = g.index!.array, place = new Map<number, number>(), index = Array.from(I, (i) => { let k = place.get(i); if (k === undefined) place.set(i, (k = place.size)); return k; }), out = new THREE.BufferGeometry().setIndex(index);
  for (const [name, a] of Object.entries(g.attributes)) { const n = a.itemSize, to = new Float32Array(place.size * n); for (const [from, k] of place) for (let j = 0; j < n; j++) to[k * n + j] = a.array[from * n + j]; out.setAttribute(name, new THREE.BufferAttribute(to, n)); } return out;
}
