import credits from '../car/credits.json';
import { carById } from '../car/specs';
import { t } from '../i18n';
import { h } from './dom';

const link = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
/** Names the authors of the ready-made car models, as their licence asks. */
export const creditsDialog = (close: () => void) => h('div', { class: 'veil' }, h('div', { class: 'panel credits', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('credits'), tabindex: '-1' },
  h('h2', {}, t('credits')), h('p', {}, t('creditsNote')),
  h('ul', {}, ...credits.map(([car, title, author, uid]) => h('li', {}, h('b', {}, carById(car).name), ' ', link(`https://sketchfab.com/3d-models/${uid}`, `“${title}”`), `, ${author}, `, link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')))),
  h('p', {}, `${t('peopleBy')} `, link('https://github.com/microsoft/Microsoft-Rocketbox', 'Microsoft Rocketbox Avatar Library'), ', © 2020 Microsoft, ', link('https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md', 'MIT'), `. ${t('peopleMore')}`),
  h('p', {}, `${t('weatherBy')} `, link('https://open-meteo.com/', 'Open-Meteo.com'), ', ', link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')),
  h('button', { class: 'plain', type: 'button', click: close }, t('creditsClose'))));
