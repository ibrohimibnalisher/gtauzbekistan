import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildBody, buildWheel, type Part } from './car/body';
import { carById } from './car/specs';
import { FUELS, type FuelKind } from './career/rules';
import { sign } from './i18n';
import { drawPlaceIcon, PLACE_LOOKS } from './place-kinds';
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

const brand = (kind: PlaceKind) => PLACE_LOOKS[kind].brand.toUpperCase();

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
    g.fillStyle = '#e2552b'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#f3ecdc'; g.fillRect(0, 300, 256, 724); flame(g, 128, 118, 82, '#f3ecdc'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px "Russo One", sans-serif'; g.fillStyle = '#f3ecdc'; g.fillText(brand('station'), 128, 256, 236);
    (Object.keys(HOSE) as FuelKind[]).forEach((kind, i) => { const y = 330 + i * 226; g.fillStyle = '#161c1f'; g.fillRect(14, y, 228, 206); g.fillStyle = `#${HOSE[kind].toString(16).padStart(6, '0')}`; g.fillRect(14, y, 228, 62); g.fillStyle = '#161c1f'; g.font = '400 42px "Russo One", sans-serif'; g.fillText(sign(kind), 128, y + 34, 210); g.fillStyle = '#f7f1e2'; g.font = '400 112px "Russo One", sans-serif'; g.fillText(String(FUELS[kind].price), 128, y + 140, 210); });
  });
  const name = canvas(1024, 96, (g) => { g.fillStyle = '#e2552b'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#f3ecdc'; g.font = '400 74px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(brand('station'), 540, 52); flame(g, 340, 48, 36, '#f3ecdc'); });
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
/** Sozgar ("the one who puts things right"), a workshop that exists only in this game: three bays, the middle one open with a car on the lift. */
function workshop(): Model {
  const WALL = 0xd9dcd6, TEAL = 0x1f6b72, ORANGE = 0xffa045, body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], front = 4.95, back = 8.85, deep = back - front, mid = (front + back) / 2, high = 3.9;
  body.push(box(14, high, 0.2, 0, high / 2 + 0.1, back - 0.1, WALL), box(14.3, 0.22, deep + 0.3, 0, high + 0.2, mid, TEAL), box(14.06, 0.95, 0.24, 0, high - 0.35, front + 0.06, TEAL), box(14.1, 0.1, 0.28, 0, high - 0.86, front + 0.06, ORANGE));
  for (const x of [-6.8, -2.3, 2.3, 6.8]) body.push(box(0.4, high, deep, x, high / 2 + 0.1, mid, WALL), box(0.44, 0.8, 0.1, x, 0.5, front - 0.02, ORANGE));
  for (const x of [-4.55, 4.55]) { body.push(box(4.1, 3, 0.1, x, 1.6, front + 0.25, STEEL)); for (let y = 0.35; y < 3; y += 0.36) body.push(box(4.1, 0.05, 0.14, x, y, front + 0.24, DARK)); glow.push(box(2.6, 0.34, 0.04, x, 2.28, front + 0.17, 0xffdca6)); }
  // The open bay: tools on the back wall, lamps under the ceiling, a car up on two posts.
  body.push(box(4.2, 0.05, deep, 0, 0.17, mid, STEEL), box(3.4, 1, 0.5, 0, 0.6, back - 0.5, ORANGE), box(3.5, 0.08, 0.56, 0, 1.12, back - 0.5, DARK)); for (const x of [-1.3, -0.8, -0.3, 0.3, 0.8, 1.3]) body.push(box(0.09, 0.5 + 0.2 * Math.abs(x), 0.05, x, 1.85, back - 0.24, STEEL));
  for (const x of [-1, 1]) { glow.push(box(0.18, 0.06, 2.6, x * 1.5, 3.28, mid, LAMP)); body.push(box(0.24, 2.9, 0.3, x * 1.45, 1.6, mid - 0.2, ORANGE), box(0.8, 0.1, 0.16, x * 0.98, 1.22, mid - 0.2, DARK)); for (const z of [-1, 0.95]) body.push(paint(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 18).rotateZ(Math.PI / 2).translate(x * 0.64, 1.3, mid - 0.2 + z), DARK)); }
  body.push(box(1.42, 0.5, 3.2, 0, 1.6, mid - 0.2, 0xb7352c), box(1.2, 0.42, 1.7, 0, 2.05, mid, DARK), box(1.22, 0.06, 1.5, 0, 2.28, mid, 0xb7352c), box(1.44, 0.14, 0.08, 0, 1.45, front + 0.15, DARK)); for (const x of [-0.5, 0.5]) body.push(box(0.26, 0.15, 0.05, x, 1.66, front + 0.15, CREAM));
  // Old tyres in front of a wall between two bays.
  for (const [x, n] of [[-2.35, 4], [6.75, 3], [-6.75, 2]] as const) for (let i = 0; i < n; i++) body.push(paint(new THREE.TorusGeometry(0.23, 0.1, 8, 18).rotateX(Math.PI / 2).translate(x + (i % 2) * 0.04, 0.26 + i * 0.19, front - 0.32), DARK));
  body.push(box(0.3, 1.7, 3.3, -5.6, high + 1.35, mid - 0.2, TEAL), box(0.36, 0.1, 3.36, -5.6, high + 2.22, mid - 0.2, ORANGE), box(0.12, 0.4, 0.12, -5.6, high + 0.4, mid - 1.4, STEEL), box(0.12, 0.4, 0.12, -5.6, high + 0.4, mid + 1, STEEL));
  const board = canvas(1024, 512, (g) => { g.fillStyle = '#1f6b72'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#ffa045'; g.fillRect(0, 376, 1024, 136); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ecdc'; g.font = '400 208px "Russo One", sans-serif'; g.fillText(brand('workshop'), 512, 200, 960); g.fillStyle = '#161c1f'; g.font = '400 100px "Russo One", sans-serif'; g.fillText(sign('workshop'), 512, 450, 900); });
  const name = canvas(1024, 96, (g) => { g.fillStyle = '#1f6b72'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#f3ecdc'; g.font = '400 74px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(brand('workshop'), 512, 52); });
  const plate = (w: number, h: number, turn: number, x: number, y: number, z: number) => new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z);
  return {
    body, glow, ground: new THREE.BoxGeometry(LOT.length, 0.12, LOT.depth - 0.25).translate(0, 0.09, (LOT.depth + 0.25) / 2),
    signs: [{ face: board, at: [plate(3.2, 1.6, -Math.PI / 2, -5.77, high + 1.35, mid - 0.2), plate(3.2, 1.6, Math.PI / 2, -5.43, high + 1.35, mid - 0.2)] }, { face: name, at: [plate(7.4, 0.7, Math.PI, 0, high - 0.35, front - 0.09)] }],
  };
}
/** One of our cars as painted parts, standing along the street. */
function parked(id: string, x: number, y: number, z: number, color: number): THREE.BufferGeometry[] {
  const spec = carById(id), put = (g: THREE.BufferGeometry, hex: number) => paint(g.translate(x, y, z), hex), w = buildWheel(spec, false);
  const COLOR: Partial<Record<Part, number>> = { paint: color, glass: 0x1a262b, chrome: 0xc3c9cc, head: 0xe8ecee, lampBowl: 0xb9c2c8, tail: 0x8d0f12, brake: 0x8d0f12, amberL: 0xd87414, amberR: 0xd87414, reverse: CREAM, plate: CREAM, plateRear: CREAM };
  const wheels = [-1, 1].flatMap((ax) => [-1, 1].flatMap((s) => ([[w.tyre, DARK], [w.rim, 0xb4babe], [w.dark, DARK]] as const).map(([g, hex]) => { const o = g.clone(); if (s < 0) o.rotateY(Math.PI); return put(o.translate((ax * spec.wheelbase) / 2, spec.wheelRadius, (s * spec.track) / 2), hex); })));
  return [...Object.entries(buildBody(spec, false)).map(([k, g]) => put(g, COLOR[k as Part] ?? DARK)), ...wheels];
}
/** Jilov ("the reins"), a showroom that exists only in this game: an open hall with two cars on show. */
function showroom(): Model {
  const WALL = 0xeef1f0, NAVY = 0x1c3557, SKY = 0x7cc7ff, body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], front = 4.95, back = 8.85, deep = back - front, mid = (front + back) / 2, high = 3.7;
  body.push(box(14, high, 0.2, 0, high / 2 + 0.1, back - 0.1, WALL), box(14.4, 0.24, deep + 0.4, 0, high + 0.2, mid, WALL), box(14.42, 0.8, 0.24, 0, high - 0.1, front - 0.05, NAVY), box(14.46, 0.09, 0.28, 0, high - 0.53, front - 0.05, SKY), box(14, 0.16, deep, 0, 0.18, mid, 0xc9cfd0));
  for (const x of [-6.9, 6.9]) body.push(box(0.2, high, deep, x, high / 2 + 0.1, mid, WALL)); body.push(box(0.12, high, 0.12, 0, high / 2 + 0.1, front + 0.1, STEEL), box(13.6, 0.5, 0.05, 0, 1.9, back - 0.23, NAVY));
  for (const x of [-3.45, 3.45]) { body.push(box(5.6, 0.14, 2.5, x, 0.33, mid + 0.1, NAVY)); glow.push(box(5.62, 0.04, 2.52, x, 0.36, mid + 0.1, SKY), box(5, 0.05, 0.16, x, high + 0.03, mid - 0.7, LAMP), box(5, 0.05, 0.16, x, high + 0.03, mid + 0.7, LAMP)); }
  body.push(...parked('naqsh', -3.4, 0.4, mid + 0.1, 0xf4f4f1), ...parked('malibor', 3.55, 0.4, mid + 0.1, 0x7a1220));
  body.push(box(0.3, 1.7, 3.3, -5.6, high + 1.35, mid - 0.2, NAVY), box(0.36, 0.1, 3.36, -5.6, high + 2.22, mid - 0.2, SKY), box(0.12, 0.4, 0.12, -5.6, high + 0.4, mid - 1.4, STEEL), box(0.12, 0.4, 0.12, -5.6, high + 0.4, mid + 1, STEEL));
  const board = canvas(1024, 512, (g) => { g.fillStyle = '#1c3557'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#7cc7ff'; g.fillRect(0, 376, 1024, 136); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ecdc'; g.font = '400 230px "Russo One", sans-serif'; g.fillText(brand('showroom'), 512, 200, 960); g.fillStyle = '#161c1f'; g.font = '400 100px "Russo One", sans-serif'; g.fillText(sign('showroom'), 512, 450, 900); });
  const name = canvas(1024, 96, (g) => { g.fillStyle = '#1c3557'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#f3ecdc'; g.font = '400 74px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(brand('showroom'), 512, 52); });
  const plate = (w: number, h: number, turn: number, x: number, y: number, z: number) => new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z);
  return {
    body, glow, ground: new THREE.BoxGeometry(LOT.length, 0.12, LOT.depth - 0.25).translate(0, 0.09, (LOT.depth + 0.25) / 2),
    signs: [{ face: board, at: [plate(3.2, 1.6, -Math.PI / 2, -5.77, high + 1.35, mid - 0.2), plate(3.2, 1.6, Math.PI / 2, -5.43, high + 1.35, mid - 0.2)] }, { face: name, at: [plate(6, 0.56, Math.PI, 0, high - 0.2, front - 0.18)] }],
  };
}
/** What is built at each kind of place. A kind without a model still gets its mark in the air. */
const MODELS: Partial<Record<PlaceKind, () => Model>> = { station, workshop, showroom };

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
