// A studio for the people of the game: window.shot([{ look, x, z, face, speed, bag, wave, seconds }], camera) draws them after so many seconds.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LOOKS, OFFICER, Person, type Look } from '../src/person';
import { loadPerson } from '../src/people/ready';
import { CAST } from '../src/story/cast';

interface Who { look: string; x: number; z: number; face?: number; speed?: number; bag?: boolean; wave?: number; seconds?: number }
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100); renderer.setSize(innerWidth, innerHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; document.body.append(renderer.domElement);
scene.background = new THREE.Color(0x9fb4bd); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(5, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8f90, roughness: 0.95 })); floor.receiveShadow = true; scene.add(floor, new THREE.GridHelper(60, 60, 0x666666, 0x777777).translateY(0.002));
const paint = new THREE.MeshStandardMaterial({ vertexColors: true }), lookOf = (k: string): Look => (k === 'officer' ? OFFICER : /^\d+$/.test(k) ? LOOKS[+k] : CAST[k as keyof typeof CAST].look); let here: Person[] = [];
Object.assign(window, { shot: async (list: Who[], eye: number[], at: number[], fov = 30) => {
  for (const p of here) p.dispose(); await Promise.all(list.map((w) => loadPerson(lookOf(w.look).body)));
  here = list.map((w) => { const p = new Person(lookOf(w.look), paint), f = w.face ?? 0, n = Math.round((w.seconds ?? 2) * 60), v = w.speed ?? 0; scene.add(p.group); for (let i = n; i >= 0; i--) p.put({ x: w.x - (Math.cos(f) * v * i) / 60, z: w.z - (Math.sin(f) * v * i) / 60 }, 0, 1 / 60, f, !!w.bag, w.wave ?? 0); return p; });
  camera.fov = fov; camera.position.fromArray(eye); camera.lookAt(...(at as [number, number, number])); camera.updateProjectionMatrix(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.9);
}, ready: true });
