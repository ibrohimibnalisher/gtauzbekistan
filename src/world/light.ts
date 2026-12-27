import * as THREE from 'three';
import type { RawMap } from './data';

/** Uniforms shared by every city material. */
export const city = { night: { value: 0 }, lampMap: { value: null as THREE.Texture | null }, lampSpan: { value: 2800 }, macro: { value: null as THREE.Texture | null }, time: { value: 0 }, /** How wet the ground is and how much snow lies on it, 0 to 1. */ wet: { value: 0 }, snow: { value: 0 } };

/**
 * Two thousand street lamps would be far too many real lights, so their pools are painted
 * once into a map of the city, and every material adds that light to itself after dark.
 */
export function bakeLamps(raw: RawMap, pools: { x: number; z: number; r: number }[] = []) {
  const n = 2048, span = raw.half * 2, k = n / span, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < raw.lamps.length; i += 4) {
    const a = (raw.lamps[i + 2] * Math.PI) / 180, big = raw.lamps[i + 3], R = big ? 24 : 17, x = (raw.lamps[i] / 10 + Math.cos(a) * (big ? 2.4 : 1.2) + raw.half) * k, y = (raw.lamps[i + 1] / 10 + Math.sin(a) * (big ? 2.4 : 1.2) + raw.half) * k;
    const q = g.createRadialGradient(x, y, 0, x, y, R * k); q.addColorStop(0, 'rgb(190,190,190)'); q.addColorStop(0.3, 'rgb(120,120,120)'); q.addColorStop(0.62, 'rgb(38,38,38)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(x - R * k, y - R * k, 2 * R * k, 2 * R * k);
  }
  for (const p of pools) { const x = (p.x + raw.half) * k, y = (p.z + raw.half) * k, R = p.r * k, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgb(165,165,165)'); q.addColorStop(0.45, 'rgb(105,105,105)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; city.lampMap.value = t; city.lampSpan.value = span;
}
interface Opts { ground?: number; facade?: boolean; reach?: number; sway?: boolean; /** Share of what faces the sky that snow covers. */ snow?: number }
export function lit<T extends THREE.MeshStandardMaterial>(m: T, o: Opts = {}): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNight: city.night, uLampMap: city.lampMap, uLampSpan: city.lampSpan, uMacro: city.macro, uTime: city.time, uWet: city.wet, uSnow: city.snow });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vCity;\nuniform float uTime;${o.facade ? '\nattribute float seed; varying float vSeed; varying vec2 vBay;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${o.sway ? '\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z; transformed.xz += vec2(sin(uTime*1.1+ph), cos(uTime*.9+ph)) * .012 * max(0., position.y-2.);\n#endif' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 cw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          cw = instanceMatrix * cw;
        #endif
        vCity = (modelMatrix * cw).xyz;${o.facade ? ' vSeed = seed; vBay = uv;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCity; uniform float uNight; uniform sampler2D uLampMap; uniform float uLampSpan; uniform sampler2D uMacro; uniform float uWet, uSnow;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      ${o.facade ? 'varying float vSeed; varying vec2 vBay; float glassK;' : ''}`);
    if (o.ground) f = f.replace('#include <map_fragment>', `
      vec2 gp = vCity.xz / ${o.ground.toFixed(2)};
      vec4 gt = texture2D(map, gp);
      float m1 = texture2D(uMacro, vCity.xz/97.).r, m2 = texture2D(uMacro, vCity.zx/13.7).r;
      diffuseColor.rgb *= gt.rgb * (.68 + .4*m1 + .24*m2);`);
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
      vec2 luv = vCity.xz / uLampSpan + .5;
      float lamp = texture2D(uLampMap, luv).r * uNight * smoothstep(${(o.reach ?? 9).toFixed(1)}, 3., vCity.y);
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .78, .5) * lamp * 1.15;
      ${o.facade ? `vec2 cell = floor(vBay) + vec2(vSeed*17., vSeed*3.); float hr = h21(cell); float on = step(fl < .5 ? .45 : .66, hr) * uNight;
      vec3 room = mix(vec3(1.,.56,.2), vec3(.9,.86,.7), step(.94, hr)) * (.45 + .75*h21(cell+7.));
      totalEmissiveRadiance += glassK * on * room * (.55 + .45*fract(vBay.y)) * .62;` : ''}`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
}
