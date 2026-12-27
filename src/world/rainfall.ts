import * as THREE from 'three';

/** Metres: what falls is drawn in a box of this size around the camera and wraps round at its sides. */
const BOX = new THREE.Vector3(44, 20, 44);
const PLACE = `uniform vec3 cam, box, fall; uniform float time, inside; varying float k;
  vec3 at(vec3 seed){ vec3 p = mod(seed * box + fall * time - cam, box) - .5 * box; float d = length(p); k = smoothstep(.5, .35, abs(p.x) / box.x) * smoothstep(.5, .35, abs(p.z) / box.z) * smoothstep(inside, inside + .6, d); return p + cam; }`;
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Rain as short streaks and snow as flakes. Nothing falls inside the cabin. */
export class Rainfall {
  readonly group = new THREE.Group(); private u = { cam: { value: new THREE.Vector3() }, box: { value: BOX }, fall: { value: new THREE.Vector3() }, streak: { value: new THREE.Vector3() }, time: { value: 0 }, inside: { value: 0.4 }, tint: { value: new THREE.Color() }, size: { value: 700 } };
  private rain: THREE.LineSegments; private snow: THREE.Points; private before = new THREE.Vector3();
  constructor(count: number) {
    const seeds = new Float32Array(count * 6), ends = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { const s = [Math.random(), Math.random(), Math.random()]; seeds.set([...s, ...s], i * 6); ends[2 * i + 1] = 1; }
    const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); lines.setAttribute('end', new THREE.BufferAttribute(ends, 1));
    const flakes = new THREE.BufferGeometry(); flakes.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
    const mat = (vertexShader: string, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: PLACE + vertexShader, fragmentShader });
    this.rain = new THREE.LineSegments(lines, mat('attribute float end; uniform vec3 streak; void main(){ vec3 p = at(position) + streak * end; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', `varying float k; uniform vec3 tint; void main(){ gl_FragColor = vec4(tint, .3 * k);\n${END}}`));
    this.snow = new THREE.Points(flakes, mat('uniform float size; void main(){ vec3 p = at(position); p.xz += .25 * sin(time * 1.3 + position.xy * 40.); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(size * .05 / max(.3, -q.z), 1.5, 14.); }', `varying float k; uniform vec3 tint; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(tint * 1.25, .85 * k * smoothstep(1., .35, d));\n${END}}`));
    for (const o of [this.rain, this.snow]) { o.frustumCulled = false; o.renderOrder = 7; o.visible = false; this.group.add(o); }
  }
  set(kind: 'rain' | 'snow' | null) { this.rain.visible = kind === 'rain'; this.snow.visible = kind === 'snow'; this.u.fall.value.set(...((kind === 'rain' ? [1.2, -13, 0.6] : [0.7, -1.5, 0.4]) as [number, number, number])); }
  /** `cabin`: how far from the eye the car's body reaches. */
  update(dt: number, cam: THREE.Vector3, cabin: number, light: THREE.Color) {
    if (!this.rain.visible && !this.snow.visible) { this.before.copy(cam); return; }
    const { u } = this, moved = cam.clone().sub(this.before); this.before.copy(cam); u.time.value = (u.time.value + dt) % 600; u.cam.value.copy(cam); u.inside.value = cabin; u.size.value = innerHeight * devicePixelRatio;
    // A drop draws a longer and flatter streak the faster the camera moves; a jump of the camera draws none.
    u.streak.value.copy(u.fall.value).multiplyScalar(-0.035); if (dt > 0 && moved.length() < 80 * dt) u.streak.value.addScaledVector(moved, 0.035 / dt);
    u.tint.value.copy(light).lerp(new THREE.Color(0.75, 0.8, 0.86), 0.25);
  }
}
