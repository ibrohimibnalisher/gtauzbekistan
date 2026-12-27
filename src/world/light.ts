import * as THREE from 'three';
import type { Detail } from './data';

/** Uniforms shared by every city material. */
export const city = { night: { value: 0 }, lampMap: { value: null as THREE.Texture | null }, lampSpan: { value: 1500 }, /** The middle of the lamp map. */ lampAt: { value: new THREE.Vector2() }, macro: { value: null as THREE.Texture | null }, time: { value: 0 }, /** How wet the ground is and how much snow lies on it, 0 to 1. */ wet: { value: 0 }, snow: { value: 0 } };

/** A pool of light on the ground: its middle, its radius and how bright it is, 0 to 1. */
export interface Pool { x: number; z: number; r: number; power: number }
/** The pools under the lamps of one piece of the city. */
export function lampPools({ lamps }: Detail): Pool[] {
  const out: Pool[] = []; for (let i = 0; i < lamps.length; i += 4) { const a = (lamps[i + 2] * Math.PI) / 180, big = lamps[i + 3], o = big ? 2.4 : 1.2; for (const k of big > 2 ? [o, -o] : [o]) out.push({ x: lamps[i] / 10 + Math.cos(a) * k, z: lamps[i + 1] / 10 + Math.sin(a) * k, r: big ? 24 : 17, power: 1 }); } return out;
}
/**
 * Thousands of street lamps would be far too many real lights, so the pools near the player are painted into a map of
 * the ground, and every material adds that light to itself after dark. The map is painted anew after some way.
 */
export class LampMap {
  private readonly c = document.createElement('canvas'); private readonly g: CanvasRenderingContext2D; private readonly t: THREE.CanvasTexture; private readonly spot = document.createElement('canvas'); private from = { x: Infinity, z: 0 };
  constructor(private readonly pools: () => Iterable<Pool>, private readonly span = 1500, size = 1024) {
    this.c.width = this.c.height = size; this.g = this.c.getContext('2d')!; this.t = new THREE.CanvasTexture(this.c); this.t.flipY = false; this.t.generateMipmaps = true; city.lampMap.value = this.t; city.lampSpan.value = span;
    const n = (this.spot.width = this.spot.height = 64), g = this.spot.getContext('2d')!, q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgb(190,190,190)'); q.addColorStop(0.3, 'rgb(120,120,120)'); q.addColorStop(0.62, 'rgb(38,38,38)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n);
  }
  /** Something came or went. */
  stale() { this.from.x = Infinity; }
  update(x: number, z: number) {
    if (city.night.value < 0.01 || Math.hypot(x - this.from.x, z - this.from.z) < 160) return; this.from = { x, z }; city.lampAt.value.set(x, z);
    const { g, c, span } = this, k = c.width / span, H = span / 2; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.width); g.globalCompositeOperation = 'lighter';
    for (const p of this.pools()) { const u = p.x - x + H, v = p.z - z + H; if (u < p.r || v < p.r || u > span - p.r || v > span - p.r) continue; g.globalAlpha = p.power; g.drawImage(this.spot, (u - p.r) * k, (v - p.r) * k, 2 * p.r * k, 2 * p.r * k); }
    this.t.needsUpdate = true;
  }
}
interface Opts { ground?: number; facade?: boolean; reach?: number; sway?: boolean; /** Grass grows over parts of it. */ lawn?: boolean; /** Share of what faces the sky that snow covers. */ snow?: number }
export function lit<T extends THREE.MeshStandardMaterial>(m: T, o: Opts = {}): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNight: city.night, uLampMap: city.lampMap, uLampSpan: city.lampSpan, uLampAt: city.lampAt, uMacro: city.macro, uTime: city.time, uWet: city.wet, uSnow: city.snow });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vCity;\nuniform float uTime;${o.facade ? '\nattribute float seed; varying float vSeed; varying vec2 vBay;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${o.sway ? '\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z; transformed.xz += vec2(sin(uTime*1.1+ph), cos(uTime*.9+ph)) * .012 * max(0., position.y-2.);\n#endif' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 cw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          cw = instanceMatrix * cw;
        #endif
        vCity = (modelMatrix * cw).xyz;${o.facade ? ' vSeed = seed; vBay = uv;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCity; uniform float uNight; uniform sampler2D uLampMap; uniform float uLampSpan; uniform vec2 uLampAt; uniform sampler2D uMacro; uniform float uWet, uSnow;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      ${o.facade ? 'varying float vSeed; varying vec2 vBay; float glassK;' : ''}`);
    if (o.ground) f = f.replace('#include <map_fragment>', `
      vec2 gp = vCity.xz / ${o.ground.toFixed(2)};
      vec4 gt = texture2D(map, gp);
      float m1 = texture2D(uMacro, vCity.xz/97.).r, m2 = texture2D(uMacro, vCity.zx/13.7).r;
      diffuseColor.rgb *= gt.rgb * (.68 + .4*m1 + .24*m2);${o.lawn ? '\n float lawn = smoothstep(.36, .5, m1 * .8 + m2 * .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .205, .05) * (.55 + gt.g + .4 * m2), lawn);' : ''}`);
    if (o.ground) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      float pud = smoothstep(.5, .72, m2) * uWet;
      diffuseColor.rgb *= 1. - .38*uWet;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74,.78,.84), uSnow * ${(o.snow ?? 0.92).toFixed(2)} * smoothstep(.12, .5, m1*.6 + m2*.55));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, mix(.42, .1, pud), uWet * (1. - .8*uSnow));');
    else if (o.snow) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 upN = normalize(cross(dFdx(vCity), dFdy(vCity))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74,.78,.84), uSnow * ${o.snow.toFixed(2)} * smoothstep(.45, .85, abs(upN.y)));`);
    if (o.facade) f = f.replace('#include <map_fragment>', `
      float fl = floor(vBay.y); float row = fl < .5 ? 0. : 1. + mod(fl-1., 2.);
      vec2 fuv = vec2(vBay.x*.5, (row + fract(vBay.y))/3.);
      vec4 ft = textureGrad(map, fuv, dFdx(vBay)*vec2(.5,.333), dFdy(vBay)*vec2(.5,.333));
      glassK = clamp((1.-ft.a)*2., 0., 1.);
      diffuseColor.rgb = ft.rgb * mix(diffuseColor.rgb, vec3(1.), glassK);
      diffuseColor.rgb *= mix(.8, 1., smoothstep(0., 5., vCity.y));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .07, glassK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .75, glassK);');
    // Leaf cards seen edge-on look like spikes, so they are left out.
    if (o.sway) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 cardN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (abs(dot(cardN, normalize(vViewPosition))) < .26) discard;`);
    s.fragmentShader = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 luv = (vCity.xz - uLampAt) / uLampSpan + .5;
      float lamp = texture2D(uLampMap, luv).r * uNight * smoothstep(${(o.reach ?? 9).toFixed(1)}, 3., vCity.y);
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .78, .5) * lamp * 1.15;
      ${o.facade ? `float wall = floor(vSeed*100. + .5); vec2 cell = floor(vBay) + vec2(mod(wall, 509.)*.37, mod(wall, 251.)*.73); float hr = h21(cell); float on = step(fl < .5 ? .45 : .66, hr) * uNight;
      vec3 room = mix(vec3(1.,.56,.2), vec3(.9,.86,.7), step(.94, hr)) * (.45 + .75*h21(cell+7.));
      totalEmissiveRadiance += glassK * on * room * (.55 + .45*fract(vBay.y)) * .62;` : ''}`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
}
