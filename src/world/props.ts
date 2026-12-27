import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { along, Surf, type CityMap, type Square } from './data';
import { Soup } from './city';
import { city, lit } from './light';
import { signalColor } from './signals';
import { Standing } from './standing';
import { paint } from './painted';
import { glowTexture, leafTexture, rng } from './textures';

const Std = THREE.MeshStandardMaterial;
const bare = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

/** The foot of a trunk is painted with lime against insects. */
const LIME = 0xc9c5ba, BARK = [0x574a3c, 0x6b6050];
function treeGeometry(kind: number, fine: boolean) {
  const r = rng(kind * 53 + 11), H = kind ? 12.5 : 10, cr = kind ? 3.2 : 3.6, ch = kind ? 4.6 : 3.7, cy = H - ch * 0.95, pos: number[] = [], nor: number[] = [], uv: number[] = [], n = fine ? 110 : 18, size = fine ? 2 : 4.6;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, y = 1 - (2 * (i + 0.5)) / n, k = Math.sqrt(1 - y * y), d = fine ? 0.62 + r() * 0.38 : 0.55 + r() * 0.12; c.set(Math.cos(a) * k * cr * d, y * ch * d, Math.sin(a) * k * cr * d); o.copy(c).divide(v.set(cr, ch, cr)).normalize();
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e); const s = size * (0.8 + r() * 0.5), sh = 0.45;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => v.set(x * s * 0.5, z * s * 0.5, 0).applyQuaternion(q).add(c).clone().setY(v.y + 0).toArray());
    for (const t of [0, 1, 2, 0, 2, 3]) { const p = P[t]; pos.push(p[0], p[1] + cy, p[2]); const nx = o.x + (p[0] - c.x) * 0.12, ny = o.y + sh, nz = o.z + (p[2] - c.z) * 0.12, l = Math.hypot(nx, ny, nz); nor.push(nx / l, ny / l, nz / l); uv.push(t === 0 || t === 3 ? 0 : 1, t < 2 ? 0 : 1); }
  }
  const leaves = new THREE.BufferGeometry(); leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaves.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const parts = [paint(new THREE.CylinderGeometry(0.15, 0.27, cy + 0.4, fine ? 9 : 5, 1, true).translate(0, (cy + 0.4) / 2, 0), BARK[kind]), paint(new THREE.CylinderGeometry(0.272, 0.29, 0.95, fine ? 9 : 5, 1, true).translate(0, 0.47, 0), LIME)];
  if (fine) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), l = 1.7 + r() * 0.8, g = new THREE.CylinderGeometry(0.04, 0.1, l, 5, 1, true); g.translate(0, l / 2, 0); g.rotateZ(0.55 + r() * 0.4); g.rotateY(a); g.translate(0, cy - 1.4 + r() * 1.2, 0); parts.push(paint(g, BARK[kind])); }
  return { leaves, trunk: mergeGeometries(parts)! };
}

interface Tree { x: number; z: number; k: number; s: number; a: number; t: number }
/** The most trees of one kind drawn at a time, in full and in simple shape. */
const FINE = 1400, PLAIN = 9000;
export class Trees {
  readonly group = new THREE.Group(); private readonly data = new Map<Square, Tree[]>();
  private near: THREE.InstancedMesh[][] = []; private far: THREE.InstancedMesh[][] = []; private at = new THREE.Vector3(1e9, 0, 0); private look = new THREE.Vector3();
  constructor(public reach: number, public nearR: number) {
    const bark = lit(new Std({ vertexColors: true, roughness: 0.95 }), { reach: 12 }), leaf = [92, 86].map((h) => { const m = lit(new Std({ map: leafTexture(h), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, color: 0xf2f4e6 }), { reach: 13, sway: true }); m.shadowSide = THREE.DoubleSide; return m; });
    for (const fine of [true, false]) for (let k = 0; k < 2; k++) { const g = treeGeometry(k, fine), cap = fine ? FINE : PLAIN; const set = [new THREE.InstancedMesh(g.leaves, leaf[k], cap), new THREE.InstancedMesh(g.trunk, bark, cap)]; set[0].setColorAt(0, new THREE.Color(1, 1, 1)); for (const m of set) { m.frustumCulled = false; m.count = 0; m.castShadow = fine; m.receiveShadow = true; this.group.add(m); } (fine ? this.near : this.far)[k] = set; }
  }
  add(q: Square) {
    const t = q.raw.trees, r = rng(3 + q.x * 7 + q.z), at: Tree[] = [];
    for (let i = 0; i < t.length; i += 3) { const x = t[i] / 10, z = t[i + 1] / 10; if (q.at(x, z) !== Surf.Road) at.push({ x, z, k: t[i + 2], s: 0.72 + r() * 0.62, a: r() * 6.28, t: r() }); }
    this.data.set(q, at); this.refresh();
  }
  remove(q: Square) { this.data.delete(q); this.refresh(); }
  refresh() { this.at.setX(1e9); }
  update(cam: THREE.Vector3, dir: THREE.Vector3) {
    if (cam.distanceToSquared(this.at) < 100 && dir.dot(this.look) > 0.985) return; this.at.copy(cam); this.look.copy(dir);
    const n = [0, 0], f = [0, 0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l;
    for (const [{ x, z, size }, trees] of this.data) if (Math.hypot(Math.max(x - cam.x, 0, cam.x - x - size), Math.max(z - cam.z, 0, cam.z - z - size)) < this.reach) for (const t of trees) {
      const ex = t.x - cam.x, ez = t.z - cam.z, d = Math.hypot(ex, ez); if (d > this.reach) continue; const front = ex * dx + ez * dz; if (d > 45 && front < d * 0.25) continue;
      const near = d < this.nearR && n[t.k] < FINE, set = near ? this.near[t.k] : this.far[t.k], i = near ? n[t.k]++ : f[t.k]++; if (i >= PLAIN) { f[t.k] = PLAIN; continue; }
      m.compose(p.set(t.x, 0.08, t.z), q.setFromAxisAngle(up, t.a), s.set(t.s, t.s * (0.92 + t.t * 0.2), t.s)); set[0].setMatrixAt(i, m); set[1].setMatrixAt(i, m); set[0].setColorAt(i, c.setRGB(0.82 + t.t * 0.3, 0.9 + t.t * 0.14, 0.78 + t.t * 0.12));
    }
    for (let k = 0; k < 2; k++) { this.near[k].forEach((o) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; }); this.far[k].forEach((o) => { o.count = f[k]; o.instanceMatrix.needsUpdate = true; }); this.near[k][0].instanceColor!.needsUpdate = this.far[k][0].instanceColor!.needsUpdate = true; }
  }
}

const B = (l: number, h: number, w: number, x: number, y: number, z: number) => bare(new THREE.BoxGeometry(l, h, w).translate(x, y, z));
type Spot = [x: number, z: number, heading: number];
const GRANITE = [0.21, 0.085, 0.055];
/** What one square adds to the street: lamps, traffic lights, benches, fences. It is thrown away with the square. */
interface Lot { group: THREE.Group; own: { dispose(): void }[]; still: Standing[]; heads: { g: number; p: number; i: number }[]; bulbs: THREE.InstancedMesh | null; last: string }

/** The small things along the streets, square by square. Shapes and materials are made once. */
export class Props {
  readonly group = new THREE.Group(); private readonly lots = new Map<Square, Lot>(); private readonly seen = new THREE.Vector3(1e9, 0, 0);
  private readonly mat; private readonly geo;
  constructor(private readonly map: CityMap, private readonly fine = true) {
    const pole = (h: number, arm: number) => mergeGeometries([bare(new THREE.CylinderGeometry(0.07, 0.13, h, 8).translate(0, h / 2, 0)), bare(new THREE.CylinderGeometry(0.17, 0.2, 0.9, 8).translate(0, 0.45, 0)), bare(new THREE.CylinderGeometry(0.045, 0.06, arm, 6).rotateZ(-Math.PI / 2 + 0.12).translate(arm / 2, h + 0.03, 0))])!;
    const head = (h: number, o: number) => new THREE.BoxGeometry(0.75, 0.11, 0.28).translate(o, h, 0);
    this.mat = {
      metal: lit(new Std({ color: 0x8d9599, roughness: 0.55, metalness: 0.35 }), { reach: 14 }), head: new Std({ color: 0xd9d6cc, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.4 }), box: new Std({ color: 0x15181a, roughness: 0.6 }), bulb: new THREE.MeshBasicMaterial({ toneMapped: false }),
      glow: new THREE.PointsMaterial({ map: glowTexture(), size: 4.6, color: 0xffb867, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: true }),
      wood: lit(new Std({ color: 0x8a5d39, roughness: 0.8 })), bin: lit(new Std({ color: 0x2d6b62, roughness: 0.6 })), pane: new Std({ color: 0xa8d4d8, transparent: true, opacity: 0.32, roughness: 0.05 }),
      fence: lit(new Std({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })), rim: lit(new Std({ color: 0xcfc6b4, roughness: 0.6 })),
      jet: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: city.time, n: city.night }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec3 p=position; float y=p.y; p.xz*=.16+.9*pow(1.-abs(2.*uv.y-1.),.0)*uv.y*uv.y; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }', fragmentShader: 'varying vec2 u; uniform float t,n; void main(){ float s=fract(sin(floor(u.x*26.)*91.7)*431.); float d=fract(u.y*(1.5+s)-t*(1.1+s)+s); float a=(.18+.5*step(.45,d)*s)*(1.-u.y*.75); gl_FragColor=vec4(mix(vec3(.86,.93,.97),vec3(.25,.55,.62),n*.6),a*.62);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }),
    };
    this.geo = {
      tall: pole(9, 2.1), tallHead: head(9.2, 2.4), low: pole(6, 1), lowHead: head(6.15, 1.2), post: new THREE.CylinderGeometry(0.075, 0.1, 3.7, 8).translate(0, 1.85, 0),
      arm: mergeGeometries([bare(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8).translate(0, 3.1, 0)), bare(new THREE.CylinderGeometry(0.06, 0.06, 1, 6).rotateX(Math.PI / 2).translate(0, 6.15, -0.5))])!,
      box: new THREE.BoxGeometry(0.22, 0.86, 0.34), bulb: new THREE.SphereGeometry(0.105, fine ? 12 : 7, fine ? 8 : 4).scale(0.4, 1, 1),
      bench: mergeGeometries([B(0.45, 0.06, 1.8, 0, 0.45, 0), B(0.06, 0.45, 1.8, -0.24, 0.75, 0), B(0.4, 0.45, 0.07, 0, 0.22, 0.75), B(0.4, 0.45, 0.07, 0, 0.22, -0.75)])!, bin: new THREE.CylinderGeometry(0.24, 0.2, 0.8, 12).translate(0, 0.4, 0),
      stop: mergeGeometries([B(1.7, 0.1, 4.4, 0, 2.5, 0), B(0.08, 2.5, 0.08, -0.75, 1.25, 2), B(0.08, 2.5, 0.08, -0.75, 1.25, -2), B(0.08, 2.5, 0.08, 0.6, 1.25, 2), B(0.08, 2.5, 0.08, 0.6, 1.25, -2), B(0.45, 0.07, 3, -0.4, 0.5, 0)])!, pane: new THREE.BoxGeometry(0.04, 1.9, 4).translate(-0.78, 1.35, 0),
      rim: new THREE.TorusGeometry(1, 0.06, 8, 40).rotateX(Math.PI / 2), jet: new THREE.CylinderGeometry(1, 1, 1, 14, 4, true).translate(0, 0.5, 0),
    };
  }
  add(q: Square) {
    const { raw } = q, { mat, geo, map } = this, lot: Lot = { group: new THREE.Group(), own: [], still: [], heads: [], bulbs: null, last: '' }, m = new THREE.Matrix4(), rot = new THREE.Matrix4(), dummy = new THREE.Object3D(); lot.group.position.set(q.x, 0, q.z);
    const many = (g: THREE.BufferGeometry, mt: THREE.Material, at: THREE.Matrix4[], shadow = true) => { if (!at.length) return null; const o = new THREE.InstancedMesh(g, mt, at.length); at.forEach((a, i) => o.setMatrixAt(i, a)); o.castShadow = o.receiveShadow = shadow; lot.group.add(o); lot.own.push(o); return o; };
    const keep = (o: THREE.InstancedMesh | null) => { if (o && !this.fine) lot.still.push(new Standing(o)); }, stand = (g: THREE.BufferGeometry, mt: THREE.Material, at: Spot[], shadow = true) => keep(many(g, mt, at.map(([x, z, a]) => m.makeTranslation(x - q.x, 0.1, z - q.z).multiply(rot.makeRotationY(-a)).clone()), shadow));
    const tall: Spot[] = [], low: Spot[] = [], gp: number[] = [];
    for (let i = 0; i < raw.lamps.length; i += 4) { const x = raw.lamps[i] / 10, z = raw.lamps[i + 1] / 10, a = (raw.lamps[i + 2] * Math.PI) / 180, big = raw.lamps[i + 3]; (big ? tall : low).push([x, z, a]); const o = big ? 2.4 : 1.2; gp.push(x + Math.cos(a) * o - q.x, big ? 9.15 : 6.1, z + Math.sin(a) * o - q.z); }
    stand(geo.tall, mat.metal, tall); stand(geo.tallHead, mat.head, tall, false); stand(geo.low, mat.metal, low); stand(geo.lowHead, mat.head, low, false);
    if (gp.length) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); lot.group.add(new THREE.Points(pg, mat.glow)); lot.own.push(pg); }

    // Traffic lights: a mast on the right-hand kerb with an arm over the road where it is wide.
    const post: Spot[] = [], arms: THREE.Matrix4[] = [], cases: THREE.Matrix4[] = [], bulbs: THREE.Matrix4[] = [], put = (x: number, y: number, z: number, h: number, l = 1) => { dummy.position.set(x - q.x, y, z - q.z); dummy.rotation.set(0, -h, 0); dummy.scale.set(1, 1, l); dummy.updateMatrix(); return dummy.matrix.clone(); };
    for (const a of map.edgesIn(q.x, q.z, q.x + q.size, q.z + q.size).flatMap((e) => map.arcsOf[e.id])) if (a.signal) {
      const at = along(a, a.signal.s); if (!q.holds(at.x, at.z)) continue; const w = a.edge.oneway ? a.edge.width : a.edge.width / 2, side = a.edge.width / 2 + 0.7, p = along(a, a.signal.s, side); post.push([p.x, p.z, p.h]);
      const place = (off: number, y: number) => { const c = along(a, a.signal!.s, off), M = put(c.x, y, c.z, c.h); cases.push(M); for (let i = 0; i < 3; i++) { lot.heads.push({ g: a.signal!.group, p: a.signal!.phase, i }); bulbs.push(M.clone().multiply(new THREE.Matrix4().makeTranslation(-0.115, 0.27 - i * 0.27, 0))); } };
      place(side, 3.2); if (w > 8) { arms.push(put(p.x, 0.1, p.z, p.h, w * 0.55 + 0.7)); place(side - w * 0.55 - 0.7, 5.75); }
    }
    stand(geo.post, mat.metal, post); many(geo.arm, mat.metal, arms); many(geo.box, mat.box, cases, false); lot.bulbs = many(geo.bulb, mat.bulb, bulbs, false); if (lot.bulbs) for (let i = 0; i < bulbs.length; i++) lot.bulbs.setColorAt(i, new THREE.Color(0));

    // Benches, bins, bus shelters.
    const list = (k: string) => (raw.furniture[k] ?? []).map(([x, z, h]): Spot => [x / 10, z / 10, (h * Math.PI) / 180]), stop = list('bus_stop');
    stand(geo.bench, mat.wood, list('bench')); stand(geo.bin, mat.bin, list('waste_basket')); stand(geo.stop, mat.metal, stop); stand(geo.pane, mat.pane, stop, false);

    // Fences, walls and hedges.
    const fs = new Soup(); for (const f of raw.fences) { const t = f[f.length - 1], h = t === 0 ? 1.5 : t === 1 ? 2.1 : t === 3 ? 1.15 : 1, col = t === 3 ? [0.02, 0.022, 0.025] : t === 0 ? [0.12, 0.2, 0.19] : t === 1 ? [0.62, 0.54, 0.42] : [0.09, 0.17, 0.05], w = t === 2 ? 0.35 : t === 1 ? 0.13 : 0.02;
      for (let i = 0; i + 4 < f.length; i += 2) { const ax = f[i] / 10, az = f[i + 1] / 10, bx = f[i + 2] / 10, bz = f[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 0.1) continue; const dx = (bx - ax) / l, dz = (bz - az) / l;
        const slab = (u0: number, u1: number, y0: number, y1: number, tint = col, wide = w) => {
          const P = (u: number, s: number, y: number) => [ax + dx * u + dz * wide * s, y, az + dz * u - dx * wide * s]; for (const s of [1, -1]) fs.quad(P(u0, s, y0), P(u0, s, y1), P(u1, s, y1), P(u1, s, y0), [dz * s, 0, -dx * s], tint); fs.quad(P(u0, 1, y1), P(u0, -1, y1), P(u1, -1, y1), P(u1, 1, y1), [0, 1, 0], tint);
          if (wide > 0.2) for (const [u, k] of [[u0, -1], [u1, 1]]) fs.quad(P(u, 1, y0), P(u, 1, y1), P(u, -1, y1), P(u, -1, y0), [dx * k, 0, dz * k], tint);
        };
        if (t === 3) { // granite posts with a ball on top and a scrolled iron rail between them
          slab(0, l, 0.02, 0.24, GRANITE, 0.14); slab(0, l, 0.32, 0.37); slab(0, l, h - 0.1, h - 0.04); for (let u = 0.25; u < l; u += 0.34) { const X = (o: number, y: number) => [ax + dx * o, y, az + dz * o]; fs.quad(X(u, 0.32), X(u + 0.17, h), X(u + 0.22, h), X(u + 0.05, 0.32), [dz, 0, -dx], col); fs.quad(X(u + 0.17, 0.32), X(u, h), X(u + 0.05, h), X(u + 0.22, 0.32), [dz, 0, -dx], col); }
          const n = Math.max(1, Math.round(l / 5.5)); for (let k = 0; k <= n; k++) { const u = (k / n) * l; slab(u - 0.24, u + 0.24, 0, h + 0.2, GRANITE, 0.24); slab(u - 0.3, u + 0.3, h + 0.2, h + 0.3, GRANITE, 0.3); slab(u - 0.13, u + 0.13, h + 0.3, h + 0.54, GRANITE, 0.13); }
        } else if (t) slab(0, l, 0, h); else { slab(0, l, 0.25, 0.31); slab(0, l, h - 0.15, h - 0.09); for (let u = 0; u < l; u += 0.4) { const X = (q: number, y: number) => [ax + dx * q, y, az + dz * q]; fs.quad(X(u, 0.1), X(u, h), X(u + 0.05, h), X(u + 0.05, 0.1), [dz, 0, -dx], col); } } } }
    if (fs.p.length) { const g = fs.geo(q.x, q.z), fm = new THREE.Mesh(g, mat.fence); fm.castShadow = this.fine; fm.receiveShadow = true; lot.group.add(fm); lot.own.push(g); }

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
    for (const [q, { still }] of this.lots) for (const s of still) s.near(cam.x - q.x, cam.z - q.z, reach);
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
