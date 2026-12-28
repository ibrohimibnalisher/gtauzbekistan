import { Rail } from '../yards';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { along, Surf, type CityMap, type Square } from './data';
import { heightOn } from './decks';
import { lin, Soup } from './city';
import { city, lit } from './light';
import { signalColor } from './signals';
import { Standing } from './standing';
import { paint } from './painted';
import { crossingSign, glowTexture, leafTexture, rng } from './textures';

const Std = THREE.MeshStandardMaterial;
const bare = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

/** The foot of a trunk is painted with lime against insects. */
const LIME = 0xc9c5ba;
/** Height, half the width and half the height of the crown, thickness of the trunk, leaf cards near and far, hue of the leaves, colour of the bark. */
const KINDS = [
  { H: 8.6, cr: 3.4, ch: 3.1, r: 0.24, n: 100, far: 18, size: 2, hue: 94, bark: 0x574a3c },  // a clipped maple or chestnut
  { H: 12.5, cr: 3.8, ch: 4.8, r: 0.27, n: 116, far: 20, size: 2.2, hue: 86, bark: 0x6b6050 }, // an ash or elm
  { H: 18, cr: 6, ch: 6.6, r: 0.42, n: 135, far: 20, size: 3.3, hue: 90, bark: 0x695f50 },      // an old plane or oak whose crown reaches over the street
  { H: 13, cr: 2.7, ch: 6, r: 0.22, n: 90, far: 20, size: 2, hue: 122, bark: 0x4e4236 },      // a pine or juniper
  { H: 4.8, cr: 2.2, ch: 1.6, r: 0.12, n: 70, far: 14, size: 1.5, hue: 88, bark: 0x5a4b3e },   // an apricot or cherry in the garden before a wall
  { H: 9, cr: 4.2, ch: 3.6, r: 0.3, n: 120, far: 22, size: 1.7, hue: 78, bark: 0x5e5242 },     // a weeping willow by a pond
  { H: 1.2, cr: 1.05, ch: 0.78, r: 0.05, n: 40, far: 8, size: 0.95, hue: 100, bark: 0x4e4236 }, // a bush before a block of flats
];
const CONE = 3, WILLOW = 5, BUSH = 6;
/** Bushes are too low to be missed further away than this. */
const LOW = 130;
/** The kinds the map writes down; a willow is a tree 200 metres higher than it is. */
const WRITTEN = 5;
function treeGeometry(kind: number, fine: boolean) {
  const K = KINDS[kind], { H, cr, ch } = K, r = rng(kind * 53 + 11), cy = H - ch * 0.95, pos: number[] = [], nor: number[] = [], uv: number[] = [], n = fine ? K.n : K.far, size = fine ? K.size : cr * 1.3;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, y = 1 - (2 * (i + 0.5)) / n, k = kind === CONE ? 0.08 + 0.46 * (1 - y) : Math.sqrt(1 - y * y), d = fine ? 0.62 + r() * 0.38 : 0.55 + r() * 0.12; c.set(Math.cos(a) * k * cr * d, y * ch * d, Math.sin(a) * k * cr * d); o.copy(c).divide(v.set(cr, ch, cr)).normalize();
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e); const s = size * (0.8 + r() * 0.5), sh = 0.45;
    if (kind === WILLOW) q.setFromEuler(e.set(0, r() * 6.28, 0)); const hang = kind === WILLOW ? 1.5 : 0.5; // its twigs hang down like a curtain
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => v.set(x * s * 0.5, z * s * hang - (hang - 0.5) * s, 0).applyQuaternion(q).add(c).clone().setY(v.y + 0).toArray());
    for (const t of [0, 1, 2, 0, 2, 3]) { const p = P[t]; pos.push(p[0], p[1] + cy, p[2]); const nx = o.x + (p[0] - c.x) * 0.12, ny = o.y + sh, nz = o.z + (p[2] - c.z) * 0.12, l = Math.hypot(nx, ny, nz); nor.push(nx / l, ny / l, nz / l); uv.push(t === 0 || t === 3 ? 0 : 1, t < 2 ? 0 : 1); }
  }
  const leaves = new THREE.BufferGeometry(); leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const parts = [paint(new THREE.CylinderGeometry(K.r * 0.55, K.r, cy + 0.4, fine ? 9 : 5, 1, true).translate(0, (cy + 0.4) / 2, 0), K.bark), paint(new THREE.CylinderGeometry(K.r + 0.002, K.r + 0.02, 0.95, fine ? 9 : 5, 1, true).translate(0, 0.47, 0), LIME)].slice(0, kind === BUSH ? 1 : 2);
  if (fine && kind !== BUSH) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), l = cr * (0.5 + r() * 0.24), g = new THREE.CylinderGeometry(K.r * 0.15, K.r * 0.4, l, 5, 1, true); g.translate(0, l / 2, 0); g.rotateZ(0.55 + r() * 0.4); g.rotateY(a); g.translate(0, cy - ch * (0.62 - r() * 0.5), 0); parts.push(paint(g, K.bark)); }
  return { leaves, trunk: mergeGeometries(parts)! };
}

interface Tree { x: number; z: number; k: number; s: number; a: number; t: number }
/** The most trees of one kind drawn at a time, in full and in simple shape. */
const FINE = 1400, PLAIN = 9000;
/** Bushes along the walls of the blocks of flats, wherever there is earth or grass. */
function bushes(q: Square) {
  const out: Tree[] = [], r = rng(71 + q.x * 5 + q.z * 3), all = q.raw.buildings ?? [] /* the driving school has trees and no houses */, B = all.map((b) => b[6][0]), box = B.map((p) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; });
  const inside = (p: number[], x: number, z: number) => { let o = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; };
  all.forEach((b, own) => {
    const p = B[own]; if (b[0] < 110 || b[0] > 350 || b[1] || p.length < 6) return;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz); if (l < 80) continue;
      for (let s = 20 + r() * 20; s < l - 15; s += 18 + r() * 34) {
        if (r() < 0.3) continue; const f = 22 + r() * 26, t = r(), a = r() * 6.28, k = 0.55 + r() * 0.75; let x = p[i] + (dx * s - dz * f) / l, z = p[i + 1] + (dz * s + dx * f) / l; if (inside(p, x, z)) { x += (2 * dz * f) / l; z -= (2 * dx * f) / l; }
        const on = q.at(x / 10, z / 10); if ((on !== Surf.Yard && on !== Surf.Park) || box.some((o, n) => n !== own && x > o[0] - 8 && x < o[2] + 8 && z > o[1] - 8 && z < o[3] + 8 && inside(B[n], x, z))) continue;
        out.push({ x: x / 10, z: z / 10, k: BUSH, s: k, a, t });
      }
    }
  });
  return out;
}
export class Trees {
  readonly group = new THREE.Group(); private readonly data = new Map<Square, Tree[]>(); private readonly low = new Map<Square, Tree[]>();
  private near: THREE.InstancedMesh[][] = []; private far: THREE.InstancedMesh[][] = []; private at = new THREE.Vector3(1e9, 0, 0); private look = new THREE.Vector3();
  constructor(public reach: number, public nearR: number) {
    const bark = lit(new Std({ vertexColors: true, roughness: 0.95 }), { reach: 12 }), leaf = KINDS.map(({ hue: h }) => { const m = lit(new Std({ map: leafTexture(h), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, color: 0xe4ead2 }), { reach: 13, sway: true }); m.shadowSide = THREE.DoubleSide; return m; });
    for (const fine of [true, false]) for (let k = 0; k < KINDS.length; k++) { const g = treeGeometry(k, fine), cap = fine ? FINE : PLAIN; const set = [new THREE.InstancedMesh(g.leaves, leaf[k], cap), new THREE.InstancedMesh(g.trunk, bark, cap)]; set[0].setColorAt(0, new THREE.Color(1, 1, 1)); for (const m of set) { m.frustumCulled = false; m.count = 0; m.castShadow = fine; m.receiveShadow = true; this.group.add(m); } (fine ? this.near : this.far)[k] = set; }
  }
  add(q: Square) {
    const t = q.raw.trees, r = rng(3 + q.x * 7 + q.z), at: Tree[] = [];
    for (let i = 0; i < t.length; i += 3) { const x = t[i] / 10, z = t[i + 1] / 10, high = Math.floor(t[i + 2] / WRITTEN), weeps = high >= 200, k = weeps ? WILLOW : t[i + 2] % WRITTEN, tall = weeps ? high - 200 : high, s = tall ? tall / KINDS[k].H : (k === 2 ? 0.74 : 0.78) + r() * (k === 2 ? 0.36 : 0.5); if (q.at(x, z) !== Surf.Road) at.push({ x, z, k, s, a: r() * 6.28, t: r() }); }
    this.data.set(q, at); this.low.set(q, bushes(q)); this.refresh();
  }
  remove(q: Square) { this.data.delete(q); this.low.delete(q); this.refresh(); }
  refresh() { this.at.setX(1e9); }
  update(cam: THREE.Vector3, dir: THREE.Vector3) {
    if (cam.distanceToSquared(this.at) < 100 && dir.dot(this.look) > 0.985) return; this.at.copy(cam); this.look.copy(dir);
    const n = KINDS.map(() => 0), f = KINDS.map(() => 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l;
    for (const [all, reach, fine] of [[this.data, this.reach, this.nearR], [this.low, Math.min(LOW, this.reach), this.nearR * 0.6]] as const) for (const [{ x, z, size }, trees] of all) if (Math.hypot(Math.max(x - cam.x, 0, cam.x - x - size), Math.max(z - cam.z, 0, cam.z - z - size)) < reach) for (const t of trees) {
      const ex = t.x - cam.x, ez = t.z - cam.z, d = Math.hypot(ex, ez); if (d > reach) continue; const front = ex * dx + ez * dz; if (d > 45 && front < d * 0.25) continue;
      const near = d < fine && n[t.k] < FINE, set = near ? this.near[t.k] : this.far[t.k], i = near ? n[t.k]++ : f[t.k]++; if (i >= PLAIN) { f[t.k] = PLAIN; continue; }
      m.compose(p.set(t.x, 0.08, t.z), q.setFromAxisAngle(up, t.a), s.set(t.s, t.s * (0.92 + t.t * 0.2), t.s)); set[0].setMatrixAt(i, m); set[1].setMatrixAt(i, m); set[0].setColorAt(i, c.setRGB(0.82 + t.t * 0.3, 0.9 + t.t * 0.14, 0.78 + t.t * 0.12));
    }
    for (let k = 0; k < KINDS.length; k++) { this.near[k].forEach((o) => { o.count = n[k]; o.visible = n[k] > 0; o.instanceMatrix.needsUpdate = true; }); this.far[k].forEach((o) => { o.count = f[k]; o.visible = f[k] > 0; o.instanceMatrix.needsUpdate = true; }); this.near[k][0].instanceColor!.needsUpdate = this.far[k][0].instanceColor!.needsUpdate = true; }
  }
}

const B = (l: number, h: number, w: number, x: number, y: number, z: number) => bare(new THREE.BoxGeometry(l, h, w).translate(x, y, z));
type Spot = [x: number, z: number, heading: number];
const GRANITE = [0.21, 0.085, 0.055], POST = [0.32, 0.115, 0.075], PLINTH = [0.3, 0.13, 0.1], BRICKS = [0.6, 0.42, 0.24];
/** The square lattice mast of the traffic lights over a wide street and its arm, one metre long before it is stretched. */
function truss() {
  const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.035) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(); return bare(new THREE.CylinderGeometry(r, r, l, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }, out = [];
  for (const x of [-0.2, 0.2]) for (const z of [-0.03, 0.03]) out.push(bar(x, 0, z, x, 6.45, z, 0.045)); for (let k = 0; k < 8; k++) out.push(bar(-0.2, k * 0.8, 0, 0.2, k * 0.8 + 0.8, 0), bar(-0.2, k * 0.8, 0, 0.2, k * 0.8, 0));
  for (const y of [6.1, 6.45]) for (const x of [-0.16, 0.16]) out.push(bar(x, y, 0, x, y, -1)); for (let k = 0; k < 8; k++) out.push(bar(0.16, k % 2 ? 6.1 : 6.45, -k / 8, 0.16, k % 2 ? 6.45 : 6.1, -(k + 1) / 8, 0.025)); return mergeGeometries(out)!;
}
const tinted = (g: THREE.BufferGeometry, hex: number) => { const o = bare(g), c = lin(hex), n = o.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o; };
/** The lamps on the divider of Mustaqillik avenue: a post with an arm to either side. East of Shahrisabz street it is white with a blue foot and a basket of flowers; before it, a green lattice in a golden cone. */
function fancy(green: boolean, flowers = true) {
  const parts: THREE.BufferGeometry[] = [], tube = (r0: number, r1: number, h: number, y: number, col: number, x = 0, z = 0, n = 8) => parts.push(tinted(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), col)), arm = (y: number, l: number, col: number) => { for (const d of [-1, 1]) parts.push(tinted(new THREE.CylinderGeometry(0.045, 0.06, l, 6).rotateZ(d * (-Math.PI / 2 + 0.14)).translate((d * l) / 2, y + l * 0.07, 0), col)); };
  if (green) {
    tube(0.42, 0.16, 1.5, 0.3, 0xc9a13c, 0, 0, 10); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tube(0.045, 0.035, 9.2, 1.4, 0x2f6b4f, x * 0.17, z * 0.17, 5);
    for (let y = 2; y < 10.4; y += 0.75) for (const d of [-1, 1]) for (const turn of [0, Math.PI / 2]) parts.push(tinted(new THREE.BoxGeometry(0.46, 0.035, 0.03).rotateZ(d * 0.9).translate(0, y + 0.2, 0.17 * d).rotateY(turn), 0x2f6b4f)); arm(10.6, 2.3, 0x2f6b4f);
  } else { tube(0.24, 0.2, 2.3, 0.3, 0x2a5fb0, 0, 0, 10); tube(0.12, 0.08, 8.4, 2.5, 0xe6e9ea); arm(10.6, 2.3, 0xe6e9ea); if (flowers) arm(9.7, 1.3, 0xe6e9ea); if (flowers) for (const z of [-0.42, 0.42]) { tube(0.2, 0.34, 0.3, 3.1, 0x6a5a48, 0, z); parts.push(tinted(new THREE.SphereGeometry(0.36, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.38, z), 0xc8283a)); } }
  return mergeGeometries(parts)!;
}

/** What one square adds to the street: lamps, traffic lights, benches, fences. It is thrown away with the square. */
/** Fences are drawn in pieces of this many metres. */
const ROW = 90;
interface Lot { group: THREE.Group; own: { dispose(): void }[]; still: Standing[]; heads: { g: number; p: number; i: number }[]; bulbs: THREE.InstancedMesh | null; last: string; /** Fences in short pieces, with their middles. */ fences: { mesh: THREE.Mesh; x: number; z: number }[] }

/** The small things along the streets, square by square. Shapes and materials are made once. */
export class Props {
  readonly group = new THREE.Group(); private readonly lots = new Map<Square, Lot>(); private readonly seen = new THREE.Vector3(1e9, 0, 0);
  private readonly mat; private readonly geo;
  constructor(private readonly map: CityMap, private readonly fine = true) {
    const pole = (h: number, arm: number) => mergeGeometries([bare(new THREE.CylinderGeometry(0.07, 0.13, h, 8).translate(0, h / 2, 0)), bare(new THREE.CylinderGeometry(0.17, 0.2, 0.9, 8).translate(0, 0.45, 0)), bare(new THREE.CylinderGeometry(0.045, 0.06, arm, 6).rotateZ(-Math.PI / 2 + 0.12).translate(arm / 2, h + 0.03, 0))])!;
    const head = (h: number, o: number) => new THREE.BoxGeometry(0.75, 0.11, 0.28).translate(o, h, 0);
    this.mat = {
      metal: lit(new Std({ color: 0xb4b9ba, roughness: 0.55, metalness: 0.35 }), { reach: 14 }), head: new Std({ color: 0xd9d6cc, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.4 }), box: new Std({ color: 0x15181a, roughness: 0.6 }), bulb: new THREE.MeshBasicMaterial({ toneMapped: false }),
      glow: new THREE.PointsMaterial({ map: glowTexture(), size: 4.6, color: 0xffb867, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: true }),
      sign: new Std({ map: crossingSign(), roughness: 0.5, side: THREE.DoubleSide }), wood: lit(new Std({ color: 0x8a5d39, roughness: 0.8 })), bin: lit(new Std({ color: 0x2d6b62, roughness: 0.6 })), pane: new Std({ color: 0xa8d4d8, transparent: true, opacity: 0.32, roughness: 0.05 }),
      fence: lit(new Std({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })), wire: new THREE.LineBasicMaterial({ color: 0x33373a, transparent: true, opacity: 0.75 }), rim: lit(new Std({ color: 0xcfc6b4, roughness: 0.6 })),
      jet: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: city.time, n: city.night }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec3 p=position; float y=p.y; p.xz*=.16+.9*pow(1.-abs(2.*uv.y-1.),.0)*uv.y*uv.y; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }', fragmentShader: 'varying vec2 u; uniform float t,n; void main(){ float s=fract(sin(floor(u.x*26.)*91.7)*431.); float d=fract(u.y*(1.5+s)-t*(1.1+s)+s); float a=(.18+.5*step(.45,d)*s)*(1.-u.y*.75); gl_FragColor=vec4(mix(vec3(.86,.93,.97),vec3(.25,.55,.62),n*.6),a*.62);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }),
    };
    this.geo = {
      tall: mergeGeometries([pole(11, 2.1), bare(new THREE.CylinderGeometry(0.045, 0.06, 1.5, 6).rotateZ(Math.PI / 2 - 0.12).translate(-0.75, 11.03, 0))])!, tallHead: mergeGeometries([head(11.2, 2.4), head(11.15, -1.7)])!, green: fancy(true), white: fancy(false), plain: fancy(false, false), bothHead: mergeGeometries([head(10.95, 2.4), head(10.95, -2.4)])!, low: mergeGeometries([bare(new THREE.CylinderGeometry(0.09, 0.15, 8.4, 6).translate(0, 4.2, 0)), bare(new THREE.BoxGeometry(1.3, 0.09, 0.09).translate(0, 8.05, 0)), ...[-0.55, 0, 0.55].map((x) => bare(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 5).translate(x, x ? 8.17 : 8.47, 0))), bare(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 5).rotateZ(-Math.PI / 2 + 0.3).translate(0.55, 6.05, 0))])!, lowHead: head(6.2, 1.2), post: new THREE.CylinderGeometry(0.075, 0.1, 3.7, 8).translate(0, 1.85, 0),
      arm: truss(),
      signPost: new THREE.CylinderGeometry(0.035, 0.035, 2.9, 6).translate(0, 1.45, 0), sign: new THREE.PlaneGeometry(0.72, 0.72).rotateY(-Math.PI / 2).translate(-0.05, 2.55, 0),
      box: new THREE.BoxGeometry(0.22, 0.86, 0.34), bulb: new THREE.SphereGeometry(0.105, fine ? 12 : 7, fine ? 8 : 4).scale(0.4, 1, 1),
      bench: mergeGeometries([B(0.45, 0.06, 1.8, 0, 0.45, 0), B(0.06, 0.45, 1.8, -0.24, 0.75, 0), B(0.4, 0.45, 0.07, 0, 0.22, 0.75), B(0.4, 0.45, 0.07, 0, 0.22, -0.75)])!, bin: new THREE.CylinderGeometry(0.24, 0.2, 0.8, 12).translate(0, 0.4, 0),
      stop: mergeGeometries([B(1.7, 0.1, 4.4, 0, 2.5, 0), B(0.08, 2.5, 0.08, -0.75, 1.25, 2), B(0.08, 2.5, 0.08, -0.75, 1.25, -2), B(0.08, 2.5, 0.08, 0.6, 1.25, 2), B(0.08, 2.5, 0.08, 0.6, 1.25, -2), B(0.45, 0.07, 3, -0.4, 0.5, 0)])!, pane: new THREE.BoxGeometry(0.04, 1.9, 4).translate(-0.78, 1.35, 0),
      rim: new THREE.TorusGeometry(1, 0.06, 8, 40).rotateX(Math.PI / 2), jet: new THREE.CylinderGeometry(1, 1, 1, 14, 4, true).translate(0, 0.5, 0),
    };
  }
  add(q: Square) {
    const { raw } = q, { mat, geo, map } = this, lot: Lot = { group: new THREE.Group(), own: [], still: [], heads: [], bulbs: null, last: '', fences: [] }, m = new THREE.Matrix4(), rot = new THREE.Matrix4(), dummy = new THREE.Object3D(); lot.group.position.set(q.x, 0, q.z);
    const many = (g: THREE.BufferGeometry, mt: THREE.Material, at: THREE.Matrix4[], shadow = true) => { if (!at.length) return null; const o = new THREE.InstancedMesh(g, mt, at.length); at.forEach((a, i) => o.setMatrixAt(i, a)); o.castShadow = o.receiveShadow = shadow; lot.group.add(o); lot.own.push(o); return o; };
    const keep = (o: THREE.InstancedMesh | null) => { if (o) lot.still.push(new Standing(o)); }, stand = (g: THREE.BufferGeometry, mt: THREE.Material, at: Spot[], shadow = true) => keep(many(g, mt, at.map(([x, z, a]) => m.makeTranslation(x - q.x, 0.1, z - q.z).multiply(rot.makeRotationY(-a)).clone()), shadow));
    const tall: Spot[] = [], low: Spot[] = [], green: Spot[] = [], white: Spot[] = [], plain: Spot[] = [], gp: number[] = [];
    for (let i = 0; i < raw.lamps.length; i += 4) { const x = raw.lamps[i] / 10, z = raw.lamps[i + 1] / 10, a = (raw.lamps[i + 2] * Math.PI) / 180, big = raw.lamps[i + 3]; (big === 5 ? plain : big === 4 ? white : big === 3 ? green : big ? tall : low).push([x, z, a]); const o = big ? 2.4 : 1.2; for (const k of big > 2 ? [o, -o] : [o]) gp.push(x + Math.cos(a) * k - q.x, big ? 11.1 : 6.1, z + Math.sin(a) * k - q.z); }
    // From post to post of a lane run the wires, three on top and a thick bundle under them; in the old centre they lie in the ground.
    const wp: number[] = []; for (let i = 1; i < low.length; i++) { const [ax, az, h] = low[i - 1], [bx, bz, k] = low[i], l = Math.hypot(bx - ax, bz - az); if (l < 15 || l > 52 || Math.abs(Math.sin(h - k)) > 0.5 || Math.abs(((bx - ax) * Math.cos(k) + (bz - az) * Math.sin(k)) / l) > 0.35 || Math.hypot(ax, az) < 1500) continue;
      for (const [o, y, sag] of [[-0.55, 8.35, 0.5], [0, 8.65, 0.45], [0.55, 8.35, 0.55], [0, 7.4, 0.8], [0, 7.32, 0.95]]) for (let n = 0; n < 6; n++) for (const t of [n / 6, (n + 1) / 6]) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; wp.push(x + Math.cos(h) * o - q.x, y - sag * 4 * t * (1 - t), z + Math.sin(h) * o - q.z); } }
    if (wp.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); lot.group.add(new THREE.LineSegments(wg, mat.wire)); lot.own.push(wg); }
    // On the bridges they stand at the height of the roadway.
    const up: THREE.Matrix4[] = []; for (const e of map.edgesIn(q.x, q.z, q.x + q.size, q.z + q.size)) if (e.h && e.cls < 4 && !e.link) for (let s = 12, arc = map.arcsOf[e.id][0]; s < e.len; s += 30) { const h = heightOn(e, s); if (h < 0.4) continue; const p = along(arc, s, e.width / 2 + 0.62); if (!q.holds(p.x, p.z) || map.decks.open(e, p.x, p.z, h)) continue; const a = p.h - Math.PI / 2; up.push(m.makeTranslation(p.x - q.x, h + 0.1, p.z - q.z).multiply(rot.makeRotationY(-a)).clone()); gp.push(p.x + Math.cos(a) * 2.4 - q.x, h + 11.1, p.z + Math.sin(a) * 2.4 - q.z); }
    keep(many(geo.tall, mat.metal, up)); keep(many(geo.tallHead, mat.head, up, false));
    stand(geo.tall, mat.metal, tall); stand(geo.tallHead, mat.head, tall, false); stand(geo.green, mat.fence, green); stand(geo.white, mat.fence, white); stand(geo.plain, mat.fence, plain); stand(geo.bothHead, mat.head, [...green, ...white, ...plain], false); stand(geo.low, mat.metal, low); stand(geo.lowHead, mat.head, low, false);
    if (gp.length) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); lot.group.add(new THREE.Points(pg, mat.glow)); lot.own.push(pg); }

    // Traffic lights: a mast on the right-hand kerb with an arm over the road where it is wide.
    const post: Spot[] = [], arms: THREE.Matrix4[] = [], cases: THREE.Matrix4[] = [], bulbs: THREE.Matrix4[] = [], put = (x: number, y: number, z: number, h: number, l = 1) => { dummy.position.set(x - q.x, y, z - q.z); dummy.rotation.set(0, -h, 0); dummy.scale.set(1, 1, l); dummy.updateMatrix(); return dummy.matrix.clone(); };
    for (const a of map.edgesIn(q.x, q.z, q.x + q.size, q.z + q.size).flatMap((e) => map.arcsOf[e.id])) if (a.signal) {
      const at = along(a, a.signal.s); if (!q.holds(at.x, at.z)) continue; const w = a.edge.oneway ? a.edge.width : a.edge.width / 2, side = a.edge.width / 2 + 0.7, p = along(a, a.signal.s, side); post.push([p.x, p.z, p.h]);
      const place = (off: number, y: number) => { const c = along(a, a.signal!.s, off), M = put(c.x, y, c.z, c.h); cases.push(M); for (let i = 0; i < 3; i++) { lot.heads.push({ g: a.signal!.group, p: a.signal!.phase, i }); bulbs.push(M.clone().multiply(new THREE.Matrix4().makeTranslation(-0.115, 0.27 - i * 0.27, 0))); } };
      place(side, 3.2); if (w > 8) { arms.push(put(p.x, 0.1, p.z, p.h, w * 0.55 + 0.7)); place(side - w * 0.55 - 0.7, 5.75); }
    }
    stand(geo.post, mat.metal, post); many(geo.arm, mat.metal, arms); many(geo.box, mat.box, cases, false); lot.bulbs = many(geo.bulb, mat.bulb, bulbs, false); if (lot.bulbs) for (let i = 0; i < bulbs.length; i++) lot.bulbs.setColorAt(i, new THREE.Color(0));

    // The blue sign before every crossing, on the right of those who come.
    const signs: Spot[] = []; for (const [x, z, deg, w] of raw.crossings) for (const h of [(deg * Math.PI) / 180, (deg * Math.PI) / 180 + Math.PI]) { const c = Math.cos(h), s = Math.sin(h), o = w / 20 + 0.8, X = x / 10 - s * o - c * 2.7, Z = z / 10 + c * o - s * 2.7; if (q.holds(X, Z) && q.at(X, Z) !== Surf.Road) signs.push([X, Z, h]); }
    stand(geo.signPost, mat.metal, signs); stand(geo.sign, mat.sign, signs, false);

    // Benches, bins, bus shelters.
    const list = (k: string) => (raw.furniture[k] ?? []).map(([x, z, h]): Spot => [x / 10, z / 10, (h * Math.PI) / 180]), stop = list('bus_stop');
    stand(geo.bench, mat.wood, list('bench')); stand(geo.bin, mat.bin, list('waste_basket')); stand(geo.stop, mat.metal, stop); stand(geo.pane, mat.pane, stop, false);

    // Fences, walls and hedges.
    const rows = new Map<string, Soup>(); for (const f of raw.fences) { const t = f[f.length - 1]; if (t === Rail.Clay) continue; const timber = t === Rail.Timber, boards = t === Rail.Boards || timber, h = timber ? 2.2 : boards ? 2.6 : t === Rail.Spears ? 2.3 : t === 0 ? 1.5 : t === 1 ? 2.1 : t === 3 ? 1.15 : 1, iron = t >= 3 && !boards, col = timber ? [0.2, 0.065, 0.035] : boards ? [0.74, 0.72, 0.68] : iron ? [0.02, 0.022, 0.025] : t === 0 ? [0.035, 0.04, 0.042] : t === 1 ? [0.62, 0.54, 0.42] : [0.09, 0.17, 0.05], w = t === 2 ? 0.35 : t === 1 || boards ? 0.13 : 0.02;
      for (let i = 0; i + 4 < f.length; i += 2) { const ax = f[i] / 10, az = f[i + 1] / 10, bx = f[i + 2] / 10, bz = f[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.1) continue; const dx = (bx - ax) / l, dz = (bz - az) / l, key = `${Math.floor((ax + bx) / 2 / ROW)},${Math.floor((az + bz) / 2 / ROW)},${iron || !t ? 0 : 1}`; let fs = rows.get(key)!; if (!fs) rows.set(key, (fs = new Soup()));
        const slab = (u0: number, u1: number, y0: number, y1: number, tint = col, wide = w) => {
          const P = (u: number, s: number, y: number) => [ax + dx * u + dz * wide * s, y, az + dz * u - dx * wide * s]; for (const s of [1, -1]) fs.quad(P(u0, s, y0), P(u0, s, y1), P(u1, s, y1), P(u1, s, y0), [dz * s, 0, -dx * s], tint); fs.quad(P(u0, 1, y1), P(u0, -1, y1), P(u1, -1, y1), P(u1, 1, y1), [0, 1, 0], tint);
          if (wide > 0.2) for (const [u, k] of [[u0, -1], [u1, 1]]) fs.quad(P(u, 1, y0), P(u, 1, y1), P(u, -1, y1), P(u, -1, y0), [dx * k, 0, dz * k], tint);
        };
        if (t === 4) { // the low fence along a pavement: red-brown posts, and between them iron bars under two rails
          slab(0, l, 0.14, 0.18); slab(0, l, 0.8, 0.84); for (let u = 0.12; u < l; u += 0.24) { const X = (o: number, y: number) => [ax + dx * o, y, az + dz * o]; fs.quad(X(u, 0.14), X(u, 0.92), X(u + 0.03, 0.92), X(u + 0.03, 0.14), [dz, 0, -dx], col); }
          const n = Math.max(1, Math.round(l / 4)); for (let k = i || n < 2 ? 1 : 0; k <= n; k++) { const u = (k / n) * l; slab(u - 0.17, u + 0.17, 0, 1.02, POST, 0.17); slab(u - 0.21, u + 0.21, 1.02, 1.08, POST, 0.21); }
        } else if (t === 3) { // granite posts with a ball on top and a scrolled iron rail between them
          slab(0, l, 0.02, 0.24, GRANITE, 0.14); slab(0, l, 0.32, 0.37); slab(0, l, h - 0.1, h - 0.04); for (let u = 0.25; u < l; u += 0.34) { const X = (o: number, y: number) => [ax + dx * o, y, az + dz * o]; fs.quad(X(u, 0.32), X(u + 0.17, h), X(u + 0.22, h), X(u + 0.05, 0.32), [dz, 0, -dx], col); fs.quad(X(u + 0.17, 0.32), X(u, h), X(u + 0.05, h), X(u + 0.22, 0.32), [dz, 0, -dx], col); }
          const n = Math.max(1, Math.round(l / 5.5)); for (let k = 0; k <= n; k++) { const u = (k / n) * l; slab(u - 0.24, u + 0.24, 0, h + 0.2, GRANITE, 0.24); slab(u - 0.3, u + 0.3, h + 0.2, h + 0.3, GRANITE, 0.3); slab(u - 0.13, u + 0.13, h + 0.3, h + 0.54, GRANITE, 0.13); }
        } else if (t === Rail.Forged) { // pillars of yellow brick on a plinth of red stone, and curls of iron under a sagging rail
          slab(0, l, 0, 0.5, PLINTH, 0.2); const n = Math.max(1, Math.round(l / 5)); for (let k = 0; k <= n; k++) { const u = (k / n) * l; slab(u - 0.3, u + 0.3, 0, 1.85, BRICKS, 0.3); slab(u - 0.38, u + 0.38, 1.85, 1.98, BRICKS, 0.38); }
          slab(0, l, 0.6, 0.64); slab(0, l, 1.2, 1.24); const X = (o: number, y: number) => [ax + dx * o, y, az + dz * o]; for (let u = 0.45; u < l; u += 0.3) { const top = 1.24 + 0.28 * Math.abs(Math.sin((u / l) * n * Math.PI)); fs.quad(X(u, 0.6), X(u, top), X(u + 0.03, top), X(u + 0.03, 0.6), [dz, 0, -dx], col); fs.quad(X(u, 0.64), X(u + 0.27, 1.2), X(u + 0.31, 1.2), X(u + 0.04, 0.64), [dz, 0, -dx], col); }
        } else if (t === Rail.Spears) { // tall black railings with pointed bars and square posts
          slab(0, l, 0, 0.16, PLINTH, 0.12); slab(0, l, 0.35, 0.4); slab(0, l, 1.75, 1.8); slab(0, l, 2, 2.04); const X = (o: number, y: number) => [ax + dx * o, y, az + dz * o]; for (let u = 0.1; u < l; u += 0.2) fs.quad(X(u, 0.16), X(u + 0.01, 2.25), X(u + 0.02, 2.25), X(u + 0.03, 0.16), [dz, 0, -dx], col);
          const n = Math.max(1, Math.round(l / 3.2)); for (let k = 0; k <= n; k++) { const u = (k / n) * l; slab(u - 0.09, u + 0.09, 0, 2.5, col, 0.09); }
        } else if (timber) { slab(0, l, 0, 0.6, GRANITE, 0.2); slab(0, l, 0.6, h); } else if (t) slab(0, l, 0, h); else { slab(0, l, 0.25, 0.31); slab(0, l, h - 0.15, h - 0.09); for (let u = 0; u < l; u += 0.4) { const X = (q: number, y: number) => [ax + dx * q, y, az + dz * q]; fs.quad(X(u, 0.1), X(u, h), X(u + 0.05, h), X(u + 0.05, 0.1), [dz, 0, -dx], col); } } } }
    // Thin bars throw no shadow worth its price; walls and hedges do.
    for (const [key, s] of rows) if (s.p.length) { const g = s.geo(q.x, q.z), mesh = new THREE.Mesh(g, mat.fence), [i, j, solid] = key.split(',').map(Number); mesh.castShadow = this.fine && !!solid; mesh.receiveShadow = true; lot.group.add(mesh); lot.own.push(g); if (!solid) lot.fences.push({ mesh, x: (i + 0.5) * ROW, z: (j + 0.5) * ROW }); }

    // Fountains.
    const fo = raw.fountains.filter((f) => f[2] > 8).map(([x, z, r]) => [x / 10 - q.x, z / 10 - q.z, Math.min(9, r / 10)]), jets: THREE.Matrix4[] = [];
    keep(many(geo.rim, mat.rim, fo.map(([x, z, r]) => new THREE.Matrix4().makeScale(r, 5, r).setPosition(x, 0.3, z))));
    for (const [x, z, r] of fo) { const n = r > 3 ? 9 : 4; for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * 6.28, d = i ? r * 0.55 : 0; jets.push(new THREE.Matrix4().makeScale(0.5 + r * 0.05, (i ? 1.4 : 2.6) + r * 0.25, 0.5 + r * 0.05).setPosition(x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d)); } }
    keep(many(geo.jet, mat.jet, jets, false));
    this.lots.set(q, lot); this.group.add(lot.group); this.seen.x = 1e9;
  }
  remove(q: Square) { const lot = this.lots.get(q); if (!lot) return; this.lots.delete(q); this.group.remove(lot.group); for (const o of lot.own) o.dispose(); }
  /** Leaves out the small things farther than `reach` from the camera: a weak graphics chip has no time for lamp posts nobody can make out. */
  near(cam: THREE.Vector3, reach: number) {
    if (cam.distanceToSquared(this.seen) < 400) return; this.seen.copy(cam);
    for (const [q, { still, fences }] of this.lots) { for (const s of still) s.near(cam.x - q.x, cam.z - q.z, reach); for (const f of fences) f.mesh.visible = Math.hypot(f.x - cam.x, f.z - cam.z) < Math.min(reach, 260) + ROW * 0.7; }
  }
  update(time: number) {
    const n = city.night.value; this.mat.head.emissiveIntensity = n * 7; this.mat.glow.opacity = n * 0.62; this.mat.glow.visible = n > 0.02;
    // The lamps change in the very frame in which the rules do: a late lamp would show amber to someone fined for red.
    for (const lot of this.lots.values()) if (lot.bulbs) {
      const now = lot.heads.map((h) => signalColor(h.g, h.p, time)), key = now.map((c) => c[0]).join(''); if (key === lot.last) continue; lot.last = key;
      lot.heads.forEach((h, i) => lot.bulbs!.setColorAt(i, (h.i === (now[i] === 'red' ? 0 : now[i] === 'amber' ? 1 : 2) ? ON : OFF)[h.i])); lot.bulbs.instanceColor!.needsUpdate = true;
    }
  }
}
const ON = [new THREE.Color(5, 0.16, 0.08), new THREE.Color(4.2, 2, 0.1), new THREE.Color(0.12, 3.4, 1.5)], OFF = [new THREE.Color(0.07, 0.01, 0.01), new THREE.Color(0.07, 0.045, 0.01), new THREE.Color(0.01, 0.06, 0.035)];
