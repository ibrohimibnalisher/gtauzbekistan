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
  const grass = pixels(n, (i) => { const v = (a[i] - 0.5) * 60 + (b[i] - 0.5) * 70 + (sp[i] - 0.5) * 26; return [82 + v * 0.7, 118 + v * 0.9, 44 + v * 0.4]; });
  const dirt = pixels(n, (i) => { const v = (a[i] - 0.5) * 46 + (b[i] - 0.5) * 26 + (sp[i] - 0.5) * 12; return [158 + v, 150 + v, 136 + v * 0.95]; });
  const paver = canvas(n, n, (g) => {
    const q = rng(9), W = 64; g.fillStyle = '#8d8981'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n / W; y++) for (let x = 0; x < n / W; x++) { const k = q(), v = k < 0.3 ? 122 : k < 0.62 ? 176 : 204; g.fillStyle = `rgb(${v},${v * 0.985},${v * 0.95})`; g.fillRect(x * W + 1, y * W + 1, W - 2, W - 2); }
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
export type Facade = 'house' | 'brick' | 'panel' | 'shop' | 'glass' | 'stone' | 'hotel';
export const FACADES: Record<Facade, { bay: number; floor: number }> = {
  house: { bay: 4.2, floor: 3.4 }, brick: { bay: 3.4, floor: 3.1 }, panel: { bay: 3.3, floor: 3 }, shop: { bay: 4.6, floor: 3.8 }, glass: { bay: 3.2, floor: 3.6 }, stone: { bay: 4, floor: 4.2 }, hotel: { bay: 3.3, floor: 3.9 },
};
export function facadeTexture(kind: Facade) {
  const B = 384, F = 340, W = B * 2, H = F * 3, r = rng(kind.length * 31 + kind.charCodeAt(0));
  const c = canvas(W, H, (g) => {
    const wall: Record<Facade, string> = { house: '#e2d6c0', brick: '#d8c29b', panel: '#d9d7d0', shop: '#dcd5c9', glass: '#7f8f96', stone: '#e7dfcf', hotel: '#d8d2c6' };
    g.fillStyle = wall[kind]; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '60,45,30'},${r() * 0.07})`; const s = 2 + r() * 14; g.fillRect(r() * W, r() * H, s, s * 0.6); }
    const glass = (x: number, y: number, w: number, h: number) => { g.clearRect(x, y, w, h); g.globalAlpha = 0.5; const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#2c3b42'); q.addColorStop(1, '#4a5a60'); g.fillStyle = q; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    const window = (x: number, y: number, w: number, h: number, frame: string, mull = 2, sill = true) => {
      g.fillStyle = 'rgba(40,32,24,.35)'; g.fillRect(x - 8, y - 8, w + 16, h + 14); g.fillStyle = frame; g.fillRect(x - 6, y - 6, w + 12, h + 12); glass(x, y, w, h);
      g.fillStyle = frame; for (let i = 1; i < mull; i++) g.fillRect(x + (w * i) / mull - 4, y, 8, h); g.fillRect(x, y + h * 0.28, w, 6);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, w, 9); if (sill) { g.fillStyle = '#c9c0ae'; g.fillRect(x - 14, y + h + 6, w + 28, 10); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 14, y + h + 16, w + 28, 6); }
    };
    const ac = (x: number, y: number) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 5, y + 6, 74, 52); g.fillStyle = '#eceae4'; g.fillRect(x, y, 74, 52); g.strokeStyle = '#9a9a96'; g.lineWidth = 3; g.beginPath(); g.arc(x + 28, y + 26, 19, 0, 7); g.stroke(); };
    for (let row = 0; row < 3; row++) for (let b = 0; b < 2; b++) {
      const x = b * B, y = row * F, street = row === 2;
      if (kind === 'house') {
        if (street && b === 1) { g.fillStyle = '#5a3a26'; g.fillRect(x + 70, y + 60, 240, 280); g.fillStyle = '#6f4a30'; for (let i = 0; i < 2; i++) { g.fillRect(x + 80 + i * 116, y + 72, 106, 260); } g.strokeStyle = '#c08d4d'; g.lineWidth = 5; for (let i = 0; i < 2; i++) { g.save(); g.translate(x + 133 + i * 116, y + 170); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, 22, 9, 22, 0, 0, 7); g.stroke(); } g.restore(); } }
        else window(x + 120, y + 96, 140, 150, '#f3efe6');
        if (street) { g.fillStyle = '#a89880'; g.fillRect(x, y + F - 34, B, 34); }
      } else if (kind === 'brick') {
        g.fillStyle = 'rgba(120,80,40,.10)'; for (let k = 0; k < F / 14; k++) g.fillRect(x, y + k * 14, B, 2);
        if (b === 0 || street) window(x + 92, y + 78, 200, 176, '#f4f2ec', 3); else { g.fillStyle = '#b9a889'; g.fillRect(x + 36, y + 176, 312, 128); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 36, y + 170, 312, 8); window(x + 48, y + 52, 288, 118, '#efece4', 5, false); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 4; for (let k = 0; k < 8; k++) { g.strokeRect(x + 52 + k * 36, y + 190, 24, 100); } }
        if (!street && r() > 0.45) ac(x + 300, y + 262);
        g.fillStyle = 'rgba(70,50,30,.22)'; g.fillRect(x, y + F - 5, B, 5);
      } else if (kind === 'panel') {
        g.fillStyle = 'rgba(60,60,60,.35)'; g.fillRect(x, y, B, 4); g.fillRect(x, y, 4, F);
        if (b === 0) window(x + 78, y + 84, 226, 164, '#fbfaf6', 3); else { g.fillStyle = row % 2 ? '#8fb3b8' : '#c9b48e'; g.fillRect(x + 28, y + 190, 328, 124); g.save(); g.beginPath(); g.rect(x + 28, y + 190, 328, 124); g.clip(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; for (let k = -1; k < 7; k++) { g.strokeRect(x + 40 + k * 60, y + 222, 58, 58); g.beginPath(); g.moveTo(x + 40 + k * 60, y + 252); g.lineTo(x + 69 + k * 60, y + 222); g.lineTo(x + 98 + k * 60, y + 252); g.lineTo(x + 69 + k * 60, y + 280); g.closePath(); g.stroke(); } g.restore(); window(x + 40, y + 60, 304, 122, '#f2f2ee', 4, false); }
        if (!street && r() > 0.5) ac(x + (b ? 20 : 312), y + 262);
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
export function leafTexture(hue: number) {
  return tex(canvas(256, 256, (g) => { const r = rng(hue * 9 + 1); for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 116 * (0.74 + 0.26 * Math.sin(a * 5 + hue) * Math.cos(a * 3)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 17 + (i / 900) * 11 + r() * 9; g.fillStyle = `hsl(${hue + r() * 14 - 2},${40 + r() * 14}%,${l}%)`; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(7, 0, 0, 9); g.quadraticCurveTo(-7, 0, 0, -8); g.fill(); g.restore(); } }), true, false);
}
export function glowTexture() { return tex(canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,255,255,.55)'); q.addColorStop(0.4, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), true, false); }
