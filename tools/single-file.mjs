// Packs dist/ into one HTML file that opens with a double click, without a server. The cars and the city stay in folders beside it and are loaded when they are needed.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(`dist/${p}`, 'utf8'); let html = read('index.html');
const js = html.match(/<script[^>]*src="\.\/([^"]+)"[^>]*><\/script>/), css = html.match(/<link[^>]*href="\.\/([^"]+\.css)"[^>]*>/); if (!js || !css) throw new Error('unexpected index.html');
const style = read(css[1]).replace(/url\(\.?\/?([^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(`dist/assets/${f.split('/').pop()}`).toString('base64')})`);
const safe = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
html = html.replace(js[0], '').replace(css[0], () => `<style>${style}</style>`).replace('</body>', () => `<script type="module">${safe(read(js[1]))}</script>\n</body>`);
mkdirSync('release', { recursive: true }); writeFileSync("release/Toshkent Kochalari.html", html); for (const d of ['cars', 'map', 'people']) { rmSync(`release/${d}`, { recursive: true, force: true }); cpSync(`dist/${d}`, `release/${d}`, { recursive: true }); } console.log((html.length / 1e6).toFixed(1), 'MB');
