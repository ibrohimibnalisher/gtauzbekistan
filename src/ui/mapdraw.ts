import type { CityMap, Edge } from '../world/data';
import type { Route } from '../world/route';
import type { VenueKind } from '../world/venues';
import { li } from '../i18n';
export const MAPC = { bg: '#12282c', park: '#1c4a3c', water: '#1d6f86', bld: '#24444a', bldHi: '#3a676e', road: '#5d7f86', main: '#a9c3c2', route: '#ffb627', text: '#f3ead7', me: '#ffffff' };
/** Dots of shops, cafés and other places, by what they are. */
const EAT = '#ffb27a', BUY = '#8fd0ff', CARE = '#9fe0b0', REST = '#d9c3ff';
export const VENUE_COLORS: Record<VenueKind, string> = { market: BUY, clothes: BUY, tech: BUY, goods: BUY, mall: BUY, food: EAT, cafe: EAT, pharmacy: CARE, clinic: CARE, beauty: CARE, gym: CARE, bank: REST, hotel: REST, school: REST, culture: REST };
interface Box { x0: number; z0: number; x1: number; z1: number }
interface Plan { classes: Edge[][]; cover: { color: string; box: Box; ring: number[] }[] }
const plans = new WeakMap<CityMap, Plan>();
const ringBox = (r: number[]): Box => { const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }; for (let i = 0; i < r.length; i += 2) { b.x0 = Math.min(b.x0, r[i] / 10); b.x1 = Math.max(b.x1, r[i] / 10); b.z0 = Math.min(b.z0, r[i + 1] / 10); b.z1 = Math.max(b.z1, r[i + 1] / 10); } return b; };
/** What a map of the city needs, sorted once. */
function plan(map: CityMap): Plan {
  let p = plans.get(map); if (p) return p; p = { classes: [[], [], [], [], [], [], [], []], cover: [] }; for (const e of map.edges) p.classes[e.cls].push(e);
  if (map.city) for (const k of ['park', 'water'] as const) for (const ring of map.city.cover[k]) p.cover.push({ color: MAPC[k], ring, box: ringBox(ring) }); plans.set(map, p); return p;
}
/** The lowest class of street worth drawing at `k` px per metre: a whole city of lanes is only a smear. */
const finest = (k: number) => (k > 0.7 ? 7 : k > 0.16 ? 6 : k > 0.09 ? 5 : k > 0.05 ? 4 : 3);
/** Draw the city plan for a view: px per metre `k`, with (cx,cz) at the canvas origin. */
export function drawMap(g: CanvasRenderingContext2D, map: CityMap, k: number, b: Box, labels = false) {
  const raw = map.raw, { classes, cover } = plan(map), inb = (x: number, z: number, m = 60) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m, meets = (o: Box) => o.x0 < b.x1 && o.x1 > b.x0 && o.z0 < b.z1 && o.z1 > b.z0;
  const ring = (r: number[]) => { g.moveTo(r[0] / 10, r[1] / 10); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i] / 10, r[i + 1] / 10); g.closePath(); };
  for (const c of [MAPC.park, MAPC.water]) { g.fillStyle = c; g.beginPath(); for (const o of cover) if (o.color === c && Math.max(o.box.x1 - o.box.x0, o.box.z1 - o.box.z0) * k > 2 && meets(o.box)) ring(o.ring); g.fill(); }
  const there = [...map.squares.values()].filter((q) => meets({ x0: q.x, z0: q.z, x1: q.x + q.size, z1: q.z + q.size }));
  if (k > 0.3) { g.fillStyle = MAPC.bld; g.beginPath(); for (const { raw: d } of there) for (const q of d.buildings) if (!q[1] && inb(q[6][0][0] / 10, q[6][0][1] / 10)) q[6].forEach(ring); g.fill('evenodd'); }
  g.fillStyle = MAPC.bldHi; g.beginPath(); for (const { raw: d } of there) for (const s of Object.values(d.special)) ring(s.foot); g.fill();
  g.lineCap = g.lineJoin = 'round'; const close = k > 0.25 ? map.edgesIn(b.x0, b.z0, b.x1, b.z1) : null;
  for (let pass = finest(k); pass >= 0; pass--) {
    g.strokeStyle = pass < 4 ? MAPC.main : MAPC.road; g.beginPath();
    for (const e of close ?? classes[pass]) { if (e.cls !== pass) continue; const n = e.pts.length; if (!close && !inb(e.pts[0], e.pts[1], 200) && !inb(e.pts[n - 2], e.pts[n - 1], 200)) continue; g.moveTo(e.pts[0], e.pts[1]); for (let i = 2; i < n; i += 2) g.lineTo(e.pts[i], e.pts[i + 1]); }
    g.lineWidth = Math.max([14, 13, 10, 8, 6.5, 6, 5, 3][pass], (pass < 4 ? 1.5 : 1) / k); g.stroke();
  }
  if (!labels) return;
  g.textAlign = 'center'; g.textBaseline = 'middle'; const seen: [number, number][] = [], room = (x: number, z: number, r: number) => { if (seen.some(([a, c]) => Math.abs(a - x) < r && Math.abs(c - z) < r * 0.4)) return false; seen.push([x, z]); return true; };
  g.strokeStyle = 'rgba(8,24,27,.85)';
  // Districts first: seen from far away nothing else has a name.
  if (k < 0.35) for (const p of raw.places) { const x = p[3] / 10, z = p[4] / 10; if (p[5] !== 'd' || !inb(x, z)) continue; seen.push([x, z]); g.font = `700 ${15 / k}px Onest Variable, sans-serif`; g.lineWidth = 4 / k; g.fillStyle = '#ffd98a'; const name = k < 0.1 ? p[li() as 0 | 1 | 2].replace(/ \S+$/, '') : p[li() as 0 | 1 | 2]; g.strokeText(name, x, z); g.fillText(name, x, z); }
  for (const p of raw.places) { const label = p[li() as 0 | 1 | 2], x = p[3] / 10, z = p[4] / 10, kind = p[5]; if (kind === 'd' || !inb(x, z) || k < (kind === 'm' || kind === 't' ? 0.16 : 0.35) || !room(x, z, 120 / k)) continue; g.font = `600 ${13 / k}px Onest Variable, sans-serif`; g.lineWidth = 3.5 / k; g.fillStyle = kind === 'm' ? '#6fd3e0' : kind === 'p' ? '#a5dfa9' : MAPC.text; g.beginPath(); g.arc(x, z, 3.5 / k, 0, 7); g.fill(); g.strokeText(label, x, z - 12 / k); g.fillText(label, x, z - 12 / k); }
  if (k > 0.9) for (const v of map.venues) { if (!inb(v.x, v.z, 0)) continue; g.fillStyle = VENUE_COLORS[v.kind]; g.beginPath(); g.arc(v.x, v.z, 2.6 / k, 0, 7); g.fill(); if (k < 1.3 || !room(v.x, v.z, 95 / k)) continue; g.font = `500 ${11.5 / k}px Onest Variable, sans-serif`; g.lineWidth = 3 / k; g.strokeText(v.name, v.x, v.z - 9 / k); g.fillText(v.name, v.x, v.z - 9 / k); }
  if (k > 0.5) for (const e of close!) { if (e.name < 0 || e.cls > 5 || e.len < 70 / Math.max(1, k * 0.8)) continue; const m = e.pts.length / 2 >> 1, i = Math.max(1, m), x = (e.pts[2 * i] + e.pts[2 * i - 2]) / 2, z = (e.pts[2 * i + 1] + e.pts[2 * i - 1]) / 2; if (!inb(x, z, 0) || !room(x, z, 170 / k)) continue; let a = Math.atan2(e.pts[2 * i + 1] - e.pts[2 * i - 1], e.pts[2 * i] - e.pts[2 * i - 2]); if (Math.abs(a) > Math.PI / 2) a += Math.PI; g.save(); g.translate(x, z); g.rotate(a); g.font = `500 ${11 / k}px Onest Variable, sans-serif`; g.lineWidth = 3 / k; g.fillStyle = '#d5e4e1'; g.strokeText(raw.names[e.name][li()], 0, 0); g.fillText(raw.names[e.name][li()], 0, 0); g.restore(); }
}
export function drawRoute(g: CanvasRenderingContext2D, r: Route, k: number, from = 0) { g.strokeStyle = MAPC.route; g.lineWidth = 5 / k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); let on = false; for (let i = 0; i < r.cum.length; i++) { if (r.cum[i] < from) continue; if (on) g.lineTo(r.pts[2 * i], r.pts[2 * i + 1]); else g.moveTo(r.pts[2 * i], r.pts[2 * i + 1]); on = true; } g.stroke(); g.fillStyle = MAPC.route; g.beginPath(); g.arc(r.tx, r.tz, 7 / k, 0, 7); g.fill(); g.fillStyle = '#12282c'; g.beginPath(); g.arc(r.tx, r.tz, 3 / k, 0, 7); g.fill(); }
