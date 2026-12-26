import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FUELS, type FuelKind } from './career/rules';
import { drawPlaceIcon } from './place-icons';
import { LOT, type Place, type PlaceKind } from './places';
import { city, lit } from './world/light';
import { canvas, tex } from './world/textures';

const Std = THREE.MeshStandardMaterial;
const FLAME = 0xe2552b, CREAM = 0xf3ecdc, STEEL = 0x5b666b, DARK = 0x161c1f, CONCRETE = 0x9c988d, LAMP = 0xfff0cf;
const HOSE: Record<FuelKind, number> = { petrol: 0xffb627, propane: 0x3f9ad6, methane: 0x57c285 };
const paint = (g: THREE.BufferGeometry, hex: number) => {
  const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex); n.deleteAttribute('uv');
  n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return n;
};
const box = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => paint(new THREE.BoxGeometry(l, h, w).translate(x, y, z), hex);

/** A model: painted parts, parts that glow after dark, flat signs, and the ground of the lot. x runs along the street, z away from it. */
interface Model { body: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[]; signs: { face: HTMLCanvasElement; at: THREE.BufferGeometry[] }[]; ground: THREE.BufferGeometry }

/** Alanga ("flame"), a fuel brand that exists only in this game. */
function station(): Model {
  const body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], mid = LOT.island, roof = { l: 12, w: 6.4, y: 4.75 };
  body.push(box(roof.l, 0.5, roof.w, 0, roof.y, mid, CREAM), box(roof.l + 0.12, 0.16, roof.w + 0.12, 0, roof.y - 0.3, mid, FLAME), box(9.8, 0.16, 1.3, 0, 0.2, mid, CREAM));
  for (const x of [-4.6, 4.6]) body.push(box(0.36, 4.5, 0.36, x, 2.3, mid, CREAM), box(0.42, 0.9, 0.42, x, 0.6, mid, FLAME));
  for (const x of [-3, 0, 3]) for (const z of [-1.7, 1.7]) glow.push(box(1.7, 0.05, 0.5, x, roof.y - 0.4, mid + z, LAMP));
  for (const x of [-2, 2]) {
    body.push(box(0.9, 1.75, 0.6, x, 1.12, mid, CREAM), box(0.96, 0.14, 0.66, x, 2.02, mid, FLAME), box(0.96, 0.22, 0.66, x, 0.36, mid, STEEL));
    for (const s of [-1, 1]) {
      body.push(box(0.66, 0.34, 0.02, x, 1.6, mid + s * 0.31, DARK)); glow.push(box(0.5, 0.18, 0.02, x, 1.61, mid + s * 0.322, 0x9fe8c0));
      (Object.keys(HOSE) as FuelKind[]).forEach((kind, i) => body.push(box(0.13, 0.32, 0.12, x + (i - 1) * 0.24, 1.1, mid + s * 0.34, HOSE[kind]), box(0.035, 0.62, 0.035, x + (i - 1) * 0.24, 0.72, mid + s * 0.36, DARK)));
    }
  }
  // The cashier's kiosk at the back of the lot.
  body.push(box(6.6, 2.7, 1.7, 0, 1.45, 8.2, CREAM), box(6.8, 0.18, 1.9, 0, 2.86, 8.2, FLAME), box(6.62, 0.3, 1.72, 0, 0.3, 8.2, STEEL), box(0.95, 2, 0.05, 2.3, 1.2, 7.34, DARK));
  glow.push(box(3.9, 1.15, 0.05, -0.9, 1.6, 7.34, 0xffd9a0)); for (const x of [-2.2, -0.9, 0.4]) body.push(box(0.06, 1.15, 0.07, x, 1.6, 7.33, STEEL));
  // The price board beside the kerb, seen from both directions.
  body.push(box(0.34, 5.9, 1.4, 7, 3.05, 1.05, CREAM), box(0.4, 0.5, 1.46, 7, 0.35, 1.05, STEEL), box(0.4, 0.12, 1.46, 7, 6.04, 1.05, FLAME));
  const board = canvas(256, 1024, (g) => {
    g.fillStyle = '#e2552b'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#f3ecdc'; g.fillRect(0, 300, 256, 724); flame(g, 128, 118, 82, '#f3ecdc'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px "Russo One", sans-serif'; g.fillStyle = '#f3ecdc'; g.fillText('ALANGA', 128, 256, 236);
    ([['BENZIN', 'petrol'], ['PROPAN', 'propane'], ['METAN', 'methane']] as const).forEach(([name, kind], i) => { const y = 330 + i * 226; g.fillStyle = '#161c1f'; g.fillRect(14, y, 228, 206); g.fillStyle = `#${HOSE[kind].toString(16).padStart(6, '0')}`; g.fillRect(14, y, 228, 62); g.fillStyle = '#161c1f'; g.font = '400 42px "Russo One", sans-serif'; g.fillText(name, 128, y + 34, 210); g.fillStyle = '#f7f1e2'; g.font = '400 112px "Russo One", sans-serif'; g.fillText(String(FUELS[kind].price), 128, y + 140, 210); });
  });
  const name = canvas(1024, 96, (g) => { g.fillStyle = '#e2552b'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#f3ecdc'; g.font = '400 74px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALANGA', 540, 52); flame(g, 340, 48, 36, '#f3ecdc'); });
  const plate = (w: number, h: number, turn: number, x: number, y: number, z: number) => new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z);
  return {
    body, glow, ground: new THREE.BoxGeometry(LOT.length, 0.12, LOT.depth - 0.25).translate(0, 0.09, (LOT.depth + 0.25) / 2),
    signs: [
      { face: board, at: [plate(1.3, 5.2, -Math.PI / 2, 6.82, 3.35, 1.05), plate(1.3, 5.2, Math.PI / 2, 7.18, 3.35, 1.05)] },
      { face: name, at: [plate(5.2, 0.48, Math.PI, 0, roof.y, mid - roof.w / 2 - 0.02), plate(5.2, 0.48, -Math.PI / 2, -roof.l / 2 - 0.02, roof.y, mid), plate(5.2, 0.48, Math.PI / 2, roof.l / 2 + 0.02, roof.y, mid)] },
    ],
  };
}
function flame(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = color; g.beginPath(); g.moveTo(0.05, -1); g.bezierCurveTo(0.2, -0.5, 0.75, -0.2, 0.7, 0.35); g.bezierCurveTo(0.66, 0.8, 0.35, 1, 0, 1); g.bezierCurveTo(-0.4, 1, -0.7, 0.75, -0.7, 0.3); g.bezierCurveTo(-0.7, -0.05, -0.45, -0.2, -0.38, -0.5); g.bezierCurveTo(-0.15, -0.35, 0.05, -0.55, 0.05, -1); g.fill(); g.restore();
}
/** What is built at each kind of place. A kind without a model still gets its mark in the air. */
const MODELS: Partial<Record<PlaceKind, () => Model>> = { station };

/** The buildings of roadside places and the marks floating above them. */
export class PlaceView {
  readonly group = new THREE.Group();
  private readonly glow = new Std({ vertexColors: true, roughness: 0.5, emissive: 0xffe2b0, emissiveIntensity: 0 });
  private readonly signs: THREE.MeshStandardMaterial[] = []; private readonly marks: THREE.Sprite[] = [];
  constructor(places: readonly Place[]) {
    const body = lit(new Std({ vertexColors: true, roughness: 0.6 }), { reach: 12 }), ground = lit(new Std({ color: CONCRETE, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    for (const kind of new Set(places.map((p) => p.kind))) {
      const here = places.filter((p) => p.kind === kind), at = here.filter((p) => p.heading !== undefined), m = MODELS[kind]?.();
      if (m && at.length) {
        this.stand(mergeGeometries(m.body)!, body, at); this.stand(mergeGeometries(m.glow)!, this.glow, at); this.stand(m.ground, ground, at);
        for (const s of m.signs) { const map = tex(s.face, true, false), mat = new Std({ map, roughness: 0.55, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0 }); this.signs.push(mat); this.stand(mergeGeometries(s.at)!, mat, at); }
      }
      const icon = new THREE.SpriteMaterial({ map: tex(canvas(128, 128, (g) => { g.translate(64, 56); g.fillStyle = '#12282c'; g.beginPath(); g.moveTo(-22, 34); g.lineTo(0, 70); g.lineTo(22, 34); g.fill(); drawPlaceIcon(g, kind, 46); }), true, false), transparent: true, depthWrite: false, toneMapped: false, fog: false });
      for (const p of here) { const o = new THREE.Sprite(icon), side = p.heading === undefined ? 0 : LOT.island; o.position.set(p.x - Math.sin(p.heading ?? 0) * side, 0, p.z + Math.cos(p.heading ?? 0) * side); o.renderOrder = 8; this.marks.push(o); this.group.add(o); }
    }
  }
  private stand(g: THREE.BufferGeometry, mat: THREE.Material, at: readonly Place[]) {
    const o = new THREE.InstancedMesh(g, mat, at.length), m = new THREE.Matrix4(); at.forEach((p, i) => o.setMatrixAt(i, m.makeRotationY(-p.heading!).setPosition(p.x, 0, p.z)));
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o);
  }
  /** Marks keep a readable size from afar and are gone once the car is there. */
  update(eye: THREE.Vector3, time: number, marked: boolean) {
    const n = city.night.value; this.glow.emissiveIntensity = 0.1 + n * 1.1; for (const s of this.signs) s.emissiveIntensity = 0.05 + n * 0.75;
    for (const o of this.marks) { const d = Math.hypot(o.position.x - eye.x, o.position.z - eye.z); o.visible = marked && d > 16 && d < 500; const size = Math.min(12, Math.max(1.6, d * 0.045)); o.scale.setScalar(size); o.position.y = 6.2 + size * 0.6 + Math.sin(time * 2) * 0.12; }
  }
}
