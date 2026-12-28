import * as THREE from 'three';
import { buildSquare, plain } from './city';
import { sample } from './railway';
import type { CityMap, Square } from './data';
import { LampMap, lampPools, type Pool } from './light';
import type { Props, Trees } from './props';
import { Shopfronts } from './shopfronts';
import { loadSquare } from './squares';

/** Squares farther away than the view by this much are let go, so that turning back at a border does not load them again. */
const SPARE = 250;
/** Milliseconds of a frame that building may take while the player drives. */
const BUDGET = 4;
/** The plain under everything makes way for the underpasses close by. Metres. */
const LEVEL = -0.3, DEEP = -7, PIT = 450;
interface Piece { i: number; j: number; square: Square | null; group: THREE.Group; pools: Pool[]; work: Iterator<void> | null; gone: boolean }

/** The city around the player: brings its squares in on the way and lets those behind go. */
export class Town {
  readonly group = new THREE.Group(); private readonly pieces = new Map<string, Piece>(); private readonly ground = plain(); private readonly lamps: LampMap; private readonly shops: Shopfronts; private coming = 0; private missed = new Map<string, number>(); private clock = 0;
  /** `reach` is how far the player sees, `lights` are pools of light that belong to no square. */
  constructor(private readonly map: CityMap, private readonly props: Props, private readonly trees: Trees, public reach: number, lights: readonly Pool[], small: boolean) {
    this.lamps = new LampMap(() => this.pools(lights), small ? 900 : 1500, small ? 512 : 1024); this.shops = new Shopfronts(map, map.venues, small ? 0.5 : 1); this.group.add(this.shops.group, this.ground, props.group, trees.group, sample());
  }
  private *pools(more: readonly Pool[]) { yield* more; for (const p of this.pieces.values()) yield* p.pools; }
  private away(i: number, j: number, x: number, z: number) { const T = this.map.city!.tile; return Math.hypot(Math.max(i * T - x, 0, x - (i + 1) * T), Math.max(j * T - z, 0, z - (j + 1) * T)); }
  /** Squares that ought to be there and are not, the nearest first. */
  private wanted(x: number, z: number, reach: number) {
    const T = this.map.city!.tile, out: { i: number; j: number; d: number }[] = [];
    for (let i = Math.floor((x - reach) / T); i <= Math.floor((x + reach) / T); i++) for (let j = Math.floor((z - reach) / T); j <= Math.floor((z + reach) / T); j++) { const d = this.away(i, j, x, z), key = `${i}_${j}`; if (d < reach && this.map.exists(i, j) && !this.pieces.has(key) && (this.missed.get(key) ?? 0) <= this.clock) out.push({ i, j, d }); }
    return out.sort((a, b) => a.d - b.d);
  }
  private async bring(i: number, j: number) {
    const key = `${i}_${j}`, p: Piece = { i, j, square: null, group: new THREE.Group(), pools: [], work: null, gone: false }; this.pieces.set(key, p); this.coming++;
    try {
      const raw = await loadSquare(i, j); if (p.gone) return;
      p.square = this.map.attach(i, j, raw); p.pools = lampPools(raw); p.work = this.build(p, p.square); this.missed.delete(key);
    } catch (e) { console.warn(String(e)); if (!p.gone) this.pieces.delete(key); this.missed.set(key, this.clock + 5); } // the next try comes later
    finally { this.coming--; }
  }
  private *build(p: Piece, q: Square): Iterator<void> { this.group.add(p.group); yield* buildSquare(this.map, q, p.group); yield; this.props.add(q); yield; this.shops.add(q); yield; this.trees.add(q); this.lamps.stale(); }
  private drop(key: string, p: Piece) {
    p.gone = true; this.pieces.delete(key); if (!p.square) return; this.map.detach(p.i, p.j); this.props.remove(p.square); this.shops.remove(p.square); this.trees.remove(p.square); this.group.remove(p.group); p.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
  /** Everything in sight of a place, before the player gets there. `step` hears how much is done, 0 to 1. */
  async open(x: number, z: number, step: (done: number) => Promise<void> = async () => {}) {
    const all = this.wanted(x, z, this.reach); let n = 0;
    for (let k = 0; k < all.length; k += 4) { await Promise.all(all.slice(k, k + 4).map(({ i, j }) => this.bring(i, j))); this.construct(Infinity); await step((n += 4) / all.length); }
    while (this.coming) await new Promise((r) => setTimeout(r, 20)); this.construct(Infinity); this.sweep(x, z);
  }
  private construct(ms: number) { const end = performance.now() + ms; for (const p of this.pieces.values()) while (p.work) { if (p.work.next().done) p.work = null; if (performance.now() > end) return; } }
  private sweep(x: number, z: number) { for (const [key, p] of this.pieces) if (this.away(p.i, p.j, x, z) > this.reach + SPARE) this.drop(key, p); }
  /** Hides the city, or brings it back as it was. The plain, the trees and the light of lamps stay for whatever lies outside it. */
  show(on: boolean) { for (const o of this.group.children) if (o !== this.ground && o !== this.trees.group) o.visible = on; }
  /** The plain and the lamps go along with a player outside the city; its squares wait. */
  outside(x: number, z: number, eye: THREE.Vector3) { this.ground.position.x = eye.x; this.ground.position.z = eye.z; this.lamps.update(x, z); }
  update(dt: number, x: number, z: number, eye: THREE.Vector3) {
    this.clock += dt; this.ground.position.x = eye.x; this.ground.position.z = eye.z; this.ground.position.y = this.map.decks.pit(x, z, PIT) ? DEEP : LEVEL; this.sweep(x, z);
    if (this.coming < 2) { const [next] = this.wanted(x, z, this.reach); if (next) void this.bring(next.i, next.j); }
    this.shops.update(); this.construct(BUDGET); this.lamps.update(x, z);
  }
}
