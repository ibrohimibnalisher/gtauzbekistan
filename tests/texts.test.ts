import { describe, expect, it } from 'vitest';
import { days, T } from '../src/i18n';

/** Texts with a word that GLOSSARY.md does not allow on its own. */
const having = (word: RegExp) => Object.entries(T).filter(([, [uz]]) => word.test(uz)).map(([key]) => key);

describe('Uzbek texts keep to the glossary', () => {
  it('call the day that salary and discounts go by a game day', () => {
    expect(days(3)).toBe('3 oʻyin kuni'); expect(having(/(?<!oʻyin )\bkun(?!duz|lik)/i)).toEqual([]);
  });
  it('say whose points they are', () => expect(having(/(?<!jarima )\bbal[li]/i)).toEqual([]));
});
