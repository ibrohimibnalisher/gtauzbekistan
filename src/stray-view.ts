import * as THREE from 'three';
import { loadPerson } from './people/ready';
import { LOOKS, Person } from './person';
import type { Boarding, Stray } from './walk/boarding';
import { lit } from './world/light';

/** The drivers whose cars the player has taken. */
export class StrayView {
  readonly group = new THREE.Group(); private people = new Map<Stray, Person>(); private mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { reach: 10 });
  update(all: readonly Stray[], boarding: Boarding | null, dt: number) {
    // The model comes while the player is still on the way to the door.
    if (boarding && boarding.who !== null) loadPerson(LOOKS[boarding.who].body).catch(() => {});
    for (const [s, p] of this.people) if (!all.includes(s)) { p.dispose(); this.people.delete(s); }
    for (const s of all) { let p = this.people.get(s); if (!p) { p = new Person(LOOKS[s.who], this.mat); this.people.set(s, p); this.group.add(p.group); } p.put(s, s.y, dt, s.yaw, false, 0); }
  }
}
