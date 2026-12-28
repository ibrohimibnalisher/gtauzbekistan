import type * as THREE from 'three';

/** Shadows fall no farther than this from the camera, in metres; see `span` in sky.ts. */
const SHADOWS = 140;
/** Many copies of one thing spread over the whole city. Only those near the camera are handed to the graphics chip. */
export class Standing {
  private readonly all: Float32Array; /** So many of the copies, the nearest, throw a shadow. */ private close = 0; private readonly shadow: boolean;
  /** `mesh` has to hold the places of all copies already. */
  constructor(private readonly mesh: THREE.InstancedMesh) { this.all = Float32Array.from(mesh.instanceMatrix.array); this.shadow = mesh.castShadow; mesh.visible = false; let count = 0; mesh.onBeforeShadow = () => { count = mesh.count; mesh.count = this.close; }; mesh.onAfterShadow = () => { mesh.count = count; }; }
  /** `x` and `z` count from where the mesh does. */
  near(x: number, z: number, reach: number) {
    const { mesh, all } = this, to = mesh.instanceMatrix.array, limit = Math.min(reach, SHADOWS); let n = 0;
    const take = (from: number, until: number) => { for (let i = 0; i < all.length; i += 16) { const d = Math.hypot(all[i + 12] - x, all[i + 14] - z); if (d >= from && d < until) to.set(all.subarray(i, i + 16), 16 * n++); } };
    take(0, limit); this.close = n; take(limit, reach);
    // Nothing is asked of the graphics chip for what is behind the camera, or for shadows that nobody here throws.
    mesh.count = n; mesh.visible = n > 0; mesh.castShadow = this.shadow && this.close > 0; mesh.instanceMatrix.needsUpdate = true; if (n) mesh.computeBoundingSphere();
  }
}
