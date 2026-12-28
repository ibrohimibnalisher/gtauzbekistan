import * as THREE from 'three';
import { Soup } from './city';
import type { CityMap, Square } from './data';
import { city, lit } from './light';
import { canvas, rng, tex } from './textures';
import type { Venue, VenueKind } from './venues';

const Std = THREE.MeshStandardMaterial;
const lin = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
/** Colours of the sign board, one of which a place gets, and what its windows show. They are ours, not those of the real companies. */
const LOOKS: Record<VenueKind, { boards: number[]; window: number }> = {
  market: { boards: [0x1d7a46, 0xb3322b, 0x2b6cb0], window: 0 }, mall: { boards: [0x23262b, 0x5a2a6e], window: 7 }, food: { boards: [0xa8331f, 0x2b2f33, 0x7a4a1c, 0x1f5b4c, 0xc06a14], window: 1 }, cafe: { boards: [0x4a3022, 0x2f4a40, 0x8a5a3a], window: 2 },
  pharmacy: { boards: [0x0f8a5f, 0x1b9a86], window: 3 }, clothes: { boards: [0x1f2024, 0x6e2342, 0x2f3b63], window: 4 }, tech: { boards: [0x14487d, 0xc2402a, 0x1f2a33], window: 5 }, goods: { boards: [0x35586b, 0x8c5a17, 0x4e6a2c], window: 0 },
  beauty: { boards: [0x9c3f6d, 0x5b3a70], window: 4 }, bank: { boards: [0x14406b, 0x17624d], window: 6 }, hotel: { boards: [0x2c2a3a, 0x6b4a1e], window: 7 }, gym: { boards: [0x23262b, 0x8f2a22], window: 7 },
  clinic: { boards: [0x1f7fa3, 0x2f8f7a], window: 6 }, school: { boards: [0x23557f, 0x2b6b4a], window: 6 }, culture: { boards: [0x5a2a2a, 0x2c3f5a], window: 7 },
};
/** The same for every branch of a chain, outside and inside. */
export const boardColor = (v: Venue) => { const { boards } = LOOKS[v.kind]; let h = 0; for (const ch of v.sign) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return boards[h % boards.length]; };
const GRID = 3, DOOR = 8, SIGN = { w: 512, h: 72 };

/** Eight shop windows and a door, painted into one picture. */
function windows() {
  const N = 384, r = rng(77), c = canvas(N * GRID, N * GRID, (g) => {
    const cell = (i: number, f: () => void) => { g.save(); g.translate((i % GRID) * N, Math.floor(i / GRID) * N); g.beginPath(); g.rect(0, 0, N, N); g.clip(); const q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, '#8d7f68'); q.addColorStop(0.5, '#5e564a'); q.addColorStop(1, '#3a3732'); g.fillStyle = q; g.fillRect(0, 0, N, N); f();
      const s = g.createLinearGradient(0, 0, N, N); s.addColorStop(0, 'rgba(190,215,230,.34)'); s.addColorStop(0.45, 'rgba(190,215,230,.05)'); s.addColorStop(0.55, 'rgba(190,215,230,.2)'); s.addColorStop(1, 'rgba(190,215,230,.04)'); g.fillStyle = s; g.fillRect(0, 0, N, N); g.fillStyle = '#22272a'; g.fillRect(0, 0, 9, N); g.fillRect(N - 9, 0, 9, N); g.fillRect(0, 0, N, 10); g.fillRect(0, N - 12, N, 12); g.restore(); };
    const lamps = (n: number, y = 40) => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) * N) / n; g.fillStyle = '#ffe9bd'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(255,225,160,.16)'; g.beginPath(); g.arc(x, y, 52, 0, 7); g.fill(); } }, bright = ['#c9473a', '#e0a53a', '#4d9a5c', '#3f7fb5', '#e8e2d2', '#a5593b', '#d8c04a'], any = () => bright[(r() * bright.length) | 0];
    cell(0, () => { lamps(3, 30); for (let y = 0; y < 4; y++) { g.fillStyle = '#d9d2c2'; g.fillRect(20, 118 + y * 66, N - 40, 7); for (let x = 26; x < N - 40; ) { const w = 9 + r() * 15, h = 26 + r() * 26; g.fillStyle = any(); g.fillRect(x, 118 + y * 66 - h, w, h); x += w + 2; } } });
    cell(1, () => { lamps(3, 90); for (const x of [70, 235]) { g.fillStyle = '#3a2a1e'; g.fillRect(x, 262, 96, 10); g.fillRect(x + 43, 270, 9, 80); g.fillStyle = '#8a3b2a'; g.fillRect(x - 34, 236, 24, 100); g.fillRect(x + 106, 236, 24, 100); g.fillStyle = '#f0e8d8'; g.fillRect(x + 20, 254, 18, 8); g.fillRect(x + 58, 254, 18, 8); } });
    cell(2, () => { lamps(4, 66); g.fillStyle = '#5a3b26'; g.fillRect(24, 236, N - 48, 130); g.fillStyle = '#d6b98c'; g.fillRect(20, 226, N - 40, 12); g.fillStyle = '#23221f'; g.fillRect(40, 104, 130, 74); g.fillStyle = '#e9e2d0'; for (let i = 0; i < 5; i++) g.fillRect(52, 116 + i * 12, 60 + r() * 40, 4); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#f2ece0' : '#a86a3a'; g.fillRect(200 + i * 21, 204, 14, 22); } });
    cell(3, () => { g.fillStyle = '#dfe9e4'; g.fillRect(0, 0, N, N); for (let y = 0; y < 5; y++) { g.fillStyle = '#a9bdb5'; g.fillRect(20, 96 + y * 56, N - 40, 5); for (let x = 26; x < N - 40; x += 15) { g.fillStyle = r() > 0.5 ? '#ffffff' : ['#7fb6d6', '#7cc49a', '#e2a59b'][(r() * 3) | 0]; g.fillRect(x, 96 + y * 56 - 30, 11, 30); } } g.fillStyle = '#17905f'; g.fillRect(N / 2 - 16, 120, 32, 110); g.fillRect(N / 2 - 55, 159, 110, 32); });
    cell(4, () => { lamps(3, 34); for (let i = 0; i < 3; i++) { const x = 74 + i * 118; g.fillStyle = '#cbb9a4'; g.beginPath(); g.arc(x, 116, 15, 0, 7); g.fill(); g.fillStyle = any(); g.beginPath(); g.moveTo(x - 34, 140); g.lineTo(x + 34, 140); g.lineTo(x + 22, 232); g.lineTo(x + 40, 318); g.lineTo(x - 40, 318); g.lineTo(x - 22, 232); g.fill(); g.fillStyle = '#2a2826'; g.fillRect(x - 3, 316, 6, 44); } });
    cell(5, () => { g.fillStyle = '#20262b'; g.fillRect(0, 0, N, N); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const q = g.createLinearGradient(0, 60 + y * 130, 160, 170 + y * 130); q.addColorStop(0, ['#3b82c4', '#c4623b', '#3bb58a', '#8a4fc0'][x + 2 * y]); q.addColorStop(1, '#dfeaf2'); g.fillStyle = '#0c0e10'; g.fillRect(26 + x * 172, 54 + y * 130, 160, 100); g.fillStyle = q; g.fillRect(32 + x * 172, 60 + y * 130, 148, 88); } g.fillStyle = '#d9d2c2'; g.fillRect(20, 322, N - 40, 8); });
    cell(6, () => { g.fillStyle = '#b9bdb8'; g.fillRect(0, 0, N, N); for (let x = 16; x < N; x += 24) { g.fillStyle = 'rgba(80,88,92,.35)'; g.fillRect(x, 0, 4, N); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 5, 0, 7, N); } });
    cell(7, () => { lamps(5, 44); g.fillStyle = '#7b6a55'; g.fillRect(40, 214, 130, 130); g.fillStyle = '#c9b48e'; g.fillRect(34, 204, 142, 12); g.fillStyle = '#2f5a3a'; g.beginPath(); g.ellipse(292, 214, 42, 70, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a3a'; g.fillRect(268, 274, 48, 70); });
    cell(DOOR, () => { g.fillStyle = '#2b3034'; g.fillRect(0, 0, N, N); for (const x of [18, N / 2 + 6]) { const q = g.createLinearGradient(0, 20, 0, N); q.addColorStop(0, '#a89672'); q.addColorStop(1, '#4b463d'); g.fillStyle = q; g.fillRect(x, 20, N / 2 - 24, N - 44); } g.fillStyle = '#d8d8d2'; g.fillRect(N / 2 - 30, 150, 12, 110); g.fillRect(N / 2 + 18, 150, 12, 110); });
  }); return tex(c, true, false);
}

/** The fronts of the city's shops, cafés and other places: windows, a door and a sign with the name. */
export class Shopfronts {
  readonly group = new THREE.Group(); private readonly made = new Map<Square, THREE.Group>(); private readonly bySquare = new Map<string, Venue[]>();
  private readonly body = lit(new Std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { reach: 9 }); private readonly glass; private readonly signs = new Set<THREE.MeshStandardMaterial>();
  constructor(map: CityMap, venues: readonly Venue[], private readonly px = 1) {
    const T = map.city?.tile ?? 1, t = windows(); this.glass = new Std({ map: t, emissiveMap: t, emissive: 0xffe2b4, emissiveIntensity: 0, roughness: 0.12, metalness: 0.1 });
    for (const v of venues) { if (v.own) continue; const k = `${Math.floor(v.x / T) * T},${Math.floor(v.z / T) * T}`; let a = this.bySquare.get(k); if (!a) this.bySquare.set(k, (a = [])); a.push(v); }
  }
  add(q: Square) {
    const here = this.bySquare.get(`${q.x},${q.z}`); if (!here) return; const group = new THREE.Group(), body = new Soup(), glass = new Soup(), sign = new Soup(); group.position.set(q.x, 0, q.z);
    // Signs share one picture; two places with the same sign and board share the lettering.
    const rows = new Map<string, { row: number; v: Venue; board: number }>(), row = (v: Venue) => { const board = boardColor(v), k = `${v.sign}|${board}`; let o = rows.get(k); if (!o) rows.set(k, (o = { row: rows.size, v, board })); return o; };
    const placed = here.map((v) => ({ v, sign: row(v) })), cols = rows.size > 28 ? 2 : 1, lines = Math.ceil(rows.size / cols);
    for (const { v, sign: s } of placed) this.front(v, s.row, s.board, cols, lines, body, glass, sign);
    const w = SIGN.w * this.px, h = SIGN.h * this.px, c = canvas(w * cols, h * lines, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; for (const { row: i, v, board } of rows.values()) { const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.fillStyle = `#${board.toString(16).padStart(6, '0')}`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, w, h * 0.07); g.fillStyle = '#fdf7ea'; g.font = `400 ${h * 0.62}px "Russo One", "Onest Variable", sans-serif`; g.fillText(v.sign, x + w / 2, y + h * 0.54, w * 0.93); } });
    const map = tex(c, true, false), face = new Std({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55 }); this.signs.add(face);
    const put = (s: Soup, m: THREE.Material, shadow: boolean) => { const o = new THREE.Mesh(s.geo(q.x, q.z), m); o.castShadow = shadow; o.receiveShadow = true; group.add(o); }; put(body, this.body, true); put(glass, this.glass, false); put(sign, face, false); this.made.set(q, group); this.group.add(group);
  }
  private front(v: Venue, row: number, board: number, cols: number, lines: number, body: Soup, glass: Soup, sign: Soup) {
    const c = Math.cos(v.heading), s = Math.sin(v.heading), W = v.width / 2, r = rng(v.id + 5), top = Math.min(v.wall - 0.1, 4.15), high = Math.min(0.95, top * 0.24), under = top - high, D = 0.16;
    /** `u` runs to the right of someone looking at the front, `d` towards them. */
    const P = (u: number, y: number, d: number) => [v.x + c * d + s * u, y, v.z + s * d - c * u], out = [c, 0, s];
    const pane = (to: Soup, u0: number, u1: number, y0: number, y1: number, d: number, uv: [number, number, number, number]) => { to.quad(P(u0, y0, d), P(u1, y0, d), P(u1, y1, d), P(u0, y1, d), out); const [a, b, e, f] = uv; to.uv.push(a, b, e, b, e, f, a, b, e, f, a, f); };
    const slab = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, hex: number) => { const k = lin(hex), side = [s, 0, -c], q = (a: number[], b: number[], e: number[], f: number[], n: number[]) => body.quad(a, b, e, f, n, k); q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), out); q(P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), [0, 1, 0]); q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y0, d0), P(u0, y0, d0), [0, -1, 0]); q(P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), side); q(P(u0, y0, d1), P(u0, y0, d0), P(u0, y1, d0), P(u0, y1, d1), side.map((n) => -n)); };
    const cell = (i: number): [number, number, number, number] => [(i % GRID) / GRID, 1 - (Math.floor(i / GRID) + 1) / GRID, ((i % GRID) + 1) / GRID, 1 - Math.floor(i / GRID) / GRID];
    const door = v.width > 11 ? 1.5 : 0.8, tall = Math.min(2.35, under - 0.1), look = LOOKS[v.kind].window, dark = 0x24292c;
    slab(-W, -door, 0, 0.42, -0.05, D + 0.04, 0x8d867b); slab(door, W, 0, 0.42, -0.05, D + 0.04, 0x8d867b); slab(-door - 0.15, door + 0.15, 0.02, 0.17, 0, 0.75, 0xa39c90);
    for (const [a, b] of [[-W, -door], [door, W]]) { const n = Math.max(1, Math.round((b - a) / 2.6)); for (let i = 0; i < n; i++) pane(glass, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, 0.42, under, D, cell(look)); }
    pane(glass, -door, door, 0.16, tall, D, cell(DOOR)); if (under - tall > 0.05) slab(-door, door, tall, under, 0, D, dark);
    for (const u of [-W, -door, door, W]) slab(u - 0.06, u + 0.06, 0, under, 0, D + 0.05, dark);
    slab(-W - 0.08, W + 0.08, under, top, -0.05, 0.3, board);
    // The lettering keeps its shape: a wide board shows it in the middle.
    const half = Math.min(W, (high * SIGN.w) / SIGN.h / 2), x = (row % cols) / cols, y = 1 - (Math.floor(row / cols) + 1) / lines; pane(sign, -half, half, under + 0.02, top - 0.02, 0.31, [x, y, x + 1 / cols, y + 1 / lines]);
    if ((v.kind === 'food' || v.kind === 'cafe') && r() > 0.45 && under > 2.5) { const col = [lin(board), lin(0xf0e9da)], n = Math.round(v.width / 0.6); for (let i = 0; i < n; i++) { const a = -W + (v.width * i) / n, b = -W + (v.width * (i + 1)) / n; body.quad(P(a, under - 0.55, 1.25), P(b, under - 0.55, 1.25), P(b, under, 0.3), P(a, under, 0.3), [c * 0.5, 0.86, s * 0.5], col[i % 2]); body.quad(P(a, under - 0.75, 1.25), P(b, under - 0.75, 1.25), P(b, under - 0.55, 1.25), P(a, under - 0.55, 1.25), out, col[i % 2]); } }
  }
  remove(q: Square) { const g = this.made.get(q); if (!g) return; this.made.delete(q); this.group.remove(g); for (const o of g.children as THREE.Mesh[]) { o.geometry.dispose(); const m = o.material as THREE.MeshStandardMaterial; if (this.signs.delete(m)) { m.map!.dispose(); m.dispose(); } } }
  update() { const n = city.night.value; this.glass.emissiveIntensity = n * 0.95; for (const m of this.signs) m.emissiveIntensity = 0.04 + n * 0.9; }
}
