import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cockpit } from './cockpit';
import { DamageLook } from './damage';
import type { ReadyCar } from './ready';
import { lit } from '../world/light';
import type { CarSpec } from './specs';

const M = THREE.MeshStandardMaterial;
/** Materials of a car. Its parts bring their own colours; paint is made per car or tinted per instance. */
export function carMaterials() {
  const side = THREE.DoubleSide, solid = (o: THREE.MeshStandardMaterialParameters) => lit(new M({ side, ...o }), { reach: 11 }), lamp = (emissive: number) => solid({ vertexColors: true, emissive, emissiveIntensity: 0, roughness: 0.12, metalness: 0.1 });
  return {
    skin: solid({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.6 }), gloss: solid({ vertexColors: true, roughness: 0.3 }), chrome: solid({ vertexColors: true, roughness: 0.18, metalness: 1 }),
    cabin: new M({ side, vertexColors: true, roughness: 0.9, emissive: 0x8f8a82, emissiveIntensity: 0 }), steer: solid({ vertexColors: true, roughness: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0c1416, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 1.5, side, depthWrite: false }),
    /** The clear cover of a headlamp. */
    lens: new THREE.MeshPhysicalMaterial({ color: 0xe8eef2, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false }),
    head: lamp(0xfff1d8), tail: lamp(0xff1a10), brake: lamp(0xff1408), reverse: lamp(0xffffff), amberL: lamp(0xff8a00), amberR: lamp(0xff8a00),
  };
}
export type CarMats = ReturnType<typeof carMaterials>;
export const paintMaterial = (color: number) => lit(new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.0 }), { reach: 11 });
export const pictureMaterial = (map: THREE.Texture) => lit(new M({ map, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), { reach: 11 });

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

/** The car the player drives or looks at in the menu. */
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
  /** Lamps for models whose own cannot be told from their pictures. */
  private spots: { front?: THREE.Mesh; rear?: THREE.Mesh } = {};
  private cluster = document.createElement('canvas'); private clusterTex: THREE.CanvasTexture | null = null; private last = '';
  /** A plain driver's place, for models that have none, and what of the model gets in its way. */
  private place: THREE.Group | null = null; private hidden: THREE.Object3D[] = []; private shell: THREE.Material[] = [];
  /** Dents, scratches and broken lamps. */
  readonly damage: DamageLook;
  constructor(readonly spec: CarSpec, color: number, { meta, pieces, pictures }: ReadyCar) {
    this.eye = new THREE.Vector3(...meta.eye);
    this.paint = paintMaterial(color); this.paint.side = THREE.DoubleSide; this.paint.shadowSide = THREE.BackSide; // from inside one sees the back of the sheet metal
    const maps = Object.fromEntries(Object.entries(pictures).map(([k, map]) => [k, pictureMaterial(map)])), of = (part: string): THREE.Material => part === 'paint' ? this.paint : maps[part] ?? this.mats[part as keyof CarMats] ?? this.mats.skin;
    this.shell = [this.paint, this.mats.skin, this.mats.gloss, this.mats.chrome, ...Object.values(maps)];
    for (const { on, part, geometry } of pieces) {
      if (on !== 'body' || part === 'steer') continue; const clear = part === 'glass' || part === 'lens', m = new THREE.Mesh(geometry, of(part));
      m.castShadow = part === 'paint' || part === 'skin' || part === 'glass' || part in pictures; m.receiveShadow = !clear; if (clear) m.renderOrder = 3;
      m.name = part; this.body.add(m); if (clear || part === 'cabin' || meta.cockpit === 'alone') this.hidden.push(m);
    }
    const plate = lit(new M({ map: plateTexture(), roughness: 0.5 }), { reach: 11 });
    meta.plates.forEach(([x, y], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11).rotateY(i ? -Math.PI / 2 : Math.PI / 2).translate(x, y, 0), plate); m.name = i ? 'plateRear' : 'plate'; this.body.add(m); });
    this.group.add(this.body); this.damage = new DamageLook(spec, this.body, [this.paint, this.mats.skin, this.mats.gloss, this.mats.chrome, this.mats.cabin, ...Object.values(maps)], this.mats.glass);
    const spot = ([x, y, z]: [number, number, number], s: 1 | -1, color: number) => { const m = new THREE.Mesh(mergeGeometries([1, -1].map((k) => new THREE.CircleGeometry(0.07, 20).rotateY((s * Math.PI) / 2).translate(x, y, k * z)))!, new THREE.MeshBasicMaterial({ color, toneMapped: false })); m.visible = false; this.body.add(m); return m; };
    if (meta.glow) this.spots.front = spot(meta.glow, 1, 0xfff4dc); if (meta.glowback) this.spots.rear = spot(meta.glowback, -1, 0xff2010);
    const two = pieces.some((p) => p.on === 'wheel1');
    meta.axles.forEach((x, i) => { for (const s of [-1, 1]) {
      const pivot = new THREE.Group(), spin = new THREE.Group(), holder = new THREE.Group();
      for (const p of pieces) if (p.on === (two && i ? 'wheel1' : 'wheel0')) { const m = new THREE.Mesh(p.geometry, of(p.part)); m.castShadow = m.receiveShadow = true; spin.add(m); }
      if (s < 0) spin.rotation.y = Math.PI; holder.add(spin); pivot.add(holder); pivot.position.set(x, meta.radius, (s * meta.track) / 2); this.group.add(pivot); this.wheels.push(pivot); this.spinners.push(holder);
    } });
    const col = new THREE.Group(), wheel = pieces.filter((p) => p.part === 'steer');
    if (meta.steering && wheel.length) { for (const p of wheel) this.steering.add(new THREE.Mesh(p.geometry, this.mats.steer)); col.position.set(...meta.steering.at); col.rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...(meta.steering.axes.map((v) => new THREE.Vector3(...v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]))); col.add(this.steering); this.body.add(col); }
    if (meta.cockpit) { this.place = cockpit(spec, this.eye, this.steering, this.instruments(0.3)); this.place.visible = false; this.body.add(this.place); }
    else if (meta.gauges) { const [x, y, lean, width] = meta.gauges, g = this.instruments(width); g.position.set(x, y, this.eye.z); g.rotation.y = -Math.PI / 2; g.rotateX(-lean); this.body.add(g); }
    this.gauges(0, 0, 'N', 0.7, { low: false, high: false, brake: false, reverse: false, left: false, right: false }, false);
  }
  /** The live dials, on a plate that faces the driver. */
  private instruments(width: number) {
    this.cluster.width = 512; this.cluster.height = 208; this.clusterTex = new THREE.CanvasTexture(this.cluster); this.clusterTex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.406), new THREE.MeshBasicMaterial({ map: this.clusterTex, toneMapped: false }));
  }
  setColor(c: number) { this.paint.color.set(c); }
  gauges(kmh: number, rpm: number, gear: string, fuel: number, l: LightState, night: boolean) {
    if (!this.clusterTex) return; const key = [kmh | 0, (rpm / 60) | 0, gear, l.low, l.high, l.left, l.right, night].join(); if (key === this.last) return; this.last = key;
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
    if (this.spots.front) this.spots.front.visible = running; if (this.spots.rear) { this.spots.rear.visible = running || l.brake; (this.spots.rear.material as THREE.MeshBasicMaterial).color.setHex(l.brake ? 0xff2010 : 0x8a0c08); }
  }
  /** Glass seen from the driver's seat should barely darken the road. */
  cabinView(on: boolean, bonnet = false) {
    const g = this.body.getObjectByName('glass'); if (g) { g.castShadow = !on; g.visible = !bonnet && !(on && this.place); } this.mats.glass.opacity = on ? 0.1 : 0.62; this.mats.glass.envMapIntensity = on ? 0.25 : 1.5;
    if (!this.place || this.place.visible === on) return;
    // A model without a cabin is only a shell: seen from inside, its walls make way for the plain driver's place, and all of it does ('alone') where something would stand in the way.
    this.place.visible = on; for (const o of this.hidden) o.visible = !on; for (const m of this.shell) { m.side = on ? THREE.FrontSide : THREE.DoubleSide; m.needsUpdate = true; }
  }
  /** Frees what belongs to this car alone; its meshes are freed by `unload` in ready.ts. */
  dispose() { this.damage.dispose(); for (const m of [this.paint, ...this.shell, ...Object.values(this.mats)]) m.dispose(); this.clusterTex?.dispose(); }
}
