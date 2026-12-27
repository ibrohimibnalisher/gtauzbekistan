import { li, t, type Key } from '../i18n';
import type { Track } from '../race/track';
import { RACERS } from '../texts/race';
import { h } from './dom';
import { MAPC } from './mapdraw';

/** Minutes, seconds and hundredths, as on a stopwatch. */
export const lapClock = (seconds: number) => { const c = Math.max(0, Math.floor(seconds * 100)), p = (n: number) => String(n).padStart(2, '0'); return `${Math.floor(c / 6000)}:${p(Math.floor(c / 100) % 60)}.${p(c % 100)}`; };
/** A driver of the game has a number, a friend the name they chose. */
export const racerName = (who: number | string | null) => (who === null ? t('you') : typeof who === 'string' ? who : RACERS[who % RACERS.length][li()]);
export const trackName = (track: Track) => t(`track_${track.id}` as Key);
export const trackWay = (track: Track) => t(`way_${track.id}` as Key);
export const kilometres = (m: number) => `${(m / 1000).toFixed(2).replace(/0$/, '')} ${['km', 'км', 'km'][li()]}`;

/** The shape of a track, north up, with the line and the way round. */
export function trackShape(track: Track, w: number, hgt: number): HTMLCanvasElement {
  const k = 2, c = h('canvas', { width: String(w * k), height: String(hgt * k), style: `width:${w}px;height:${hgt}px`, 'aria-hidden': 'true' }) as HTMLCanvasElement, g = c.getContext('2d')!, { x, z, n } = track;
  const x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z), pad = 13, s = Math.min((w - 2 * pad) / (x1 - x0), (hgt - 2 * pad) / (z1 - z0)); g.scale(k, k); g.translate(w / 2 - ((x0 + x1) / 2) * s, hgt / 2 - ((z0 + z1) / 2) * s);
  g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(x[i % n] * s, z[i % n] * s); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = MAPC.route; g.lineWidth = 4.5; g.stroke();
  const a = track.at(0), b = track.at(track.len * 0.02); g.save(); g.translate(a.x * s, a.z * s); g.rotate(a.h); g.fillStyle = MAPC.text; g.fillRect(-1.8, -8, 3.6, 16); g.restore();
  g.save(); g.translate(b.x * s, b.z * s); g.rotate(b.h); g.translate(9, 0); g.fillStyle = MAPC.text; g.beginPath(); g.moveTo(7, 0); g.lineTo(-4, 6); g.lineTo(-4, -6); g.fill(); g.restore(); return c;
}
