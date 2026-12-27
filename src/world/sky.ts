import * as THREE from 'three';
import { WEATHER, type Weather } from '../weather';
import { city } from './light';

const LAT = (41.31 * Math.PI) / 180;
/** Sun direction over Tashkent for a local clock hour (UTC+5) and day of the year. */
export function sunDirection(hour: number, day: number, out = new THREE.Vector3()) {
  const dec = -0.409 * Math.cos(((day + 10) / 365.25) * 2 * Math.PI), B = ((day - 81) / 364) * 2 * Math.PI, eq = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const H = ((hour - 5 + 69.28 / 15 + eq - 12) * Math.PI) / 12;
  const y = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), east = -Math.cos(dec) * Math.sin(H), north = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H);
  return out.set(east, y, -north).normalize();
}
/** Clock hours of sunrise and sunset. */
export function sunTimes(day: number) { const v = new THREE.Vector3(); let rise = 7, set = 17; for (let h = 3; h < 13; h += 0.02) if (sunDirection(h, day, v).y > 0) { rise = h; break; } for (let h = 22; h > 13; h -= 0.02) if (sunDirection(h, day, v).y > 0) { set = h; break; } return { rise, set }; }

const FS = `
  varying vec3 vDir; uniform vec3 sun, zen, hor, glow; uniform float night, time, cloud; uniform bool plain;
  float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir); float y = max(d.y, 0.), c = max(dot(d, sun), 0.);
    vec3 col = mix(hor, zen, pow(y, .52));
    col += glow * (pow(c, 6.)*.45*exp(-y*3.2) + pow(c, 64.)*.4);
    if (d.y > .015) {
      vec2 q = d.xz/(d.y+.12); float n = fbm(q*1.15 + time*.004 + 3.), k = smoothstep(.52 - .5*cloud, .8 - .25*cloud, n)*smoothstep(.015,.2,d.y);
      vec3 cc = mix(hor*1.12 + glow*.35, hor*.62 + zen*.25, smoothstep(.55,.95,n));
      col = mix(col, cc, k*.72);
      if (!plain && night > .3) { vec3 g = floor(d*230.); float st = step(.9985, h3(g)); col += st*(1.-k)*(1.-cloud)*night*(.35+.5*h3(g+3.))*smoothstep(.05,.3,d.y); }
    }
    if (!plain) col += glow*smoothstep(.99965,.9999,dot(d,sun))*24.*(1.-night)*(1.-cloud);
    if (d.y < 0.) col = mix(hor, hor*.42, smoothstep(0.,-.12,d.y));
    if (plain) { // what lights the shade: sky softened by pale walls and paving
      float l = dot(col, vec3(.3,.55,.15)); col = mix(col, vec3(l), .5); if (d.y < 0.) col = mix(col, vec3(1.06,1.,.9)*dot(hor, vec3(.3,.55,.15))*.6, smoothstep(0.,-.2,d.y)); }
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
type Key = { e: number; zen: number; hor: number; glow: number; sunC: number; sunI: number; amb: number };
const KEYS: Key[] = [
  { e: -18, zen: 0x0a1428, hor: 0x2b3042, glow: 0x000000, sunC: 0x9db4dc, sunI: 0.42, amb: 1.5 },
  { e: -9, zen: 0x111d3a, hor: 0x42405a, glow: 0x3a2018, sunC: 0x9db4dc, sunI: 0.34, amb: 1.4 },
  { e: -3, zen: 0x25406e, hor: 0xb87a62, glow: 0xc0622a, sunC: 0xff8a50, sunI: 0.1, amb: 2 },
  { e: 2, zen: 0x3d6399, hor: 0xe6b48a, glow: 0xffa050, sunC: 0xffa060, sunI: 2.4, amb: 2.1 },
  { e: 10, zen: 0x3a72b4, hor: 0xd8cdb8, glow: 0xffc080, sunC: 0xffc78c, sunI: 3.4, amb: 1.9 },
  { e: 25, zen: 0x2f74c4, hor: 0xb9d2e2, glow: 0xffe6c0, sunC: 0xffe8cc, sunI: 4.0, amb: 1.75 },
  { e: 60, zen: 0x2569c0, hor: 0xb2d0e6, glow: 0xfff2dc, sunC: 0xfff4e4, sunI: 4.2, amb: 1.7 },
];
export class Sky {
  readonly mesh: THREE.Mesh; readonly sun = new THREE.DirectionalLight(0xffffff, 3); readonly dir = new THREE.Vector3(0, 1, 0);
  readonly fog = new THREE.FogExp2(0xb9d2e2, 0.00062); night = 0; private u; private pm: THREE.PMREMGenerator; private envScene = new THREE.Scene(); private env: THREE.WebGLRenderTarget | null = null; private lastE = 999; private lastA = 999; private day: number;
  hour = 12; private weather: Weather = 'clear';
  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, shadow: number, private haze = 0) {
    const now = new Date(Date.now() + 5 * 3600e3); this.day = Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5);
    this.u = { sun: { value: this.dir }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, night: { value: 0 }, time: { value: 0 }, cloud: { value: 0 }, plain: { value: false } };
    const vs = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }';
    const g = new THREE.SphereGeometry(10, 48, 32);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: FS, uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5; scene.add(this.mesh);
    const eu = { ...this.u, plain: { value: true } }; this.envScene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: FS, uniforms: eu, side: THREE.BackSide, depthWrite: false })));
    this.pm = new THREE.PMREMGenerator(r); scene.fog = this.fog;
    const s = this.sun; s.castShadow = shadow > 0; if (shadow) { s.shadow.mapSize.set(shadow, shadow); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.04; const c = s.shadow.camera; c.near = 1; c.far = 420; this.span(75); } scene.add(s, s.target);
  }
  private spanned = 75;
  /** How far from the point looked at, in metres, shadows fall. */
  span(q: number) { this.spanned = q; const c = this.sun.shadow.camera; c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); }
  setWeather(w: Weather) { this.weather = w; this.u.cloud.value = WEATHER[w].cloud; city.wet.value = WEATHER[w].wet; city.snow.value = WEATHER[w].snow; this.lastE = 999; this.update(0, this.sun.target.position.clone()); }
  /** Preset names or a clock hour. */
  setTime(t: 'now' | 'morning' | 'day' | 'evening' | 'night' | number) {
    const { rise, set } = sunTimes(this.day), now = new Date(Date.now() + 5 * 3600e3);
    this.hour = typeof t === 'number' ? t : t === 'now' ? now.getUTCHours() + now.getUTCMinutes() / 60 : t === 'morning' ? rise + 0.9 : t === 'day' ? 12.6 : t === 'evening' ? set - 0.28 : 22;
    this.lastE = 999; this.update(0, new THREE.Vector3());
  }
  update(dt: number, focus: THREE.Vector3) {
    this.hour = (this.hour + dt / 3600) % 24; this.u.time.value += dt; city.time.value += dt; sunDirection(this.hour, this.day, this.dir);
    const e = (Math.asin(this.dir.y) * 180) / Math.PI, az = Math.atan2(this.dir.z, this.dir.x) * 57.3;
    if (Math.abs(e - this.lastE) > 0.25 || Math.abs(az - this.lastA) > 1.5) {
      this.lastE = e; this.lastA = az; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].e < e) i++; const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.clamp((e - a.e) / (b.e - a.e), 0, 1), col = new THREE.Color();
      this.u.zen.value.set(a.zen).lerp(col.set(b.zen), t); this.u.hor.value.set(a.hor).lerp(col.set(b.hor), t); this.u.glow.value.set(a.glow).lerp(col.set(b.glow), t);
      this.night = THREE.MathUtils.smoothstep(-e, -1.5, 6); this.u.night.value = this.night; city.night.value = this.night;
      // Under clouds the light loses its colour and its direction, and the sky is as pale above as at the horizon.
      const { cloud, haze } = WEATHER[this.weather], { zen, hor, glow } = this.u, pale = hor.value.r * 0.3 + hor.value.g * 0.55 + hor.value.b * 0.15, grey = new THREE.Color(pale * 0.86, pale * 0.9, pale * 0.95);
      hor.value.lerp(grey, cloud * 0.9); zen.value.lerp(grey.clone().multiplyScalar(this.weather === 'fog' ? 0.97 : 0.72), cloud * 0.92); glow.value.multiplyScalar(1 - cloud * 0.92);
      this.fog.color.copy(this.u.hor.value).multiplyScalar(0.95); this.fog.density = 0.0006 + this.haze + haze + this.night * 0.0005;
      this.sun.color.set(a.sunC).lerp(col.set(b.sunC), t); this.sun.intensity = a.sunI + (b.sunI - a.sunI) * t; this.sun.intensity *= 1 - 0.86 * cloud;
      this.scene.environmentIntensity = (a.amb + (b.amb - a.amb) * t) * 0.62;
      const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, 0.1, 100); this.scene.environment = this.env.texture; old?.dispose();
    }
    // After dark the same light plays the moon.
    const d = this.dir.y > -0.05 ? this.dir.clone() : new THREE.Vector3(0.35, 0.72, 0.4).normalize(); d.y = Math.max(d.y, 0.09); d.normalize();
    // Snap to whole texels, so that shadow edges do not crawl while driving.
    const step = (2 * this.spanned) / (this.sun.shadow.mapSize.x || 2048), f = focus.clone(); f.x = Math.round(f.x / step) * step; f.z = Math.round(f.z / step) * step;
    this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(d, 210);
  }
  get renderer() { return this.r; }
}
