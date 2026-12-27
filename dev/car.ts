import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { carById } from '../src/car/specs';
import { loadCar } from '../src/car/ready';
import { CarModel } from '../src/car/model';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1500, 1000); document.body.append(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
const s = new THREE.Scene(); s.background = new THREE.Color(0x9fb0b8); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; s.add(sun);
const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x777a7c })); f.receiveShadow = true; s.add(f);
// ?cars=naqsh,k5,…  Views name them by their place in this list. &marks=front,rear,left,right shows them damaged.
const [front, rear, left, right] = (new URLSearchParams(location.search).get('marks') ?? '0,0,0,0').split(',').map(Number);
const cars: CarModel[] = []; for (const id of new URLSearchParams(location.search).get('cars')?.split(',') ?? ['naqsh']) { const m = new CarModel(carById(id), carById(id).colors[0], await loadCar(id, 'fine')); const t = performance.now(); m.damage.show({ front, rear, left, right }); let count = 0; m.body.traverse((o) => { if ((o as THREE.Mesh).isMesh) count += (o as THREE.Mesh).geometry.index!.count / 3; }); console.warn(id, 'damage', Math.round(performance.now() - t), 'ms', count, 'triangles'); cars.push(m); s.add(m.group); }
(window as any).shot = (views: [number, number, number, number, number, number?][]) => {
  r.setScissorTest(true); const n = views.length, cols = n > 2 ? 2 : n, rows = Math.ceil(n / cols), w = 1500 / cols, h = 1000 / rows;
  views.forEach((v, i) => { cars.forEach((c, k) => { c.group.visible = k === v[0]; }); const cam = new THREE.PerspectiveCamera(v[5] ?? 26, w / h, 0.02, 100); const m = cars[v[0]];
    if (v[4] === -1) { m.cabinView(true); cam.position.copy(m.eye); cam.lookAt(m.eye.x + Math.cos(v[1] * Math.PI / 180) * 5, m.eye.y - 0.6 - v[2], m.eye.z + Math.sin(v[1] * Math.PI / 180) * 5); cam.fov = 65; cam.updateProjectionMatrix(); } else { m.cabinView(false); const a = v[1] * Math.PI / 180; cam.position.set(Math.cos(a) * v[2], v[3], Math.sin(a) * v[2]); cam.lookAt(-0.1, v[4], 0); }
    const x = (i % cols) * w, y = 1000 - h - Math.floor(i / cols) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(s, cam); });
};
console.warn('triangles', cars.map((c) => { let n = 0; c.group.traverse((o: any) => { if (o.geometry) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return Math.round(n); }).join(' '));
(window as any).ready = true;
