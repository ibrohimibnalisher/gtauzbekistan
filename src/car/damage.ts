import * as THREE from 'three';
import type { OwnedCar, Side } from '../career/career';
import { bruised, crackedGlass, type Bad } from './damage-shaders';
import type { CarSpec } from './specs';
import { finer } from './finer';

type Marks = OwnedCar['marks'];
type End = 'front' | 'rear';
const SIDES: Side[] = ['front', 'rear', 'left', 'right'], ENDS: End[] = ['front', 'rear'], NONE: Marks = { front: 0, rear: 0, left: 0, right: 0 };
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (t: number) => t * t * (3 - 2 * t);
/** Sharp folds, from -1 to 1: sheet metal creases, it does not ripple. */
const fold = (a: number) => Math.abs(a - Math.floor(a) - 0.5) * 4 - 1;
const folds = (a: number, b: number) => 0.6 * fold(a * 1.7 + b * 1.1) + 0.4 * fold(b * 3.1 - a * 1.3 + 0.3);
/** Rises to 1 at `top` and falls again, with an edge there. */
const tent = (t: number, top: number) => clamp(t < top ? t / top : (1 - t) / (1 - top));
/** How bad a mark looks. Even a small one shows. */
const look = (mark: number) => Math.min(1, (mark * 1.7) ** 0.7);
/** Marks from which the first and the second lamp of an end are broken. */
const LAMP = [0.1, 0.3];
const LAMPS = { front: ['head', 'lens'], rear: ['tail', 'brake'] } as const;
/** Marks from which a bumper hangs by one corner, and from which it is lost. */
export const BUMPER = { hangs: 0.28, lost: 0.55 };
interface Bumper { hinge: THREE.Group; inside: THREE.Group; edge: 1 | -1 }

/** Crumples the sheet metal of a car, scratches its paint, breaks its lamps and windows and tears off its bumpers. */
export class DamageLook {
  private rest = new Map<THREE.Mesh, { at: Float32Array; normal: Float32Array; wear: THREE.BufferAttribute }>(); private own: THREE.BufferGeometry[] = []; private shown = ''; private bad: Marks = NONE; private prepared = false;
  private lamps: Record<End, { mesh: THREE.Mesh; whole: THREE.Material }[]> = { front: [], rear: [] }; private plates: { mesh: THREE.Object3D; at: THREE.Vector3; rest: THREE.Vector3 }[] = []; private bumpers: Partial<Record<End, Bumper>> = {};
  private broken = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.95 }); private steel = new THREE.MeshStandardMaterial({ color: 0x3b3f43, roughness: 0.55, metalness: 0.7 }); private dark = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 1 });
  private seen: Bad = { value: new THREE.Vector4() };
  /** No edge near a dent is longer than this, in metres, or large flat panels could not bend. */
  edge = 0.11;
  /** Headlamps that still work. */
  headlamps = 2;
  /** Called with a bumper that has just come off; it is placed like a child of the body. */
  onLost: ((bumper: THREE.Group, end: End) => void) | null = null;
  constructor(private spec: CarSpec, private body: THREE.Group, shell: THREE.MeshStandardMaterial[], glass: THREE.MeshPhysicalMaterial) { for (const m of shell) bruised(m); crackedGlass(glass, this.seen, spec); }
  /** The work a first dent needs: smaller triangles where the car can crumple, halves of lamps, bumpers of their own. */
  prepare() {
    if (this.prepared) return; this.prepared = true; const { nose, tail } = this.ends(), half = this.spec.wheelbase / 2, edge = this.edge * Math.max(1, this.spec.length / 4.6), zone = (x: number, y: number) => x > half - 0.45 || x < -half + 0.35 || y < 1.15;
    for (const o of [...this.body.children]) if (o instanceof THREE.Mesh && o.name && !o.name.startsWith('plate')) {
      const g = finer(o.geometry, o.name === 'glass' ? 9 : edge, zone); o.geometry = g; this.own.push(g); const at = g.attributes.position.array.slice() as Float32Array, wear = new THREE.BufferAttribute(new Float32Array(at.length / 3), 1);
      g.setAttribute('wear', wear); g.setAttribute('rest', new THREE.BufferAttribute(at, 3)); this.rest.set(o, { at, normal: g.attributes.normal.array.slice() as Float32Array, wear });
    }
    for (const end of ENDS) for (const name of LAMPS[end]) { const m = this.body.getObjectByName(name) as THREE.Mesh | undefined; if (m) { halves(m.geometry); this.lamps[end].push({ mesh: m, whole: m.material as THREE.Material }); } }
    this.bumper('front', nose); this.bumper('rear', tail);
    for (const name of ['plate', 'plateRear']) { const m = this.body.getObjectByName(name) as THREE.Mesh | undefined; if (m) { m.geometry.computeBoundingBox(); this.plates.push({ mesh: m, at: m.geometry.boundingBox!.getCenter(new THREE.Vector3()), rest: m.position.clone() }); } }
  }
  private ends() { const { wheelbase, frontOverhang, length } = this.spec, nose = wheelbase / 2 + frontOverhang; return { nose, tail: nose - length }; }
  /** The lower part of an end becomes a piece that can hang and fall, with the steel that was behind it. */
  private bumper(end: End, tip: number) {
    const { wheelbase, wheelRadius, width, height } = this.spec, s = end === 'front' ? 1 : -1, high = Math.min(height * 0.375, 0.78), deep = Math.min(0.5, Math.abs(tip) - wheelbase / 2 - wheelRadius - 0.05); if (deep < 0.16) return;
    const from = Math.abs(tip) - deep, hinge = new THREE.Group(), edge = end === 'front' ? 1 : -1, corner = new THREE.Vector3(s * (from + 0.06), high - 0.08, edge * width * 0.44); hinge.position.copy(corner); hinge.name = `bumper-${end}`;
    for (const mesh of [...this.rest.keys()]) {
      if (mesh.name === 'glass' || mesh.name === 'cabin' || /^tex1\d\d$/.test(mesh.name)) continue; const g = mesh.geometry, { at } = this.rest.get(mesh)!, I = g.index!.array, stay: number[] = [], go: number[] = [];
      for (let i = 0; i < I.length; i += 3) { const x = s * (at[I[i] * 3] + at[I[i + 1] * 3] + at[I[i + 2] * 3]) / 3, y = (at[I[i] * 3 + 1] + at[I[i + 1] * 3 + 1] + at[I[i + 2] * 3 + 1]) / 3; (x > from && y < high ? go : stay).push(I[i], I[i + 1], I[i + 2]); }
      if (!go.length || LAMPS[end].some((n) => n === mesh.name)) continue;
      g.setIndex(stay); const piece = new THREE.BufferGeometry().setIndex(go); for (const [k, a] of Object.entries(g.attributes)) piece.setAttribute(k, a); this.own.push(piece);
      const m = new THREE.Mesh(piece, mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = true; m.position.copy(corner).negate(); hinge.add(m);
    }
    if (!hinge.children.length) return; const plate = this.body.getObjectByName(end === 'front' ? 'plate' : 'plateRear'); if (plate && plateHeight(plate as THREE.Mesh) < high) { plate.position.copy(corner).negate(); hinge.add(plate); }
    this.body.add(hinge);
    const inside = new THREE.Group(), box = (x: number, y: number, z: number, a: number, b: number, c: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.castShadow = true; this.own.push(o.geometry); inside.add(o); };
    box(-0.2, high * 0.66, 0, 0.1, high * 0.56, width * 0.66, this.dark); box(-0.06, high * 0.7, 0, 0.06, 0.09, width * 0.62, this.steel); box(-0.12, high * 0.44, 0, 0.05, 0.04, width * 0.56, this.steel); for (const z of [-0.24, 0.24]) box(-0.13, high * 0.7, z * width, 0.16, 0.08, 0.07, this.steel);
    if (s < 0) inside.rotation.y = Math.PI; inside.visible = false; this.body.add(inside); this.bumpers[end] = { hinge, inside, edge };
  }
  /** Whether the work of a first dent is done already. */
  get ready() { return this.prepared; }
  /** Forgets what is shown, so that the next marks count as old ones and no part falls off because of them. */
  forget() { this.shown = ''; }
  show(marks: Marks = NONE) {
    const key = SIDES.map((s) => marks[s].toFixed(2)).join(); if (key === this.shown) return; const first = !this.shown; this.shown = key; const hurt = SIDES.some((s) => marks[s] >= 0.005);
    if (hurt) this.prepare(); if (!this.prepared) return;
    this.bad = { front: look(marks.front), rear: look(marks.rear), left: look(marks.left), right: look(marks.right) }; this.seen.value.set(marks.front, marks.rear, marks.left, marks.right);
    for (const [mesh, rest] of this.rest) this.bend(mesh, rest);
    // A plate is pushed in with the metal it is screwed to,.
    this.begin(); const p = [0, 0, 0]; for (const { mesh, at, rest } of this.plates) { const w = this.touch(at.x, at.y, at.z); this.move(at.x, at.y, at.z, p); mesh.position.set(p[0] - at.x + Math.sign(at.x) * 0.03 * w, p[1] - at.y, p[2] - at.z).add(rest); }
    // One lamp of an end goes first: in front the left one, behind the right one.
    const left = [marks.front + marks.left / 2 > LAMP[0], marks.rear + marks.left / 2 > LAMP[1]], right = [marks.front + marks.right / 2 > LAMP[1], marks.rear + marks.right / 2 > LAMP[0]];
    ENDS.forEach((end, i) => { for (const { mesh, whole } of this.lamps[end]) mesh.material = [left[i] ? this.broken : whole, right[i] ? this.broken : whole]; });
    this.headlamps = 2 - Number(left[0]) - Number(right[0]);
    for (const end of ENDS) this.hang(end, marks[end], !first);
  }
  private hang(end: End, mark: number, now: boolean) {
    const b = this.bumpers[end]; if (!b) return; const { nose, tail } = this.ends(), s = end === 'front' ? 1 : -1, lost = mark > BUMPER.lost, was = b.hinge.visible, down = clamp((mark - BUMPER.hangs) / 0.05);
    // Held by one corner, the other one nearly drags on the road.
    b.hinge.rotation.set(-b.edge * down * (0.13 + 0.05 * mark), b.edge * s * down * 0.1, 0); b.hinge.visible = !lost; b.inside.visible = down > 0; b.inside.position.x = (end === 'front' ? nose : tail) - s * (this.crush(end) + 0.17);
    if (lost && was && now && this.onLost) { const piece = b.hinge.clone(true); piece.visible = true; this.onLost(piece, end); }
  }
  /** How far an end is pushed in, in metres; the wheels stop it. */
  private crush(end: End) { const { wheelbase, frontOverhang, length, wheelRadius } = this.spec, over = end === 'front' ? frontOverhang : length - wheelbase - frontOverhang; return Math.min(0.46, Math.max(0.12, over - wheelRadius - 0.1)) * this.bad[end] ** 1.25; }
  private bend(mesh: THREE.Mesh, { at, normal, wear }: { at: Float32Array; normal: Float32Array; wear: THREE.BufferAttribute }) {
    const { position, normal: turned } = mesh.geometry.attributes, P = position.array, N = turned.array, W = wear.array; const p = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], E = 0.015; P.set(at); N.set(normal); W.fill(0); this.begin();
    for (let i = 0; i < at.length; i += 3) {
      const x = at[i], y = at[i + 1], z = at[i + 2], w = this.touch(x, y, z); if (w < 0.004) continue; W[i / 3] = w;
      this.move(x, y, z, p); P[i] = p[0]; P[i + 1] = p[1]; P[i + 2] = p[2];
      // Two points beside this one move too, and show how the surface has turned.
      const nx = normal[i], ny = normal[i + 1], nz = normal[i + 2], flat = Math.abs(ny) > 0.9;
      let ax = flat ? 0 : -nz, ay = flat ? nz : 0, az = flat ? -ny : nx; const l = E / (Math.hypot(ax, ay, az) || 1); ax *= l; ay *= l; az *= l;
      this.touch(x + ax, y + ay, z + az); this.move(x + ax, y + ay, z + az, a); const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax; this.touch(x + bx, y + by, z + bz); this.move(x + bx, y + by, z + bz, b);
      const ux = a[0] - p[0], uy = a[1] - p[1], uz = a[2] - p[2], vx = b[0] - p[0], vy = b[1] - p[1], vz = b[2] - p[2], mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx, m = (mx * nx + my * ny + mz * nz < 0 ? -1 : 1) / (Math.hypot(mx, my, mz) || 1);
      N[i] = mx * m; N[i + 1] = my * m; N[i + 2] = mz * m;
    }
    position.needsUpdate = turned.needsUpdate = wear.needsUpdate = true;
  }
  private front = 0; private rear = 0; private side = 0; private hood = 0; private depth = { front: 0, rear: 0 }; private size = { half: 0, nose: 0, tail: 0, low: false };
  private begin() { const { nose, tail } = this.ends(); this.depth = { front: this.crush('front'), rear: this.crush('rear') }; this.size = { half: this.spec.wheelbase / 2, nose, tail, low: this.spec.height < 1.85 }; }
  /**
   * How much the damage of each side touches this point, kept for `move`; returns the most. The ends give way more
   * on the side that was hit, the flanks are dented below the windows and hardly at the wheels, and the bonnet folds
   * upwards along a line across it.
   */
  private touch(x: number, y: number, z: number) {
    const { bad } = this, { width, wheelRadius } = this.spec, { half, nose, tail, low } = this.size, flank = z < 0 ? bad.left : bad.right;
    this.front = bad.front && x > half ? ease(clamp((x - half) / (nose - half))) * (1 - 0.45 * clamp((z / width + 0.5) * 1.2 - 0.2)) : 0;
    this.rear = bad.rear && x < -half ? ease(clamp((-half - x) / (-half - tail))) * (0.55 + 0.45 * clamp((z / width + 0.5) * 1.3)) : 0;
    const wheel = 0.12 + 0.88 * ease(clamp((Math.abs(Math.abs(x) - half) - wheelRadius) / 0.3)), middle = 1 - 0.55 * clamp(Math.abs(x + 0.15) / half) ** 2;
    this.side = flank && y < 1.08 ? flank * ease(clamp((Math.abs(z) / (width / 2) - 0.42) / 0.45)) * ease(clamp((1.08 - y) / 0.2)) * ease(clamp((y - 0.12) / 0.2)) * wheel * middle : 0;
    const from = half - 0.32, end = nose - 0.08; this.hood = low && bad.front && x > from && y > 0.62 ? bad.front * tent(clamp((x - from) / (end - from)), 0.55) * ease(clamp((y - 0.62) / 0.12)) * Math.max(0, 1 - Math.abs(z / (width * 0.47)) ** 3) : 0;
    return Math.max(this.front * bad.front, this.rear * bad.rear, this.side, this.hood * 0.35);
  }
  private move(x: number, y: number, z: number, to: number[]) {
    const { front, rear, side, hood, bad, depth } = this; to[0] = x; to[1] = y; to[2] = z;
    if (front) { const f = front * bad.front; to[0] -= front * depth.front + f * 0.055 * (1 + folds(z * 1.6, y * 2)); to[1] += f * 0.035 * fold(x * 5 + z) - f * 0.03; to[2] *= 1 - f * 0.045 * (1 + fold(x * 4 + y * 2)); }
    if (rear) { const f = rear * bad.rear; to[0] += rear * depth.rear + f * 0.05 * (1 + folds(z * 1.5 + 2, y * 2.2)); to[1] += f * 0.04 * fold(x * 4.5 - z) + f * 0.02; to[2] *= 1 - f * 0.04 * (1 + fold(x * 3.6 + y * 2)); }
    if (hood) to[1] += hood * (0.2 + 0.035 * fold(z * 1.8 + x * 1.2));
    if (side) to[2] -= Math.sign(z) * side * (0.2 * (0.55 + 0.45 * tent(clamp(y / 1.05), 0.55)) + 0.06 * side * folds(x * 0.8 + 0.5 * Math.sin(x * 2.3) + Math.sign(z), y * 1.7 + 0.3 * Math.sin(x * 1.7)));
  }
  dispose() { for (const g of this.own) g.dispose(); for (const m of [this.broken, this.steel, this.dark]) m.dispose(); }
}

const plateHeight = (m: THREE.Mesh) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox!.max.y; };
/** Sorts a lamp's triangles into the left and the right one, so that each can have its own material. */
function halves(g: THREE.BufferGeometry) {
  const p = g.attributes.position.array, index = g.index!, I = index.array, side: number[][] = [[], []]; for (let i = 0; i < I.length; i += 3) side[p[I[i] * 3 + 2] + p[I[i + 1] * 3 + 2] + p[I[i + 2] * 3 + 2] < 0 ? 0 : 1].push(I[i], I[i + 1], I[i + 2]);
  I.set([...side[0], ...side[1]]); index.needsUpdate = true;
  g.clearGroups(); g.addGroup(0, side[0].length, 0); g.addGroup(side[0].length, side[1].length, 1);
}
