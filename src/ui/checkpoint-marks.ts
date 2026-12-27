import type { Checkpoint } from '../career/checkpoints';
import { t } from '../i18n';
import { h } from './dom';

const COLORS: Record<Checkpoint['kind'], string> = { camera: '#ff7d6b', radar: '#c79bff' };
/** Cameras are squares and radars circles, each with a beak towards the cars it watches. `k` is px per metre. */
export function drawCheckpoints(g: CanvasRenderingContext2D, all: readonly Checkpoint[], k: number) {
  const r = Math.max(3.4, Math.min(5.5, 3 + k * 2)) / k;
  for (const c of all) {
    g.save(); g.translate(c.x, c.z); g.rotate(c.heading); g.fillStyle = COLORS[c.kind]; g.strokeStyle = '#12282c'; g.lineWidth = 1.5 / k; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-r * 0.6, -r * 0.8); g.lineTo(-r * 2.1, 0); g.lineTo(-r * 0.6, r * 0.8); g.closePath(); g.stroke(); g.fill();
    g.beginPath(); if (c.kind === 'camera') g.rect(-r, -r, 2 * r, 2 * r); else g.arc(0, 0, r, 0, 7); g.stroke(); g.fill(); g.restore();
  }
}
export const checkpointLegend = (...more: HTMLElement[]) => h('div', { class: 'panel legend' }, ...(['camera', 'radar'] as const).map((kind) => h('span', {}, h('i', { class: kind, style: `background:${COLORS[kind]}`, 'aria-hidden': 'true' }), t(kind))), ...more);
