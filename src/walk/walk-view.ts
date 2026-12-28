import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { li, sum } from '../i18n';
import { LOOKS, Person, type Look } from '../person';
import { CAST } from '../story/cast';
import { lit } from '../world/light';
import { box, paint } from '../world/painted';
import { boardColor } from '../world/shopfronts';
import { canvas, rng, tex } from '../world/textures';
import { GOODS } from './goods';
import { drawSuite } from './suite';
import type { Block, Room } from './room';
import type { Walker } from './walker';
import type { Venue } from '../world/venues';

const WOOD = 0xb98a5a, PALE = 0xe9e4d8, STEEL = 0x8b9499, DARK = 0x2a3036;
const PACKS = [0xd9473c, 0xf2b632, 0x3f8f57, 0x2f6fb3, 0xf3ecdc, 0xe07b2e, 0x7c4a99, 0x6fc3d6], CLOTH = [0x24548f, 0xa8322a, 0x3d6b45, 0x1c1f24, 0xe9e6dd, 0xc9a26a, 0x6b4a8a];
/** The coat the player starts in. */
export const FIRST_COAT = 0x566446;

/** The player's figure in the street, and the inside of the place they have entered as a scene of its own. */
export class WalkView {
  readonly group = new THREE.Group(); readonly room = new THREE.Scene(); private mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { reach: 10 }); private plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); private packs = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  private me!: Person; private double!: Person; private worn = -1; /** Gives a picture of the city as seen from upstairs. */ outlook: (() => THREE.Texture) | null = null; private built: Room | null = null; private shell: THREE.Group | null = null; private people: { person: Person; x: number; z: number; turn: number }[] = []; private up = 0; private time = 0;
  private readonly sun = new THREE.DirectionalLight(0xfff3df, 1.5); private readonly air = new THREE.HemisphereLight(0xffffff, 0xb9a88f, 2.1);
  constructor() {
    const { sun } = this; sun.position.set(-3, 12, 2); sun.target.position.set(0, 0, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; const c = sun.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 1; c.far = 30;
    this.room.add(this.air, sun, sun.target); this.room.background = new THREE.Color(0xcfdde2);
  }
  /** `coat` is what the player wears, `ground` how high the street is there. */
  update(dt: number, w: Walker | null, ground: number, coat: number) {
    this.time += dt; if (this.worn !== coat) this.dress(coat); const at = w?.inside ?? null;
    this.me.group.visible &&= !!w && !at; if (!w) return; if (this.built !== (at?.room ?? null)) this.build(at);
    if (!at) { this.up += (ground - this.up) * Math.min(1, dt * 12); this.me.put(w, this.up, dt, w.yaw, false, 0); return; }
    this.double.put(w, 0, dt, w.yaw, false, 0); for (const p of this.people) p.person.put(p, 0, dt, p.turn + Math.sin(this.time * 0.4 + p.x * 3) * 0.12, false, 0);
  }
  private dress(coat: number) {
    this.worn = coat; const look: Look = { ...CAST.jahongir.look, coat }, was = this.me?.group, seen = !!was?.visible; for (const p of [this.me, this.double]) p?.dispose();
    this.me = new Person(look, this.mat); this.double = new Person(look, this.plain); this.me.group.visible = seen; if (was) this.me.group.position.copy(was.position); this.group.add(this.me.group); this.room.add(this.double.group);
  }
  private build(at: { venue: Venue; room: Room } | null) {
    for (const p of this.people) p.person.dispose(); this.shell?.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material as THREE.MeshStandardMaterial; if (m !== this.plain && m !== this.packs) { m.map?.dispose(); m.dispose(); } if (o instanceof THREE.InstancedMesh) o.dispose(); } }); this.shell?.removeFromParent(); this.shell = null; this.people = []; this.built = at?.room ?? null; if (!at) return;
    const high = !!at.room.suite; this.sun.intensity = high ? 0.55 : 1.5; this.air.intensity = high ? 1.85 : 2.1; this.air.color.set(high ? 0xffeedb : 0xffffff); if (high) { this.shell = drawSuite(this.plain, this.outlook?.() ?? null); this.room.add(this.shell); return; }
    const { venue, room } = at, { width: W, depth: D, height: H } = room, g = (this.shell = new THREE.Group()), rnd = rng(venue.id + 1), tint = new THREE.Color(boardColor(venue)), wall = new THREE.Color(0xf1ece0).lerp(tint, 0.1).getHex(), accent = tint.getHex(), parts: THREE.BufferGeometry[] = [], add = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => parts.push(box(l, h, w, x, y, z, hex));
    const flat = (map: THREE.Texture, w: number, h: number, glow = 0) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...(glow ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow } : {}) }));
    // Tiles of 60 cm, each a little different.
    const wooden = venue.kind === 'cafe' || venue.kind === 'food' || venue.kind === 'clothes' || venue.kind === 'hotel', tile = tex(canvas(512, 512, (c) => { const n = wooden ? 8 : 4, s = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < (wooden ? 2 : n); j++) { const v = rnd() * 9 - 4; c.fillStyle = wooden ? `hsl(30 34% ${47 + v}%)` : `hsl(40 12% ${80 + v * 0.5}%)`; const h = wooden ? 256 : s; c.fillRect(i * s, j * h, s, h); c.strokeStyle = wooden ? 'rgba(50,28,12,.5)' : 'rgba(90,84,74,.45)'; c.lineWidth = 2; c.strokeRect(i * s, j * h, s, h); } })); tile.repeat.set(W / 2.4, D / 2.4); tile.anisotropy = 8;
    const floor = flat(tile, W, D); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, D / 2); floor.receiveShadow = true; g.add(floor);
    add(0.1, H, D, -W / 2 - 0.05, H / 2, D / 2, wall); add(0.1, H, D, W / 2 + 0.05, H / 2, D / 2, wall); add(W, H, 0.1, 0, H / 2, D + 0.05, wall); for (const s of [-1, 1]) add(0.03, 0.12, D, s * (W / 2 - 0.015), 0.06, D / 2, DARK), add(0.02, 0.3, D, s * (W / 2 - 0.01), H - 0.55, D / 2, accent);
    // The front is glass between posts, with the door in the middle.
    add(W, H - 2.7, 0.12, 0, (H + 2.7) / 2, -0.06, wall); for (const x of [-W / 2 + 0.1, -0.95, 0.95, W / 2 - 0.1]) add(0.14, 2.7, 0.12, x, 1.35, -0.06, DARK); for (const s of [-1, 1]) add(W / 2 - 1, 0.35, 0.12, s * (W / 4 + 0.45), 0.175, -0.06, DARK); add(0.05, 2.7, 0.08, 0, 1.35, -0.05, STEEL); add(1.7, 0.02, 0.9, 0, 0.01, 0.6, 0x4a4e50);
    const lamps: THREE.BufferGeometry[] = []; for (let z = 1.8; z < D; z += 2.7) for (let x = -W / 2 + 1.7; x < W / 2 - 0.8; x += 2.8) lamps.push(new THREE.BoxGeometry(1.2, 0.05, 0.32).translate(x, H - 0.03, z)); g.add(new THREE.Mesh(mergeGeometries(lamps)!, new THREE.MeshBasicMaterial({ color: 0xffffff })));
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2).translate(0, H, D / 2), new THREE.MeshStandardMaterial({ color: 0xf6f3ec, emissive: 0xffffff, emissiveIntensity: 0.25 })); g.add(roof);
    const goods: { x: number; y: number; z: number; w: number; h: number; d: number; hex: number }[] = []; for (const b of room.blocks) this.block(b, add, parts, goods, rnd, accent);
    if (goods.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.packs, goods.length), q = new THREE.Matrix4(), c = new THREE.Color(); goods.forEach((o, i) => { m.setMatrixAt(i, q.makeScale(o.w, o.h, o.d).setPosition(o.x, o.y, o.z)); m.setColorAt(i, c.set(o.hex)); }); m.castShadow = m.receiveShadow = true; g.add(m); }
    const body = new THREE.Mesh(mergeGeometries(parts)!, this.plain); body.castShadow = body.receiveShadow = true; g.add(body);
    // The name of the place on the wall opposite the door, in our own lettering, and the prices beside the till.
    const back = room.blocks.some((b) => b.z > D - 1 && b.what !== 'plant'), name = flat(tex(canvas(1024, 192, (c) => { c.fillStyle = '#' + new THREE.Color(accent).getHexString(); c.fillRect(0, 0, 1024, 192); c.fillStyle = '#fff8ea'; c.font = '400 104px "Russo One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(venue.sign, 512, 100, 960); }), true, false), Math.min(5, W - 2), Math.min(5, W - 2) * 0.1875, 0.35); name.rotation.y = Math.PI; name.position.set(0, back ? H - 0.65 : H - 0.8, D - 0.02); g.add(name);
    const list = GOODS[venue.kind]; if (list) { const right = room.till.x > 1, board = flat(tex(canvas(768, 420, (c) => { c.fillStyle = '#20282b'; c.fillRect(0, 0, 768, 420); c.font = '600 44px "Onest Variable", sans-serif'; c.textBaseline = 'middle'; list.slice(0, 5).forEach((o, i) => { c.textAlign = 'left'; c.fillStyle = '#f3ead7'; c.fillText(o.name[li()], 36, 60 + i * 74, 430); c.textAlign = 'right'; c.fillStyle = '#ffb627'; c.fillText(sum(o.price), 732, 60 + i * 74, 260); }); }), true, false), 1.9, 1.04, 0.5); if (right) { board.rotation.y = -Math.PI / 2; board.position.set(W / 2 - 0.02, 2.2, 3.1); } else { board.rotation.y = Math.PI; board.position.set(W / 2 - 1.3, 1.95, D - 0.02); } g.add(board); }
    const folk = [{ ...room.keeper, turn: Math.atan2(room.till.z - room.keeper.z, room.till.x - room.keeper.x) }, ...room.guests]; folk.forEach((f, i) => { const person = new Person(i ? LOOKS[(venue.id + i) % LOOKS.length] : { ...LOOKS[(venue.id >> 2) % 2], coat: accent }, this.plain); person.put(f, 0, 0, f.turn, false, 0); g.add(person.group); this.people.push({ person, ...f }); });
    this.room.add(g);
  }
  private block(b: Block, add: (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => void, parts: THREE.BufferGeometry[], goods: { x: number; y: number; z: number; w: number; h: number; d: number; hex: number }[], rnd: () => number, accent: number) {
    const { x, z, w, d, h } = b, along = w >= d, len = Math.max(w, d), deep = Math.min(w, d), put = (u: number, y: number, v: number, l: number, t: number, e: number, hex: number) => along ? add(l, t, e, x + u, y, z + v, hex) : add(e, t, l, x + v, y, z + u, hex);
    if (b.what === 'shelf' || b.what === 'fridge') {
      const cold = b.what === 'fridge', levels = Math.max(3, Math.round(h / 0.45)), step = (h - 0.2) / levels; put(0, h / 2, 0, len, h, 0.05, cold ? 0xdfe8ea : PALE); for (const s of [-1, 1]) put((s * len) / 2, h / 2, 0, 0.05, h, deep, cold ? STEEL : 0xc9c3b4); if (cold) put(0, h - 0.09, 0, len, 0.18, deep, accent);
      for (let i = 0; i < levels; i++) { const y = 0.12 + i * step; put(0, y, 0, len, 0.04, deep, PALE); for (const s of [-1, 1]) for (let u = -len / 2 + 0.15; u < len / 2 - 0.12;) { const hex = PACKS[(rnd() * PACKS.length) | 0], pw = 0.09 + rnd() * 0.1, ph = Math.min(step - 0.1, 0.14 + rnd() * 0.18); for (let k = 0; k < 4 && u < len / 2 - 0.12; k++, u += pw + 0.015) { const v = s * deep * 0.26; goods.push({ x: along ? x + u : x + v, y: y + 0.02 + ph / 2, z: along ? z + v : z + u, w: along ? pw : deep * 0.36, h: ph, d: along ? deep * 0.36 : pw, hex }); } } }
    } else if (b.what === 'rack') {
      for (const s of [-1, 1]) put(s * (len / 2 - 0.05), h / 2, 0, 0.05, h, 0.05, STEEL), put(s * (len / 2 - 0.05), 0.03, 0, 0.05, 0.05, deep, STEEL); put(0, h - 0.05, 0, len, 0.04, 0.04, STEEL); for (let u = -len / 2 + 0.2; u < len / 2 - 0.15; u += 0.11) put(u, h - 0.55, 0, 0.06, 0.85, 0.42, CLOTH[(rnd() * CLOTH.length) | 0]);
    } else if (b.what === 'screen') {
      put(0, 0.42, 0, len, 0.84, deep, PALE); for (let u = -len / 2 + 0.35; u < len / 2 - 0.2; u += 0.62) { put(u, 1.08, 0, 0.5, 0.32, 0.03, DARK); put(u, 1.08, -0.018, 0.46, 0.28, 0.005, PACKS[(rnd() * PACKS.length) | 0]); put(u, 0.88, 0, 0.16, 0.08, 0.12, STEEL); }
    } else if (b.what === 'counter') {
      put(0, (h - 0.06) / 2, 0, len, h - 0.06, deep, accent); put(0, h - 0.03, 0, len + 0.08, 0.06, deep + 0.08, WOOD); put(len * 0.3, h + 0.16, 0.05, 0.36, 0.28, 0.05, DARK); put(len * 0.3, h + 0.03, 0.05, 0.2, 0.05, 0.16, STEEL);
    } else if (b.what === 'table') { add(w, 0.05, d, x, h - 0.025, z, WOOD); add(0.07, h - 0.05, 0.07, x, h / 2, z, DARK); add(0.5, 0.03, 0.5, x, 0.015, z, DARK); parts.push(paint(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 14).translate(x + 0.18, h + 0.015, z + 0.1), 0xfbf8f0)); }
    else if (b.what === 'chair') { const s = b.turn ? 1 : -1; add(w * 0.86, 0.05, d * 0.86, x, 0.46, z, accent); add(w * 0.86, 0.45, 0.05, x, 0.72, z + s * d * 0.42, WOOD); for (const a of [-1, 1]) for (const c of [-1, 1]) add(0.04, 0.44, 0.04, x + a * w * 0.38, 0.22, z + c * d * 0.38, DARK); }
    else if (b.what === 'lift') { const f = z - d / 2; add(w, h, d, x, h / 2, z, DARK); for (const s of [-1, 1]) add(0.74, h - 0.25, 0.03, x + s * 0.38, (h - 0.25) / 2, f - 0.01, STEEL); add(0.012, h - 0.25, 0.01, x, (h - 0.25) / 2, f - 0.03, DARK); add(0.1, 0.2, 0.02, x + w / 2 + 0.2, 1.2, z + d / 2 - 0.02, STEEL); add(0.4, 0.1, 0.02, x, h - 0.1, f - 0.01, 0xe2a04e); }
    else if (b.what === 'solid') return;
    else if (b.what === 'sofa') { const s = Math.sign(x); add(w, 0.42, d, x, 0.21, z, accent); add(0.22, h, d, x + s * (w / 2 - 0.11), h / 2, z, accent); }
    else { parts.push(paint(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 14).translate(x, 0.21, z), 0xc4bca9)); for (let i = 0; i < 7; i++) { const a = i * 2.4, t = 0.25 + (i % 3) * 0.13; parts.push(paint(new THREE.SphereGeometry(0.2, 8, 6).scale(1, 1.5, 0.45).rotateY(a).translate(x + Math.cos(a) * t * 0.6, 0.62 + (i / 7) * (h - 0.85), z + Math.sin(a) * t * 0.6), i % 2 ? 0x3f7a43 : 0x55934f)); } }
  }
}
