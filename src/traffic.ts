import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBody, buildWheel, type Part } from './car/body';
import { carMaterials, paintMaterial } from './car/model';
import type { CarBody } from './car/physics';
import { CARS } from './car/specs';
import { along, laneOffset, SERVICE, type Arc, type CityMap } from './world/data';
import { city, lit } from './world/light';
import { signalColor } from './world/props';
import { wrap } from './world/route';
import { glowTexture } from './world/textures';

export interface TrafficCar { kind: number; x: number; z: number; yaw: number; v: number; vx: number; vz: number; spin: number; stun: number; arcs: Arc[]; lanes: number[]; s: number; color: number; wait: number; brake: boolean; turn: number; cruise: number; roll: number; len: number; wid: number; mass: number; steer: number }
const COLORS = [0xf3f3f0, 0xf3f3f0, 0xf3f3f0, 0xdcdedf, 0xb4babd, 0x8b9195, 0x1b1e21, 0x1b1e21, 0x2a4766, 0x6b1f24, 0x7a7566];
const BUS = CARS.length;

export class Traffic {
  readonly cars: TrafficCar[] = []; readonly group = new THREE.Group(); target = 40; enabled = true;
  private meshes: { part: string; mesh: THREE.InstancedMesh }[][] = []; private wheelM: THREE.InstancedMesh[][] = []; private pool: THREE.InstancedMesh; private streets: Arc[]; private rnd = Math.random;
  constructor(private map: CityMap, max: number) {
    this.streets = map.arcs.filter((a) => a.edge.cls < 6 && a.edge.len > 12);
    const base = carMaterials(), paint = () => lit(paintMaterial(0xffffff) as THREE.MeshPhysicalMaterial, { reach: 11 });
    base.glass.opacity = 0.88; base.head.emissiveIntensity = 0;
    const lamp = { head: base.head, tail: base.tail, brake: base.brake } as Record<string, THREE.Material>;
    const wrapM = (g: THREE.BufferGeometry, m: THREE.Material, n: number, sh: boolean) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; this.group.add(o); return o; };
    for (const spec of CARS) {
      const parts = buildBody(spec, false), dark: THREE.BufferGeometry[] = [], list: { part: string; mesh: THREE.InstancedMesh }[] = [];
      for (const k of Object.keys(parts) as Part[]) { const g = parts[k]!; if (['trim', 'gap', 'inner', 'cabin'].includes(k)) { dark.push(g); continue; } if (k === 'plate' || k === 'plateRear') { g.deleteAttribute('uv'); list.push({ part: k, mesh: wrapM(g, base.lampBowl, max, false) }); continue; }
        const m = k === 'paint' ? paint() : lamp[k] ?? base[k as keyof typeof base]; const mesh = wrapM(g, m, max, k === 'paint' || k === 'glass'); if (k === 'glass') mesh.renderOrder = 2; if (k === 'paint' || k === 'brake') mesh.setColorAt(0, new THREE.Color(1, 1, 1)); list.push({ part: k, mesh }); }
      list.push({ part: 'dark', mesh: wrapM(mergeGeometries(dark)!, base.trim, max, true) }); this.meshes.push(list);
      const w = buildWheel(spec, false); this.wheelM.push([wrapM(mergeGeometries([w.tyre, w.dark])!, base.tyre, max * 4, false), wrapM(w.rim, base.rim, max * 4, false)]);
    }
    // City bus: green and white, eleven metres.
    const B = (l: number, h: number, w: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(l, h, w).translate(x, y, z).toNonIndexed(); g.deleteAttribute('uv'); return g; };
    const busParts: [string, THREE.BufferGeometry, THREE.Material][] = [
      ['paint', mergeGeometries([B(11.4, 1.15, 2.5, 0, 0.95, 0), B(11.4, 0.42, 2.5, 0, 2.92, 0), B(3.6, 0.28, 1.6, -1.6, 3.24, 0)])!, lit(new THREE.MeshStandardMaterial({ color: 0x1f8a58, roughness: 0.35 }), { reach: 11 })],
      ['glass', B(11.3, 1.22, 2.44, 0, 2.12, 0), lit(new THREE.MeshStandardMaterial({ color: 0x141d21, roughness: 0.08, metalness: 0.5, emissive: 0xffe0a8, emissiveIntensity: 0.0 }), { reach: 11 })],
      ['white', mergeGeometries([B(11.42, 0.16, 2.52, 0, 1.44, 0), ...[-4.2, -1.4, 1.4, 4.2].map((x) => B(0.14, 1.24, 2.5, x, 2.12, 0))])!, lit(new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.4 }), { reach: 11 })],
      ['head', mergeGeometries([B(0.06, 0.2, 0.4, 5.7, 0.85, 0.9), B(0.06, 0.2, 0.4, 5.7, 0.85, -0.9)])!, base.head], ['brake', mergeGeometries([B(0.06, 0.36, 0.2, -5.71, 1.1, 1.05), B(0.06, 0.36, 0.2, -5.71, 1.1, -1.05)])!, base.brake],
      ['dark', mergeGeometries([B(11, 0.3, 2.3, 0, 0.36, 0), B(0.05, 0.3, 1.7, 5.71, 2.9, 0)])!, base.trim]];
    this.meshes.push(busParts.map(([part, g, m]) => { const mesh = wrapM(g, m, 12, part === 'paint'); if (part === 'paint' || part === 'brake') mesh.setColorAt(0, new THREE.Color(1, 1, 1)); return { part, mesh }; }));
    const bw = buildWheel({ ...CARS[1], wheelRadius: 0.48 }, false); this.wheelM.push([wrapM(mergeGeometries([bw.tyre, bw.dark])!, base.tyre, 48, false), wrapM(bw.rim, base.rim, 48, false)]);
    // Headlight pools on the asphalt after dark.
    const pg = new THREE.PlaneGeometry(13, 5.5).rotateX(-Math.PI / 2).translate(8.6, 0.05, 0); this.pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }), max + 12); this.pool.frustumCulled = false; this.pool.count = 0; this.group.add(this.pool);
    this.mats = base;
  }
  private mats: ReturnType<typeof carMaterials>;
  private choose(a: Arc): Arc | null {
    const h = along(a, a.edge.len).h, o = a.out.filter((b) => b.edge.cls !== SERVICE && b.edge.cls < 6); if (!o.length) return null;
    const w = o.map((b) => { const t = Math.abs(wrap(along(b, 1).h - h)); return (t > 2.2 ? 0.02 : t < 0.4 ? 5 : 1.5) * (b.edge.cls <= a.edge.cls ? 2 : 1); }); let q = this.rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < o.length; i++) if ((q -= w[i]) <= 0) return o[i]; return o[0];
  }
  private spawn(px: number, pz: number, fx: number, fz: number, first: boolean) {
    for (let t = 0; t < 30; t++) {
      const a = this.streets[(this.rnd() * this.streets.length) | 0], s = this.rnd() * a.edge.len, lane = (this.rnd() * a.lanes) | 0, p = along(a, s, laneOffset(a, lane)), dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      if (d > 330 || d < (first ? 22 : 90)) continue; if (!first && d < 230 && (dx * fx + dz * fz) / d > 0.35) continue; if (Math.abs(p.x) > 1380 || Math.abs(p.z) > 1380) continue; if (this.cars.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 13)) continue;
      const bus = a.edge.cls <= 2 && this.rnd() < 0.07 && this.cars.filter((c) => c.kind === BUS).length < 6, q = this.rnd(), kind = bus ? BUS : q < 0.34 ? 0 : q < 0.78 ? 1 : 2, sp = CARS[Math.min(kind, 2)];
      this.cars.push({ kind, x: p.x, z: p.z, yaw: p.h, v: first ? 6 : 9, vx: 0, vz: 0, spin: 0, stun: 0, arcs: [a], lanes: [bus ? 0 : lane], s, color: COLORS[(this.rnd() * COLORS.length) | 0], wait: 0, brake: false, turn: 0, cruise: 0.78 + this.rnd() * 0.3, roll: 0, len: bus ? 11.4 : sp.length, wid: bus ? 2.5 : sp.width, mass: bus ? 9000 : sp.mass, steer: 0 }); return;
    }
  }
  reset() { this.cars.length = 0; }
  update(dt: number, time: number, me: CarBody) {
    const fx = Math.cos(me.yaw), fz = Math.sin(me.yaw); if (!this.enabled) this.cars.length = 0;
    for (let i = this.cars.length - 1; i >= 0; i--) if (Math.hypot(this.cars[i].x - me.x, this.cars[i].z - me.z) > 380) this.cars.splice(i, 1);
    if (this.enabled) { const first = this.cars.length === 0; for (let n = 0; n < (first ? this.target : 1) && this.cars.length < this.target; n++) this.spawn(me.x, me.z, fx, fz, first); }
    for (const c of this.cars) this.drive(c, dt, time, me);
  }
  /** Point on the planned path, `d` metres ahead of the car. */
  private ahead(c: TrafficCar, d: number) { let s = c.s + d, i = 0; while (i < c.arcs.length - 1 && s > c.arcs[i].edge.len) { s -= c.arcs[i].edge.len; i++; } return along(c.arcs[i], s, laneOffset(c.arcs[i], c.lanes[i])); }
  private drive(c: TrafficCar, dt: number, time: number, me: CarBody) {
    if (c.stun > 0) { // shoved: slide to rest, then rejoin
      c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.spin * dt; const k = Math.exp(-dt * 2.2); c.vx *= k; c.vz *= k; c.spin *= k; c.stun -= dt; c.brake = true; c.v = 0; for (const h of this.map.contacts(c.x, c.z, 1)) { c.x += h.nx * h.depth; c.z += h.nz * h.depth; } return;
    }
    let left = -c.s; for (const a of c.arcs) left += a.edge.len;
    while (left < 70) { const n = this.choose(c.arcs[c.arcs.length - 1]); if (!n) break; const pl = c.lanes[c.lanes.length - 1], pa = c.arcs[c.arcs.length - 1], t = wrap(along(n, 1).h - along(pa, pa.edge.len).h); c.arcs.push(n); c.lanes.push(c.kind === BUS || t > 0.6 ? 0 : t < -0.6 ? n.lanes - 1 : Math.min(n.lanes - 1, Math.round((pl / Math.max(1, pa.lanes - 1)) * (n.lanes - 1)) || Math.min(pl, n.lanes - 1))); left += n.edge.len; }
    // Desired speed: limit, bends, red lights, whatever stands in the way.
    let want = (Math.min(c.arcs[0].edge.speed, c.kind === BUS ? 45 : 62) / 3.6) * c.cruise, gap = 1e3, other = 0; const reach = 10 + c.v * 2.4, h0 = this.ahead(c, 1).h; c.turn = 0;
    for (let d = 6; d < Math.max(20, reach); d += 5) { const t = wrap(this.ahead(c, d).h - h0); if (Math.abs(t) > 0.3) { want = Math.min(want, Math.max(3.2, 13 - Math.abs(t) * 8) + d * 0.16); if (Math.abs(t) > 0.5 && d < 34) c.turn = Math.sign(t); } }
    { let q = -c.s; for (const a of c.arcs) { if (a.signal) { const d = q + a.signal.s - c.len / 2 - 1.6; if (d > -1.5 && d < reach + 12) { const col = signalColor(a.signal.group, a.signal.phase, time); if (col === 'red' || (col === 'amber' && d > c.v * 1.3)) gap = Math.min(gap, Math.max(0.01, d)); } } q += a.edge.len; if (q > reach) break; } if (left < 8) gap = Math.min(gap, left); }
    const front = c.len / 2, patience = c.wait > 7;
    const test = (x: number, z: number, vx: number, vz: number, r: number, half: number, isMe: boolean) => {
      const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > (reach + 12) ** 2) return; const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); if (dx * cy + dz * sy < front * 0.4) return;
      for (let d = 2; d < reach + front; d += 2.2) { const p = this.ahead(c, d), e = Math.hypot(p.x - x, p.z - z); if (e < r) { const al = vx * Math.cos(p.h) + vz * Math.sin(p.h), cross = Math.abs(-vx * Math.sin(p.h) + vz * Math.cos(p.h)); if (patience && !isMe && (al < 1 || cross > 1)) return; const g = Math.max(0.01, d - front - half - (isMe ? 0.6 : 0)); if (g < gap) { gap = g; other = Math.max(0, al); } return; } }
    };
    for (const o of this.cars) if (o !== c) { const L = o.len / 2; test(o.x, o.z, Math.cos(o.yaw) * o.v, Math.sin(o.yaw) * o.v, 1.75, L, false); if (o.kind === BUS) { test(o.x - Math.cos(o.yaw) * 4, o.z - Math.sin(o.yaw) * 4, Math.cos(o.yaw) * o.v, Math.sin(o.yaw) * o.v, 1.9, 1.7, false); test(o.x + Math.cos(o.yaw) * 4, o.z + Math.sin(o.yaw) * 4, Math.cos(o.yaw) * o.v, Math.sin(o.yaw) * o.v, 1.9, 1.7, false); } }
    const [mvx, mvz] = me.worldVelocity(); test(me.x, me.z, mvx, mvz, 2.0, me.spec.length / 2, true);
    const dv = c.v - other, s0 = 2.2, star = s0 + Math.max(0, c.v * 1.15 + (c.v * dv) / (2 * Math.sqrt(1.7 * 2.6))); let acc = 1.7 * (1 - Math.pow(c.v / Math.max(0.5, want), 4) - (gap < 900 ? (star / Math.max(0.3, gap)) ** 2 : 0)); acc = Math.max(-8, Math.min(1.7, acc));
    c.brake = acc < -0.7 || c.v < 0.2; c.v = Math.max(0, c.v + acc * dt); if (gap < 0.5) c.v = 0; c.wait = c.v < 0.4 ? c.wait + dt : Math.max(0, c.wait - dt * 3);
    c.s += c.v * dt; while (c.arcs.length > 1 && c.s > c.arcs[0].edge.len) { c.s -= c.arcs[0].edge.len; c.arcs.shift(); c.lanes.shift(); }
    // Follow the path with a pursuit point, which rounds the corners.
    const look = Math.min(9, 3.4 + c.v * 0.42) + (c.kind === BUS ? 3 : 0), p = this.ahead(c, look), want2 = Math.atan2(p.z - c.z, p.x - c.x), err = wrap(want2 - c.yaw), dist = Math.hypot(p.x - c.x, p.z - c.z), wb = c.kind === BUS ? 5.6 : 2.5;
    const steer = Math.max(-0.75, Math.min(0.75, Math.atan2(2 * wb * Math.sin(err), dist))); c.steer += (steer - c.steer) * Math.min(1, dt * 9); c.yaw += ((c.v * Math.tan(c.steer)) / wb) * dt; c.x += Math.cos(c.yaw) * c.v * dt; c.z += Math.sin(c.yaw) * c.v * dt;
    const q = this.ahead(c, 0), lag = (c.x - q.x) * Math.cos(q.h) + (c.z - q.z) * Math.sin(q.h); c.s = Math.max(0, c.s + Math.max(-1, Math.min(1, lag)) * dt * 1.2); if (Math.hypot(q.x - c.x, q.z - c.z) > 14) { c.x = q.x; c.z = q.z; c.yaw = q.h; }
    c.roll += (c.v * dt) / 0.3;
  }
  /** Bumper contact between the player's car and the traffic. Returns the hardest closing speed. */
  collide(me: CarBody): number {
    let hard = 0; const R = 0.92, mine = [-1, 0, 1].map((k) => k * (me.spec.length / 2 - R * 0.9));
    for (const c of this.cars) {
      const reach = (me.spec.length + c.len) / 2 + 1; if (Math.abs(c.x - me.x) > reach || Math.abs(c.z - me.z) > reach) continue; const r = c.wid / 2, n = c.kind === BUS ? 5 : 3;
      for (let j = 0; j < n; j++) { const o = (j / (n - 1) - 0.5) * (c.len - 2 * r * 0.95), ox = c.x + Math.cos(c.yaw) * o, oz = c.z + Math.sin(c.yaw) * o;
        for (const q of mine) { const x = me.x + Math.cos(me.yaw) * q, z = me.z + Math.sin(me.yaw) * q, dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz), sum = r + R * me.spec.width / 1.84; if (d >= sum || d < 1e-3) continue;
          const nx = dx / d, nz = dz / d, cvx = c.stun > 0 ? c.vx : Math.cos(c.yaw) * c.v, cvz = c.stun > 0 ? c.vz : Math.sin(c.yaw) * c.v, hit = me.collide(ox + nx * r, oz + nz * r, nx, nz, sum - d, cvx, cvz, c.mass);
          c.x -= nx * (sum - d) * 0.4; c.z -= nz * (sum - d) * 0.4; if (hit > 0.8) { const j2 = (hit * 1.18 * me.spec.mass) / (me.spec.mass + c.mass); c.vx = cvx - nx * j2; c.vz = cvz - nz * j2; c.spin = Math.max(-2.2, Math.min(2.2, ((ox - c.x) * -nz - (oz - c.z) * -nx) * -j2 * 0.28)); c.stun = 1.6 + hit * 0.25; hard = Math.max(hard, hit); } } }
    }
    return hard;
  }
  render(time: number) {
    const night = city.night.value, n = this.meshes.map(() => 0), m = new THREE.Matrix4(), w = new THREE.Matrix4(), col = new THREE.Color(), e = new THREE.Euler(), l = new THREE.Matrix4(); let pools = 0; void time;
    for (const c of this.cars) {
      const k = c.kind, i = n[k]++; if (k === BUS && i >= 12) continue; m.makeRotationY(-c.yaw).setPosition(c.x, 0, c.z);
      for (const { part, mesh } of this.meshes[k]) { mesh.setMatrixAt(i, m); if (part === 'paint' && k !== BUS) mesh.setColorAt(i, col.set(c.color)); if (part === 'brake') mesh.setColorAt(i, c.brake ? col.setRGB(1, 1, 1) : col.setRGB(0.4, 0.4, 0.4)); }
      const wb = k === BUS ? 5.8 : CARS[k].wheelbase, tr = k === BUS ? 2.2 : CARS[k].track, wr = k === BUS ? 0.48 : CARS[k].wheelRadius; let j = 0;
      for (const fx of [1, -1]) for (const s of [1, -1]) { e.set(0, (fx > 0 ? -c.steer : 0) + (s < 0 ? Math.PI : 0), -c.roll * (s > 0 ? 1 : -1) * (0.3 / wr), 'YXZ'); w.makeRotationFromEuler(e).setPosition((fx * wb) / 2, wr, (s * tr) / 2); l.multiplyMatrices(m, w); for (const o of this.wheelM[k]) o.setMatrixAt(i * 4 + j, l); j++; }
      if (night > 0.2) this.pool.setMatrixAt(pools++, m);
    }
    this.meshes.forEach((list, k) => { for (const { mesh } of list) { mesh.count = n[k]; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; } for (const o of this.wheelM[k]) { o.count = n[k] * 4; o.instanceMatrix.needsUpdate = true; } });
    this.pool.count = pools; this.pool.instanceMatrix.needsUpdate = true; (this.pool.material as THREE.MeshBasicMaterial).opacity = night * 0.5;
    this.mats.head.emissiveIntensity = night * 6; this.mats.tail.emissiveIntensity = night * 1.6; this.mats.brake.emissiveIntensity = 1.2 + night;
  }
}
