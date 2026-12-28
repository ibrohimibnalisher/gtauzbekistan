import * as THREE from 'three';
import { BAD_DAMAGE } from './career/rules';
import type { Sim } from './sim';
import { heightOn } from './world/decks';
import type { Route } from './world/route';

const MARKS = 900, PUFFS = 90;
/** How high the way lies at each of its points: bridges and underpasses. */
function heights(r: Route): number[] {
  const out = new Array<number>(r.cum.length).fill(0); if (!r.arcs.some((a) => a.edge.h)) return out;
  // The points of the way lie beside the middle of its streets, so each looks for its place on the streets in turn.
  let k = 0;
  for (let i = 0; i < out.length; i++) {
    const x = r.pts[2 * i], z = r.pts[2 * i + 1]; let best = Infinity;
    for (let n = k; n < Math.min(r.arcs.length, k + 6); n++) { const { edge } = r.arcs[n]; for (let q = 0; q + 3 < edge.pts.length; q += 2) { const ax = edge.pts[q], az = edge.pts[q + 1], dx = edge.pts[q + 2] - ax, dz = edge.pts[q + 3] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + dx * t - x, az + dz * t - z) - (edge.oneway ? 0 : edge.width * 0.22); if (d < best - 0.05) { best = d; k = n; out[i] = heightOn(edge, edge.cum[q / 2] + t * Math.sqrt(l)); } } if (best < 0.2) break; }
  }
  return out;
}
/** Route ribbon on the road, tyre marks and smoke. */
export class Effects {
  readonly group = new THREE.Group(); private ribbon: THREE.Mesh | null = null; private route: Route | null = null; private at = { value: 0 }; private mark: THREE.BufferAttribute; private shade: THREE.BufferAttribute; private next = 0; private prev: (number[] | null)[] = [null, null];
  private puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, age: 9, life: 1, size: 1 })); private pp: THREE.BufferAttribute; private pa: THREE.BufferAttribute; private pn = 0; private wait = 0; private steam = 0; private fume = 0; private view = { value: 700 };
  constructor() {
    const g = new THREE.BufferGeometry(); this.mark = new THREE.BufferAttribute(new Float32Array(MARKS * 12), 3); this.shade = new THREE.BufferAttribute(new Float32Array(MARKS * 16), 4); g.setAttribute('position', this.mark); g.setAttribute('color', this.shade); const ix: number[] = []; for (let i = 0; i < MARKS; i++) ix.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false; this.group.add(m);
    const p = new THREE.BufferGeometry(); this.pp = new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3); this.pa = new THREE.BufferAttribute(new Float32Array(PUFFS * 2), 2); p.setAttribute('position', this.pp); p.setAttribute('a', this.pa);
    const s = new THREE.Points(p, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { view: this.view }, vertexShader: 'attribute vec2 a; varying float k; uniform float view; void main(){ k=a.y; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(400.,a.x*view/max(.3,-q.z)); }', fragmentShader: 'varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=smoothstep(1.,.0,d); gl_FragColor=vec4(vec3(.62),s*s*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); s.frustumCulled = false; s.renderOrder = 6; this.group.add(s);
  }
  puff(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const p = this.puffs[(this.pn = (this.pn + 1) % PUFFS)]; Object.assign(p, { x: x + (Math.random() - 0.5) * 0.4, y, z: z + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 1.4, vz: (Math.random() - 0.5) * 1.4, age: 0, life: 0.7 + Math.random() * 0.7, size: 0.7 + Math.random() * 0.6 }); } }
  private setRoute(r: Route | null) {
    this.route = r; if (this.ribbon) { this.group.remove(this.ribbon); this.ribbon.geometry.dispose(); this.ribbon = null; } if (!r) return;
    const on = heights(r), n = r.cum.length, P = new Float32Array(n * 6), S = new Float32Array(n * 4), ix: number[] = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = r.pts[2 * b] - r.pts[2 * a], dz = r.pts[2 * b + 1] - r.pts[2 * a + 1], l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { const j = 2 * i + (s + 1) / 2; P.set([r.pts[2 * i] - (dz / l) * s * 0.8, on[i] + 0.02, r.pts[2 * i + 1] + (dx / l) * s * 0.8], 3 * j); S.set([r.cum[i], s], 2 * j); } if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 2)); g.setIndex(ix);
    this.ribbon = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { at: this.at }, vertexShader: 'attribute vec2 s; varying vec2 v; void main(){ v=s; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float at; void main(){ float d=v.x-at; float e=1.-smoothstep(.72,1.,abs(v.y)); float c=smoothstep(.42,.5,abs(fract((v.x+abs(v.y)*.9)/3.2)-.5)); float a=smoothstep(3.,9.,d)*(1.-smoothstep(130.,210.,d))*e*(.5+.4*c); if(a<.01) discard; gl_FragColor=vec4(1.,.6,.06,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.ribbon.frustumCulled = false; this.ribbon.renderOrder = 1; this.group.add(this.ribbon);
  }
  update(dt: number, sim: Sim, live: boolean) {
    if (sim.route !== this.route) this.setRoute(sim.route); this.at.value += (sim.at - this.at.value) * (Math.abs(sim.at - this.at.value) > 40 ? 1 : Math.min(1, dt * 8)); this.view.value = innerHeight * devicePixelRatio * 0.9;
    const c = sim.car, s = c.spec, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), slide = live && c.slip > 0.28 && Math.hypot(c.u, c.v) > 2;
    [-1, 1].forEach((side, w) => {
      if (!slide) { this.prev[w] = null; return; } const bx = -s.wheelbase / 2, bz = (side * s.track) / 2, x = c.x + cs * bx - sn * bz, z = c.z + sn * bx + cs * bz, y = 0.018 + sim.ground[2 + w], half = 0.09, p = [x + sn * half, y, z - cs * half, x - sn * half, y, z + cs * half], q = this.prev[w]; if (q && Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.22) return;
      if (q && Math.hypot(q[0] - p[0], q[2] - p[2]) < 4) { const i = this.next; this.next = (i + 1) % MARKS; (this.mark.array as Float32Array).set([...q, p[3], p[4], p[5], p[0], p[1], p[2]], i * 12); const a = Math.min(0.62, c.slip * 0.7); for (let k = 0; k < 4; k++) (this.shade.array as Float32Array).set([0.02, 0.02, 0.022, a], (i * 4 + k) * 4); this.mark.needsUpdate = this.shade.needsUpdate = true; } this.prev[w] = p;
    });
    if (slide && c.slip > 0.45 && (this.wait -= dt) < 0) { this.wait = 0.035; const w = Math.random() < 0.5 ? -1 : 1, bx = -s.wheelbase / 2, bz = (w * s.track) / 2; this.puff(c.x + cs * bx - sn * bz, c.y + 0.2, c.z + sn * bx + cs * bz, 1); }
    // A badly damaged car smokes from under the bonnet, thicker the worse it is.
    const bad = sim.loan ? 0 : sim.career.car.damage; if (live && bad >= BAD_DAMAGE && (this.steam -= dt) < 0) { this.steam = 0.14 - 0.09 * ((bad - BAD_DAMAGE) / (1 - BAD_DAMAGE)); const f = s.wheelbase / 2 + s.frontOverhang * 0.45; this.puff(c.x + cs * f, c.y + s.height * 0.62, c.z + sn * f, 1); }
    // So do wrecks among the others.
    if (live && (this.fume -= dt) < 0) { this.fume = 0.16; for (const o of sim.traffic.cars) if (o.stun === Infinity && o.marks.front > 0.3 && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 110 && Math.random() < 0.6) this.puff(o.x + Math.cos(o.yaw) * o.len * 0.36, (o.y ?? 0) + 0.85, o.z + Math.sin(o.yaw) * o.len * 0.36, 1); }
    this.puffs.forEach((p, i) => { if (p.age < p.life) { p.age += dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 0.7; } const k = Math.min(1, p.age / p.life); this.pp.setXYZ(i, p.x, p.y, p.z); this.pa.setXY(i, p.size * (0.6 + k * 2.6), k < 1 ? 0.34 * (1 - k) ** 1.5 : 0); }); this.pp.needsUpdate = this.pa.needsUpdate = true;
  }
}
