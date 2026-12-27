import type * as THREE from 'three';
import type { CarSpec } from './specs';

/** The marks of the front, the rear, the left and the right side. */
export interface Bad { value: THREE.Vector4 }
const NOISE = `
  float sh(vec2 p){ p = fract(p*vec2(127.31,311.7)); p += dot(p,p+34.21); return fract(p.x*p.y); }
  float sn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1.,0.)),f.x), mix(sh(i+vec2(0.,1.)),sh(i+vec2(1.,1.)),f.x), f.y); }`;

/** Lets primer and bare metal show in long scrapes through the finish where the `wear` of the skin is high. */
export function bruised(m: THREE.MeshStandardMaterial) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wear; attribute vec3 rest; varying float vWear; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = wear; vRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vWear; varying vec3 vRest; float bare;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float along = vRest.x + vRest.z*.8, slant = vRest.y + along*.09 + .03*sn(vec2(along*2.3, vRest.y*3.)), area = smoothstep(.3, .8, sn(vec2(along*2.1+4., slant*6.5))), line = sn(vec2(along*1.9+slant*3., slant*95.)), hair = sn(vec2(along*4.+slant*9., slant*300.));
      float worn = min(vWear, .85)*(.12+.88*area); bare = smoothstep(.42, .52, worn*(.4+.75*line)); float scuff = smoothstep(.22, .5, worn*(.35+.8*hair));
      diffuseColor.rgb = mix(diffuseColor.rgb*(1.-.2*vWear*sn(vRest.xy*5.+vRest.z*3.)), diffuseColor.rgb*.6+.1, scuff*.55*step(.01, vWear));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.09,.085,.08), vec3(.3,.31,.32), smoothstep(.45,.75,hair)), bare*.9);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .55, max(bare, vWear*.5));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat *= 1. - max(bare, vWear*.6);\n #endif');
  };
  m.customProgramCacheKey = () => `bruised ${key}`;
}

/** Cracks the windscreen and the rear window after a heavy blow, and leaves only splinters of the side windows. */
export function crackedGlass(m: THREE.MeshPhysicalMaterial, bad: Bad, spec: CarSpec) {
  const top = spec.height * 0.78;
  m.onBeforeCompile = (s) => {
    s.uniforms.uBad = bad;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest; uniform vec4 uBad;${NOISE}
      float web(vec2 p, float reach){
        float r = length(p), a = atan(p.y, p.x)/6.2832, k = a*17. + (sn(vec2(r*4., 3.))-.5)*.9, ray = floor(k), w = max(.0022, fwidth(r)*.8);
        float spoke = (1.-smoothstep(w*.5, w*1.5, min(fract(k),1.-fract(k))*r*6.2832/17.))*step(r, reach*(.55+.6*sh(vec2(ray, 1.))));
        float q = r*9. + sh(vec2(ray, 5.))*.5 + abs(fract(k)-.5)*.35, ring = (1.-smoothstep(w*4., w*14., min(fract(q),1.-fract(q))))*step(.45, sh(vec2(ray, floor(q))))*step(r, reach*.75);
        return max(max(spoke, ring), (1.-smoothstep(.02, .06, r))*.9);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 face = normalize(cross(dFdx(vRest), dFdy(vRest))); float flank = step(.62, abs(face.z)), crack = 0.;
      if (dot(vRest, vRest) > 0.) {
        if (flank < .5 && vRest.x > -.1) { crack = smoothstep(.3, .34, uBad.x)*web(vec2(vRest.z+.28, (vRest.y-${top.toFixed(3)})*1.5), .5+uBad.x); crack = max(crack, smoothstep(.55, .6, uBad.x)*web(vec2(vRest.z-.35, (vRest.y-${(top + 0.08).toFixed(3)})*1.5), .8)); }
        if (flank < .5 && vRest.x < -.3) crack = smoothstep(.3, .34, uBad.y)*web(vec2(vRest.z-.2, (vRest.y-${top.toFixed(3)})*1.5), .5+uBad.y);
        float side = vRest.z < 0. ? uBad.z : uBad.w;
        if (flank > .5 && side > .22) { float left = sn(vRest.xy*vec2(9., 7.))*.6 + sn(vRest.xy*31.)*.25; if (left < .3 + min(.5, side)) discard; crack = .5; }
      }
      diffuseColor = mix(diffuseColor, vec4(.86, .92, .93, .82), crack);`);
  };
  m.customProgramCacheKey = () => `cracked${top.toFixed(3)}`;
}
