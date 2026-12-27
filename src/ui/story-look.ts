import { li, t } from '../i18n';
import type { Look } from '../person';
import { CAST, type CastId } from '../story/cast';
import type { Line, Text } from '../story/script';
import { h } from './dom';

export const say = (x: Text) => x[li()];
export const words = (l: Line) => l[li() + 1] as string;
export const nameOf = (id: CastId) => say(CAST[id].name);
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
/** Everybody has the skin and the scarf that src/person.ts gives them in the street. */
const SKIN = '#c99a74', SCARF = '#9c2f3f', INK = '#20262b', CREAM = '#f3ecdc';

/** Head and shoulders of somebody, in the clothes they wear in the street. */
export function portrait(id: CastId): HTMLElement { return h('div', { class: 'portrait', 'aria-hidden': 'true', html: draw(CAST[id].look) }); }
function draw({ coat, hair, head, woman }: Look) {
  const c = hex(coat), k = hex(hair), long = head === 'long' ? `<path d="M27 40c0-17 9-25 23-25s23 8 23 25v24c0 5-6 8-10 7H37c-4 1-10-2-10-7z" fill="${k}"/>` : head === 'scarf' ? `<path d="M25 42c0-19 10-29 25-29s25 10 25 29c0 13-4 24-11 32H36C29 66 25 55 25 42z" fill="${SCARF}"/>` : '';
  const top = head === 'doppi' ? `<path d="M31 38c0-6 3-11 6-13h26c3 2 6 7 6 13l-4-7H35z" fill="${k}"/><path d="M31 27l5-15h28l5 15z" fill="${INK}"/><path d="M31 27h38M40 22l3-6 3 6M54 22l3-6 3 6" fill="none" stroke="${CREAM}" stroke-width="2"/>` : head === 'scarf' ? `<path d="M31 41c0-12 7-20 19-20s19 8 19 20c-4-8-10-12-19-12s-15 4-19 12z" fill="${SCARF}"/>` : `<path d="M31 42c-2-17 6-27 19-27s21 10 19 27c-2-7-5-11-9-13-6 3-16 3-21 0-4 2-7 6-8 13z" fill="${k}"/>`;
  return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1b4148"/>${long}<path d="M10 100c1-18 12-25 28-28h24c16 3 27 10 28 28z" fill="${c}"/><path d="M42 60h16v13c-3 6-13 6-16 0z" fill="#b98a66"/><ellipse cx="50" cy="45" rx="18" ry="22" fill="${SKIN}"/>${top}<path d="M38 41.500h8M54 41.500h8" stroke="${k}" stroke-width="${woman ? 1.5 : 2.6}" stroke-linecap="round"/><circle cx="42.500" cy="47" r="2.300" fill="${INK}"/><circle cx="57.500" cy="47" r="2.300" fill="${INK}"/><path d="M50 48v6h-2.500" fill="none" stroke="#a87c58" stroke-width="1.800" stroke-linecap="round"/><path d="M44 59.500q6 ${woman ? 4 : 2.500} 12 0" fill="none" stroke="${woman ? '#9c3d3d' : '#7d4f3a'}" stroke-width="2.200" stroke-linecap="round"/>${woman ? '' : `<path d="M44 73l6 8 6-8" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2.500"/>`}</svg>`;
}
/** Under the name: who it is, or that they are on the phone. */
export const roleOf = (id: CastId, there: boolean) => id === 'jahongir' || there ? say(CAST[id].role) : `${say(CAST[id].role)}, ${t('onPhone')}`;
