import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { CarSpec } from './specs';

/** A plain dashboard, steering wheel, pillars and door tops round the driver's eye, for models that come without a cabin. */
export function cockpit(spec: CarSpec, eye: THREE.Vector3, steering: THREE.Group, dials: THREE.Mesh): THREE.Group {
  const place = new THREE.Group(), mat = (color: number, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness }), dark = mat(0x17191b), soft = mat(0x26292c), light = mat(0x8d8a84, 0.95);
  const { x, y, z } = eye, big = spec.kind === 'truck' || spec.kind === 'bus', half = Math.min(spec.width, 2.5) / 2 - 0.06, nose = spec.wheelbase / 2 + spec.frontOverhang, front = Math.min(nose - 0.12, x + (big ? 1.25 : 1.15)), top = y - (big ? 0.42 : 0.3), roof = y + (big ? 0.42 : 0.24);
  const box = (l: number, h: number, w: number, at: [number, number, number], m: THREE.Material, r = 0.03) => { const o = new THREE.Mesh(new RoundedBoxGeometry(l, h, w, 3, Math.min(r, l / 2.1, h / 2.1, w / 2.1)), m); o.position.set(...at); o.receiveShadow = true; place.add(o); return o; };
  /** A post from one point to another. */
  const post = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); place.add(o); };
  const near = x + (big ? 0.66 : 0.6), deep = front - near;
  box(deep, 0.34, half * 2, [near + deep / 2, top - 0.17, 0], dark, 0.07); box(0.1, 0.12, half * 2 - 0.3, [near + 0.01, top - 0.2, 0], soft, 0.04);
  box(0.26, 0.05, 0.42, [near + 0.1, top + 0.075, z], dark, 0.02); // the hood over the dials
  dials.position.set(near + 0.035, top, z); dials.rotation.y = -Math.PI / 2; dials.rotateX(-0.2); place.add(dials);
  box(0.03, 0.13, 0.24, [near - 0.02, top - 0.1, 0], mat(0x0b1418, 0.2), 0.01); for (const k of [-half + 0.14, half - 0.14]) box(0.03, 0.08, 0.16, [near - 0.02, top - 0.08, k], mat(0x0c0d0e), 0.01);
  box(0.5, 0.5, 0.24, [near - 0.25, top - 0.55, 0], soft, 0.04);
  for (const s of [-1, 1]) {
    box(1.7, 0.5, 0.07, [x + 0.1, top - 0.27, s * half], soft); box(0.6, 0.05, 0.1, [x + 0.15, top - 0.22, s * (half - 0.05)], dark, 0.02);
    post(new THREE.Vector3(front, top - 0.05, s * half), new THREE.Vector3(front - (big ? 0.08 : 0.55), roof, s * (half - (big ? 0.02 : 0.13))), 0.035, light);
    post(new THREE.Vector3(front - (big ? 0.08 : 0.55), roof, s * (half - (big ? 0.02 : 0.13))), new THREE.Vector3(x - 0.7, roof + 0.02, s * (half - (big ? 0.02 : 0.13))), 0.035, light);
  }
  box(big ? 1.6 : 0.95, 0.04, half * 2 - 0.2, [front - (big ? 0.85 : 1.02), roof + 0.04, 0], light, 0.02);
  if (!big) { box(0.02, 0.06, 0.2, [front - 0.6, roof - 0.07, 0], dark, 0.01); box(0.012, 0.048, 0.18, [front - 0.612, roof - 0.07, 0], new THREE.MeshStandardMaterial({ color: 0x9fb2ba, roughness: 0.08, metalness: 0.9 }), 0.005); }
  // The steering wheel, larger and flatter in a lorry.
  const R = big ? 0.24 : 0.185, rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0155, 12, 48), dark), boss = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.045, 24).rotateX(Math.PI / 2), dark), col = new THREE.Group(), tilt = new THREE.Group();
  steering.add(rim, boss); for (const a of [0, Math.PI, -Math.PI / 2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(R - 0.03, 0.03, 0.014), dark); s.position.set(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, 0); s.rotation.z = a; steering.add(s); }
  col.position.set(near - 0.12, top - 0.09, z); col.rotation.y = -Math.PI / 2; tilt.rotation.x = big ? -0.85 : -0.42; tilt.add(steering); col.add(tilt); place.add(col); return place;
}
