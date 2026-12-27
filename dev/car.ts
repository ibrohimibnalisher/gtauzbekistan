import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CARS } from '../src/car/specs';
import { readBakedCars } from '../src/car/baked';
import { CarModel } from '../src/car/model';
readBakedCars(await (await fetch('/cars.bin')).arrayBuffer());
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1500, 1000); document.body.append(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
const s = new THREE.Scene(); s.background = new THREE.Color(0x9fb0b8); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; s.add(sun);
const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x777a7c })); f.receiveShadow = true; s.add(f);
// Only the cars that are asked for: building all of them takes a while.
const cars: CarModel[] = []; for (const i of new URLSearchParams(location.search).get('cars')?.split(',').map(Number) ?? CARS.keys()) { cars[i] = new CarModel(CARS[i], CARS[i].colors[[1, 3, 4][i] ?? 0]); s.add(cars[i].group); }
(window as any).shot = (views: [number, number, number, number, number, number?][]) => {
  r.setScissorTest(true); const n = views.length, cols = n > 2 ? 2 : n, rows = Math.ceil(n / cols), w = 1500 / cols, h = 1000 / rows;
  views.forEach((v, i) => { cars.forEach((c, k) => { c.group.visible = k === v[0]; }); const cam = new THREE.PerspectiveCamera(v[5] ?? 26, w / h, 0.02, 100); const m = cars[v[0]];
    if (v[4] === -1) { m.cabinView(true); cam.position.copy(m.eye); cam.lookAt(m.eye.x + 5, m.eye.y - 0.6, m.eye.z); cam.fov = 65; cam.updateProjectionMatrix(); } else { m.cabinView(false); const a = v[1] * Math.PI / 180; cam.position.set(Math.cos(a) * v[2], v[3], Math.sin(a) * v[2]); cam.lookAt(-0.1, v[4], 0); }
    const x = (i % cols) * w, y = 1000 - h - Math.floor(i / cols) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(s, cam); });
};
console.warn('triangles', cars.map((c) => { let n = 0; c.group.traverse((o: any) => { if (o.geometry) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return Math.round(n); }).join(' '));
(window as any).ready = true;
