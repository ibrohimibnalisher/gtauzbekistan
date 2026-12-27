import { suite } from './suite';
import type { Venue, VenueKind } from '../world/venues';

export type BlockKind = 'shelf' | 'rack' | 'screen' | 'counter' | 'table' | 'chair' | 'sofa' | 'plant' | 'fridge' | 'lift' | /** Only stops the walker: whoever draws the room draws it. */ 'solid';
/** Something that stands on the floor: its middle, its size and which way it looks (radians). */
export interface Block { what: BlockKind; x: number; z: number; w: number; d: number; h: number; turn: number }
/** The inside of a place. x runs across, z from the door (0) to the back wall. */
export interface Room { width: number; depth: number; height: number; blocks: Block[]; /** Where one stands to buy. */ till: { x: number; z: number }; /** Where the one who sells stands. */ keeper: { x: number; z: number }; /** Other people. */ guests: { x: number; z: number; turn: number }[]; /** Where one stands to take the lift. */ lift?: { x: number; z: number }; /** The room upstairs, not a public place. */ suite?: true }
type Layout = 'shop' | 'dine' | 'lobby';
const LAYOUT: Record<VenueKind, Layout> = { market: 'shop', pharmacy: 'shop', clothes: 'shop', tech: 'shop', goods: 'shop', food: 'dine', cafe: 'dine', beauty: 'lobby', bank: 'lobby', hotel: 'lobby', gym: 'lobby', clinic: 'lobby', school: 'lobby', culture: 'lobby', mall: 'lobby' };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The same place looks the same at every visit. `up` is the room upstairs. */
export function roomOf(v: Venue, up = false): Room {
  if (up) return suite();
  const layout = LAYOUT[v.kind], big = v.kind === 'market' || v.kind === 'mall', width = clamp(v.width + (big ? 4 : 2), 7, 18), depth = big ? 17 : layout === 'dine' ? 12 : 10, blocks: Block[] = [], guests: Room['guests'] = [];
  const put = (what: BlockKind, x: number, z: number, w: number, d: number, h: number, turn = 0) => blocks.push({ what, x, z, w, d, h, turn }); let seed = v.id * 7919 + 13; const chance = () => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
  let till: Room['till'], keeper: Room['keeper'];
  if (layout === 'shop') {
    // The till is on the left as one comes in, shelves stand in rows behind it.
    const kind: BlockKind = v.kind === 'clothes' ? 'rack' : v.kind === 'tech' ? 'screen' : 'shelf', tx = width / 2 - 1.5; put('counter', tx, 2.6, 1.8, 0.7, 1.05); till = { x: tx, z: 1.7 }; keeper = { x: tx, z: 3.4 };
    for (let z = 5.2; z < depth - 1.6; z += 2.5) { const half = width / 2 - 1.5; put(kind, -half / 2 - 0.45, z, half - 0.6, 0.8, 1.7); put(kind, half / 2 + 0.45, z, half - 0.6, 0.8, 1.7); if (chance() > 0.45) guests.push({ x: (chance() - 0.5) * 1.2 + (chance() > 0.5 ? half / 2 : -half / 2), z: z + 1.2, turn: -Math.PI / 2 }); }
    if (v.kind === 'market') put('fridge', 0, depth - 0.5, width - 2, 0.8, 2.1, Math.PI); else put(kind, 0, depth - 0.5, width - 2, 0.7, 2); put(kind, -width / 2 + 0.45, 3, 0.7, 2.4, 1.6);
  } else if (layout === 'dine') {
    put('counter', 0, depth - 2, width - 3, 0.75, 1.1); till = { x: 0, z: depth - 2.95 }; keeper = { x: 0, z: depth - 1.1 };
    for (const s of [-1, 1]) for (let z = 2.2; z < depth - 4; z += 2.6) { const x = s * (width / 2 - 1.75); put('table', x, z, 0.9, 0.9, 0.76); put('chair', x, z - 0.85, 0.5, 0.5, 0.9, 0); put('chair', x, z + 0.85, 0.5, 0.5, 0.9, Math.PI); if (chance() > 0.5) guests.push({ x: x - s * 0.95, z, turn: s > 0 ? 0 : Math.PI }); }
    put('plant', -width / 2 + 0.6, 0.7, 0.6, 0.6, 1.5); put('plant', width / 2 - 0.6, depth - 3.4, 0.6, 0.6, 1.5);
  } else {
    put('counter', 0, depth - 2, Math.min(5, width - 3), 0.8, 1.1); till = { x: 0, z: depth - 3 }; keeper = { x: 0, z: depth - 1.1 };
    for (const s of [-1, 1]) { put('sofa', s * (width / 2 - 0.75), 3.4, 0.9, 2.3, 0.85, s > 0 ? Math.PI / 2 : -Math.PI / 2); put('plant', s * (width / 2 - 0.6), 1.2, 0.6, 0.6, 1.6); put('plant', s * (width / 2 - 0.6), depth - 0.8, 0.6, 0.6, 1.6); }
    if (v.upstairs) put('lift', width / 2 - 3.4, depth - 0.1, 2, 0.2, 2.5);
    guests.push({ x: width / 2 - 2, z: 3.6, turn: Math.PI / 2 }); if (big) for (const s of [-1, 1]) for (const z of [7, 10.5]) put('rack', s * (width / 2 - 2.2), z, 2.6, 0.8, 1.6);
  }
  return { width, depth, height: big ? 4.2 : 3.4, blocks, till, keeper, guests, ...(v.upstairs ? { lift: { x: width / 2 - 3.4, z: depth - 0.9 } } : {}) };
}
