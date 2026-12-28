import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { capRing, coping, lin, obb, Soup, wallRing } from './city';
import { alleyView, avenueView } from './alley-view';
import { Carving } from './carved';
import { carveTemur, TEMUR, type OnTemur } from './temur';
import { carveTemurSouth, TEMUR_SOUTH, type OnTemurSouth } from './temur-south';
import { carveNavoi, NAVOI, type OnNavoi } from './navoi-street';
import { carveRashidov, RASHIDOV, type OnRashidov } from './rashidov';
import { carveHastimom, HASTIMOM, type OnHastimom } from './hastimom';
import { carveQuarter, QUARTER, type OnQuarter } from './quarter';
import { carveKokcha, KOKCHA } from './kokcha';
import { carveStation, STATION } from './station';
import { carveChilonzor, CHILONZOR } from './chilonzor';
import { carveTeleminora, TOWER } from './teleminora';
import { carveOlimpiya, OLIMPIYA } from './olimpiya';
import { carveMega, MEGA, megaView } from './mega';
import { carveYunusobod, YUNUSOBOD } from './yunusobod';
import { carveMinor, MINOR } from './minor';
import { carveMilliy, MILLIY } from './milliy';
import { carveHouse, HOUSES } from './houses';
import { carveChorsu, CHORSU } from './chorsu';
import { carveSebzor, SEBZOR } from './sebzor';
import { carveSeoul, SEOUL } from './seoul';
import { carveDruzhba, DRUZHBA, type OnDruzhba } from './druzhba';
import { cityPark, PARK } from './citypark';
import { AVENUE, carveAvenue, type OnAvenue } from './avenue';
import { carve, CARVED, type Carved } from './centre';
import { lit } from './light';
import { FACADES, facadeTexture } from './textures';

const Std = THREE.MeshStandardMaterial;
/** Outlines of the known buildings of a square, in decimetres. */
export type Known = Record<string, number[]>;
/** Known buildings that the map does not mark by itself: a point inside each. `whole` ones take the place of the plain house. */
export const SITES: Record<string, { x: number; z: number; whole: boolean; /** Stands where the map has no house. */ open?: true; /** Its height on the map, where one outline lies over another. */ h?: number; /** The map draws it as a pile of slices: all of them give way. */ stack?: true; /** And the slices that hang in the air within so many metres of it. */ round?: number }> = {
  newChimes: { x: 84, z: 166, whole: true }, navoi: { x: -690, z: 207, whole: false }, ezgulik: { x: -884, z: -522, whole: false, open: true }, sayilgoh: { x: -240, z: -98, whole: false, open: true }, newTower: { x: 91.5, z: 159.5, whole: true }, avenue: { x: 480, z: -290, whole: false, open: true }, ...CARVED, ...AVENUE, ...PARK, ...TEMUR, ...TEMUR_SOUTH, ...NAVOI, ...RASHIDOV, ...HASTIMOM, ...QUARTER, ...DRUZHBA, ...SEOUL, ...KOKCHA, ...SEBZOR, ...CHORSU, ...HOUSES, ...MILLIY, ...MINOR, ...STATION, ...CHILONZOR, ...TOWER, ...YUNUSOBOD, ...MEGA, ...OLIMPIYA,
};

/** The buildings everybody knows, made by hand on their true footprints. */
export function landmarks(S: Known, group: THREE.Group, statue: boolean) {
  const bag = new Map<string, THREE.BufferGeometry[]>();
  const M: Record<string, THREE.MeshStandardMaterial> = {
    marble: lit(new Std({ color: 0xe9e4d8, roughness: 0.55 })), stone: lit(new Std({ color: 0xcdbd9f, roughness: 0.8 })), blue: lit(new Std({ color: 0x1fa3b0, roughness: 0.28, metalness: 0.1 }), { reach: 30 }), deep: lit(new Std({ color: 0x17596b, roughness: 0.3, metalness: 0.2 }), { reach: 30 }),
    gold: lit(new Std({ color: 0xd8a63a, roughness: 0.28, metalness: 0.9 })), bronze: lit(new Std({ color: 0x4d5a4c, roughness: 0.45, metalness: 0.75 })), granite: lit(new Std({ color: 0x7a3c34, roughness: 0.35 })),
    brick: lit(new Std({ color: 0xc7a672, roughness: 0.85 })), slate: lit(new Std({ color: 0x8b9690, roughness: 0.5 })), rust: lit(new Std({ color: 0x9a4a3a, roughness: 0.6 })), grass: lit(new Std({ color: 0x4f7a35, roughness: 1 })), green: new Std({ color: 0x2f9a4c, roughness: 0.7 }), silver: lit(new Std({ color: 0xc9d2d6, roughness: 0.3, metalness: 0.7 })),
    glass: lit(new Std({ color: 0x20323a, roughness: 0.08, metalness: 0.7, emissive: 0xffc988, emissiveIntensity: 0 })), face: new Std({ color: 0xf8f2e0, roughness: 0.5, emissive: 0xffe2a8, emissiveIntensity: 0.25 }), dark: lit(new Std({ color: 0x2a2623, roughness: 0.6 })),
  };
  const put = (m: string, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0) => { g.rotateY(ry); g.translate(x, y, z); const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); let a = bag.get(m); if (!a) bag.set(m, (a = [])); a.push(n); };
  const cyl = (r0: number, r1: number, h: number, seg = 24) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), box = (l: number, h: number, w: number) => new THREE.BoxGeometry(l, h, w).translate(0, h / 2, 0);
  const dome = (r: number, h: number, ribs: number, depth: number) => {
    const g = new THREE.SphereGeometry(1, ribs * 6, 40, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + depth * Math.abs(Math.sin((a * ribs) / 2)) * Math.min(1, Math.hypot(x, z) * 1.6); p.setXYZ(i, x * r * k, (y > 0 ? y ** 0.86 * h : y * h * 0.75), z * r * k); }
    g.computeVertexNormals(); return g;
  };
  const centre = (f: number[]) => { let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; } return [x / f.length / 5, z / f.length / 5]; };

  if (S.timurid) { // round hall, colonnade and ribbed dome
    const [x, z] = centre(S.timurid); let R = 0; for (let i = 0; i < S.timurid.length; i += 2) R = Math.max(R, Math.hypot(S.timurid[i] / 10 - x, S.timurid[i + 1] / 10 - z)); const r = R * 0.97, n = 40;
    put('slate', cyl(r + 6.5, r + 6.5, 0.8, 80), x, 0, z); put('slate', cyl(r + 1.4, r + 1.4, 0.9, 80), x, 0, z); put('marble', cyl(r * 0.86, r * 0.86, 11.5, 80), x, 0.9, z);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a); put('marble', cyl(0.62, 0.5, 9.6, 12), x + c * r, 0.9, z + s * r); put('marble', box(1.7, 0.5, 1.7), x + c * r, 0.9, z + s * r, -a); const b = a + Math.PI / n; put('deep', box(0.3, 7, 2.6), x + Math.cos(b) * r * 0.865, 1.6, z + Math.sin(b) * r * 0.865, -b); put('gold', box(0.34, 0.24, 2.9), x + Math.cos(b) * r * 0.867, 8.7, z + Math.sin(b) * r * 0.867, -b); }
    put('marble', cyl(r + 1.1, r + 1.4, 1.5, 80), x, 10.5, z); put('blue', cyl(r + 1.42, r + 1.42, 0.45, 80), x, 11.2, z); put('marble', cyl(r + 0.8, r + 0.8, 1.1, 80), x, 12, z);
    for (let i = 0; i < 80; i++) { const a = (i / 80) * 6.2832; put(i % 2 ? 'rust' : 'blue', new THREE.ConeGeometry(0.5, 1.5, 6), x + Math.cos(a) * (r + 0.7), 13.8, z + Math.sin(a) * (r + 0.7)); }
    put('marble', cyl(r * 0.5, r * 0.46, 4.4, 64), x, 13, z); put('gold', cyl(r * 0.47, r * 0.47, 0.5, 64), x, 17.3, z); put('blue', dome(r * 0.45, r * 0.42, 36, 0.05), x, 21, z); put('gold', cyl(0.5, 0.1, 4.5, 10), x, 20.6 + r * 0.42, z); put('gold', new THREE.SphereGeometry(0.8, 16, 12), x, 22 + r * 0.42, z);
  }
  /** A pointed arch, standing on y = 0 and looking along +z. */
  const arch = (w: number, h: number, depth: number) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h * 0.6); s.quadraticCurveTo(-r, h * 0.86, 0, h); s.quadraticCurveTo(r, h * 0.86, r, h * 0.6); s.lineTo(r, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); };
  /** The wall of a box `u`, `v` metres from its middle, seen from outside: where it is and how a thing on it is turned. */
  const frame = (f: number[]) => { const [x, z, a, hl, hw] = obb(f), c = Math.cos(a), s = Math.sin(a); return { x, z, a, L: hl, W: hw, at: (u: number, v: number): [number, number] => [x + u * c - v * s, z + u * s + v * c] }; };

  if (S.forum) { // white hall: solid corners with gold emblems, tall pillars before dark glass, a wide stepped cornice
    const { x, z, a, L: hl, W: hw, at } = frame(S.forum), L = hl * 0.92, W = hw * 0.92, H = 19, y0 = 2.4, corner = 9;
    put('grass', box(L * 2 + 14, 1.2, W * 2 + 14), x, 0, z, -a); put('stone', box(L * 2 + 5, 1.3, W * 2 + 5), x, 1.1, z, -a); put('glass', box(L * 2 - 3, H, W * 2 - 3), x, y0, z, -a);
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const [X, Z] = at(u * (L - corner / 2), v * (W - corner / 2)); put('marble', box(corner, H, corner), X, y0, Z, -a); for (const [du, dv, l, w] of [[0, v, 3, 0.2], [u, 0, 0.2, 3]]) { const [EX, EZ] = at(u * (L - corner / 2) + du * corner / 2, v * (W - corner / 2) + dv * corner / 2); put('gold', box(l, 3, w), EX, y0 + H - 4.6, EZ, -a); } }
    const pillar = (u: number, v: number) => { const [X, Z] = at(u, v); put('marble', box(1.9, H, 1.9), X, y0, Z, -a); put('marble', box(2.5, 0.9, 2.5), X, y0 + H - 0.9, Z, -a); put('marble', box(2.4, 0.7, 2.4), X, y0, Z, -a); }, span = (len: number) => len - corner - 2.2;
    const nu = 9, nv = 7; for (let i = 0; i <= nu; i++) for (const v of [-1, 1]) pillar(-span(L) + (2 * span(L) * i) / nu, v * (W - 1.2)); for (let i = 0; i <= nv; i++) for (const u of [-1, 1]) pillar(u * (L - 1.2), -span(W) + (2 * span(W) * i) / nv);
    [[0.4, 3], [1.6, 0.8], [2.8, 0.8], [3.8, 1]].reduce((y, [o, h]) => { put('marble', box(L * 2 + o * 2, h, W * 2 + o * 2), x, y, z, -a); return y + h; }, y0 + H); put('marble', cyl(33, 33, 2, 64), x, y0 + H + 5.6, z); put('marble', cyl(33, 1.5, 4.5, 64), x, y0 + H + 7.6, z);
    for (let i = 0; i < 7; i++) for (const v of [-1, 1]) { const [X, Z] = at(0, v * (W + 2.5 + i * 0.45)); put('stone', box(L * 1.1, 2.4 - i * 0.34, 0.5), X, 0, Z, -a); }
  }
  /** A clock tower of yellow brick with a white lattice under its roof. */
  const clock = (x: number, z: number, a: number, flag: boolean) => {
    put('brick', box(6, 24, 6), x, 0, z, -a); put('marble', box(6.5, 0.6, 6.5), x, 24, z, -a); put('marble', box(6.3, 0.35, 6.3), x, 17.6, z, -a);
    for (let i = 0; i < 4; i++) { const b = -a + (i * Math.PI) / 2, nx = Math.sin(b), nz = Math.cos(b), P = (d: number, side = 0): [number, number] => [x + nx * d + nz * side, z + nz * d - nx * side], on = (m: string, g: THREE.BufferGeometry, d: number, y: number, side = 0) => { const [X, Z] = P(d, side); put(m, g, X, y, Z, b); };
      on('marble', arch(2.5, 11.5, 0.12), 2.97, 5.2); on('brick', arch(1.9, 10.6, 0.1), 3.02, 5.4); for (let k = 0; k < 9; k++) on('marble', new THREE.TorusGeometry(0.42, 0.07, 5, 8), 3.13, 6.4 + k * 0.92);
      on('marble', new THREE.CylinderGeometry(1.95, 1.95, 0.16, 32).rotateX(Math.PI / 2), 3.04, 20.9); on('dark', new THREE.CylinderGeometry(1.68, 1.68, 0.16, 32).rotateX(Math.PI / 2), 3.1, 20.9); on('gold', box(0.16, 1.4, 0.05).rotateZ(-0.9), 3.21, 20.9); on('gold', box(0.2, 1, 0.05).rotateZ(0.8), 3.21, 20.9);
      for (let h = 0; h < 12; h++) { const q = (h * Math.PI) / 6; on('gold', box(0.09, 0.26, 0.05).rotateZ(q), 3.2, 20.9 + Math.cos(q) * 1.42, Math.sin(q) * 1.42); }
      for (let k = -2; k <= 2; k++) on('marble', box(0.42, 5.2, 0.42), 2.7, 24.6, k * 1.28); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) on('marble', new THREE.TorusGeometry(0.55, 0.08, 4, 4), 2.72, 25.3 + r * 1.2, (k - 1.5) * 1.28); }
    put('dark', box(4.4, 5.2, 4.4), x, 24.6, z, -a); put('marble', box(6.6, 0.5, 6.6), x, 29.8, z, -a); put('marble', box(7.6, 0.45, 7.6), x, 30.3, z, -a); put('marble', box(8.6, 0.4, 8.6), x, 30.75, z, -a); put('deep', new THREE.ConeGeometry(5.8, 1.9, 4).rotateY(Math.PI / 4), x, 32.1, z, -a);
    if (flag) { put('marble', cyl(0.09, 0.06, 6, 6), x, 32.6, z); put('blue', box(2.2, 0.45, 0.04).translate(1.1, 0, 0), x, 38, z, -a); put('marble', box(2.2, 0.4, 0.04).translate(1.1, 0, 0), x, 37.6, z, -a); put('green', box(2.2, 0.45, 0.04).translate(1.1, 0, 0), x, 37.15, z, -a); }
  };
  if (S.chimes) { const { x, z, a } = frame(S.chimes); clock(x, z, a, true); }
  if (S.newChimes) { clock(91.5, 159.5, frame(S.newChimes).a, false); }
  if (S.navoi) { // the portal of the opera house: three pointed arches between square towers, looking at the fountain
    const X = -734, Z = 193.4, n = [-0.958, -0.285], b = Math.atan2(n[0], n[1]), P = (d: number, side: number): [number, number] => [X + n[0] * d + n[1] * side, Z + n[1] * d - n[0] * side], on = (m: string, g: THREE.BufferGeometry, d: number, side: number, y: number) => { const [x, z] = P(d, side); put(m, g, x, y, z, b); };
    on('brick', box(34, 15.5, 5), 0, 0, 0); on('marble', box(35, 0.9, 6), 0, 0, 15.5); on('brick', box(35.4, 1.1, 6.2), 0, 0, 16.4); for (let i = 0; i < 18; i++) on('marble', new THREE.ConeGeometry(0.45, 1.2, 4), 2.6, -16.6 + i * 1.95, 18); for (const s of [-1, 1]) { on('brick', box(5, 18.5, 6.4), 0.4, s * 17.4, 0); on('marble', box(5.8, 0.7, 7.2), 0.4, s * 17.4, 18.5); on('marble', arch(2.3, 9, 0.12), 3.55, s * 17.4, 3); }
    for (const s of [-1, 0, 1]) { on('marble', arch(8.2, 13.2, 0.16), 2.5, s * 9.6, 0.6); on('glass', arch(6.8, 12, 0.14), 2.62, s * 9.6, 0.6); for (const e of [-1, 1]) on('marble', cyl(0.42, 0.34, 8, 10), 3.4, s * 9.6 + e * 3.7, 0.6); } for (let i = 0; i < 5; i++) on('stone', box(38 + i, 0.8 - i * 0.15, 0.6), 4 + i * 0.6, 0, 0);
  }
  if (S.ezgulik) { // sixteen white columns in a gentle bend, a higher gate in the middle with storks over it
    const way = [[-919.5, -456], [-917, -465], [-889, -514], [-882, -530], [-872.5, -585], [-869, -595]], leg = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = leg.reduce((q, l) => q + l), on = (s: number): [number, number, number] => { let i = 0; while (i < leg.length - 1 && s > leg[i]) s -= leg[i++]; const [a, b] = [way[i], way[i + 1]], t = s / leg[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    for (let i = 0; i < 16; i++) { const mid = i === 7 || i === 8, [x, z, a] = on(mid ? all / 2 + (i === 7 ? -7 : 7) : 2 + ((all - 4) * i) / 15), H = mid ? 14 : 12; put('marble', box(2, 0.6, 2), x, 0, z, -a); put('marble', cyl(0.78, 0.62, H - 0.9, 16), x, 0.6, z); put('gold', cyl(0.64, 1, 0.7, 14), x, H - 0.7, z); }
    const [x, z, a] = on(all / 2), c = Math.cos(a), s = Math.sin(a); put('marble', box(17, 0.8, 5), x, 16, z, -a); put('silver', new THREE.CylinderGeometry(2.4, 2.4, 15, 24, 1, false, 0, Math.PI).rotateY(-Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), x, 16.8, z, -a);
    for (const [u, y, t] of [[0, 21, 0], [-3.4, 20, 0.5], [3.4, 20, -0.5]]) { const X = x + c * u, Z = z + s * u; put('silver', new THREE.CapsuleGeometry(0.32, 1.7, 5, 10).rotateZ(1.2 + t), X, y + 1.4, Z, -a); for (const e of [-1, 1]) put('silver', new THREE.ConeGeometry(0.55, 3.4, 5).scale(1, 1, 0.25).rotateX(e * 1.05).translate(0, 0.7, e * 1.5), X, y + 1.5, Z, -a); put('silver', cyl(0.1, 0.08, 3.4, 6), X, y - 2, Z); }
  }
  if (statue) { // Amir Temur on horseback, in the middle of the square
    put('stone', cyl(9.5, 9.2, 0.6, 48)); put('stone', cyl(7, 6.8, 0.5, 48), 0, 0.6, 0); put('granite', box(6.4, 1, 4), 0, 1.1, 0); put('granite', box(5.2, 4.6, 2.9), 0, 2.1, 0); put('gold', box(2.8, 0.55, 2.95), 0, 4.2, 0);
    const cap = (r: number, l: number, x: number, y: number, z: number, rz: number, rx = 0) => put('bronze', new THREE.CapsuleGeometry(r, l, 6, 14).rotateX(rx).rotateZ(rz), x, y, z), Y = 6.7;
    cap(0.62, 1.7, 0, Y + 1.95, 0, Math.PI / 2 - 0.08); cap(0.36, 1.05, 1.25, Y + 2.85, 0, -0.62); cap(0.21, 0.6, 1.85, Y + 3.42, 0, -1.95); cap(0.2, 0.9, -0.85, Y + 1.1, 0.3, -0.12); cap(0.2, 0.9, -0.95, Y + 1.1, -0.3, 0.1); cap(0.12, 0.8, -0.95, Y + 0.45, 0.3, 0.15); cap(0.12, 0.8, -0.95, Y + 0.45, -0.3, -0.05); cap(0.19, 0.85, 0.85, Y + 1.15, 0.28, 0.05); cap(0.12, 0.8, 0.88, Y + 0.45, 0.28, 0); cap(0.18, 0.75, 1.2, Y + 1.6, -0.28, -1.0); cap(0.11, 0.6, 1.45, Y + 1.15, -0.28, 0.35); cap(0.13, 1.2, -1.35, Y + 1.6, 0, -0.3);
    cap(0.4, 0.75, -0.05, Y + 3.15, 0, 0.03); put('bronze', new THREE.SphereGeometry(0.27, 16, 12), 0, Y + 4.08, 0); put('bronze', new THREE.ConeGeometry(0.31, 0.5, 14), 0, Y + 4.45, 0); cap(0.14, 0.9, 0.5, Y + 3.5, 0.4, -1.2); cap(0.13, 0.7, 0.35, Y + 3.1, -0.42, -0.9); cap(0.17, 0.9, 0.12, Y + 2.3, 0.62, 0.35); cap(0.17, 0.9, 0.12, Y + 2.3, -0.62, 0.35); put('bronze', new THREE.ConeGeometry(0.95, 2.2, 16, 1, true), -0.45, Y + 2.65, 0);
  }
  for (const [m, g] of bag) { const o = new THREE.Mesh(mergeGeometries(g)!, M[m]); o.castShadow = o.receiveShadow = true; group.add(o); }
  if (S.megaPlanet) group.add(...megaView(S.megaPlanet));
  if (S.hilton || S.hiltonBase || S.congress || S.nest) group.add(...cityPark(S));
  if (S.sayilgoh) group.add(...alleyView()); if (S.avenue) group.add(...avenueView());
  // Neighbours share their meshes: fewer draw calls, and those behind the camera are still left out.
  const near = new Map<string, Carving>();
  const cell = ({ x, z }: { x: number; z: number }) => { const at = `${Math.floor(x / 350)},${Math.floor(z / 350)}`; let c = near.get(at); if (!c) near.set(at, (c = new Carving())); return c; };
  for (const k of Object.keys(CARVED) as Carved[]) if (S[k]) carve(k, S[k], cell(CARVED[k])); for (const k of Object.keys(AVENUE) as OnAvenue[]) if (S[k]) carveAvenue(k, S[k], cell(AVENUE[k])); for (const k of Object.keys(TEMUR) as OnTemur[]) if (S[k]) carveTemur(k, S[k], cell(TEMUR[k])); for (const k of Object.keys(TEMUR_SOUTH) as OnTemurSouth[]) if (S[k]) carveTemurSouth(k, S[k], cell(TEMUR_SOUTH[k]));
  for (const k of Object.keys(NAVOI) as OnNavoi[]) if (S[k]) carveNavoi(k, S[k], cell(NAVOI[k])); for (const k of Object.keys(RASHIDOV) as OnRashidov[]) if (S[k]) carveRashidov(k, S[k], cell(RASHIDOV[k])); for (const k of Object.keys(HASTIMOM) as OnHastimom[]) if (S[k]) carveHastimom(k, S[k], cell(HASTIMOM[k])); for (const k of Object.keys(QUARTER) as OnQuarter[]) if (S[k]) carveQuarter(k, S[k], cell(QUARTER[k])); for (const k of Object.keys(DRUZHBA) as OnDruzhba[]) if (S[k]) carveDruzhba(k, S[k], cell(DRUZHBA[k])); for (const k of Object.keys(SEOUL)) if (S[k]) carveSeoul(k, S[k], cell(SEOUL[k])); for (const k of Object.keys(KOKCHA)) if (S[k]) carveKokcha(k, S[k], cell(KOKCHA[k])); for (const k of Object.keys(SEBZOR)) if (S[k]) carveSebzor(k, S[k], cell(SEBZOR[k])); for (const k of Object.keys(CHORSU)) if (S[k]) carveChorsu(k, S[k], cell(CHORSU[k])); for (const k of Object.keys(HOUSES)) if (S[k]) carveHouse(k, S[k], cell(HOUSES[k])); for (const k of Object.keys(MILLIY) as (keyof typeof MILLIY)[]) if (S[k]) carveMilliy(k, S[k], cell(MILLIY[k])); for (const k of Object.keys(MINOR) as (keyof typeof MINOR)[]) if (S[k]) carveMinor(k, S[k], cell(MINOR[k])); for (const k of Object.keys(STATION) as (keyof typeof STATION)[]) if (S[k]) carveStation(k, S[k], cell(STATION[k])); for (const k of Object.keys(CHILONZOR) as (keyof typeof CHILONZOR)[]) if (S[k]) carveChilonzor(k, S[k], cell(CHILONZOR[k])); if (S.teleminora) carveTeleminora('teleminora', S.teleminora, cell(TOWER.teleminora)); for (const k of Object.keys(YUNUSOBOD) as (keyof typeof YUNUSOBOD)[]) if (S[k]) carveYunusobod(k, S[k], cell(YUNUSOBOD[k])); for (const k of Object.keys(OLIMPIYA) as (keyof typeof OLIMPIYA)[]) if (S[k]) carveOlimpiya(k, S[k], cell(OLIMPIYA[k]));
  if (S.megaPlanet) carveMega(S.megaPlanet, cell(MEGA.megaPlanet));
  for (const c of near.values()) for (const m of c.meshes()) group.add(m);
  if (S.hotel) { // Hotel Uzbekistan: an open book behind a concrete lattice
    const w = new Soup(), r = new Soup(), f = S.hotel, H = 66; let area = 0; for (let i = 0; i < f.length; i += 2) { const j = (i + 2) % f.length; area += f[i] * f[j + 1] - f[j] * f[i + 1]; } const ring = area > 0 ? f : (() => { const o: number[] = []; for (let i = f.length - 2; i >= 0; i -= 2) o.push(f[i], f[i + 1]); return o; })();
    wallRing(w, ring, 0, H, FACADES.hotel, [1, 1, 1], 7.5); capRing(r, [ring], H, lin(0x8f8a80)); wallRing(r, ring, H, H + 3.2, { bay: 1e9, floor: 10 }, lin(0xe4ddcf), 0); coping(r, ring, H + 3.2, lin(0xd9d2c4)); r.uv = []; r.s = [];
    const a = new THREE.Mesh(w.geo(), lit(new Std({ map: facadeTexture('hotel'), vertexColors: true, roughness: 0.8 }), { facade: true, reach: 11 })), b = new THREE.Mesh(r.geo(), lit(new Std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }))); a.castShadow = b.castShadow = a.receiveShadow = true; group.add(a, b);
  }
}
