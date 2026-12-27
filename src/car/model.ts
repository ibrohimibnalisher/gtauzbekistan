import * as THREE from 'three';
import { buildBody, buildWheel, type Part, type Parts } from './body';
import { bakedSeat, type Seat } from './baked';
import { DamageLook } from './damage';
import { DESIGNS, type Design, type Drawn } from './designs';
import { lit } from '../world/light';
import type { CarSpec } from './specs';

const M = THREE.MeshStandardMaterial;
/** Materials shared by every car; paint is made per car or tinted per instance. */
export function carMaterials() {
  const lamp = (color: number, emissive: number) => lit(new M({ color, emissive, emissiveIntensity: 0, roughness: 0.12, metalness: 0.1 }), { reach: 11 }), solid = (o: THREE.MeshStandardMaterialParameters) => lit(new M(o), { reach: 11 });
  return {
    trim: solid({ color: 0x0a0b0c, roughness: 0.75, envMapIntensity: 0.5 }),
    gap: solid({ color: 0x050607, roughness: 0.9 }),
    inner: solid({ color: 0x3a3b3e, roughness: 0.95 }),
    cabin: new M({ side: THREE.DoubleSide, color: 0x57524c, roughness: 0.9, emissive: 0x8f8a82, emissiveIntensity: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0c1416, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }),
    /** The clear cover of a headlamp. */
    lens: new THREE.MeshPhysicalMaterial({ color: 0xe8eef2, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false }),
    chrome: solid({ color: 0xd5d9dc, roughness: 0.16, metalness: 1 }),
    lampBowl: solid({ side: THREE.DoubleSide, color: 0xb9c2c8, roughness: 0.14, metalness: 0.75 }),
    /** Bare grey plastic. */
    silver: solid({ color: 0x8b8e90, roughness: 0.55, metalness: 0.2 }),
    head: lamp(0xf5f7f8, 0xfff1d8), tail: lamp(0x8d0f12, 0xff1a10), brake: lamp(0xa81417, 0xff1408), reverse: lamp(0xe6e6e2, 0xffffff),
    amberL: lamp(0xd87414, 0xff8a00), amberR: lamp(0xd87414, 0xff8a00),
    tyre: solid({ color: 0x141416, roughness: 0.88 }), rim: solid({ color: 0xc4c9cd, roughness: 0.3, metalness: 0.85 }), dark: solid({ color: 0x0c0d0e, roughness: 0.95 }),
  };
}
export type CarMats = ReturnType<typeof carMaterials>;
export const paintMaterial = (color: number) => lit(new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.0 }), { reach: 11 });

let plateNo = 0;
export function plateTexture(text = ['01', ['A 217 KT', 'B 904 OA', 'H 555 TK'][plateNo++ % 3]]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d')!;
  g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(5, 5, 502, 102);
  g.fillStyle = '#111'; g.font = '700 74px "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(text[0], 62, 59); g.fillRect(112, 5, 4, 102); g.fillText(text[1], 285, 59, 300);
  g.fillStyle = '#1da1c9'; g.fillRect(452, 26, 40, 9); g.fillStyle = '#fff'; g.fillRect(452, 36, 40, 7); g.fillStyle = '#2f9e44'; g.fillRect(452, 44, 40, 9);
  g.fillStyle = '#111'; g.font = '700 28px Arial'; g.fillText('UZ', 472, 76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export interface LightState { low: boolean; high: boolean; brake: boolean; reverse: boolean; left: boolean; right: boolean }

/** The driver's place in a car of our own drawing. */
const drawnSeat = (d: Design): Seat => ({ eye: d.eye, gauges: [d.hoodRear - 0.462, d.screen.y0 - 0.09, 0.12, 0.33], reach: d.hoodRear - 0.54, ready: false, wheel: null });

/** The detailed car the player drives or looks at in the menu. */
export class CarModel {
  readonly group = new THREE.Group();
  /** Everything that leans on the springs. */
  readonly body = new THREE.Group();
  readonly mats = carMaterials();
  readonly paint: THREE.MeshPhysicalMaterial;
  readonly wheels: THREE.Group[] = [];
  readonly spinners: THREE.Group[] = [];
  readonly steering = new THREE.Group();
  readonly eye: THREE.Vector3;
  private cluster = document.createElement('canvas'); private clusterTex: THREE.CanvasTexture; private last = '';
  private bezel: THREE.Mesh;
  /** Dents, scratches and broken lamps. */
  readonly damage: DamageLook;
  constructor(readonly spec: CarSpec, color: number, parts: Parts = buildBody(spec, true)) {
    const seat = bakedSeat(spec) ?? drawnSeat(DESIGNS[spec.id as Drawn]); this.eye = new THREE.Vector3(...seat.eye);
    this.paint = paintMaterial(color); if (seat.ready) { this.paint.side = THREE.DoubleSide; this.paint.shadowSide = THREE.BackSide; } // from inside a model one sees the back of its sheet metal
    const plate = lit(new M({ map: plateTexture(), roughness: 0.5 }), { reach: 11 });
    for (const k of Object.keys(parts) as Part[]) {
      const mat = k === 'paint' ? this.paint : k === 'plate' || k === 'plateRear' ? plate : this.mats[k];
      const m = new THREE.Mesh(parts[k], mat);
      m.castShadow = k === 'paint' || k === 'trim' || k === 'glass'; m.receiveShadow = k !== 'glass' && k !== 'lens'; if (k === 'glass' || k === 'lens') m.renderOrder = 3;
      m.name = k; this.body.add(m);
    }
    this.group.add(this.body); this.damage = new DamageLook(spec, this.body, this.paint);
    const w = buildWheel(spec, true);
    for (const [ax, s] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) {
      const pivot = new THREE.Group(), spin = new THREE.Group();
      for (const k of ['tyre', 'rim', 'dark'] as const) { const m = new THREE.Mesh(w[k], this.mats[k]); m.castShadow = k === 'tyre'; m.receiveShadow = true; spin.add(m); }
      if (s < 0) spin.rotation.y = Math.PI; const holder = new THREE.Group(); holder.add(spin); pivot.add(holder);
      pivot.position.set((ax * spec.wheelbase) / 2, spec.wheelRadius, (s * spec.track) / 2); this.group.add(pivot); this.wheels.push(pivot); this.spinners.push(holder);
    }
    // Steering wheel and live instruments.
    const { x: ex, y: ey, z: ez } = this.eye, R = 0.185, col = new THREE.Group();
    if (seat.wheel) { const { geometry, at, turn } = seat.wheel; this.steering.add(new THREE.Mesh(geometry, this.mats.trim)); col.position.set(...at); col.rotation.setFromRotationMatrix(turn); col.add(this.steering); } else {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0155, 12, 48), this.mats.trim), boss = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.045, 24).rotateX(Math.PI / 2), this.mats.trim);
      this.steering.add(rim, boss);
      for (const a of [0, Math.PI, -Math.PI / 2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(R - 0.03, 0.03, 0.014), this.mats.trim); s.position.set(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, 0); s.rotation.z = a; this.steering.add(s); }
      col.position.set(Math.min(seat.reach, ex + 0.56), ey - 0.33, ez); col.rotation.set(0, -Math.PI / 2, 0); const tilt = new THREE.Group(); tilt.rotation.x = -0.42; tilt.add(this.steering); col.add(tilt);
    }
    this.body.add(col);
    this.cluster.width = 512; this.cluster.height = 208; this.clusterTex = new THREE.CanvasTexture(this.cluster); this.clusterTex.colorSpace = THREE.SRGBColorSpace;
    const [gx, gy, lean, width] = seat.gauges;
    this.bezel = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.406), new THREE.MeshBasicMaterial({ map: this.clusterTex, toneMapped: false }));
    this.bezel.position.set(gx, gy, ez); this.bezel.rotation.y = -Math.PI / 2; this.bezel.rotateX(-lean); this.body.add(this.bezel);
    this.gauges(0, 0, 'N', 0.7, { low: false, high: false, brake: false, reverse: false, left: false, right: false }, false);
  }
  setColor(c: number) { this.paint.color.set(c); }
  gauges(kmh: number, rpm: number, gear: string, fuel: number, l: LightState, night: boolean) {
    const key = [kmh | 0, (rpm / 60) | 0, gear, l.low, l.high, l.left, l.right, night].join(); if (key === this.last) return; this.last = key;
    const g = this.cluster.getContext('2d')!, W = 512, H = 208, ink = night ? '#ffd9a0' : '#f2efe6';
    g.fillStyle = night ? '#0a1c20' : '#0d1113'; g.fillRect(0, 0, W, H);
    const dial = (cx: number, max: number, val: number, step: number, lab: (v: number) => string, red = Infinity) => {
      const R = 88, a0 = Math.PI * 0.78, a1 = Math.PI * 2.22, cy = 108; g.lineWidth = 3; g.font = '600 17px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let v = 0; v <= max + 0.01; v += step / 2) { const a = a0 + ((a1 - a0) * v) / max, major = Math.abs(v / step - Math.round(v / step)) < 0.01; g.strokeStyle = v >= red ? '#ff4a36' : ink; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R - (major ? 14 : 8)), cy + Math.sin(a) * (R - (major ? 14 : 8))); g.stroke(); if (major) { g.fillStyle = ink; g.fillText(lab(v), cx + Math.cos(a) * (R - 28), cy + Math.sin(a) * (R - 28)); } }
      const a = a0 + (a1 - a0) * Math.min(1.02, val / max); g.strokeStyle = '#ff7a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14); g.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill();
    };
    dial(108, 8, rpm / 1000, 1, (v) => String(v), this.spec.redline / 1000);
    const max = this.spec.topSpeed > 200 ? 260 : this.spec.topSpeed > 160 ? 220 : 160; dial(404, max, kmh, 20, (v) => String(v));
    g.fillStyle = ink; g.font = '700 44px Arial'; g.fillText(gear, 256, 74); g.font = '600 15px Arial'; g.fillText('km/h', 404, 172); g.fillText('x1000', 108, 172);
    g.fillStyle = '#3a4448'; g.fillRect(216, 150, 80, 9); g.fillStyle = fuel < 0.15 ? '#ff4a36' : ink; g.fillRect(216, 150, 80 * fuel, 9);
    const tri = (x: number, s: number, on: boolean) => { g.fillStyle = on ? '#35e06a' : '#26302f'; g.beginPath(); g.moveTo(x + s * 14, 30); g.lineTo(x, 18); g.lineTo(x, 42); g.fill(); }; tri(226, -1, l.left); tri(286, 1, l.right);
    g.fillStyle = l.high ? '#4aa0ff' : l.low ? '#35e06a' : '#26302f'; g.beginPath(); g.arc(256, 118, 8, 0, 7); g.fill();
    this.clusterTex.needsUpdate = true;
  }
  lights(l: LightState, night: number) {
    const m = this.mats, running = l.low || l.high;
    m.head.emissiveIntensity = l.high ? 9 : l.low ? 5 : 0; m.tail.emissiveIntensity = running ? 1.4 : 0; m.brake.emissiveIntensity = l.brake ? 6 : running ? 1 : 0;
    m.reverse.emissiveIntensity = l.reverse ? 3 : 0; m.amberL.emissiveIntensity = l.left ? 5 : 0; m.amberR.emissiveIntensity = l.right ? 5 : 0;
    m.cabin.emissiveIntensity = 0.16 - night * 0.12;
  }
  /** Glass seen from the driver's seat should barely darken the road. */
  cabinView(on: boolean) { const g = this.body.getObjectByName('glass'); if (g) g.castShadow = !on; this.mats.glass.opacity = on ? 0.1 : 0.62; this.mats.glass.envMapIntensity = on ? 0.25 : 1.5; }
}
