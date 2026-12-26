import * as THREE from 'three';
import type { OwnedCar, Side } from '../career/career';
import type { CarSpec } from './specs';

type Marks = OwnedCar['marks'];
const SIDES: Side[] = ['front', 'rear', 'left', 'right'], NONE: Marks = { front: 0, rear: 0, left: 0, right: 0 };
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (t: number) => t * t * (3 - 2 * t);
/** Smooth, uneven values from 0 to 1. */
const uneven = (a: number, b: number) => 0.5 + 0.25 * Math.sin(a * 2.1 + 1.3 * Math.sin(b * 1.7)) + 0.25 * Math.sin(b * 2.9 + a * 1.1 + 0.7);
/** How bad a mark looks. Even a small one shows. */
const look = (mark: number) => Math.min(1, (mark * 2) ** 0.6);
/** Marks from which the first and the second lamp of an end are broken. */
const LAMP = [0.1, 0.3];
const LAMPS = { front: ['head', 'lampBowl'], rear: ['tail', 'brake'] } as const;

/** Bends the sheet metal of a car, scratches its paint and breaks its lamps where it was hit. */
export class DamageLook {
  private rest = new Map<THREE.Mesh, { at: Float32Array; normal: Float32Array }>(); private wear: THREE.BufferAttribute; private shown = ''; private bad: Marks = NONE;
  private lamps: Record<'front' | 'rear', { mesh: THREE.Mesh; whole: THREE.Material }[]> = { front: [], rear: [] };
  private broken = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.95 });
  /** Headlamps that still work. */
  headlamps = 2;
  constructor(private spec: CarSpec, body: THREE.Group, paint: THREE.MeshPhysicalMaterial) {
    const mesh = (name: string) => body.getObjectByName(name) as THREE.Mesh | undefined;
    for (const end of ['front', 'rear'] as const) for (const name of LAMPS[end]) { const m = mesh(name); if (m) { halves(m.geometry); this.lamps[end].push({ mesh: m, whole: m.material as THREE.Material }); } }
    for (const o of body.children) if (o instanceof THREE.Mesh && o.name && o.name !== 'cabin') { const g = o.geometry.attributes; this.rest.set(o, { at: g.position.array.slice(), normal: g.normal.array.slice() }); }
    const g = mesh('paint')!.geometry, { at } = this.rest.get(mesh('paint')!)!; this.wear = new THREE.BufferAttribute(new Float32Array(at.length / 3), 1); g.setAttribute('wear', this.wear); g.setAttribute('rest', new THREE.BufferAttribute(at, 3)); scratched(paint);
  }
  show(marks: Marks = NONE) {
    const key = SIDES.map((s) => marks[s].toFixed(2)).join(); if (key === this.shown) return; const first = !this.shown; this.shown = key;
    this.bad = { front: look(marks.front), rear: look(marks.rear), left: look(marks.left), right: look(marks.right) };
    if (!first || SIDES.some((s) => marks[s])) for (const [mesh, rest] of this.rest) this.bend(mesh, rest);
    // One lamp of an end goes first: in front the left one, behind the right one.
    const left = [marks.front + marks.left / 2 > LAMP[0], marks.rear + marks.left / 2 > LAMP[1]], right = [marks.front + marks.right / 2 > LAMP[1], marks.rear + marks.right / 2 > LAMP[0]];
    (['front', 'rear'] as const).forEach((end, i) => { for (const { mesh, whole } of this.lamps[end]) mesh.material = [left[i] ? this.broken : whole, right[i] ? this.broken : whole]; });
    this.headlamps = 2 - Number(left[0]) - Number(right[0]);
  }
  private bend(mesh: THREE.Mesh, { at, normal }: { at: Float32Array; normal: Float32Array }) {
    const { position, normal: turned } = mesh.geometry.attributes, P = position.array, N = turned.array, wear = mesh.name === 'paint' ? this.wear.array : null, lined = mesh.name === 'inner' || mesh.name === 'gap';
    const p = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], E = 0.02; P.set(at); N.set(normal);
    for (let i = 0; i < at.length; i += 3) {
      const x = at[i], y = at[i + 1], z = at[i + 2], w = this.touch(x, y, z); if (wear) wear[i / 3] = w; if (w < 0.004) continue;
      this.move(x, y, z, p); P[i] = p[0]; P[i + 1] = p[1]; P[i + 2] = p[2]; if (lined) continue;
      // Two points beside this one move too, and show how the surface has turned.
      const nx = normal[i], ny = normal[i + 1], nz = normal[i + 2], flat = Math.abs(ny) > 0.9;
      let ax = flat ? 0 : -nz, ay = flat ? nz : 0, az = flat ? -ny : nx; const l = E / Math.hypot(ax, ay, az); ax *= l; ay *= l; az *= l;
      this.touch(x + ax, y + ay, z + az); this.move(x + ax, y + ay, z + az, a); const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax; this.touch(x + bx, y + by, z + bz); this.move(x + bx, y + by, z + bz, b);
      const ux = a[0] - p[0], uy = a[1] - p[1], uz = a[2] - p[2], vx = b[0] - p[0], vy = b[1] - p[1], vz = b[2] - p[2], mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx, m = (mx * nx + my * ny + mz * nz < 0 ? -1 : 1) / (Math.hypot(mx, my, mz) || 1);
      N[i] = mx * m; N[i + 1] = my * m; N[i + 2] = mz * m;
    }
    position.needsUpdate = turned.needsUpdate = true; if (wear) this.wear.needsUpdate = true;
  }
  private front = 0; private rear = 0; private side = 0; private hood = 0;
  /**
   * How much the damage of each side touches this point, kept for `move`; returns the most. The flanks are dented
   * below the windows, and little at the wheels. The bonnet folds upwards in the middle.
   */
  private touch(x: number, y: number, z: number) {
    const { bad } = this, { wheelbase, frontOverhang, length, width, wheelRadius } = this.spec, half = wheelbase / 2, nose = half + frontOverhang, tail = nose - length, flank = z < 0 ? bad.left : bad.right;
    this.front = bad.front && x > half ? bad.front * ease(clamp(1 - (nose - x) / (frontOverhang * 0.95))) : 0;
    this.rear = bad.rear && x < -half ? bad.rear * ease(clamp(1 - (x - tail) / ((-half - tail) * 0.95))) : 0;
    this.side = flank && y < 1.05 ? flank * ease(clamp((Math.abs(z) / (width / 2) - 0.45) / 0.5)) * ease(clamp((1.05 - y) / 0.25)) * (0.25 + 0.75 * ease(clamp((Math.abs(Math.abs(x) - half) - wheelRadius) / 0.25))) : 0;
    const from = half - 0.16; this.hood = bad.front && x > from && y > 0.66 ? bad.front * Math.sin(Math.PI * clamp((x - from) / (nose - 0.12 - from))) ** 2 * ease(clamp((y - 0.66) / 0.1)) * Math.max(0, 1 - (z / (width * 0.46)) ** 2) : 0;
    return Math.max(this.front, this.rear, this.side, this.hood * 0.4);
  }
  private move(x: number, y: number, z: number, to: number[]) {
    const { front, rear, side, hood } = this; to[0] = x; to[1] = y; to[2] = z;
    if (front) to[0] -= front * 0.19 * (0.25 + 0.75 * uneven(z * 2.4 + 0.6, y * 2)); if (rear) to[0] += rear * 0.17 * (0.25 + 0.75 * uneven(z * 2.2 + 2, y * 2.4));
    if (front || rear) to[1] -= (front + rear) * 0.05 * uneven(z * 3.1 + 4, x); if (hood) to[1] += hood * 0.11 * (0.55 + 0.45 * uneven(z * 3, x * 3));
    if (side) to[2] -= Math.sign(z) * side * 0.13 * uneven(x * 2.3 + Math.sign(z), y * 2.6) ** 1.5;
  }
}

/** Sorts a lamp's triangles into the left and the right one, so that each can have its own material. */
function halves(g: THREE.BufferGeometry) {
  const p = g.attributes.position.array, side: number[][] = [[], []]; for (let i = 0; i < p.length; i += 9) side[p[i + 2] + p[i + 5] + p[i + 8] < 0 ? 0 : 1].push(i);
  for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) { const old = a.array.slice(); [...side[0], ...side[1]].forEach((from, i) => a.array.set(old.subarray(from, from + 9), i * 9)); }
  g.clearGroups(); g.addGroup(0, side[0].length * 3, 0); g.addGroup(side[0].length * 3, side[1].length * 3, 1);
}
/** Lets bare metal and primer show through the paint where the `wear` of the skin is high. */
function scratched(m: THREE.MeshPhysicalMaterial) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wear; attribute vec3 rest; varying float vWear; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = wear; vRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vWear; varying vec3 vRest; float bare;
      float sh(vec2 p){ p = fract(p*vec2(127.31,311.7)); p += dot(p,p+34.21); return fract(p.x*p.y); }
      float sn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1.,0.)),f.x), mix(sh(i+vec2(0.,1.)),sh(i+vec2(1.,1.)),f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float along = vRest.x + vRest.z*.8, patchy = sn(vec2(along*4.5, vRest.y*6.)), line = sn(vec2(along*5.+vRest.y*3., vRest.y*85.));
      bare = smoothstep(.0, .12, vWear*.58 - .02 - (1. - (patchy*.55+line*.45))*.62) * step(.01, vWear);
      diffuseColor.rgb = mix(diffuseColor.rgb*(1.-vWear*.3*patchy), mix(vec3(.05,.045,.04), vec3(.34,.35,.36), line), bare);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .6, bare);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat *= 1. - bare;\n #endif');
  };
  m.customProgramCacheKey = () => 'scratched';
}
