import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Checkpoint } from './career/checkpoints';
import { city, lit } from './world/light';
import { glowTexture } from './world/textures';

const Std = THREE.MeshStandardMaterial;
const TEAL = 0x128a96, GOLD = 0xffb627, STEEL = 0x59646a, CREAM = 0xf0eadb, DARK = 0x14191c;
/** Seconds of the double flash, and the height of its source on each kind of post. */
const FLASH = 0.42, LAMP: Record<Checkpoint['kind'], number> = { camera: 4.66, radar: 1.5 };

const paint = (g: THREE.BufferGeometry, hex: number) => {
  const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), count = n.attributes.position.count;
  n.deleteAttribute('uv'); n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
  return n;
};
const box = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => paint(new THREE.BoxGeometry(l, h, w).translate(x, y, z), hex);
const tube = (r: number, h: number, y: number, hex: number) => paint(new THREE.CylinderGeometry(r, r, h, 14).translate(0, y, 0), hex);
/** A round part on the front, which looks towards -x. */
const round = (r: number, depth: number, x: number, y: number, z: number, hex: number) => paint(new THREE.CylinderGeometry(r, r, depth, 20).rotateZ(Math.PI / 2).translate(x, y, z), hex);

/** Painted parts, and parts that glow after dark. Both kinds look towards -x and stand on y = 0. */
const PARTS: Record<Checkpoint['kind'], () => { body: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[]; sign: number }> = {
  // A mast with a hooded head: one large eye for the plate, one small for the light.
  camera: () => ({
    body: [tube(0.2, 1.1, 0.55, TEAL), tube(0.09, 4.4, 2.2, STEEL), box(1.2, 0.62, 0.92, 0, 4.66, 0, CREAM), box(1.5, 0.08, 1.08, -0.14, 5.01, 0, TEAL), box(0.04, 0.5, 0.8, -0.61, 4.66, 0, DARK), round(0.2, 0.14, -0.67, 4.68, 0.17, STEEL), round(0.155, 0.15, -0.68, 4.68, 0.17, 0x2b4f7a), round(0.08, 0.12, -0.66, 4.78, -0.2, STEEL)],
    glow: [box(0.05, 0.14, 0.3, -0.62, 4.52, -0.2, GOLD), tube(0.207, 0.14, 0.92, GOLD), tube(0.207, 0.14, 0.58, GOLD)],
    sign: 3.6,
  }),
  // A pillar with a dark window and two eyes side by side.
  radar: () => ({
    body: [box(0.62, 0.16, 0.78, 0, 0.08, 0, STEEL), box(0.46, 1.8, 0.6, 0, 1.02, 0, TEAL), box(0.54, 0.1, 0.68, 0, 1.96, 0, CREAM), box(0.03, 0.62, 0.46, -0.235, 1.5, 0, DARK), round(0.085, 0.06, -0.26, 1.62, 0.11, 0x2b4f7a), round(0.085, 0.06, -0.26, 1.62, -0.11, 0x2b4f7a), tube(0.045, 0.7, 2.3, STEEL)],
    glow: [box(0.04, 0.09, 0.34, -0.245, 1.34, 0, GOLD), box(0.475, 0.1, 0.615, 0, 0.95, 0, GOLD), box(0.475, 0.1, 0.615, 0, 0.7, 0, GOLD), box(0.475, 0.1, 0.615, 0, 0.45, 0, GOLD)],
    sign: 2.75,
  }),
};

function limitTexture(limit: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#d3222a'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.fill();
  g.fillStyle = '#15191b'; g.font = '400 54px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(limit), 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** The posts of cameras and radars, each with the limit it enforces, and the flash when one writes a fine. */
export class CheckpointView {
  readonly group = new THREE.Group();
  private readonly glow = new Std({ vertexColors: true, roughness: 0.5, emissive: GOLD, emissiveIntensity: 0 });
  private readonly signs: THREE.MeshStandardMaterial[] = [];
  private readonly burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xeaf4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  private left = 0;
  constructor(private readonly all: readonly Checkpoint[]) {
    const body = lit(new Std({ vertexColors: true, roughness: 0.45, metalness: 0.15 }), { reach: 14 });
    for (const kind of ['camera', 'radar'] as const) {
      const at = all.filter((c) => c.kind === kind), parts = PARTS[kind]();
      this.stand(mergeGeometries(parts.body)!, body, at); this.stand(mergeGeometries(parts.glow)!, this.glow, at);
      for (const limit of new Set(at.map((c) => c.limit))) {
        const map = limitTexture(limit), face = new Std({ map, roughness: 0.6, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0 }), plate = new THREE.CircleGeometry(0.36, 28).rotateY(-Math.PI / 2).translate(-0.125, parts.sign, 0);
        this.signs.push(face); this.stand(plate, face, at.filter((c) => c.limit === limit));
      }
      this.stand(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 28).rotateZ(Math.PI / 2).translate(-0.1, parts.sign, 0), new Std({ color: STEEL, roughness: 0.6 }), at);
    }
    this.burst.visible = false; this.burst.renderOrder = 7; this.group.add(this.burst);
  }
  /** Turned towards the middle of the traffic that comes to the line. */
  private facing(c: Checkpoint) { return Math.atan2(c.post.z - (c.z - Math.sin(c.heading) * 22), c.post.x - (c.x - Math.cos(c.heading) * 22)); }
  private stand(g: THREE.BufferGeometry, mat: THREE.Material, at: readonly Checkpoint[]) {
    const o = new THREE.InstancedMesh(g, mat, at.length), m = new THREE.Matrix4();
    at.forEach((c, i) => o.setMatrixAt(i, m.makeRotationY(-this.facing(c)).setPosition(c.post.x, 0.1, c.post.z)));
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o);
  }
  flash(id: string) {
    const c = this.all.find((q) => q.id === id); if (!c) return;
    const a = this.facing(c); this.burst.position.set(c.post.x - Math.cos(a) * 0.9, LAMP[c.kind] + 0.1, c.post.z - Math.sin(a) * 0.9); this.left = FLASH;
  }
  update(dt: number) {
    const n = city.night.value; this.glow.emissiveIntensity = 0.12 + n * 0.9; for (const s of this.signs) s.emissiveIntensity = n * 0.55;
    // Two pulses: a short one and the main one.
    const t = FLASH - this.left, power = this.left <= 0 ? 0 : t < 0.08 ? 0.6 : t < 0.14 ? 0 : 1 - (t - 0.14) / (FLASH - 0.14);
    this.burst.visible = power > 0; this.burst.scale.setScalar(3 + power * 7); this.burst.material.opacity = power; this.left -= dt;
  }
}
