import { t, type Key } from '../i18n';
import { PLACE_ICONS, drawPlaceIcon } from '../place-icons';
import type { Place, PlaceKind } from '../places';
import { h } from './dom';

const NEAREST: Record<PlaceKind, Key> = { station: 'nearestStation', workshop: 'nearestWorkshop', showroom: 'nearestShowroom' };
export const kindsOf = (places: readonly Place[]) => [...new Set(places.map((p) => p.kind))];
/** Marks of all places. `k` is px per metre, `turn` how far the map is turned, so that the pictures stay upright. */
export function drawPlaces(g: CanvasRenderingContext2D, places: readonly Place[], k: number, turn = 0) {
  const r = Math.max(7, Math.min(12, 6 + k * 4)) / k;
  for (const p of places) { g.save(); g.translate(p.x, p.z); g.rotate(-turn); drawPlaceIcon(g, p.kind, r); g.restore(); }
}
export const placeIcon = (kind: PlaceKind) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PLACE_ICONS[kind].path}"/></svg>`;
export const placeLegend = (places: readonly Place[]) => kindsOf(places).map((kind) => h('span', {}, h('i', { class: 'radar', style: `background:${PLACE_ICONS[kind].color}`, 'aria-hidden': 'true' }), t(kind)));
/** One button for each kind of place there is, leading to the nearest. */
export const nearestButtons = (places: readonly Place[], go: (kind: PlaceKind) => void) => kindsOf(places).map((kind) => h('button', { class: 'plain nearest', type: 'button', style: `--mark:${PLACE_ICONS[kind].color}`, click: () => go(kind) }, h('span', { html: placeIcon(kind) }), t(NEAREST[kind])));
