import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CarModel } from './car/model';
import type { CarBody } from './car/physics';
import { SERVICES } from './taxi/rules';
import type { TaxiView } from './taxi/taxi';
import { PEOPLE } from './texts/taxi';
import { GOAL_COLORS } from './ui/taxi-look';
import { city, lit } from './world/light';
import { box, paint } from './world/painted';
import { canvas, tex } from './world/textures';

const SKIN = 0xc99a74, DARK = 0x20262b;
/** Coat, trousers, hair, and what the person wears on the head: nothing, a doʻppi, or a scarf. */
const LOOKS = [
  { coat: 0x2f6f8f, legs: 0x2a3138, hair: 0x1c1512, head: 'hair', woman: false }, { coat: 0xb7472f, legs: 0x3a4250, hair: 0x2b1b12, head: 'long', woman: true }, { coat: 0xe3cfa4, legs: 0x4a3b30, hair: 0x1c1512, head: 'doppi', woman: false }, { coat: 0x5b8a4e, legs: 0x23282d, hair: 0x5a3a1f, head: 'long', woman: true }, { coat: 0x6b4a8a, legs: 0x2d2f3a, hair: 0x3a2417, head: 'scarf', woman: true },
] as const;
interface Point { x: number; z: number }

/** Somebody made of simple rounded parts, 1.72 m tall, facing +x. */
class Person {
  readonly group = new THREE.Group(); private limbs: THREE.Mesh[]; private bag: THREE.Mesh; private walked = 0;
  constructor(look: (typeof LOOKS)[number], mat: THREE.Material) {
    const { coat, legs, hair, head } = look, round = (r: number, len: number, hex: number, x: number, y: number, z: number) => paint(new THREE.CapsuleGeometry(r, len, 5, 10).translate(x, y, z), hex), ball = (r: number, hex: number, x: number, y: number, z: number, sy = 1) => paint(new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1).translate(x, y, z), hex);
    const torso = paint(new THREE.CapsuleGeometry(0.17, 0.36, 6, 12).scale(0.8, 1, 1.18).translate(0, 1.13, 0), coat), parts = [torso, round(0.055, 0.06, SKIN, 0, 1.47, 0), ball(0.115, SKIN, 0.01, 1.6, 0, 1.14), ball(0.018, SKIN, 0.125, 1.59, 0), ...[-0.04, 0.04].map((z) => ball(0.014, DARK, 0.112, 1.62, z))];
    if (head === 'doppi') parts.push(ball(0.12, hair, -0.02, 1.625, 0, 1.05), paint(new THREE.CylinderGeometry(0.095, 0.122, 0.085, 4).rotateY(Math.PI / 4).translate(0, 1.735, 0), DARK), paint(new THREE.CylinderGeometry(0.099, 0.103, 0.02, 4).rotateY(Math.PI / 4).translate(0, 1.72, 0), 0xf3ecdc));
    else parts.push(ball(0.127, hair, -0.028, 1.635, 0, 1.1), ...(head === 'long' ? [round(0.085, 0.16, hair, -0.07, 1.5, 0)] : head === 'scarf' ? [ball(0.135, 0x9c2f3f, -0.03, 1.62, 0, 1.16), round(0.09, 0.05, 0x9c2f3f, -0.01, 1.45, 0)] : []));
    const body = new THREE.Mesh(mergeGeometries(parts)!, mat); body.castShadow = true; this.group.add(body);
    const limb = (geos: THREE.BufferGeometry[], y: number, z: number) => { const m = new THREE.Mesh(mergeGeometries(geos)!, mat); m.position.set(0, y, z); m.castShadow = true; this.group.add(m); return m; };
    this.limbs = [-1, 1].flatMap((s) => [limb([round(0.075, 0.6, legs, 0, -0.38, 0), box(0.24, 0.09, 0.1, 0.05, -0.8, 0, DARK)], 0.85, s * 0.09), limb([round(0.05, 0.4, coat, 0, -0.24, 0), ball(0.05, SKIN, 0.01, -0.52, 0)], 1.36, s * 0.245)]);
    this.bag = new THREE.Mesh(mergeGeometries([box(0.3, 0.32, 0.3, 0.3, 1.02, 0, 0xff9a62), box(0.31, 0.05, 0.31, 0.3, 1.1, 0, 0xf3ecdc)])!, mat); this.bag.castShadow = true; this.group.add(this.bag);
  }
  /** Stands or walks there, `y` above the road. */
  put(at: Point, y: number, dt: number, face: number, bag: boolean, time: number) {
    const g = this.group, d = Math.hypot(at.x - g.position.x, at.z - g.position.z), walking = g.visible && dt > 0 && d / dt > 0.2 && d < 1; if (walking) this.walked += d;
    const turn = walking ? Math.atan2(at.z - g.position.z, at.x - g.position.x) : face, swing = walking ? Math.sin(this.walked * 4.2) * 0.55 : 0; g.position.set(at.x, y, at.z); g.rotation.y = -turn; g.visible = true; this.bag.visible = bag;
    // Legs and arms in turn; somebody waiting for a taxi holds up an arm now and then.
    const [legL, armL, legR, armR] = this.limbs; legL.rotation.z = swing; legR.rotation.z = -swing; armL.rotation.z = bag ? 1.15 : -swing * 0.8; armR.rotation.z = bag ? 1.15 : walking ? swing * 0.8 : Math.max(0, Math.sin(time * 0.9)) ** 0.5 * 2.5;
  }
}

/** Passengers at the kerb, the mark where the taxi has to stop, and the sign on its roof. */
export class TaxiScene {
  readonly group = new THREE.Group();
  private people: Person[]; private who: Person | null = null; private stays: { person: Person; at: Point; bag: boolean; face: number; walk: number; to: Point } | null = null;
  private ring: THREE.Mesh; private beam: THREE.Mesh; private pin: THREE.Sprite; private paints: Record<'pickup' | 'dropoff', THREE.Color>; private pins: Record<'pickup' | 'dropoff', THREE.Texture>;
  private lamp = new THREE.Group(); private faces = new Map<string, THREE.MeshStandardMaterial>(); private roofs = new Map<string, THREE.Vector3>(); private last: { order: number; phase: string } = { order: 0, phase: '' }; private time = 0;
  constructor() {
    const mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { reach: 10 }); this.people = LOOKS.map((l) => new Person(l, mat)); for (const p of this.people) { p.group.visible = false; this.group.add(p.group); }
    const glow = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    const disc = canvas(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 20, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,.1)'); q.addColorStop(0.78, 'rgba(255,255,255,.16)'); q.addColorStop(0.8, 'rgba(255,255,255,1)'); q.addColorStop(0.93, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }), fade = canvas(4, 128, (g) => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), Object.assign(glow(), { map: tex(disc, true, false) })); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 7, 32, 1, true).translate(0, 3.5, 0), Object.assign(glow(), { map: tex(fade, true, false) }));
    this.paints = { pickup: new THREE.Color(GOAL_COLORS.pickup), dropoff: new THREE.Color(GOAL_COLORS.dropoff) };
    const pin = (color: string, path: string) => tex(canvas(128, 128, (g) => { g.translate(64, 56); g.fillStyle = '#12282c'; g.beginPath(); g.moveTo(-22, 34); g.lineTo(0, 70); g.lineTo(22, 34); g.fill(); g.fillStyle = color; g.strokeStyle = '#12282c'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); g.fill(); g.scale(2.5, 2.5); g.translate(-12, -12); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(path)); }), true, false);
    this.pins = { pickup: pin(GOAL_COLORS.pickup, 'M12 4.500a3.200 3.200 0 1 0 .01 0M5.500 20v-2.500a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5V20'), dropoff: pin(GOAL_COLORS.dropoff, 'M7 21V4h11l-2.800 4 2.800 4H7') };
    this.pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.pins.pickup, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.pin.renderOrder = 8; this.ring.renderOrder = this.beam.renderOrder = 3; this.group.add(this.ring, this.beam, this.pin);
    const plate = (turn: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.15).rotateY(turn)); m.position.set(Math.sin(turn) * 0.079, 0.115, 0); m.name = 'face'; return m; }, base = new THREE.Mesh(mergeGeometries([box(0.15, 0.17, 0.56, 0, 0.115, 0, 0xf3ecdc), box(0.19, 0.04, 0.6, 0, 0.02, 0, DARK)])!, lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), {})); base.castShadow = true;
    this.lamp.add(base, plate(Math.PI / 2), plate(-Math.PI / 2));
  }
  update(dt: number, taxi: TaxiView, car: CarBody, model: CarModel, eye: THREE.Vector3, playing: boolean) {
    this.time += dt; const s = taxi.shift, o = s?.order ?? null; this.sign(taxi, model); this.mark(taxi, eye, playing);
    const door = (kerb: Point) => { const side = (kerb.x - car.x) * -Math.sin(car.yaw) + (kerb.z - car.z) * Math.cos(car.yaw) < 0 ? -1 : 1, out = car.spec.width / 2 + 0.42, back = -0.55; return { x: car.x + Math.cos(car.yaw) * back - Math.sin(car.yaw) * out * side, z: car.z + Math.sin(car.yaw) * back + Math.cos(car.yaw) * out * side }; };
    const between = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }), look = (a: Point, b: Point) => Math.atan2(b.z - a.z, b.x - a.x);
    if (this.stays) { const t = this.stays; t.walk = Math.min(1, t.walk + dt / 1.6); t.person.put(between(t.at, t.to, t.walk), 0.14, dt, t.face, t.bag, 0); if (Math.hypot(t.to.x - car.x, t.to.z - car.z) > 45 || !playing) { t.person.group.visible = false; this.stays = null; } }
    const was = this.last; this.last = { order: o?.id ?? 0, phase: s?.phase ?? '' };
    // The order has just ended: whoever was seen last walks on to the pavement.
    if (this.who && (!o || o.id !== was.order)) { const p = this.who.group.position; if (this.stays) this.stays.person.group.visible = false; this.stays = this.who.group.visible ? { person: this.who, at: { x: p.x, z: p.z }, bag: false, face: -this.who.group.rotation.y, walk: 0, to: { x: p.x, z: p.z } } : null; this.who = null; }
    if (!o || !s || s.phase === 'offer') return;
    if (!this.who) { const own = this.people.filter((p, i) => LOOKS[i].woman === !(o.who % PEOPLE.length % 2) && p !== this.stays?.person); this.who = own[o.id % own.length]; }
    const who = this.who, food = o.kind === 'food', t = s.progress, show = (at: Point, face: number, bag = false, waves = false) => who.put(at, 0.14, dt, face, bag, waves ? this.time : 0);
    const to = o.to.kerb, from = o.from.kerb, there = Math.min(1, t * 2), home = Math.max(0, t * 2 - 1);
    // Somebody handing a bag over walks to the car and back; a passenger walks one way.
    if (s.phase === 'pickup') show(from, look(from, o.from), food, !food);
    else if (s.phase === 'boarding') { if (food) show(home ? between(door(from), from, home) : between(from, door(from), there), look(from, car), !home); else show(between(from, door(from), t), look(from, car)); }
    else if (s.phase === 'trip') { if (food && Math.hypot(to.x - car.x, to.z - car.z) < 260) show(to, look(to, o.to), false, true); else who.group.visible = false; }
    else if (s.phase === 'leaving') { if (food) show(home ? between(door(to), to, home) : between(to, door(to), there), look(to, car), !!home); else show(between(door(to), to, t), look(car, to)); }
    else if (s.phase === 'quit') { const side = { x: car.x - Math.sin(car.yaw) * 9, z: car.z + Math.cos(car.yaw) * 9 }, a = door(side); if (t > 0) show(between(a, side, t * 0.3), look(car, side)); else who.group.visible = false; }
    if (!playing) who.group.visible = false;
  }
  private mark(taxi: TaxiView, eye: THREE.Vector3, playing: boolean) {
    const { goal, shift } = taxi, on = !!goal && playing; this.ring.visible = this.beam.visible = this.pin.visible = on; if (!on) return;
    const kind = shift!.phase === 'pickup' || shift!.phase === 'boarding' ? 'pickup' : 'dropoff', d = Math.hypot(goal.x - eye.x, goal.z - eye.z), size = Math.min(14, Math.max(1.7, d * 0.05));
    for (const m of [this.ring, this.beam]) { m.position.set(goal.x, 0.03, goal.z); (m.material as THREE.MeshBasicMaterial).color.copy(this.paints[kind]); }
    // Up close the column would only tint the car.
    (this.beam.material as THREE.MeshBasicMaterial).opacity = Math.min(1, Math.max(0, (d - 12) / 16)); (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.75; this.ring.scale.setScalar(1 + Math.sin(this.time * 3) * 0.04);
    this.pin.material.map = this.pins[kind]; this.pin.scale.setScalar(size); this.pin.position.set(goal.x, 7 + size * 0.55 + Math.sin(this.time * 2) * 0.15, goal.z); this.pin.visible = d > 14;
  }
  /** Puts the lit sign on the highest point of the roof above the front seats. */
  private sign(taxi: TaxiView, model: CarModel) {
    const { service } = taxi.shift ?? { service: undefined }, l = this.lamp; if (!taxi.shift) { l.removeFromParent(); return; }
    if (l.parent !== model.body) {
      let at = this.roofs.get(model.spec.id);
      if (!at) { model.group.updateMatrixWorld(true); const top = model.body.localToWorld(new THREE.Vector3(model.eye.x - 0.25, 4, 0)), hit = new THREE.Raycaster(top, new THREE.Vector3(0, -1, 0), 0, 4).intersectObject(model.body, true)[0]; at = hit ? model.body.worldToLocal(hit.point.clone()).setZ(0) : new THREE.Vector3(model.eye.x - 0.25, model.spec.height, 0); this.roofs.set(model.spec.id, at); }
      l.position.copy(at); model.body.add(l);
    }
    const s = service ? SERVICES[service] : null, text = s?.kind === 'food' ? s.brand.toUpperCase() : 'TAKSI', color = s?.color ?? '#ffd23f', key = text + color; let mat = this.faces.get(key);
    if (!mat) { const map = tex(canvas(512, 148, (g) => { g.fillStyle = color; g.fillRect(0, 0, 512, 148); g.fillStyle = '#161c1f'; for (let i = 0; i < 16; i++) g.fillRect(i * 32, i % 2 ? 0 : 12, 32, 12); g.font = '400 98px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 88, 480); }), true, false); mat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, roughness: 0.5 }); this.faces.set(key, mat); }
    // Lit while free for the next order, like the lamp of a real taxi.
    mat.emissiveIntensity = (taxi.shift.order && taxi.shift.phase !== 'offer' ? 0.08 : 0.3) + city.night.value * 0.7; l.children.forEach((c) => { if (c.name === 'face') (c as THREE.Mesh).material = mat; });
  }
}
