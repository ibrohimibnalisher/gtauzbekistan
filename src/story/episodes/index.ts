import type { Episode, Text } from '../script';
import { EPISODE_1 } from './1';
import { EPISODE_2 } from './2';
import { EPISODE_3 } from './3';

/** The episodes that can be played, in order. */
export const EPISODES: readonly Episode[] = [EPISODE_1, EPISODE_2, EPISODE_3];
/** The ones still to be written. What happens in them: docs/story.md. */
export const COMING: readonly Text[] = [
  ['Tungi smena', 'Ночная смена', 'The night shift'], ['Boʻsh koʻchalar', 'Пустые улицы', 'Empty streets'], ['Tilxat', 'Расписка', 'The receipt'], ['Shanba', 'Суббота', 'Saturday'],
  ['Garov', 'Пари', 'The wager'], ['Boysun yoʻli', 'Дорога на Байсун', 'The Boysun road'], ['Soʻnggi ulush', 'Последний взнос', 'The last instalment'], ['Yoʻl davom etadi', 'Дорога продолжается', 'The road goes on'],
];
