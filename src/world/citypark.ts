import * as THREE from 'three';
import { capRing, lin, Soup } from './city';
import { city, lit } from './light';
import { canvas, rng } from './textures';

/** Tashkent City round its park: the Hilton with its lights, the congress centre and the Nest One tower, measured from panoramas and drawn from nothing. */
export const PARK = {
  hilton: { x: -2558.9, z: -324.1, h: 90, whole: true }, hiltonBase: { x: -2510, z: -320, h: 10.8, whole: true }, congress: { x: -2569.2, z: -202, h: 12, whole: true }, congressTop: { x: -2563, z: -200.1, h: 17, whole: true }, nest: { x: -2335, z: -95, h: 266.5, whole: true }, // and the four corners of Nest One, which the map holds one by one
  nestA: { x: -2308.8, z: -124.3, h: 246.5, whole: true }, nestB: { x: -2328.5, z: -124.5, h: 256.5, whole: true }, nestC: { x: -2310.6, z: -96.3, h: 236.5, whole: true }, nestD: { x: -2330.3, z: -96.3, h: 246.5, whole: true },
} as const;
const Std = THREE.MeshStandardMaterial;
type P2 = [number, number];
let made: ReturnType<typeof make> | null = null;
const texture = (c: HTMLCanvasElement, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function make() {
  const side = THREE.DoubleSide, r = rng(77);
  // A mesh of thin bars like carved plaster: three families of lines and small stars where they meet.
  const lattice = (hole: string, bar: string) => texture(canvas(256, 222, (g) => {
    g.fillStyle = hole; g.fillRect(0, 0, 256, 222); g.strokeStyle = bar; g.lineWidth = 15; const line = (a: number, b: number, c: number, d: number) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    for (let i = -2; i < 4; i++) { line(i * 128, 0, i * 128 + 128, 222); line(i * 128, 0, i * 128 - 128, 222); } for (const y of [0, 111, 222]) line(0, y, 256, y);
    for (const [x, y] of [[0, 0], [128, 0], [256, 0], [0, 222], [128, 222], [256, 222], [64, 111], [192, 111]]) { g.fillStyle = bar; g.beginPath(); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, d = k % 2 ? 15 : 30; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); g.fillStyle = hole; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  }));
  const cells = Array.from({ length: 144 }, () => r()), grid = (lamps: boolean) => canvas(384, 384, (g) => {
    g.fillStyle = lamps ? '#000' : '#c3c8ca'; g.fillRect(0, 0, 384, 384);
    cells.forEach((v, i) => { const x = (i % 12) * 32, y = Math.floor(i / 12) * 32; if (lamps) { if (v < 0.22) { g.fillStyle = v < 0.07 ? '#ffe9c4' : '#ffb765'; g.fillRect(x + 4, y + 5, 24, 25); } return; } g.fillStyle = `rgb(${40 + v * 26},${62 + v * 30},${88 + v * 34})`; g.fillRect(x + 4, y + 5, 24, 25); g.fillStyle = 'rgba(190,215,235,.16)'; g.fillRect(x + 4, y + 5, 24, 8); });
  });
  return {
    plain: lit(new Std({ vertexColors: true, roughness: 0.7, side }), { reach: 11 }), glass: new Std({ vertexColors: true, roughness: 0.12, metalness: 0.55, side }), mesh: new Std({ map: lattice('#5b6266', '#d6d2c8'), roughness: 0.6, side, emissive: 0xffffff, emissiveMap: lattice('#d98a3c', '#3a2412'), emissiveIntensity: 0 }),
    grid: new Std({ map: texture(grid(false)), roughness: 0.4, metalness: 0.25, side, emissive: 0xffffff, emissiveMap: texture(grid(true)), emissiveIntensity: 0 }),
    // Light is added to what is behind it, so by day these lines are not there at all.
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side, toneMapped: false }),
  };
}
/** Letters without a mark or a logo. */
export function sign(text: string, w: number, x: number, y: number, z: number, turn: number, col = '#ffffff') {
  const h = w / 6, map = texture(canvas(768, 128, (g) => { g.clearRect(0, 0, 768, 128); g.fillStyle = col; g.font = '700 104px "Onest Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 68, 760); }));
  const m = new Std({ map, transparent: true, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.15 }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), m); o.onBeforeRender = () => { m.emissiveIntensity = 0.15 + city.night.value * 1.2; }; return o;
}

/** Everything of this part whose outline the square holds. */
export function cityPark(S: Partial<Record<keyof typeof PARK, number[]>>): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], s = { plain: new Soup(), glass: new Soup(), mesh: new Soup(), grid: new Soup(), glow: new Soup() }, r = rng(5);
  const pts = (ring: number[]) => Array.from({ length: ring.length / 2 }, (_, i): P2 => [ring[2 * i] / 10, ring[2 * i + 1] / 10]);
  /** A piece of wall between two points of the plan, whose lower and upper edges may slope. */
  const wall = (to: Soup, a: P2, b: P2, ya: number, Ya: number, yb: number, Yb: number, col?: number[], uv?: [number, number, number, number]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; to.quad([a[0], ya, a[1]], [a[0], Ya, a[1]], [b[0], Yb, b[1]], [b[0], yb, b[1]], n, col);
    if (uv) { const [u0, u1, k, h] = uv, A = [u0 / k, ya / h], B = [u0 / k, Ya / h], C = [u1 / k, Yb / h], D = [u1 / k, yb / h]; to.uv.push(...A, ...B, ...C, ...A, ...C, ...D); }
  };
  const push = ([x, z]: P2, a: P2, b: P2, d: number): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + ((b[1] - a[1]) / l) * d, z - ((b[0] - a[0]) / l) * d]; };
  /** A ledge along a wall: its face, its top and its bottom. */
  const ledge = (a: P2, b: P2, y: number, Y: number, d: number, col: number[], to = s.plain) => { const p = push(a, a, b, d), q = push(b, a, b, d); wall(to, p, q, y, Y, y, Y, col); to.quad([a[0], Y, a[1]], [p[0], Y, p[1]], [q[0], Y, q[1]], [b[0], Y, b[1]], [0, 1, 0], col); to.quad([a[0], y, a[1]], [p[0], y, p[1]], [q[0], y, q[1]], [b[0], y, b[1]], [0, -1, 0], col); };

  if (S.hilton) {
    const C: P2 = [-2558.6, -324.4], turn = 0.08, cs = Math.cos(turn), sn = Math.sin(turn), N = 56, Y0 = 11, F = 23, H = 3.45, top = Y0 + F * H, slim = (y: number) => 1 - 0.09 * ((y - Y0) / 80) ** 1.4;
    // A rectangle whose corners are rounded evenly; it narrows a little towards the sky.
    const at = (i: number, y: number, d = 0): P2 => { const t = (i / N) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), k = slim(y), e = 0.42, u = Math.sign(c) * Math.abs(c) ** e * 23 * k + c * d, v = Math.sign(q) * Math.abs(q) ** e * 14 * k + q * d; return [C[0] + u * cs - v * sn, C[1] + u * sn + v * cs]; };
    const north = (u: number, y: number, d: number): P2 => { const v = -14 * slim(y) - d; return [C[0] + u * cs - v * sn, C[1] + u * sn + v * cs]; };
    /** Half the width of the smooth strip up the middle of the north side: narrow at the waist, wide at the foot and at the top. */
    const waist = (y: number, east: number) => { const k = (y - Y0) / 80; return k > 0.55 ? 4.4 + 3.4 * ((k - 0.55) / 0.45) ** 2 : 4.4 + 7.5 * ((0.55 - k) / 0.55) ** 2.2 + (east && k < 0.25 ? 5 * ((0.25 - k) / 0.25) ** 2 : 0); };
    const metal = lin(0xc4c9c8), gold = lin(0xc9bc97), blue = [lin(0x477da3), lin(0x5289ad), lin(0x3f7297)], light = { sky: [0.05, 0.5, 1], red: [1, 0.06, 0.1], white: [0.8, 0.9, 1], green: [0.03, 0.85, 0.5] };
    for (let f = 0; f < F; f++) {
      const y = Y0 + f * H, Y = y + H, band = f === 8 || f === 16 ? light.red : f > 16 ? light.sky : f > 8 ? light.white : light.green;
      for (let i = 0; i < N; i++) {
        const a = at(i, y), b = at(i + 1, y), A = at(i, Y), B = at(i + 1, Y), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; s.glass.quad([a[0], y, a[1]], [A[0], Y, A[1]], [B[0], Y, B[1]], [b[0], y, b[1]], n, blue[Math.floor(r() * 3)]);
        const u = ((a[0] + b[0]) / 2 - C[0]) * cs + ((a[1] + b[1]) / 2 - C[1]) * sn, v = -((a[0] + b[0]) / 2 - C[0]) * sn + ((a[1] + b[1]) / 2 - C[1]) * cs, smooth = v < -11 && u < waist(Y, 1) && u > -waist(Y, 0);
        if (!smooth) { ledge(A, B, Y - 0.32, Y, 0.42, metal); const p = push(A, A, B, 0.46), q = push(B, A, B, 0.46); wall(s.glow, p, q, Y - 0.36, Y + 0.02, Y - 0.36, Y + 0.02, band); wall(s.glow, p, q, Y - 1.1, Y + 0.5, Y - 1.1, Y + 0.5, band.map((c) => c * 0.13)); }
        if (r() < 0.16) { const m = (t: number): P2 => push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], a, b, 0.06), w = r() * 0.35 + 0.2; wall(s.glow, m(0.2), m(0.75), y + 0.7, Y - 0.9, y + 0.7, Y - 0.9, [w, 0.62 * w, 0.28 * w]); }
      }
      const e0 = waist(y, 1), e1 = waist(Y, 1), w0 = -waist(y, 0), w1 = -waist(Y, 0), [a, A, B, b] = [north(w0, y, 0.3), north(w1, Y, 0.3), north(e1, Y, 0.3), north(e0, y, 0.3)], face = [sn, 0, -cs];
      s.glass.quad([a[0], y, a[1]], [A[0], Y, A[1]], [B[0], Y, B[1]], [b[0], y, b[1]], face, lin(0x74a9c8)); for (const [p, q, d] of [[w0, w1, 1], [e0, e1, -1]]) { const g = [north(p, y, 0.5), north(q, Y, 0.5), north(q + 0.5 * d, Y, 0.5), north(p + 0.5 * d, y, 0.5)]; s.plain.quad([g[0][0], y, g[0][1]], [g[1][0], Y, g[1][1]], [g[2][0], Y, g[2][1]], [g[3][0], y, g[3][1]], face, gold); }
      for (let u = w0 + 1.6; u < e0 - 1; u += 1.6) { const p = north(u, y, 0.36), q = north(u + 0.07, y, 0.36); wall(s.plain, p, q, y, Y, y, Y, lin(0x3b5f7c)); } const p = north(w1, Y, 0.36), q = north(e1, Y, 0.36); wall(s.plain, p, q, Y - 0.1, Y, Y - 0.1, Y, lin(0x3b5f7c));
    }
    // The crown: a rim of glass that is left open over the strip, for the name.
    const rim: number[] = []; for (let i = 0; i < N; i++) { const a = at(i, top), b = at(i + 1, top); rim.push(a[0], a[1]); const gap = i > N * 0.665 && i < N * 0.825; wall(s.glass, a, b, top, top + (gap ? 0.7 : 4.2), top, top + (gap ? 0.7 : 4.2), blue[i % 3]); if (!gap) ledge(a, b, top + 4, top + 4.3, 0.42, metal); }
    capRing(s.plain, [rim], top + 0.1, lin(0x7f8586), 1); for (const [u, v, w, d, h] of [[-3, 1, 20, 12, 3.2], [9, -2, 6, 6, 4]]) { const c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]): P2 => { const a = u + p / 2, b = v + q / 2; return [C[0] + a * cs - b * sn, C[1] + a * sn + b * cs]; }); c.forEach((a, i) => wall(s.plain, a, c[(i + 1) % 4], top, top + h, top, top + h, lin(0xaeb3b3))); capRing(s.plain, [c.flat()], top + h, lin(0x92989a), 1); }
    const n = north(0, top, 0.6); out.push(sign('HILTON', 13, n[0], top + 2.2, n[1], Math.PI - turn));
  }
  if (S.hiltonBase) {
    const R = pts(S.hiltonBase), n = R.length, Y = 11.6, stone = lin(0xc7c2b6), dark = lin(0x2c4654), amber = [0.85, 0.5, 0.18]; let u = 0;
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), front = l > 60 && -(b[0] - a[0]) < 0, k = Math.max(1, Math.round(l / 3)), on = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      // Over the entrance the screen lifts in a long low arch.
      const foot = (t: number) => 4.1 + (front ? 3.1 * Math.max(0, Math.sin(((t - 0.12) / 0.76) * Math.PI)) * (t > 0.12 && t < 0.88 ? 1 : 0) : 0);
      for (let q = 0; q < k; q++) { const t0 = q / k, t1 = (q + 1) / k, p0 = on(t0), p1 = on(t1), o0 = push(p0, a, b, 0.7), o1 = push(p1, a, b, 0.7), y0 = foot(t0), y1 = foot(t1); wall(s.glass, p0, p1, 0, y0 + 0.4, 0, y1 + 0.4, dark); ledge(p0, on(t0 + 0.09 / l), 0, y0, 0.12, stone); wall(s.mesh, o0, o1, y0, Y, y1, Y, undefined, [u + t0 * l, u + t1 * l, 5, 4.4]); wall(s.plain, push(o0, a, b, 0.1), push(o1, a, b, 0.1), y0 - 0.5, y0, y1 - 0.5, y1, stone); wall(s.glow, push(o0, a, b, 0.16), push(o1, a, b, 0.16), y0 - 0.45, y0 + 0.1, y1 - 0.45, y1 + 0.1, amber); }
      ledge(a, b, Y - 0.1, Y + 0.5, 1, stone); u += l;
      if (front) { // the round canopy before the doors, on slim columns
        const m = on(0.5), ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l, to = (x: number, d: number): P2 => [m[0] + ex * x + ez * d, m[1] + ez * x - ex * d], arc = Array.from({ length: 17 }, (_, j) => { const t = (j / 16) * Math.PI; return to(-Math.cos(t) * 21, 0.7 + Math.sin(t) * 8.5); });
        arc.forEach((p, j) => { if (j) { wall(s.plain, arc[j - 1], p, 5.2, 6, 5.2, 6, stone); wall(s.glow, push(arc[j - 1], arc[j - 1], p, 0.05), push(p, arc[j - 1], p, 0.05), 5.2, 5.4, 5.2, 5.4, amber); } }); capRing(s.plain, [arc.flat()], 6, stone, 1); capRing(s.plain, [arc.flat()], 5.2, lin(0x8f8b82), 1);
        for (const x of [-13, -5, 5, 13]) { const p = to(x, 6.2); for (let j = 0; j < 8; j++) { const c = (t: number): P2 => [p[0] + Math.cos((t * Math.PI) / 4) * 0.22, p[1] + Math.sin((t * Math.PI) / 4) * 0.22]; wall(s.plain, c(j), c(j + 1), 0, 5.2, 0, 5.2, stone); } }
        // Paving under it, and doors with golden frames before a lit hall.
        capRing(s.plain, [arc.flat()], 0.07, lin(0xb9b2a4), 1); { const p = to(-7, 0.1), q = to(7, 0.1); wall(s.glow, p, q, 0.1, 4.6, 0.1, 4.6, [0.42, 0.28, 0.13]); } const gold = lin(0xb8934f); for (let x = -3.6; x <= 3.7; x += 1.2) wall(s.plain, to(x - 0.05, 0.16), to(x + 0.05, 0.16), 0, 2.7, 0, 2.7, gold); wall(s.plain, to(-3.65, 0.16), to(3.65, 0.16), 2.6, 2.75, 2.6, 2.75, gold); for (const x of [-1.35, -1.05, 1.05, 1.35]) wall(s.plain, to(x - 0.02, 0.2), to(x + 0.02, 0.2), 0.85, 1.5, 0.85, 1.5, gold);
        const q = to(0, 9.4); out.push(sign('HILTON', 5.4, q[0], 5.65, q[1], Math.atan2(ez, -ex)));
      }
    }
    capRing(s.plain, [S.hiltonBase], 11.2, lin(0x4f6a38)); 
  }
  if (S.congress) {
    const R = pts(S.congress), n = R.length, Y = 15, white = lin(0xdcd9cf), blue = lin(0x3f7f96), south = R.map((p) => p[1] > -141), len = R.map((p, i) => { const q = R[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), bow = R.map((_, i) => south[i] && south[(i + 1) % n]), first = bow.findIndex((v, i) => v && !bow[(i + n - 1) % n]), all = len.reduce((t, l, i) => t + (bow[i] ? l : 0), 0); let u = 0, w = 0;
    for (let j = 0; j < n; j++) {
      const i = (first + j) % n, a = R[i], b = R[(i + 1) % n], l = len[i], k = Math.max(1, Math.round(l / 2.6)), on = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], lift = (t: number) => (bow[i] ? 2.4 + 11.4 * Math.sin((Math.PI * (w + t * l)) / all) ** 1.3 : 2.4);
      for (let q = 0; q < k; q++) { const t0 = q / k, t1 = (q + 1) / k, p0 = on(t0), p1 = on(t1), y0 = lift(t0), y1 = lift(t1); wall(s.glass, p0, p1, 0, y0, 0, y1, blue); wall(s.glow, push(p0, a, b, 0.03), push(p1, a, b, 0.03), 0, y0, 0, y1, [0.2, 0.15, 0.08]); if (bow[i]) for (let y = 3; y < y0; y += 2.6) wall(s.plain, push(p0, a, b, 0.05), push(p1, a, b, 0.05), y, y + 0.1, y, y + 0.1, white); ledge(p0, on(t0 + 0.1 / l), 0, y0, 0.1, white); wall(s.mesh, push(p0, a, b, 0.6), push(p1, a, b, 0.6), y0, Y, y1, Y, undefined, [u + t0 * l, u + t1 * l, 6, 5.3]);
        const o = bow[i] ? 3.4 : 0.8, p = push(p0, a, b, o), r1 = push(p1, a, b, o), h = bow[i] ? 1.2 : 0.4; wall(s.plain, p, r1, y0, y0 + h, y1, y1 + h, white); s.plain.quad([p0[0], y0, p0[1]], [p[0], y0, p[1]], [r1[0], y1, r1[1]], [p1[0], y1, p1[1]], [0, -1, 0], white.map((v) => v * 0.8)); s.plain.quad([p0[0], y0 + h, p0[1]], [p[0], y0 + h, p[1]], [r1[0], y1 + h, r1[1]], [p1[0], y1 + h, p1[1]], [0, 1, 0], white); wall(s.glow, push(p, a, b, 0.04), push(r1, a, b, 0.04), y0, y0 + 0.16, y1, y1 + 0.16, [0.7, 0.62, 0.45]); }
      ledge(a, b, Y - 0.1, Y + 0.6, 1, white); u += l; if (bow[i]) w += l;
    }
    capRing(s.plain, [S.congress], Y + 0.1, lin(0xe4e2cf));
  }
  if (S.congressTop) { const R = pts(S.congressTop), c = lin(0xe9e6d6); R.forEach((a, i) => wall(s.plain, a, R[(i + 1) % R.length], 15, 18.4, 15, 18.4, c)); capRing(s.plain, [S.congressTop], 18.4, lin(0xeceada)); }
  if (S.nest) {
    // Four shafts of different heights held together by orange seams, with an orange floor two fifths of the way up.
    const orange = lin(0xc85a2c), grey = lin(0x8f959a), shafts: [number, number[]][] = [[246.5, [-2308, -118, -2319, -119, -2318, -131, -2299, -129, -2300, -115, -2302, -115, -2302, -112, -2309, -112]], [256.5, [-2331, -111, -2340, -112, -2338, -132, -2322, -131, -2322, -129, -2318, -129, -2319, -119, -2330, -120]], [266.5, [-2330, -120, -2308, -118, -2310, -101, -2331, -103]], [236.5, [-2310, -101, -2309, -112, -2300, -111, -2302, -88, -2315, -89, -2315, -91, -2320, -91, -2320, -102]], [246.5, [-2320, -102, -2320, -89, -2341, -91, -2340, -107, -2338, -107, -2338, -112, -2331, -111, -2331, -103]]];
    for (const [h, q] of shafts) {
      const R = Array.from({ length: q.length / 2 }, (_, i): P2 => [q[2 * i], q[2 * i + 1]]), n = R.length, cx = R.reduce((t, p) => t + p[0], 0) / n, cz = R.reduce((t, p) => t + p[1], 0) / n, G = R.map(([x, z]): P2 => [x + Math.sign(x - cx) * 0.4, z + Math.sign(z - cz) * 0.4]); let u = 0;
      for (let i = 0; i < n; i++) {
        const a = G[i], b = G[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), narrow = l < 6, y1 = 104 + (h % 20) * 0.7; if (l < 0.5) continue; for (const [y, Y] of [[16, y1], [y1 + 6, h]]) if (narrow) wall(s.plain, a, b, y, Y, y, Y, orange); else wall(s.grid, a, b, y, Y, y, Y, undefined, [u, u + l, 24, 40.8]);
        wall(s.plain, a, b, y1, y1 + 6, y1, y1 + 6, orange); { const p = push(a, a, b, 0.05), q = push(b, a, b, 0.05); wall(s.glow, p, q, y1, y1 + 6, y1, y1 + 6, [0.42, 0.13, 0.03]); if (narrow) for (const [y, Y] of [[16, y1], [y1 + 6, h]]) wall(s.glow, p, q, y, Y, y, Y, [0.2, 0.06, 0.015]); } ledge(a, b, y1 - 0.4, y1, 0.3, grey); ledge(a, b, h - 0.6, h + 2.4, 0.15, grey); u += l;
      }
      capRing(s.plain, [G.flat()], h + 0.6, grey, 1);
    }
    const spire = (x: number, z: number, y: number, Y: number, w: number) => { const c: P2[] = [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]]; c.forEach((a, i) => wall(s.plain, a, c[(i + 1) % 4], y, Y, y, Y, grey)); }; spire(-2320, -110, 267, 274, 3); spire(-2320, -110, 274, 288, 0.35); wall(s.glow, [-2320.5, -110], [-2319.5, -110], 287.4, 288.4, 287.4, 288.4, [1, 0.05, 0.05]);
  }
  const M = (made ??= make());
  for (const k of ['plain', 'glass', 'mesh', 'grid', 'glow'] as const) if (s[k].p.length) {
    const g = s[k].geo(); if (k === 'mesh' || k === 'grid') g.deleteAttribute('color'); const o = new THREE.Mesh(g, M[k]); o.castShadow = k !== 'glow' && k !== 'glass'; o.receiveShadow = k !== 'glow'; if (k === 'glow') { o.renderOrder = 2; o.onBeforeRender = () => { M.glow.color.setScalar(city.night.value); }; } if (k === 'grid' || k === 'mesh') o.onBeforeRender = () => { M[k].emissiveIntensity = city.night.value * (k === 'grid' ? 0.9 : 0.34); }; out.push(o);
  }
  return out;
}
