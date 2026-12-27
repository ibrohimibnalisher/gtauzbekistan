/** Tuning for races with friends. */
export const MOST = 10;
/** Letters of a room's name: none that is easily taken for another. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LENGTH = 6;
export const newCode = (rnd: () => number = Math.random) => Array.from({ length: LENGTH }, () => LETTERS[Math.floor(rnd() * LETTERS.length)]).join('');
/** The code in what somebody typed or pasted, a whole link included; null when there is none. */
export function readCode(text: string): string | null { const code = (text.match(/#xona=([^&\s]+)/)?.[1] ?? text).toUpperCase().replace(/[\s-]/g, ''); return code.length === LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null; }
export const NAME_LENGTH = 16;
export const cleanName = (s: string) => s.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim();

/** Milliseconds between two cards: on the road, and otherwise. */
export const EVERY = { race: 100, room: 1000, /** after a change, */ change: 60 };
/** Who has not been heard for this long is gone, until they are heard again. */
export const SILENT = 4000;
/** A newcomer listens this long before taking a place behind the others. */
export const LISTEN = 1200;
/** Nobody waits longer than this for a friend whose track is still loading. */
export const LOADING = 30_000;
/** From "everybody is here" to the start. It covers the countdown and the way of the word to everybody. */
export const LEAD = 5000;
/** Who reloaded the page finds their place in the race again for this long. */
export const RETURN = 10 * 60_000;
