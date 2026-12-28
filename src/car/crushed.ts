import * as THREE from 'three';

/**
 * Folds the ends and sides of the cars of the traffic where they were hit. All cars of a kind share one model, so unlike the
 * player's car, whose skin is bent once, theirs is bent while it is drawn: `aHurt` holds the marks of the front, the rear, the
 * left and the right side of each car (`dark` makes the first of them say that its lamps are off), `aHalf` half its length and width. Meshes without them stay as they are.
 */
export const dark = (front: number) => -1 - front;
export function crushed<M extends THREE.Material>(m: M, glass = false): M {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aHurt; attribute vec2 aHalf; varying vec4 vHurt; varying vec3 vCar; varying float vDark;
      float fold(vec3 p){ return sin(p.z*7.3+p.y*5.1)*.5 + sin(p.z*17.+p.y*13.+p.x*11.)*.3 + sin(p.y*29.-p.z*9.)*.2; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vHurt = vec4(0.); vCar = vec3(0.); vDark = 0.;
      if (aHalf.x > 0.) {
        vDark = step(aHurt.x, -.5); float front = vDark > .5 ? -1.-aHurt.x : aHurt.x;
        float uneven = .75 + .35*fold(position), f = smoothstep(aHalf.x-1.35, aHalf.x, position.x)*front, b = smoothstep(aHalf.x-1.15, aHalf.x, -position.x)*aHurt.y;
        transformed.x += .62*(b*b/(aHurt.y+.05) - f*f/(front+.05))*uneven;
        transformed.y += .16*f*sin((position.x-aHalf.x)*4.6+3.)*smoothstep(.55, .85, position.y) - .05*(f+b)*step(position.y, .55);
        float l = smoothstep(aHalf.y-.55, aHalf.y, -position.z)*aHurt.z, q = smoothstep(aHalf.y-.55, aHalf.y, position.z)*aHurt.w, mid = 1.-smoothstep(.25, .8, abs(position.x)/aHalf.x);
        transformed.z += .34*(l-q)*mid*uneven*(1.2-.6*abs(position.y-.65));
        vHurt = vec4(f, b, l*mid, q*mid); vCar = position;
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vHurt; varying vec3 vCar; varying float vDark; float grain(vec2 p){ p = fract(p*vec2(127.31, 311.7)); p += dot(p, p+34.21); return fract(p.x*p.y); }
      float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(grain(i), grain(i+vec2(1.,0.)), f.x), mix(grain(i+vec2(0.,1.)), grain(i+vec2(1.,1.)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float hurt = max(max(vHurt.x, vHurt.y), max(vHurt.z, vHurt.w));
      if (hurt > .02) { vec2 at = vec2(vCar.x+vCar.z, vCar.y); ${glass
      ? 'float web = smoothstep(.62, .7, cloud(at*vec2(23., 31.)))*smoothstep(.06, .3, hurt); diffuseColor = mix(diffuseColor, vec4(.8, .87, .88, .8), web);'
      : `float dirt = cloud(at*vec2(6., 9.)), line = cloud(at*vec2(5., 85.)); diffuseColor.rgb *= 1.-.55*smoothstep(.2, .8, dirt*hurt*2.2);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .31, .32)*(.4+.6*line), .6*smoothstep(.5, .7, hurt*(.2+dirt)*(.45+line)));`} }`)
      // A broken lamp stays dark.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= (1.-smoothstep(.2, .3, hurt))*(1.-vDark);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (hurt > .03) normal = normalize(normal + min(1., hurt*1.6)*(vec3(cloud(vCar.zy*9.+vCar.x*4.), cloud(vCar.xy*8.+3.), cloud(vCar.xz*9.+7.))-.5)*1.3);`);
    if (m instanceof THREE.MeshBasicMaterial) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 1.-.97*smoothstep(.2, .3, hurt);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `crushed ${glass} ${key}`; return m;
}
