// node desktop/icon.mjs: draws icon.svg into icon.ico, which holds one PNG per size (Playwright is needed).
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { join } from 'node:path';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? '/')('playwright'), here = import.meta.dirname, svg = readFileSync(join(here, 'icon.svg'), 'utf8');
const b = await chromium.launch(), p = await b.newPage(), pictures = [];
for (const size of [16, 24, 32, 48, 64, 128, 256]) { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`); pictures.push([size, await p.screenshot({ omitBackground: true })]); }
await b.close();
const head = Buffer.alloc(6 + 16 * pictures.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(pictures.length, 4); let at = head.length;
pictures.forEach(([size, png], i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = size % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12); at += png.length; });
writeFileSync(join(here, 'icon.ico'), Buffer.concat([head, ...pictures.map(([, png]) => png)]));
