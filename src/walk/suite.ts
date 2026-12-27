import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, paint } from '../world/painted';
import { canvas, rng, tex } from '../world/textures';
import type { Room } from './room';

/** A hotel room high above the city. x runs across, z from the door to the window; the bathroom is on the left as one comes in. */
export const SUITE = { width: 7.6, depth: 10.4, height: 3 } as const;
const { width: W, depth: D, height: H } = SUITE, BATH = { x: 1.15, z: 4, door: [2.5, 3.5] }, BED = 6.3;
export const suite = (): Room => {
  const solid = (x: number, z: number, w: number, d: number, h: number) => ({ what: 'solid' as const, x, z, w, d, h, turn: 0 }), [a, b] = BATH.door, deep = W / 2 - BATH.x;
  return {
    width: W, depth: D, height: H, suite: true, lift: { x: 0, z: 0.6 }, till: { x: 99, z: 99 }, keeper: { x: 99, z: 99 }, guests: [],
    blocks: [
      solid(BATH.x, a / 2, 0.12, a, H), solid(BATH.x, (b + BATH.z) / 2, 0.12, BATH.z - b, H), solid(BATH.x + deep / 2, BATH.z, deep, 0.12, H), // walls of the bathroom
      solid(2.75, 0.75, 1.75, 0.8, 0.6), solid(W / 2 - 0.27, 2.2, 0.5, 1.1, 0.9), solid(W / 2 - 0.35, 3.45, 0.68, 0.42, 0.8), // tub, basin, toilet
      solid(-W / 2 + 0.32, 1.9, 0.6, 2.4, 2.3), solid(-W / 2 + 1.12, BED, 2.2, 1.95, 0.6), solid(-W / 2 + 2.6, BED, 0.7, 1.9, 0.7), // wardrobe, bed, sofa
      solid(-W / 2 + 0.27, BED - 1.35, 0.5, 0.5, 0.55), solid(-W / 2 + 0.27, BED + 1.35, 0.5, 0.5, 0.55), solid(W / 2 - 0.25, BED, 0.45, 2.4, 0.55), solid(2, D - 1.5, 1.1, 1.1, 0.76), solid(0.98, D - 1.5, 0.5, 0.5, 0.9), solid(-2.5, D - 1.3, 0.85, 0.85, 0.8),
    ],
  };
};
const WALL = 0xe9ddc8, RED = 0x5c1d1f, WOOD = 0x8a5a36, DARK = 0x2b2422, GOLD = 0xc9a25a, LINEN = 0xf6f2ea, TILE = 0xd9d4ca, WHITE = 0xfafaf6;

/** `plain` is the shared material of all rooms; `city` is what one sees from the window. */
export function drawSuite(plain: THREE.Material, city: THREE.Texture | null): THREE.Group {
  const g = new THREE.Group(), parts: THREE.BufferGeometry[] = [], light: THREE.BufferGeometry[] = [], r = rng(31);
  const add = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => parts.push(box(l, h, w, x, y, z, hex)), shine = (l: number, h: number, w: number, x: number, y: number, z: number, hex = 0xffd08a) => light.push(box(l, h, w, x, y, z, hex));
  const even = (o: THREE.BufferGeometry) => { const n = o.index ? o.toNonIndexed() : o; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k); return n; };
  const soft = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number, e = 0.06, turn = 0) => parts.push(paint(even(new RoundedBoxGeometry(l, h, w, 3, Math.min(e, h / 2.01)).rotateY(turn).translate(x, y, z)), hex)), round = (top: number, foot: number, h: number, x: number, y: number, z: number, hex: number, to = parts) => to.push(paint(even(new THREE.CylinderGeometry(top, foot, h, 28).translate(x, y, z)), hex));
  const w2 = W / 2, bed = -w2 + 1.12, deep = w2 - BATH.x, mid = BATH.x + deep / 2, [da, db] = BATH.door;
  // Floor: long oak boards, and stone tiles in the bathroom.
  const std = (map: THREE.Texture, rough = 0.55) => new THREE.MeshStandardMaterial({ map, roughness: rough }), boards = tex(canvas(512, 512, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = `hsl(${24 + r() * 5} 38% ${34 + r() * 8}%)`; c.fillRect(i * 64, j * 256 + (i % 2) * 128 - 128, 64, 256); if (i % 2 === 0) c.fillRect(i * 64, 384, 64, 256); c.strokeStyle = 'rgba(30,14,6,.55)'; c.lineWidth = 2; c.strokeRect(i * 64, j * 256 + (i % 2) * 128 - 128, 64, 256); } c.globalAlpha = 0.08; c.fillStyle = '#1c0d05'; for (let i = 0; i < 500; i++) c.fillRect(r() * 512, r() * 512, 1.5, 30 + r() * 90); })); boards.repeat.set(W / 1.6, D / 1.6); boards.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2).translate(0, 0, D / 2), std(boards, 0.42)); floor.receiveShadow = true; g.add(floor); add(deep, 0.02, BATH.z, mid, 0.01, BATH.z / 2, TILE); for (let i = 1; i < 7; i++) add(deep, 0.003, 0.012, mid, 0.0215, i * 0.6, 0xb9b3a8); for (let i = 1; i < 5; i++) add(0.012, 0.003, BATH.z, BATH.x + i * 0.6, 0.0215, BATH.z / 2, 0xb9b3a8);
  // Walls, the door to the corridor, and the tray of the ceiling with light hidden behind its rim.
  add(0.1, H, D, -w2 - 0.05, H / 2, D / 2, WALL); add(0.1, H, D, w2 + 0.05, H / 2, D / 2, WALL); add(W, H, 0.1, 0, H / 2, -0.05, WALL); add(1.1, 2.3, 0.05, 0, 1.15, 0.02, WOOD); add(1.24, 0.08, 0.08, 0, 2.34, 0.03, DARK); for (const s of [-1, 1]) add(0.07, 2.3, 0.08, s * 0.585, 1.15, 0.03, DARK), add(0.02, 0.1, D, s * (w2 - 0.01), 0.05, D / 2, DARK); add(0.14, 0.03, 0.06, -0.42, 1.05, 0.08, GOLD);
  add(W, 0.06, D, 0, H + 0.03, D / 2, 0xf4efe4); const tz = (BATH.z + D) / 2, tl = D - BATH.z - 1; for (const s of [-1, 1]) { add(0.75, 0.16, D - BATH.z, s * (w2 - 0.375), H - 0.08, tz, 0xf4efe4); shine(0.03, 0.05, tl, s * (w2 - 0.77), H - 0.05, tz); add(W, 0.16, 0.5, 0, H - 0.08, tz + s * ((D - BATH.z) / 2 - 0.25), 0xf4efe4); shine(W - 1.5, 0.05, 0.03, 0, H - 0.05, tz + s * ((D - BATH.z) / 2 - 0.52)); }
  for (const [x, z] of [[0, 1.2], [0, 2.9], [2, 1.2], [2.9, 3], [-2.4, 2]]) round(0.06, 0.06, 0.02, x, H - 0.005, z, 0xfff0d2, light);
  // The bathroom: a free-standing tub, a basin under a lit mirror.
  for (const [l, z] of [[da, da / 2], [BATH.z - db, (db + BATH.z) / 2]]) add(0.12, H, l, BATH.x, H / 2, z, WALL); add(0.12, H - 2.2, db - da, BATH.x, (H + 2.2) / 2, (da + db) / 2, WALL); add(deep, H, 0.12, mid, H / 2, BATH.z, WALL); add(0.03, 1.4, BATH.z - 0.06, w2 - 0.015, 0.7, BATH.z / 2 - 0.03, 0xbfb8ab); add(deep - 0.1, 1.4, 0.03, mid, 0.7, 0.015, 0xbfb8ab); for (const z of [da, db]) add(0.16, 2.2, 0.05, BATH.x, 1.1, z, WOOD);
  const tub = (hex: number, l: number, h: number, w: number, y: number) => parts.push(paint(even(new THREE.CylinderGeometry(0.5, 0.42, h, 36).scale(l, 1, w).translate(2.75, y, 0.75)), hex)); tub(WHITE, 1.75, 0.58, 0.8, 0.31); tub(0xbfdfe2, 1.6, 0.02, 0.68, 0.6); round(0.02, 0.02, 0.9, 3.75, 0.45, 0.75, GOLD); add(0.3, 0.03, 0.03, 3.62, 0.9, 0.75, GOLD);
  add(0.5, 0.12, 1.1, w2 - 0.27, 0.82, 2.2, 0x3a3230); add(0.46, 0.4, 1.04, w2 - 0.27, 0.5, 2.2, WOOD); round(0.2, 0.15, 0.13, w2 - 0.28, 0.94, 2.2, WHITE); add(0.02, 0.14, 0.03, w2 - 0.08, 1.06, 2.2, GOLD); add(0.02, 1.02, 1.12, w2 - 0.035, 1.65, 2.2, 0xffffff); add(0.012, 0.92, 1.02, w2 - 0.045, 1.65, 2.2, 0xa9bcc2); for (const s of [-1, 1]) shine(0.02, 0.92, 0.03, w2 - 0.05, 1.65, 2.2 + s * 0.535, 0xfff0d2);
  soft(0.46, 0.4, 0.36, w2 - 0.45, 0.22, 3.45, WHITE, 0.1); soft(0.2, 0.42, 0.4, w2 - 0.12, 0.6, 3.45, WHITE, 0.04); soft(0.42, 0.05, 0.36, w2 - 0.46, 0.44, 3.45, 0xf0efe9, 0.02);
  // The wardrobe by the door, its doors slightly apart in colour, and a tall mirror.
  add(0.6, 2.3, 2.4, -w2 + 0.3, 1.15, 1.9, RED); for (let i = 0; i < 4; i++) { add(0.02, 2.2, 0.57, -w2 + 0.61, 1.15, 1 + i * 0.6, i % 2 ? WOOD : 0x7d5030); add(0.03, 0.4, 0.02, -w2 + 0.63, 1.15, 1 + i * 0.6 + (i % 2 ? -0.22 : 0.22), GOLD); }
  // Behind the bed: dark red panels, golden slats lit from behind, and a soft headboard.
  add(0.06, H - 0.16, 4.6, -w2 + 0.03, (H - 0.16) / 2, BED, RED); shine(0.02, 1.5, 3.3, -w2 + 0.07, 1.6, BED, 0xe2a04e); for (let z = -1.62; z <= 1.63; z += 0.135) add(0.05, 1.56, 0.05, -w2 + 0.11, 1.6, BED + z, 0x6b4224); for (const y of [0.8, 2.4]) add(0.08, 0.05, 3.42, -w2 + 0.1, y, BED, GOLD); soft(0.14, 0.72, 2.1, -w2 + 0.2, 0.95, BED, 0x9c8a74, 0.05); for (const s of [-1, 0, 1]) add(0.015, 0.68, 0.015, -w2 + 0.275, 0.95, BED + s * 0.52, 0x7d6c59);
  soft(2.1, 0.26, 1.9, bed, 0.2, BED, DARK, 0.03); soft(2.08, 0.26, 1.86, bed, 0.46, BED, LINEN, 0.1); soft(1.5, 0.1, 1.98, bed + 0.32, 0.58, BED, 0xffffff, 0.05); soft(0.55, 0.04, 2.02, bed + 0.72, 0.645, BED, 0x8c2f2c, 0.02); for (const s of [-1, 1]) { soft(0.4, 0.18, 0.74, bed - 0.72, 0.68, BED + s * 0.44, 0xffffff, 0.08); soft(0.22, 0.34, 0.5, bed - 0.58, 0.78, BED + s * 0.42, s > 0 ? GOLD : 0x8c2f2c, 0.09); const z = BED + s * 1.35; add(0.46, 0.4, 0.46, -w2 + 0.28, 0.32, z, WOOD); add(0.02, 0.02, 0.2, -w2 + 0.52, 0.34, z, GOLD); round(0.02, 0.07, 0.3, -w2 + 0.28, 0.67, z, GOLD); round(0.1, 0.15, 0.22, -w2 + 0.28, 0.92, z, 0xffdfa6, light); }
  // A sofa at the foot of the bed.
  const sofa = -w2 + 2.6; soft(0.68, 0.3, 1.9, sofa, 0.3, BED, 0xb9a98f, 0.07); soft(0.16, 0.42, 1.9, sofa - 0.27, 0.55, BED, 0xb9a98f, 0.07); for (const s of [-1, 1]) soft(0.68, 0.24, 0.14, sofa, 0.52, BED + s * 0.88, 0xb9a98f, 0.06); soft(0.14, 0.34, 0.36, sofa - 0.12, 0.6, BED - 0.5, 0x8c2f2c, 0.07); soft(0.14, 0.34, 0.36, sofa - 0.12, 0.6, BED + 0.42, GOLD, 0.07);
  // Opposite: the red wall with the screen over a long low chest.
  add(0.05, H - 0.16, 3.4, w2 - 0.025, (H - 0.16) / 2, BED, RED); for (const s of [-1, 1]) shine(0.02, H - 0.5, 0.025, w2 - 0.06, H / 2 - 0.05, BED + s * 1.6, 0xe2a04e); add(0.05, 0.86, 1.5, w2 - 0.08, 1.45, BED, 0x101214); shine(0.004, 0.8, 1.44, w2 - 0.107, 1.45, BED, 0x16324a); for (let i = 0; i < 5; i++) shine(0.004, 0.05 + i * 0.05, 0.16, w2 - 0.11, 1.12 + i * 0.025, BED - 0.45 + i * 0.22, [0x2a6f9a, 0x3d8f7a, 0xc98a3a, 0xa8433a, 0x2f86b8][i]); add(0.45, 0.42, 2.4, w2 - 0.25, 0.32, BED, WOOD); for (let i = 0; i < 4; i++) add(0.012, 0.34, 0.56, w2 - 0.48, 0.32, BED - 0.9 + i * 0.6, 0x7a4e2e); round(0.05, 0.07, 0.24, w2 - 0.26, 0.65, BED + 0.95, 0x2f6d8c); for (let i = 0; i < 5; i++) add(0.012, 0.3, 0.012, w2 - 0.26 + Math.cos(i * 1.3) * 0.04, 0.88, BED + 0.95 + Math.sin(i * 1.3) * 0.04, 0xb98a4a);
  // The round table with its red top by the window, a chair, a lamp, and an armchair on the other side.
  round(0.55, 0.55, 0.04, 2, 0.74, D - 1.5, 0x8c2f2c); round(0.56, 0.56, 0.02, 2, 0.715, D - 1.5, GOLD); round(0.05, 0.05, 0.7, 2, 0.36, D - 1.5, DARK); round(0.3, 0.32, 0.03, 2, 0.02, D - 1.5, DARK); round(0.025, 0.09, 0.28, 2.25, 0.9, D - 1.35, GOLD); round(0.09, 0.15, 0.2, 2.25, 1.1, D - 1.35, 0xffdfa6, light); add(0.3, 0.012, 0.21, 1.85, 0.767, D - 1.55, 0xf4f1ea); round(0.035, 0.03, 0.09, 1.95, 0.8, D - 1.15, WHITE);
  const seat = (x: number, z: number, s: number, turn: number, hex: number) => { const c = Math.cos(turn), n = Math.sin(turn), at = (u: number, v: number): [number, number] => [x + u * c + v * n, z - u * n + v * c], put = (l: number, h: number, w: number, u: number, y: number, v: number, e: number) => { const [a, b] = at(u, v); soft(l, h, w, a, y, b, hex, e, turn); }; put(0.56 * s, 0.12, 0.52 * s, 0, 0.44, 0, 0.05); put(0.1, 0.48 * s, 0.52 * s, -0.25 * s, 0.7, 0, 0.05); for (const v of [-1, 1]) { put(0.46 * s, 0.06, 0.06, 0, 0.64, v * 0.26 * s, 0.03); for (const u of [-1, 1]) { const [a, b] = at(u * 0.22 * s, v * 0.2 * s); add(0.035, 0.4, 0.035, a, 0.2, b, DARK); } } }; seat(0.98, D - 1.5, 1, 0, 0x8c2f2c); seat(-2.5, D - 1.3, 1.35, -0.5, 0xb9a98f); round(0.02, 0.02, 1.5, -3.35, 0.75, D - 0.7, GOLD); round(0.16, 0.16, 0.03, -3.35, 0.02, D - 0.7, GOLD); round(0.14, 0.2, 0.28, -3.35, 1.6, D - 0.7, 0xffdfa6, light);
  // Glass from the floor to the ceiling, thin frames, light curtains and heavy ones at the ends.
  for (const x of [-w2 + 0.04, -w2 / 3, w2 / 3, w2 - 0.04]) add(0.07, H, 0.1, x, H / 2, D + 0.02, DARK); for (const y of [0.05, H - 0.05]) add(W, 0.1, 0.1, 0, y, D + 0.02, DARK); add(W, 0.03, 0.05, 0, 0.95, D + 0.02, DARK);
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const thin = i > 10; add(0.055, H - 0.2, thin ? 0.03 : 0.06, s * (w2 - 0.08 - i * 0.06), H / 2 - 0.05, D - 0.16 + (i % 2) * 0.045, thin ? 0xf7f1e6 : 0x7a5a48); } add(W, 0.05, 0.14, 0, H - 0.18, D - 0.16, 0xf4efe4);
  // A rug, and two pictures of our own: hills at dusk and a blue dome.
  add(3.1, 0.015, 2.9, 0.35, 0.012, BED + 0.4, 0x7c3a33); add(2.8, 0.004, 2.6, 0.35, 0.021, BED + 0.4, 0xcdb68f); add(2.5, 0.004, 2.3, 0.35, 0.024, BED + 0.4, 0x8f4a3f);
  const art = tex(canvas(512, 384, (c) => { const s = c.createLinearGradient(0, 0, 0, 384); s.addColorStop(0, '#26455f'); s.addColorStop(0.6, '#d98d53'); s.addColorStop(1, '#f0c27a'); c.fillStyle = s; c.fillRect(0, 0, 512, 384); for (let k = 0; k < 4; k++) { c.fillStyle = ['#8c5a55', '#6b4450', '#4a3247', '#2c2137'][k]; c.beginPath(); c.moveTo(0, 384); for (let x = 0; x <= 512; x += 16) c.lineTo(x, 190 + k * 42 + Math.sin(x / (60 - k * 9) + k * 2) * 22); c.lineTo(512, 384); c.fill(); } c.fillStyle = '#1f6f86'; c.beginPath(); c.moveTo(196, 262); c.bezierCurveTo(180, 190, 235, 170, 256, 134); c.bezierCurveTo(277, 170, 332, 190, 316, 262); c.fill(); c.fillStyle = '#c99a5b'; c.fillRect(200, 260, 112, 70); c.fillStyle = '#2b2036'; c.beginPath(); c.arc(256, 300, 20, Math.PI, 0); c.fillRect(236, 300, 40, 30); c.fill(); })), frame = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.98).translate(mid, 1.55, BATH.z + 0.1), std(art, 0.7)); g.add(frame); add(1.42, 1.1, 0.03, mid, 1.55, BATH.z + 0.075, GOLD);
  const body = new THREE.Mesh(mergeGeometries(parts)!, plain); g.add(body);
  g.add(new THREE.Mesh(mergeGeometries(light)!, new THREE.MeshBasicMaterial({ vertexColors: true })));
  if (city) { // The picture stands well behind the glass; to both sides it goes on mirrored, for someone who looks along the window.
    const far = 12, m = new THREE.MeshBasicMaterial({ map: city, fog: false }); g.add(new THREE.Mesh(new THREE.PlaneGeometry(40, 20).rotateY(Math.PI).translate(0, 1.6, D + far), m));
    for (const s of [-1, 1]) { const p = new THREE.PlaneGeometry(40, 20), uv = p.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 1 - uv.getX(i)); g.add(new THREE.Mesh(p.rotateY((-s * Math.PI) / 2).translate(s * 20, 1.6, D + far - 20), m)); }
  }
  return g;
}
