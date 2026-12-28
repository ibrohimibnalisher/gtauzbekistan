import * as THREE from 'three';

/** Every texture is painted here at start-up: nothing is downloaded and nothing is borrowed. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: false })!, w, h); return c; }
export function tex(c: HTMLCanvasElement, srgb = true, repeat = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

/** Tileable value noise, several octaves, 0..1. */
function noise(n: number, base: number, oct: number, seed: number) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= 0.55) {
    const r = rng(seed + o * 77), g = Float32Array.from({ length: f * f }, r); sum += amp;
    for (let y = 0; y < n; y++) { const fy = (y / n) * f, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty); for (let x = 0; x < n; x++) { const fx = (x / n) * f, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx); const a = g[iy * f + ix], b = g[iy * f + ((ix + 1) % f)], c = g[((iy + 1) % f) * f + ix], d = g[((iy + 1) % f) * f + ((ix + 1) % f)]; out[y * n + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
type RGB = [number, number, number];
function pixels(n: number, f: (i: number, x: number, y: number) => RGB) { return canvas(n, n, (g) => { const im = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const c = f(i, i % n, (i / n) | 0); im.data[4 * i] = c[0]; im.data[4 * i + 1] = c[1]; im.data[4 * i + 2] = c[2]; im.data[4 * i + 3] = 255; } g.putImageData(im, 0, 0); }); }

export function groundTextures() {
  const n = 512, a = noise(n, 8, 5, 1), b = noise(n, 64, 3, 2), r = rng(5), sp = Float32Array.from({ length: n * n }, r);
  const asphalt = pixels(n, (i) => { const v = 116 + (a[i] - 0.5) * 26 + (b[i] - 0.5) * 20 + (sp[i] > 0.93 ? 22 : sp[i] < 0.07 ? -16 : 0); return [v * 1.03, v, v * 0.95]; });
  const grass = pixels(n, (i) => { const v = (a[i] - 0.5) * 60 + (b[i] - 0.5) * 70 + (sp[i] - 0.5) * 26; return [104 + v * 0.7, 143 + v * 0.9, 58 + v * 0.4]; });
  const dirt = pixels(n, (i) => { const v = (a[i] - 0.5) * 46 + (b[i] - 0.5) * 26 + (sp[i] - 0.5) * 12; return [158 + v, 150 + v, 136 + v * 0.95]; });
  const paver = canvas(n, n, (g) => {
    const q = rng(9), W = 64; g.fillStyle = '#8d8981'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n / W; y++) for (let x = 0; x < n / W; x++) { const k = q(), v = k < 0.2 ? 158 : k < 0.6 ? 176 : 188; g.fillStyle = `rgb(${v},${v * 0.985},${v * 0.95})`; g.fillRect(x * W + 1, y * W + 1, W - 2, W - 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${q() > 0.5 ? '255,250,235' : '40,36,30'},${q() * 0.13})`; g.fillRect(q() * n, q() * n, 2, 2); }
  });
  const macro = pixels(256, (() => { const m = noise(256, 4, 6, 11); return (i: number): RGB => { const v = m[i] * 255; return [v, v, v]; }; })());
  return { asphalt: tex(asphalt), grass: tex(grass), dirt: tex(dirt), paver: tex(paver), macro: tex(macro, false) };
}

/**
 * Façade sheets. Two bays wide, three rows tall: the bottom row is the street floor, the two
 * above alternate. Alpha marks glass (0.5) against wall (1), which the shader turns into
 * reflections by day and lit rooms by night.
 */
export type Facade = 'house' | 'brick' | 'panel' | 'shop' | 'glass' | 'stone' | 'hotel' | 'plaster' | 'arcade' | 'white' | 'ribs' | 'blue' | 'hall' | 'film' | 'school';
export const FACADES: Record<Facade, { bay: number; floor: number }> = {
  house: { bay: 4.2, floor: 3.4 }, brick: { bay: 3.4, floor: 3.1 }, panel: { bay: 3.3, floor: 3 }, shop: { bay: 4.6, floor: 3.8 }, glass: { bay: 3.2, floor: 3.6 }, stone: { bay: 4, floor: 4.2 }, hotel: { bay: 3.3, floor: 3.9 },
  plaster: { bay: 3.8, floor: 4 }, arcade: { bay: 3.9, floor: 5 }, white: { bay: 5.4, floor: 7.6 }, ribs: { bay: 3.4, floor: 3.6 }, blue: { bay: 3.6, floor: 3.7 },
  hall: { bay: 6, floor: 5.2 }, film: { bay: 4, floor: 3.6 }, school: { bay: 3.4, floor: 3.6 },
};
export function facadeTexture(kind: Facade) {
  const B = 384, F = 340, W = B * 2, H = F * 3, r = rng(kind.length * 31 + kind.charCodeAt(0));
  const c = canvas(W, H, (g) => {
    const wall: Record<Facade, string> = { house: '#e2d6c0', brick: '#d8c29b', panel: '#d9d7d0', shop: '#dcd5c9', glass: '#7f8f96', stone: '#e7dfcf', hotel: '#d8d2c6', plaster: '#f4efe4', arcade: '#efe6d4', white: '#f6f5f1', ribs: '#e6e6e2', blue: '#efefec', hall: '#d7d9d8', film: '#dfe5e1', school: '#efe3c4' };
    g.fillStyle = wall[kind]; g.fillRect(0, 0, W, H);
    for (let i = 0; i < (kind === 'house' ? 300 : 5200); i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '60,45,30'},${r() * 0.07})`; const s = 2 + r() * 14; g.fillRect(r() * W, r() * H, s, s * 0.6); }
    const glass = (x: number, y: number, w: number, h: number, top = '#384c56', low = '#647981') => { g.clearRect(x, y, w, h); g.globalAlpha = 0.5; const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, top); q.addColorStop(1, low); g.fillStyle = q; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    const window = (x: number, y: number, w: number, h: number, frame: string, mull = 2, sill = true) => {
      g.fillStyle = 'rgba(40,32,24,.35)'; g.fillRect(x - 8, y - 8, w + 16, h + 14); g.fillStyle = frame; g.fillRect(x - 6, y - 6, w + 12, h + 12); glass(x, y, w, h);
      g.fillStyle = frame; for (let i = 1; i < mull; i++) g.fillRect(x + (w * i) / mull - 4, y, 8, h); g.fillRect(x, y + h * 0.28, w, 6);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, w, 9); if (sill) { g.fillStyle = '#c9c0ae'; g.fillRect(x - 14, y + h + 6, w + 28, 10); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 14, y + h + 16, w + 28, 6); }
    };
    const ac = (x: number, y: number) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 5, y + 6, 74, 52); g.fillStyle = '#eceae4'; g.fillRect(x, y, 74, 52); g.strokeStyle = '#9a9a96'; g.lineWidth = 3; g.beginPath(); g.arc(x + 28, y + 26, 19, 0, 7); g.stroke(); };
    for (let row = 0; row < 3; row++) for (let b = 0; b < 2; b++) {
      const x = b * B, y = row * F, street = row === 2;
      if (kind === 'house') { // the street with a gate, the floor above with windows, and a blind wall as most sides of a yard have
        for (let k = 0; k < 60; k++) { const R = 20 + r() * 70, u = x + r() * B, v = y + r() * F, q = g.createRadialGradient(u, v, 0, u, v, R), c = r() > 0.5 ? '255,245,230' : '70,50,30'; q.addColorStop(0, `rgba(${c},.07)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(Math.max(x, u - R), Math.max(y, v - R), Math.min(x + B, u + R) - Math.max(x, u - R), Math.min(y + F, v + R) - Math.max(y, v - R)); }
        if (street && b === 1) {
          g.fillStyle = 'rgba(40,28,18,.4)'; g.fillRect(x + 62, y + 66, 260, 274); g.fillStyle = '#5a3620'; g.fillRect(x + 70, y + 74, 244, 266);
          for (let i = 0; i < 4; i++) { const u = x + 76 + i * 59; g.fillStyle = '#7a4c2a'; g.fillRect(u, y + 82, 55, 254); for (const [v, h] of [[92, 58], [160, 96], [266, 60]]) { g.fillStyle = '#4e2e1a'; g.fillRect(u + 8, y + v, 39, h); g.fillStyle = '#8d5c34'; g.fillRect(u + 12, y + v + 5, 31, h - 10); g.strokeStyle = '#5f3a20'; g.lineWidth = 2; g.beginPath(); g.ellipse(u + 27.5, y + v + h / 2, 9, h / 2 - 11, 0, 0, 7); g.moveTo(u + 14, y + v + h / 2); g.lineTo(u + 41, y + v + h / 2); g.stroke(); } }
        } else if (row) { const w = b ? 104 : 124; window(x + 192 - w / 2, y + 92, w, 138, b ? '#6b4228' : '#f3efe6'); g.strokeStyle = 'rgba(60,45,35,.75)'; g.lineWidth = 3; g.beginPath(); for (let k = 1; k < 5; k++) { g.moveTo(x + 192 - w / 2 + (w * k) / 5, y + 92); g.lineTo(x + 192 - w / 2 + (w * k) / 5, y + 230); } g.stroke(); if (!b && row === 1) ac(x + 282, y + 100); }
        if (row !== 1) { g.fillStyle = 'rgba(70,55,42,.38)'; g.fillRect(x, y + F - 34, B, 34); }
      } else if (kind === 'brick') {
        g.fillStyle = 'rgba(120,80,40,.10)'; for (let k = 0; k < F / 14; k++) g.fillRect(x, y + k * 14, B, 2);
        if (b === 0 || street) window(x + 92, y + 78, 200, 176, '#f4f2ec', 3); else { g.fillStyle = '#b9a889'; g.fillRect(x + 36, y + 176, 312, 128); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 36, y + 170, 312, 8); window(x + 48, y + 52, 288, 118, '#efece4', 5, false); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 4; for (let k = 0; k < 8; k++) { g.strokeRect(x + 52 + k * 36, y + 190, 24, 100); } }
        if (!street && r() > 0.45) ac(x + 300, y + 262);
        g.fillStyle = 'rgba(70,50,30,.22)'; g.fillRect(x, y + F - 5, B, 5);
      } else if (kind === 'panel') {
        g.fillStyle = 'rgba(60,60,60,.35)'; g.fillRect(x, y, B, 4); g.fillRect(x, y, 4, F);
        if (b === 0) window(x + 78, y + 84, 226, 164, '#fbfaf6', 3); else { g.fillStyle = row % 2 ? '#8fb3b8' : '#c9b48e'; g.fillRect(x + 28, y + 190, 328, 124); g.save(); g.beginPath(); g.rect(x + 28, y + 190, 328, 124); g.clip(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; for (let k = -1; k < 7; k++) { g.strokeRect(x + 40 + k * 60, y + 222, 58, 58); g.beginPath(); g.moveTo(x + 40 + k * 60, y + 252); g.lineTo(x + 69 + k * 60, y + 222); g.lineTo(x + 98 + k * 60, y + 252); g.lineTo(x + 69 + k * 60, y + 280); g.closePath(); g.stroke(); } g.restore(); window(x + 40, y + 60, 304, 122, '#f2f2ee', 4, false); }
        if (!street && r() > 0.5) ac(x + (b ? 20 : 312), y + 262);
      } else if (kind === 'hall') { // sheet metal in upright ribs, a strip of windows high up, gates and concrete below
        for (let k = 0; k < 32; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.16)' : 'rgba(40,48,56,.13)'; g.fillRect(x + k * 12, y, 6, F); } g.fillStyle = 'rgba(40,48,56,.3)'; g.fillRect(x, y, 5, F);
        if (street) { g.fillStyle = '#a5a49e'; g.fillRect(x, y + F - 62, B, 62); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + F - 64, B, 4); if (b) { g.fillStyle = '#4c5156'; g.fillRect(x + 72, y + 62, 240, F - 62); g.fillStyle = '#7f8a92'; g.fillRect(x + 82, y + 72, 220, F - 72); g.fillStyle = 'rgba(30,36,42,.35)'; for (let k = 0; k < 15; k++) g.fillRect(x + 82, y + 72 + k * 18, 220, 3); } else { g.fillStyle = '#5b6066'; g.fillRect(x + 268, y + 128, 74, F - 128); window(x + 60, y + 120, 130, 84, '#e6e6e2', 2, false); } }
        else { g.fillStyle = '#e4e6e4'; g.fillRect(x, y + 40, B, 104); for (let k = 0; k < 4; k++) glass(x + 8 + k * 95, y + 48, 83, 88, '#5b7280', '#8ca0aa'); }
      } else if (kind === 'film') { // greenhouses: milky film on thin steel hoops
        for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; g.fillRect(x + k * 48, y, 44, F); } g.fillStyle = 'rgba(120,132,128,.75)'; for (let k = 0; k < 4; k++) g.fillRect(x + k * 96, y, 5, F); g.fillRect(x, y + F * 0.55, B, 4); g.fillStyle = 'rgba(96,120,84,.35)'; g.fillRect(x, y + F * 0.45, B, F * 0.4); g.fillStyle = '#9b9a90'; g.fillRect(x, y + F - 26, B, 26);
      } else if (kind === 'school') { // wide white windows in threes on cream plaster, brown bands between the floors
        window(x + 40, y + 74, 304, 196, '#fbfaf6', 4); g.fillStyle = 'rgba(150,96,60,.55)'; g.fillRect(x, y + F - 26, B, 14); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y, 26, F); g.fillStyle = 'rgba(80,50,20,.2)'; g.fillRect(x + 26, y, 5, F); if (street) { g.fillStyle = '#8f7a66'; g.fillRect(x, y + F - 46, B, 46); }
      } else if (kind === 'shop') {
        if (street) { g.fillStyle = '#2f3538'; g.fillRect(x, y + 58, B, F - 58); glass(x + 14, y + 76, B - 28, F - 110); g.fillStyle = '#2f3538'; g.fillRect(x + B * 0.5 - 5, y + 76, 10, F - 110); if (b) { g.fillRect(x + B * 0.72, y + 76, 8, F - 90); } const hue = ['#0f7f86', '#b3541e', '#6b2f4a', '#29543a'][(r() * 4) | 0]; g.fillStyle = hue; g.fillRect(x, y + 4, B, 56); g.fillStyle = 'rgba(255,255,255,.88)'; for (let k = 0; k < 7; k++) g.fillRect(x + 96 + k * 28, y + 20, 16 + r() * 8, 24); }
        else { window(x + 56, y + 64, 272, 196, '#40484c', 3); g.fillStyle = '#c6bdac'; g.fillRect(x, y + F - 18, B, 18); }
      } else if (kind === 'glass') {
        glass(x, y, B, F); g.fillStyle = '#9fb0b6'; g.fillRect(x, y + F - 40, B, 40); g.fillStyle = '#6b7a80'; for (let k = 0; k < 2; k++) g.fillRect(x + (k * B) / 2 - 4, y, 9, F); g.fillRect(x, y + F - 44, B, 6); g.fillRect(x, y, B, 5);
      } else if (kind === 'stone') {
        g.fillStyle = 'rgba(120,100,70,.18)'; for (let k = 0; k < 6; k++) g.fillRect(x, y + (k * F) / 6, B, 3);
        g.fillStyle = '#f1eadc'; g.fillRect(x, y, 58, F); g.fillStyle = 'rgba(90,70,40,.22)'; g.fillRect(x + 58, y, 9, F);
        if (street) { window(x + 122, y + 96, 208, 214, '#7a6a52', 2, false); }
        else { g.fillStyle = '#cfc3ab'; g.beginPath(); g.moveTo(x + 108, y + 300); g.lineTo(x + 108, y + 118); g.quadraticCurveTo(x + 116, y + 62, x + 226, y + 34); g.quadraticCurveTo(x + 336, y + 62, x + 344, y + 118); g.lineTo(x + 344, y + 300); g.fill(); window(x + 132, y + 100, 188, 190, '#8a7a60', 2, false); }
      } else if (kind === 'plaster') { // painted walls, white window surrounds and a string course under every floor
        window(x + 118, y + 88, 148, 176, '#fbfaf5', 2); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 12; g.strokeRect(x + 98, y + 68, 188, 214); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 86, y + 54, 212, 14);
        if (street) { g.fillStyle = '#b7aa95'; g.fillRect(x, y + F - 44, B, 44); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y + F - 46, B, 5); } else { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y + F - 20, B, 16); g.fillStyle = 'rgba(70,50,30,.25)'; g.fillRect(x, y + F - 5, B, 5); }
        if (!street && r() > 0.6) ac(x + 296, y + 250);
      } else if (kind === 'arcade') { // coursed brick with round-headed windows between flat pillars
        g.fillStyle = 'rgba(110,70,25,.13)'; for (let k = 0; k < F / 12; k++) g.fillRect(x, y + k * 12, B, 2); for (let k = 0; k < F / 12; k++) for (let q = 0; q < 9; q++) g.fillRect(x + q * 44 + (k % 2) * 22, y + k * 12, 2, 12);
        g.fillStyle = 'rgba(255,250,235,.32)'; g.fillRect(x, y, 34, F); g.fillStyle = 'rgba(80,50,20,.28)'; g.fillRect(x + 34, y, 6, F); g.fillRect(x + B - 5, y, 5, F);
        const cx = x + B / 2 + 14, w = 74, top = y + 128, low = y + F - 62, arch = (o: number) => { g.beginPath(); g.moveTo(cx - w - o, low + o * 0.4); g.lineTo(cx - w - o, top); g.arc(cx, top, w + o, Math.PI, 0); g.lineTo(cx + w + o, low + o * 0.4); g.closePath(); };
        g.fillStyle = 'rgba(120,78,30,.45)'; arch(26); g.fill(); g.fillStyle = 'rgba(255,248,230,.6)'; arch(18); g.fill(); g.fillStyle = '#f6f3ea'; arch(7); g.fill(); g.save(); arch(0); g.clip(); glass(cx - w, top - w, w * 2, low - top + w, '#33464f', '#5c7078'); g.restore();
        g.fillStyle = '#f6f3ea'; g.fillRect(cx - 4, top - w, 8, low - top + w); g.fillRect(cx - w, top - 4, w * 2, 8); g.fillStyle = '#d9c8a2'; g.fillRect(cx - w - 22, low, w * 2 + 44, 12);
        g.fillStyle = 'rgba(255,248,230,.55)'; g.fillRect(x, y + F - 26, B, 14); g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(x, y + F - 12, B, 4); if (street) { g.fillStyle = '#a98f66'; g.fillRect(x, y + F - 22, B, 22); }
      } else if (kind === 'white') { // tall pale arches filled with blue glass
        const cx = x + B / 2, w = 112, top = y + 132, low = y + F - 34, arch = (o: number) => { g.beginPath(); g.moveTo(cx - w - o, low); g.lineTo(cx - w - o, top); g.arc(cx, top, w + o, Math.PI, 0); g.lineTo(cx + w + o, low); g.closePath(); };
        g.fillStyle = 'rgba(90,95,100,.22)'; arch(20); g.fill(); g.fillStyle = '#ffffff'; arch(13); g.fill(); g.save(); arch(0); g.clip(); glass(cx - w, top - w, w * 2, low - top + w, '#4a7c9c', '#83aabd'); g.restore();
        g.fillStyle = 'rgba(245,247,247,.9)'; for (const k of [-0.34, 0.34]) g.fillRect(cx + w * k - 3, top - w, 6, low - top + w); for (let k = 1; k < 5; k++) g.fillRect(cx - w, top - w + ((low - top + w) * k) / 5, w * 2, 4);
        g.fillStyle = 'rgba(90,95,100,.2)'; g.fillRect(x, y + F - 8, B, 8); g.fillRect(x, y + 10, B, 4);
      } else if (kind === 'ribs') { // upright fins before bands of windows, as on the institutes of the seventies
        g.fillStyle = 'rgba(70,75,78,.20)'; g.fillRect(x, y + 196, B, F - 196); window(x + 10, y + 52, B - 20, 140, '#dcdcd6', 4, false); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 40, B, 10);
        for (const k of [0, 0.5]) { g.fillStyle = '#ffffff'; g.fillRect(x + B * k, y, 30, F); g.fillStyle = 'rgba(40,45,48,.42)'; g.fillRect(x + B * k + 30, y, 11, F); } if (street) { g.fillStyle = 'rgba(60,60,60,.25)'; g.fillRect(x, y + F - 26, B, 26); }
      } else if (kind === 'blue') { // sheets of blue glass between pale stone piers
        glass(x, y, B, F, '#4d7d9b', '#7ba3b8'); g.fillStyle = 'rgba(225,235,240,.85)'; g.fillRect(x, y + F - 9, B, 7); g.fillRect(x, y + F * 0.42, B, 4); for (const k of [0.36, 0.68]) g.fillRect(x + B * k, y, 5, F); g.fillStyle = 'rgba(30,55,75,.2)'; g.fillRect(x, y + F * 0.72, B, F * 0.24);
        if (b === 0) { g.fillStyle = '#f1f0ec'; g.fillRect(x, y, 74, F); g.fillStyle = 'rgba(60,60,60,.2)'; g.fillRect(x + 74, y, 6, F); g.fillRect(x, y + F - 4, 74, 4); }
      } else {
        // The hotel's sun-breaker: a lattice of concrete stars standing in front of the windows.
        glass(x, y, B, F); g.fillStyle = 'rgba(10,14,16,.35)'; g.fillRect(x, y, B, F * 0.3);
        g.fillStyle = '#e4ddcf'; g.fillRect(x, y + F - 58, B, 58); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, B, 12);
        g.strokeStyle = '#eee7d9'; g.lineWidth = 15; const u = B / 2; for (let k = 0; k < 2; k++) { const cx = x + u * (k + 0.5), cy = y + (F - 58) / 2, w = u / 2, h = (F - 58) / 2; g.beginPath(); g.moveTo(cx - w, cy - h); g.lineTo(cx - w * 0.34, cy); g.lineTo(cx - w, cy + h); g.moveTo(cx + w, cy - h); g.lineTo(cx + w * 0.34, cy); g.lineTo(cx + w, cy + h); g.moveTo(cx - w * 0.34, cy); g.lineTo(cx, cy - h * 0.62); g.lineTo(cx + w * 0.34, cy); g.lineTo(cx, cy + h * 0.62); g.closePath(); g.stroke(); }
      }
    }
  });
  const t = tex(c); t.premultiplyAlpha = false; return t;
}
/** Two metres of brickwork, light enough to be coloured by the wall it is on. */
export function brickTexture() {
  return tex(canvas(256, 256, (g) => { const r = rng(77), rows = 26, h = 256 / rows, w = 32; g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < rows; y++) for (let x = -1; x < 8; x++) { const l = 88 + r() * 9; g.fillStyle = `hsl(${38 + r() * 8},${8 + r() * 8}%,${l}%)`; g.fillRect(x * w + (y % 2) * (w / 2) + 1, y * h + 1, w - 2, h - 2); } }));
}
/** Glazed tiles: stars of eight points above, chains of stepped squares in the middle, a band of white scrolls below. */
export function mosaicTexture() {
  return tex(canvas(512, 512, (g) => {
    const NAVY = '#1d3f7c', SKY = '#3aa3b4', WHITE = '#eef0ea', GOLD = '#c79a45', RED = '#8e2f2a', r = rng(41), line = (w: number, col: string, ...p: number[]) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    g.fillStyle = NAVY; g.fillRect(0, 0, 512, 512); g.save(); g.beginPath(); g.rect(0, 0, 512, 256); g.clip();
    const star = (x: number, y: number, R: number, col: string, k = 0.62) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, d = i % 2 ? R * k : R; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); };
    for (let x = 0; x <= 512; x += 64) for (let y = 0; y <= 256; y += 64) { star(x, y, 30, WHITE); star(x, y, 26, SKY); star(x, y, 16, WHITE); star(x, y, 13, NAVY); star(x, y, 5, GOLD, 0.5); star(x + 32, y + 32, 19, WHITE, 0.5); star(x + 32, y + 32, 15, NAVY, 0.5); star(x + 32, y + 32, 6, SKY, 0.6); line(2.5, WHITE, x + 29, y, x + 35, y); }
    g.restore();
    g.fillStyle = SKY; g.fillRect(0, 256, 512, 128); g.fillStyle = WHITE; g.fillRect(0, 268, 512, 104); for (let k = 0; k < 4; k++) { const x = 64 + k * 128, y = 320; for (const [R, col] of [[50, NAVY], [40, WHITE], [32, RED], [22, WHITE], [13, NAVY]] as const) { g.fillStyle = col; for (let i = -5; i <= 5; i++) { const h = R - Math.abs(i) * (R / 5.5); g.fillRect(x + i * (R / 5) - R / 10, y - h, R / 5 + 0.5, h * 2); } } g.fillStyle = NAVY; for (const s of [-1, 1]) g.fillRect(x + s * 64 - 5, y - 24, 10, 48); }
    g.fillStyle = SKY; g.fillRect(0, 384, 512, 128); g.fillStyle = NAVY; g.fillRect(0, 394, 512, 108); g.lineCap = 'round'; for (let x = 6; x < 506; x += 17) { const h = 30 + r() * 44; line(5, WHITE, x, 482, x + 2, 482 - h); if (r() < 0.6) { g.beginPath(); g.arc(x + 9, 470, 9, 0, Math.PI); g.stroke(); } if (r() < 0.4) { g.fillStyle = WHITE; g.fillRect(x + 6, 406 + r() * 20, 5, 5); } }
    for (let x = 32; x < 512; x += 64) { g.lineWidth = 2.5; g.strokeStyle = GOLD; g.beginPath(); g.arc(x, 446, 20, Math.PI, 0); g.stroke(); }
  }));
}
export function leafTexture(hue: number) {
  return tex(canvas(256, 256, (g) => { const r = rng(hue * 9 + 1); for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 116 * (0.74 + 0.26 * Math.sin(a * 5 + hue) * Math.cos(a * 3)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 24 + (i / 900) * 14 + r() * 11; g.fillStyle = `hsl(${hue + r() * 14 - 2},${40 + r() * 14}%,${l}%)`; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(7, 0, 0, 9); g.quadraticCurveTo(-7, 0, 0, -8); g.fill(); g.restore(); } }), true, false);
}
export function glowTexture() { return tex(canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,255,255,.55)'); q.addColorStop(0.4, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), true, false); }
/** A white triangle with somebody walking over stripes, on blue: the sign of a pedestrian crossing. */
export function crossingSign() { return tex(canvas(128, 128, (g) => { g.fillStyle = '#f4f6f7'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1658a8'; g.fillRect(5, 5, 118, 118); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 17); g.lineTo(114, 108); g.lineTo(14, 108); g.closePath(); g.fill(); g.fillStyle = g.strokeStyle = '#15181a'; g.lineCap = 'round'; g.beginPath(); g.arc(65, 47, 6, 0, 7); g.fill(); g.lineWidth = 8; const line = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }; line(64, 58, 62, 75); g.lineWidth = 5; line(62, 75, 72, 85, 76, 97); line(62, 75, 55, 87, 47, 96); line(63, 60, 74, 68, 80, 66); line(63, 60, 53, 69); for (let k = 0; k < 5; k++) g.fillRect(29 + k * 15, 100, 8, 5); }), true, false); }
/** Sleepers of concrete in broken stone, four to a repeat; the railway lies along the height of the picture. */
export function trackTexture() {
  return tex(canvas(128, 256, (g) => { const r = rng(53); g.fillStyle = '#8a837a'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 2600; i++) { const l = 38 + r() * 30; g.fillStyle = `hsl(${28 + r() * 14},${5 + r() * 8}%,${l}%)`; g.fillRect(r() * 128, r() * 256, 2 + r() * 3, 2 + r() * 2.5); } for (let k = 0; k < 4; k++) { const y = k * 64 + 20; g.fillStyle = 'rgba(40,36,32,.45)'; g.fillRect(18, y + 2, 92, 26); g.fillStyle = '#b3aea5'; g.fillRect(18, y, 92, 24); g.fillStyle = '#6b5a4a'; g.fillRect(28, y + 4, 12, 16); g.fillRect(88, y + 4, 12, 16); } }));
}
