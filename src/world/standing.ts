import type * as THREE from 'three';

/** Many copies of one thing spread over the whole city. Only those near the camera are handed to the graphics chip. */
export class Standing {
  private readonly all: Float32Array;
  /** `mesh` has to hold the places of all copies already. */
  constructor(private readonly mesh: THREE.InstancedMesh) { this.all = Float32Array.from(mesh.instanceMatrix.array); mesh.frustumCulled = false; mesh.visible = false; }
  /** `x` and `z` count from where the mesh does. */
  near(x: number, z: number, reach: number) {
    const { mesh, all } = this, to = mesh.instanceMatrix.array; let n = 0;
    for (let i = 0; i < all.length; i += 16) if (Math.hypot(all[i + 12] - x, all[i + 14] - z) < reach) to.set(all.subarray(i, i + 16), 16 * n++);
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
  }
}
