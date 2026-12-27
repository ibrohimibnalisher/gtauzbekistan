import * as THREE from 'three';
import type { CarBody } from './car/physics';
import { Person, type Point } from './person';
import { CAST, type CastId } from './story/cast';
import type { StoryView } from './story/story';
import type { Walker } from './walk/walker';
import type { CityMap } from './world/data';
import { lit } from './world/light';

/** Metres between two who talk when the hero has come by car, height of the pavement and of the eyes. */
const APART = 1.35, PAVEMENT = 0.14, EYES = 1.6;

/** The people of the story at the kerb, and the camera while they talk. */
export class StoryScene {
  readonly group = new THREE.Group(); private mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { reach: 10 }); private people = new Map<CastId, Person>(); private hero: { person: Person; coat: number } | null = null; private time = 0; private side = 1; private shot = '';
  /** `coat` is what the hero wears. */
  update(dt: number, story: StoryView, car: CarBody, walker: Walker | null, coat: number, playing: boolean) {
    this.time += dt; const p = playing ? story.present : null; for (const [id, o] of this.people) if (id !== p?.who) o.group.visible = false; if (this.hero) this.hero.person.group.visible = false; if (!p) return;
    let who = this.people.get(p.who); if (!who) { who = new Person(CAST[p.who].look, this.mat); this.people.set(p.who, who); this.group.add(who.group); }
    const me = this.standing(p.at, car, walker), look = p.talking ? me : walker ?? car; who.put(p.at, PAVEMENT, dt, Math.atan2(look.z - p.at.z, look.x - p.at.x), false, p.talking ? 0 : this.time);
    if (!p.talking || walker) return; if (this.hero?.coat !== coat) { this.hero?.person.group.removeFromParent(); this.hero = { person: new Person({ ...CAST.jahongir.look, coat }, this.mat), coat }; this.group.add(this.hero.person.group); }
    this.hero!.person.put(me, PAVEMENT, dt, Math.atan2(p.at.z - me.z, p.at.x - me.x), false, 0);
  }
  /** Where the hero stands in a talk: where they are on foot, or along the kerb from the other one. */
  private standing(at: Point, car: CarBody, walker: Walker | null): Point { return walker ?? { x: at.x - Math.cos(car.yaw) * APART, z: at.z - Math.sin(car.yaw) * APART }; }
  /** Looks over the shoulder of whoever listens at whoever speaks; slowly round the car or the hero when nobody is there. Returns the angle of the lens. */
  film(cam: THREE.PerspectiveCamera, map: CityMap, story: StoryView, car: CarBody, walker: Walker | null): number {
    const p = story.present, line = story.said;
    if (p?.talking && line) {
      const me = this.standing(p.at, car, walker), hero = line[0] === 'jahongir', from = hero ? p.at : me, to = hero ? me : p.at, d = Math.hypot(to.x - from.x, to.z - from.z) || 1, x = (to.x - from.x) / d, z = (to.z - from.z) / d, off = 0.62, back = 1.15;
      const spot = (s: number) => ({ x: from.x - x * back - z * off * s, z: from.z - z * back + x * off * s }), clear = (s: number) => { const q = spot(s), l = car.spec.length / 2 + 0.3, w = car.spec.width / 2 + 0.3, dx = q.x - car.x, dz = q.z - car.z, u = dx * Math.cos(car.yaw) + dz * Math.sin(car.yaw), v = dz * Math.cos(car.yaw) - dx * Math.sin(car.yaw); return !map.contacts(q.x, q.z, 0.25).length && !(Math.abs(u) < l && Math.abs(v) < w); };
      // One side for the whole shot: the camera must not jump while somebody speaks.
      const shot = `${p.who}${hero}${from.x.toFixed()}`; if (shot !== this.shot) { this.shot = shot; this.side = [1, -1].find(clear) ?? 1; } const c = spot(this.side);
      cam.position.set(c.x, PAVEMENT + 1.74, c.z); cam.lookAt(to.x + z * 0.12 * this.side, PAVEMENT + EYES - 0.12, to.z - x * 0.12 * this.side); return 40;
    }
    this.shot = ''; const c = walker ?? car, r = walker ? 3 : 5.6 + Math.max(0, car.spec.length - 4.4), a = c.yaw + 0.75 + this.time * 0.045, seen = map.sight(c.x, c.z, c.x + Math.cos(a) * r * 1.1, c.z + Math.sin(a) * r * 1.1), k = Math.max(0.35, Math.min(1, seen * 0.92));
    cam.position.set(c.x + Math.cos(a) * r * k, walker ? 1.75 : 1.5, c.z + Math.sin(a) * r * k); cam.lookAt(c.x, walker ? 1.35 : 0.8, c.z); return 46;
  }
}
