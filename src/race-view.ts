import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sign } from './i18n';
import type { Runner } from './race/racer';
import type { Track } from './race/track';
import { lit } from './world/light';
import { box } from './world/painted';
import { canvas, tex } from './world/textures';

const INK = '#0c2226', GOLD = '#ffb627', STEEL = 0x59646a, TEAL = 0x128a96;
/** Boards stand this far outside the free road, this far apart, wherever the way bends more than this (1/m). */
const BOARD = { out: 1.6, apart: 9, bend: 0.011, wide: 2.6 };
/** A car this close to the middle of a board knocks it over, and it lies down in this many seconds. */
const KNOCK = 1.9, FALL = 0.45;
interface Board { x: number; z: number; yaw: number; fallen: number | null }

/** What is put up in the streets for a race: the gate over the line, the line, and boards along the bends. */
export class RaceView {
  readonly group = new THREE.Group(); private track: Track | null = null; private line: THREE.Mesh; private gate = new THREE.Group(); private boards: Board[] = []; private faces: [left: THREE.InstancedMesh, right: THREE.InstancedMesh]; private legs: THREE.InstancedMesh; private sides: number[] = [];
  constructor() {
    this.group.visible = false; const Std = THREE.MeshStandardMaterial;
    const squares = tex(canvas(256, 64, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#15191b' : '#f2f0ea'; g.fillRect(i * 16, j * 16, 16, 16); } }), true, false);
    this.line = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), lit(new Std({ map: squares, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); this.line.receiveShadow = true;
    const banner = tex(canvas(1024, 96, (g) => { g.fillStyle = INK; g.fillRect(0, 0, 1024, 96); for (const x of [0, 928]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? INK : '#f3ead7'; g.fillRect(x + i * 24, j * 24, 24, 24); } g.fillStyle = GOLD; g.font = '64px "Russo One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`TOSHKENT KOʻCHALARI  ${sign('race')}`, 512, 51, 790); }), true, false);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.3, 1), new Std({ map: banner, emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: 0.25, roughness: 0.6 })); face.position.y = 5.9; face.name = 'face';
    const post = mergeGeometries([box(0.34, 6.6, 0.34, 0, 3.3, 0, STEEL), box(1.1, 0.5, 1.1, 0, 0.25, 0, TEAL)])!, metal = lit(new Std({ vertexColors: true, roughness: 0.6 })); for (const name of ['a', 'b']) { const m = new THREE.Mesh(post, metal); m.name = name; m.castShadow = true; this.gate.add(m); } face.castShadow = true; this.gate.add(face);
    const arrows = (flip: boolean) => tex(canvas(256, 96, (g) => { g.fillStyle = INK; g.fillRect(0, 0, 256, 96); g.strokeStyle = GOLD; g.lineWidth = 26; g.lineJoin = 'miter'; if (flip) { g.translate(256, 0); g.scale(-1, 1); } for (const x of [38, 112, 186]) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 36, 48); g.lineTo(x, 92); g.stroke(); } }), true, false);
    const board = new THREE.BoxGeometry(BOARD.wide, 0.95, 0.07).translate(0, 1.15, 0), mk = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.InstancedMesh(g, m, 400); o.count = 0; o.castShadow = true; o.frustumCulled = false; this.group.add(o); return o; }, print = (flip: boolean) => { const map = arrows(flip); return new Std({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, roughness: 0.7 }); };
    this.faces = [mk(board, print(true)), mk(board, print(false))]; this.legs = mk(mergeGeometries([-1, 1].map((s) => mergeGeometries([box(0.07, 0.75, 0.07, s, 0.38, 0, STEEL), box(0.12, 0.06, 0.7, s, 0.03, 0, STEEL)])!))!, metal); this.group.add(this.line, this.gate);
  }
  /** Puts everything up along this track. */
  private build(track: Track) {
    this.track = track; const { left, right } = track.room(0), a = track.at(0, (right - left) / 2), wide = left + right + 1.4; this.line.position.set(a.x, 0.015, a.z); this.line.rotation.y = -a.h; this.line.scale.set(1.6, 1, wide);
    this.gate.position.set(a.x, 0, a.z); this.gate.rotation.y = -a.h; const span = wide + 2.4; this.gate.getObjectByName('a')!.position.z = -span / 2; this.gate.getObjectByName('b')!.position.z = span / 2; this.gate.getObjectByName('face')!.scale.z = span;
    this.boards = []; this.sides = [];
    for (let s = 0, last = -99; s < track.len; s += 1.5) {
      // The way bends to the side its heading turns to; the boards stand on the other one and point the way.
      const p = track.at(s - 7), q = track.at(s + 7), turn = Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h)) / 14; if (Math.abs(turn) < BOARD.bend || s - last < BOARD.apart || s < 14 || s > track.len - 14) continue;
      const out = -Math.sign(turn), room = track.room(s), at = track.at(s, out > 0 ? room.right + BOARD.out : -room.left - BOARD.out); last = s; this.boards.push({ x: at.x, z: at.z, yaw: at.h, fallen: null }); this.sides.push(turn > 0 ? 1 : 0); if (this.boards.length === 400) break;
    }
    this.lay();
  }
  private lay() {
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), n = [0, 0];
    this.boards.forEach((b, i) => { const side = this.sides[i], down = b.fallen === null ? 0 : Math.min(1, b.fallen / FALL) ** 2; e.set((side ? -1 : 1) * down * 1.5, -b.yaw, 0, 'YXZ'); m.compose(new THREE.Vector3(b.x, 0, b.z), q.setFromEuler(e), one); this.faces[side].setMatrixAt(n[side]++, m); this.legs.setMatrixAt(i, m); });
    this.faces.forEach((f, i) => { f.count = n[i]; f.instanceMatrix.needsUpdate = true; }); this.legs.count = this.boards.length; this.legs.instanceMatrix.needsUpdate = true;
  }
  update(dt: number, track: Track | null, cars: readonly Runner['body'][]) {
    this.group.visible = !!track; if (!track) { this.track = null; return; } if (track !== this.track) this.build(track);
    let moved = false; for (const b of this.boards) { if (b.fallen === null) { if (cars.some((c) => Math.abs(c.x - b.x) < KNOCK && Math.abs(c.z - b.z) < KNOCK && c.kmh > 6)) b.fallen = 0; else continue; } if (b.fallen < FALL) { b.fallen += dt; moved = true; } } if (moved) this.lay();
  }
  /** Everything stands again. */
  reset() { for (const b of this.boards) b.fallen = null; if (this.track) this.lay(); }
}
