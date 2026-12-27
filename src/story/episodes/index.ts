import type { Episode, Text } from '../script';
import { EPISODE_1 } from './1';
import { EPISODE_2 } from './2';
import { EPISODE_3 } from './3';
import { EPISODE_4 } from './4';
import { EPISODE_5 } from './5';
import { EPISODE_6 } from './6';
import { EPISODE_7 } from './7';

/** The episodes that can be played, in order. */
export const EPISODES: readonly Episode[] = [EPISODE_1, EPISODE_2, EPISODE_3, EPISODE_4, EPISODE_5, EPISODE_6, EPISODE_7];
/** The ones still to be written. What happens in them: docs/story.md. */
export const COMING: readonly Text[] = [
  ['Garov', 'Пари', 'The wager'], ['Boysun yoʻli', 'Дорога на Байсун', 'The Boysun road'], ['Soʻnggi ulush', 'Последний взнос', 'The last instalment'], ['Yoʻl davom etadi', 'Дорога продолжается', 'The road goes on'],
];
