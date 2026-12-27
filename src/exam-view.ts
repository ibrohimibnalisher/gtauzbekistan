import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONES, DUMMIES, FAST, FENCE, FINISH, HILL, heightAt, LANES, LIGHTS, planOf, POSTS, RAILS, START_LINE, STOP_SIGN, within, ZEBRA, PLANS, type Rect } from './exam/course';
import { barrierDown, lightNow, TRAIN, walkerAt } from './exam/exercises';
import type { Test, YardView } from './exam/yard';
import { sign } from './i18n';
import { LOOKS, Person } from './person';
import { signSvg, type SignFace } from './ui/road-signs';
import { lin, materials, Soup } from './world/city';
import { Surf, type Square } from './world/data';
import { city, lit, type Pool } from './world/light';
import { box, paint } from './world/painted';
import { canvas, tex } from './world/textures';

const Std = THREE.MeshStandardMaterial, WHITE = lin(0xf2f1ea), UP = [0, 1, 0];
const STEEL = 0x6d777c, CREAM = 0xe9e0cc, TEAL = 0x128a96, ORANGE = 0xf26a1b, DARK = 0x15181a;
/** Where lamps stand, and trees beside the lanes: x, z, and the kind of tree. */
const LAMPS: readonly [number, number][] = [[3, 80], [3, 48], [16, 36], [33, 32], [60, 24], [62, 60], [34, 84], [70, 92], [92, 82], [118, 82], [142, 84], [142, 52], [158, 30], [142, 16], [118, 17], [95, 30], [95, 50]];
const TREES = Array.from({ length: 46 }, (_, i): [number, number, number] => { const spots: [number, number][] = [[-3, 6], [-3, 30], [-3, 56], [-3, 84], [16, 50], [18, 62], [19, 78], [17, 92], [30, 36], [34, 46], [31, 56], [66, 30], [66, 40], [66, 52], [80, 20], [84, 34], [80, 46], [86, 58], [98, 62], [112, 28], [116, 40], [122, 52], [112, 60], [130, 24], [132, 38], [134, 62], [160, 12], [161, 34], [160, 58], [161, 76], [160, 96], [140, 100], [124, 94], [108, 101], [92, 95], [84, 104], [36, 104], [24, 104], [28, 88], [84, 66], [118, 66], [138, -5], [118, -5], [70, -5], [30, -4], [16, 4]]; const [x, z] = spots[i]; return [x, z, i % 2]; });

/** Light on the ground under the lamps, for the map of lights of the city. */
export const yardLights = (origin: { x: number; z: number }): Pool[] => LAMPS.map(([x, z]) => ({ x: origin.x + x, z: origin.z + z, r: 22, power: 1 }));
/** Trees of the yard in the shape in which the city's come. */
const grove = (origin: { x: number; z: number }) => ({ x: origin.x + FENCE[0], z: origin.z + FENCE[1], size: FENCE[2] - FENCE[0], raw: { trees: TREES.flatMap(([x, z, k]) => [(x + origin.x) * 10, (z + origin.z) * 10, k]) }, at: () => Surf.Park }) as unknown as Square;

/** The avtodrom: lanes, lines, the hill, cones, lights, the crossing with its train, and arrows for whoever practises. */
export class ExamView {
  readonly group = new THREE.Group(); private built = false; private posts: THREE.Mesh[] = []; private bulbs = new Map<string, THREE.MeshBasicMaterial[]>(); private arm = new THREE.Group(); private flashers: THREE.MeshBasicMaterial[] = []; private train = new THREE.Group(); private person!: Person; private heads!: THREE.MeshStandardMaterial; private hints: THREE.Mesh | null = null; private hinted = ''; private wood: Square; private stopBoard!: THREE.MeshStandardMaterial;
  constructor(origin: { x: number; z: number }, private readonly trees: { add(q: Square): void; remove(q: Square): void }) { this.group.position.set(origin.x, 0, origin.z); this.group.visible = false; this.wood = grove(origin); }
  /** Puts the yard up when it is first needed, and takes its trees away with it. */
  show(on: boolean) { if (on === this.group.visible) return; if (on && !this.built) this.build(); this.group.visible = on; if (on) this.trees.add(this.wood); else this.trees.remove(this.wood); }

  private build() {
    this.built = true; const M = materials(), add = (s: Soup, m: THREE.Material, shadow = false) => { const o = new THREE.Mesh(s.geo(), m); o.receiveShadow = true; o.castShadow = shadow; this.group.add(o); return o; };
    const flat = (s: Soup, [x0, z0, x1, z1]: Rect, y: number, col?: number[]) => s.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], UP, col);
    const grass = new Soup(); flat(grass, [FENCE[0] - 60, FENCE[1] - 60, FENCE[2] + 60, FENCE[3] + 60], -0.03); add(grass, M.park);
    const road = new Soup(); for (const r of [...LANES, ...DUMMIES]) flat(road, r, 0);
    // The hill, and its sides.
    const kerb = new Soup(), { x0, x1 } = HILL, side = lin(0xa9a294); for (let z = HILL.end; z < HILL.foot; z += 0.5) {
      const a = heightAt(10, z), b = heightAt(10, z + 0.5), n = [0, 1, 0]; road.quad([x0, a + 0.004, z], [x0, b + 0.004, z + 0.5], [x1, b + 0.004, z + 0.5], [x1, a + 0.004, z], n);
      for (const [x, k] of [[x0, -1], [x1, 1]]) kerb.quad([x, -0.03, z], [x, a, z], [x, b, z + 0.5], [x, -0.03, z + 0.5], [k, 0, 0], side);
    }
    add(road, M.road); const kerbs = add(kerb, M.kerb, true); kerbs.name = 'hill';
    this.lines(M.marks); this.furniture(); this.signals(); this.railway(M.marks); this.building();
    this.person = new Person(LOOKS[3], lit(new Std({ vertexColors: true, roughness: 0.75 }), { reach: 10 })); this.person.group.visible = false; this.group.add(this.person.group);
  }
  /** White edges wherever the lanes end, stop lines, the zebra and the bays. */
  private lines(mat: THREE.Material) {
    const s = new Soup(), y = 0.012, line = (ax: number, az: number, bx: number, bz: number, w: number, col = WHITE) => {
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l)), dx = (bx - ax) / l, dz = (bz - az) / l, ox = (-dz * w) / 2, oz = (dx * w) / 2;
      for (let i = 0; i < n; i++) { const a = (l * i) / n, b = (l * (i + 1)) / n, P = (u: number, k: number) => { const x = ax + dx * u + ox * k, z = az + dz * u + oz * k; return [x, heightAt(ax + dx * u, az + dz * u) + y, z]; }; s.quad(P(a, -1), P(b, -1), P(b, 1), P(a, 1), UP, col); }
    };
    for (const r of LANES) {
      const cut = (lo: number, hi: number, k: 0 | 1) => [...new Set([lo, hi, ...LANES.flatMap((q) => [q[k], q[k + 2]]).filter((v) => v > lo && v < hi)])].sort((a, b) => a - b);
      for (const [x, k] of [[r[0], -1], [r[2], 1]]) { const c = cut(r[1], r[3], 1); for (let i = 1; i < c.length; i++) if (!LANES.some((q) => within(q, x + k * 0.03, (c[i - 1] + c[i]) / 2, 0.001))) line(x, c[i - 1], x, c[i], 0.14); }
      for (const [z, k] of [[r[1], -1], [r[3], 1]]) { const c = cut(r[0], r[2], 0); for (let i = 1; i < c.length; i++) if (!LANES.some((q) => within(q, (c[i - 1] + c[i]) / 2, z + k * 0.03, 0.001))) line(c[i - 1], z, c[i], z, 0.14); }
    }
    line(7.7, START_LINE, 12.3, START_LINE, 0.3); line(7.7, ZEBRA.line - 0.15, 12.3, ZEBRA.line - 0.15, 0.35); line(7.7, HILL.line - 0.15, 12.3, HILL.line - 0.15, 0.35); line(LIGHTS.lights.line + 0.2, 11.7, LIGHTS.lights.line + 0.2, 16.3, 0.35); line(43.7, STOP_SIGN.line + 0.2, 50, STOP_SIGN.line + 0.2, 0.35); line(RAILS.line + 0.2, 73.2, RAILS.line + 0.2, 77.3, 0.35); line(LIGHTS.leftTurn.line - 0.2, 7.7, LIGHTS.leftTurn.line - 0.2, 11.8, 0.35);
    for (let x = 7.9; x < 12.3; x += 0.95) line(x + 0.25, ZEBRA.z0, x + 0.25, ZEBRA.z1, 0.5);
    line(99.7, FINISH.from, 103.8, FINISH.from, 0.2); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) line(99.6 + i * 0.54, FINISH.to + j * 0.5 + 0.25, 100.14 + i * 0.54, FINISH.to + j * 0.5 + 0.25, 0.5); for (const x of [FAST.from, FAST.to]) line(x, 73.2, x, 77.3, 0.2);
    const m = new THREE.Mesh(s.geo(), mat); m.receiveShadow = true; this.group.add(m);
  }
  /** Fence, lamps, signs, cones and poles. */
  private furniture() {
    const paintwork = lit(new Std({ vertexColors: true, roughness: 0.7 }), { reach: 12 }), parts: THREE.BufferGeometry[] = [], [fx0, fz0, fx1, fz1] = FENCE;
    for (let x = fx0; x < fx1 - 1; x += 6) for (const z of [fz0, fz1]) parts.push(box(5.94, 1.1, 0.18, x + 3, 0.55, z, (x / 6) % 2 ? CREAM : TEAL), box(0.3, 1.3, 0.3, x, 0.65, z, STEEL)); for (let z = fz0; z < fz1 - 1; z += 6) for (const x of [fx0, fx1]) parts.push(box(0.18, 1.1, 5.94, x, 0.55, z + 3, (z / 6) % 2 ? CREAM : TEAL), box(0.3, 1.3, 0.3, x, 0.65, z, STEEL));
    this.heads = new Std({ color: 0xd9d6cc, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.4 }); const heads: THREE.BufferGeometry[] = [];
    for (const [x, z] of LAMPS) { parts.push(paint(new THREE.CylinderGeometry(0.07, 0.13, 8, 8).translate(x, 4, z), STEEL)); heads.push(new THREE.BoxGeometry(1.2, 0.12, 0.4).translate(x, 8.05, z)); }
    // A sign stands at the right-hand side of the lane and looks at the driver.
    const boards: [SignFace, number, number, number, number?][] = [['limit20', 14, 90, -90], ['crossing', 13.4, 77.4, -90], ['hill', 15.4, 65, -90], ['stop', STOP_SIGN.x, STOP_SIGN.z, 90], ['parking', 49.2, 95.4, 90], ['gate', 63.5, 78.6, 0], ['limit40', FAST.from, 78.6, 0], ['limitEnd', 137, 78.6, 0], ['parking', 155.6, 39, -90]];
    const load = new THREE.TextureLoader(), post = (x: number, z: number, h: number) => parts.push(paint(new THREE.CylinderGeometry(0.04, 0.04, h, 8).translate(x, h / 2, z), STEEL)), stand = (map: THREE.Texture, x: number, y: number, z: number, look: number, size: number) => {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new Std({ map, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 })), a = (look * Math.PI) / 180; face.position.set(x - Math.cos(a) * 0.06, y, z - Math.sin(a) * 0.06); face.rotation.y = -a - Math.PI / 2; face.castShadow = true; this.group.add(face); };
    for (const [id, x, z, look] of boards) { post(x, z, 2.5); const map = load.load(`data:image/svg+xml,${encodeURIComponent(signSvg(id, 256))}`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; stand(map, x, 2.2, z, look, 0.8); }
    // The number of each exercise, at its start.
    PLANS.forEach((p, i) => { const { x, z, yaw } = p.start, off = ({ lights: 4.4, slalom: 5.4, garage: 11, parallel: 3.6 } as Record<string, number>)[p.id] ?? 3.6, px = x - Math.sin(yaw) * off + Math.cos(yaw) * 2, pz = z + Math.cos(yaw) * off + Math.sin(yaw) * 2, map = tex(canvas(64, 64, (g) => { g.fillStyle = '#0c2226'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ffb627'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#ffb627'; g.font = '36px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 32, 35); }), true, false); post(px, pz, 1.1); stand(map, px, 1.1, pz, (yaw * 180) / Math.PI, 0.62); });
    const all = new THREE.Mesh(mergeGeometries(parts)!, paintwork); all.castShadow = all.receiveShadow = true; this.group.add(all, new THREE.Mesh(mergeGeometries(heads)!, this.heads));
    const cone = mergeGeometries([box(0.4, 0.04, 0.4, 0, 0.02, 0, DARK), paint(new THREE.CylinderGeometry(0.035, 0.15, 0.62, 14).translate(0, 0.35, 0), ORANGE), paint(new THREE.CylinderGeometry(0.081, 0.112, 0.16, 14).translate(0, 0.38, 0), 0xf6f4ee)])!, pole = mergeGeometries([paint(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 12).translate(0, 0.03, 0), DARK), ...[0, 1, 2, 3, 4].map((i) => paint(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8).translate(0, 0.2 + i * 0.3, 0), i % 2 ? 0xf6f4ee : 0xd3222b))])!;
    this.posts = POSTS.map((p, i) => { const m = new THREE.Mesh(i < CONES.length ? cone : pole, paintwork); m.position.set(p.x, 0, p.z); m.castShadow = true; this.group.add(m); return m; });
  }
  private signals() {
    const metal = lit(new Std({ color: STEEL, roughness: 0.6 })), dark = new Std({ color: DARK, roughness: 0.6 });
    for (const [id, { x, z, yaw }] of Object.entries(LIGHTS)) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -yaw; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8).translate(0, 1.8, 0), metal), head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.38).translate(0, 3, 0), dark); post.castShadow = head.castShadow = true; g.add(post, head);
      this.bulbs.set(id, [0, 1, 2].map((i) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false }), b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8).scale(0.4, 1, 1), m); b.position.set(-0.13, 3.32 - i * 0.32, 0); g.add(b); return m; })); this.group.add(g);
    }
  }
  private railway(marks: THREE.Material) {
    const mid = (RAILS.x0 + RAILS.x1) / 2, parts: THREE.BufferGeometry[] = [], [, z0, , z1] = FENCE, ties = new Soup(), wood = lin(0x5a4a3a); for (const x of [mid - 0.72, mid + 0.72]) parts.push(box(0.09, 0.07, z1 - z0 + 160, x, 0.02, (z0 + z1) / 2, 0x7d8285));
    for (let z = z0 - 80; z < z1 + 80; z += 0.8) if (z < 72 || z > 78.5) ties.quad([mid - 1.3, 0.005, z], [mid - 1.3, 0.005, z + 0.28], [mid + 1.3, 0.005, z + 0.28], [mid + 1.3, 0.005, z], UP, wood); this.group.add(new THREE.Mesh(ties.geo(), marks));
    const paintwork = lit(new Std({ vertexColors: true, roughness: 0.6 }), { reach: 12 }), rails = new THREE.Mesh(mergeGeometries(parts)!, paintwork); this.group.add(rails);
    // The barrier turns about its post at the right-hand kerb.
    const x = RAILS.line + 1.2, z = 78.3, post = new THREE.Mesh(mergeGeometries([box(0.3, 1.1, 0.3, x, 0.55, z, 0xf6f4ee), paint(new THREE.CylinderGeometry(0.06, 0.06, 3, 8).translate(x, 1.5, z + 0.5), STEEL), box(0.12, 0.4, 1, x - 0.02, 2.7, z + 0.5, DARK)])!, paintwork); post.castShadow = true; this.arm.position.set(x, 1.05, z);
    const arm = new THREE.Mesh(mergeGeometries(Array.from({ length: 6 }, (_, i) => box(0.09, 0.13, 0.9, 0, 0, -0.45 - i * 0.9, i % 2 ? 0xf6f4ee : 0xd3222b)))!, paintwork); arm.castShadow = true; this.arm.add(arm);
    for (const s of [0.25, 0.75]) { const m = new THREE.MeshBasicMaterial({ toneMapped: false }), b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8).scale(0.4, 1, 1), m); b.position.set(x - 0.11, 2.7, z + s); this.flashers.push(m); this.group.add(b); }
    // An engine and two carriages.
    const cars: THREE.BufferGeometry[] = []; [0, 1, 2].forEach((i) => { const c = i * 17; cars.push(box(2.9, 2.9, 16, 0, 2.35, c, i ? 0x2f7d8c : 0xc8452f), box(2.94, 0.3, 16.04, 0, 1.75, c, 0xf3ecdc), box(2.6, 0.5, 15.4, 0, 0.65, c, DARK), box(2.7, 0.25, 15.6, 0, 3.9, c, 0x59646a)); for (let k = -6; k <= 6; k += 2) cars.push(box(2.96, 0.8, 1.2, 0, 2.9, c + k, 0x1d2c33)); });
    const train = new THREE.Mesh(mergeGeometries(cars)!, paintwork); train.castShadow = true; this.train.add(train); this.train.visible = false; this.train.position.x = mid; this.group.add(post, this.arm, this.train);
  }
  /** The house of the exam centre behind the start. */
  private building() {
    const paintwork = lit(new Std({ vertexColors: true, roughness: 0.8 }), { reach: 12 }), x = 24, z = 98, parts = [box(15, 6.4, 8, x, 3.2, z, CREAM), box(15.6, 0.4, 8.6, x, 6.6, z, TEAL), box(6, 0.25, 3, x, 3, z - 5.2, TEAL), box(0.2, 3, 0.2, x - 2.7, 1.5, z - 6.4, STEEL), box(0.2, 3, 0.2, x + 2.7, 1.5, z - 6.4, STEEL), box(2.4, 2.4, 0.1, x, 1.2, z - 4.05, 0x27434a)];
    for (const y of [1.7, 4.7]) for (const k of [-6, -3.6, 3.6, 6]) parts.push(box(1.7, 1.5, 0.1, x + k, y, z - 4.03, 0x27434a)); const house = new THREE.Mesh(mergeGeometries(parts)!, paintwork); house.castShadow = house.receiveShadow = true;
    const map = tex(canvas(768, 96, (g) => { g.fillStyle = '#0c2226'; g.fillRect(0, 0, 768, 96); g.fillStyle = '#ffb627'; g.font = '58px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign('examCentre'), 384, 51, 720); }), true, false); this.stopBoard = new Std({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, roughness: 0.6 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.12), this.stopBoard); board.position.set(x, 3.75, z - 6.78); board.rotation.y = Math.PI; this.group.add(house, board);
  }

  /** Arrows along the way of this exercise: forwards in gold, backwards in blue. */
  private arrows(t: Test | null, on: boolean) {
    const parked = !!t && t.going.stood && (t.exercise === 'garage' || t.exercise === 'parallel'), key = on && t && !t.outcome ? `${t.exercise}${parked}` : ''; if (key === this.hinted) return; this.hinted = key; if (this.hints) { this.group.remove(this.hints); this.hints.geometry.dispose(); this.hints = null; } if (!key) return;
    const s = new Soup(), { legs } = planOf(t!.exercise), shown = legs.length === 1 ? legs : parked ? legs.slice(2) : legs.slice(0, 2);
    for (const { way, back } of shown) { let left = 0.8; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l; for (; left < l; left += 1.7) { const x = ax + dx * left, z = az + dz * left, P = (f: number, r: number) => { const px = x + dx * f - dz * r, pz = z + dz * f + dx * r; return [px, heightAt(px, pz) + 0.03, pz]; }; const c = lin(back ? 0x35b8ff : 0xffb627); s.tri(P(0.45, 0), P(-0.3, -0.34), P(-0.1, 0), c, UP); s.tri(P(0.45, 0), P(-0.1, 0), P(-0.3, 0.34), c, UP); } left -= l; } }
    this.hints = new THREE.Mesh(s.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); this.group.add(this.hints);
  }
  /** Puts everything that moves back at once. */
  reset() { this.posts.forEach((m) => { m.rotation.z = m.position.y = 0; }); this.arm.rotation.x = -1.35; }
  update(dt: number, yard: YardView, hints: boolean, clock: number) {
    const t = yard.test; if (!t) { if (this.built) this.arrows(null, false); this.show(false); return; } this.show(true); const g = t.going; this.arrows(t, hints && t.kind === 'practice'); this.heads.emissiveIntensity = city.night.value * 7; this.stopBoard.emissiveIntensity = 0.25 + city.night.value * 0.7;
    this.posts.forEach((m, i) => { const down = t.fallen.has(i) ? 1.45 : 0; m.rotation.z += (down - m.rotation.z) * Math.min(1, dt * 9); if (!down) m.rotation.z = 0; m.position.y = down ? 0.08 : 0; });
    for (const [id, bulbs] of this.bulbs) { const now = t.exercise === id ? lightNow(g) : 'red'; bulbs.forEach((m, i) => m.color.copy((i === (now === 'red' ? 0 : now === 'amber' ? 1 : 2) ? ON : OFF)[i])); }
    const shut = t.exercise === 'railway' && barrierDown(g), want = shut ? 0 : -1.35; this.arm.rotation.x += (want - this.arm.rotation.x) * Math.min(1, dt * 3.5); this.flashers.forEach((m, i) => m.color.copy((shut && (clock % 1 < 0.5) === !i ? ON : OFF)[0]));
    const since = shut ? g.since! / TRAIN.seconds : 0; this.train.visible = shut && since > 0.12 && since < 0.92; this.train.position.z = -90 + ((since - 0.12) / 0.8) * 250;
    const at = t.exercise === 'crossing' ? walkerAt(g) : null, waits = t.exercise === 'start' || (t.exercise === 'crossing' && g.since === null), p = this.person; if (waits || at !== null) p.put({ x: ZEBRA.from + (at ?? 0), z: ZEBRA.z }, 0, dt, 0, false, 0); else if (t.exercise === 'crossing') p.put({ x: ZEBRA.to, z: ZEBRA.z }, 0, dt, 0, false, 0); else p.group.visible = false;
  }
}
const ON = [new THREE.Color(5, 0.16, 0.08), new THREE.Color(4.2, 2, 0.1), new THREE.Color(0.12, 3.4, 1.5)], OFF = [new THREE.Color(0.07, 0.01, 0.01), new THREE.Color(0.07, 0.045, 0.01), new THREE.Color(0.01, 0.06, 0.035)];
