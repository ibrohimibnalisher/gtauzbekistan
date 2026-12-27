// Contact sheets of the packed cars, before the game knows them: dev/bakes.html, driven by dev/bakes.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadCar, fetchCarsWith, unload, type Level } from '../src/car/ready';
fetchCarsWith((name) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = `/cars/${name}.js?${Date.now()}`; s.onload = () => ok(); s.onerror = no; document.head.append(s); }));
const W = 480, H = 260, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * 4, H); document.body.append(r.domElement); r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true);
const s = new THREE.Scene(); s.background = new THREE.Color(0x9fb0b8); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(4, 7, 5); s.add(sun);
const M = THREE.MeshStandardMaterial, side = THREE.DoubleSide;
Object.assign(window, { sheet: async (id: string, color: number) => {
  const flat: Record<string, THREE.Material> = { paint: new M({ color, roughness: 0.3, metalness: 0.2, side }), glass: new M({ color: 0x0c1416, roughness: 0.04, transparent: true, opacity: 0.5, side, depthWrite: false }), lens: new M({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.03, depthWrite: false }), chrome: new M({ vertexColors: true, roughness: 0.18, metalness: 1, side }), gloss: new M({ vertexColors: true, roughness: 0.3, side }), head: new M({ color: 0x00ffff }), brake: new M({ color: 0xff0000, emissive: 0x660000 }), amberL: new M({ color: 0xff8a00 }), amberR: new M({ color: 0xffc000 }) }, skin = new M({ vertexColors: true, roughness: 0.7, side });
  const groups = await Promise.all((['fine', 'light'] as Level[]).map(async (level) => {
    const car = await loadCar(id, level), g = new THREE.Group(), { axles, radius, track } = car.meta;
    for (const p of car.pieces) { const m = car.pictures[p.part] ? new M({ map: car.pictures[p.part], vertexColors: true, roughness: 0.55, side }) : flat[p.part] ?? skin;
      if (p.on === 'body') g.add(new THREE.Mesh(p.geometry, m)); else axles.forEach((x, i) => { if (car.pieces.some((q) => q.on === 'wheel1') && (i ? 'wheel1' : 'wheel0') !== p.on) return; for (const k of [1, -1]) { const w = new THREE.Mesh(p.geometry, m); w.position.set(x, radius, (k * track) / 2); if (k < 0) w.rotation.y = Math.PI; g.add(w); } }); }
    for (const [i, [x, y]] of car.meta.plates.entries()) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11), new THREE.MeshBasicMaterial({ color: 0xffffff })); q.rotation.y = i ? -Math.PI / 2 : Math.PI / 2; q.position.set(x, y, 0); g.add(q); }
    for (const [i, q] of [car.meta.glow, car.meta.glowback].entries()) if (q) for (const k of [1, -1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: i ? 0xff00ff : 0x00ff00 })); o.position.set(q[0], q[1], k * q[2]); g.add(o); }
    return { g, eye: car.meta.eye, size: new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()) };
  }));
  const L = groups[0].size.x, d = Math.max(L * 1.75, groups[0].size.y * 4);
  ([[0, 38], [0, 218], [1, 38], [0, null]] as [number, number | null][]).forEach(([k, a], i) => { const { g, eye } = groups[k], c = new THREE.PerspectiveCamera(a === null ? 70 : 29, W / H, 0.03, 200); s.add(g); (flat.glass as THREE.MeshStandardMaterial).opacity = a === null ? 0.1 : 0.5;
    if (a === null) { c.position.set(...eye); c.lookAt(eye[0] + 5, eye[1] - 0.8, eye[2]); } else { const q = (a * Math.PI) / 180; c.position.set(Math.cos(q) * d, d * 0.28, Math.sin(q) * d); c.lookAt(0, groups[0].size.y * 0.45, 0); }
    r.setViewport(i * W, 0, W, H); r.setScissor(i * W, 0, W, H); r.render(s, c); s.remove(g); });
  const u = r.domElement.toDataURL('image/jpeg', 0.85); unload(id, 'fine'); unload(id, 'light'); return u;
}, ready: true });
