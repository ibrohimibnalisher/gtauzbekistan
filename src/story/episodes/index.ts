import type { Episode, Text } from '../script';
import { EPISODE_1 } from './1';
import { EPISODE_2 } from './2';
import { EPISODE_3 } from './3';
import { EPISODE_4 } from './4';
import { EPISODE_5 } from './5';
import { EPISODE_6 } from './6';
import { EPISODE_7 } from './7';
import { EPISODE_8 } from './8';
import { EPISODE_9 } from './9';
import { EPISODE_10 } from './10';
import { EPISODE_11 } from './11';

/** The episodes that can be played, in order. */
export const EPISODES: readonly Episode[] = [EPISODE_1, EPISODE_2, EPISODE_3, EPISODE_4, EPISODE_5, EPISODE_6, EPISODE_7, EPISODE_8, EPISODE_9, EPISODE_10, EPISODE_11];
/** Titles of episodes still to be written; the list of episodes shows them as coming. */
export const COMING: readonly Text[] = [];
