// The texts (guideline F13): German and English have the same keys, and every key is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import de from '../src/i18n/de.js';
import en from '../src/i18n/en.js';
import { fill, languageOf, textsFor } from '../src/i18n/text.js';

/**
 * Keys used through a computed name: `state_${state}`, the days' reasons, the rooms' reasons for
 * a day's plan, a room's tabs, the plans' and the week's problems, Weekheat's error codes and the
 * card's layouts.
 */
const COMPUTED = /^(state_|reason_|why_|tab_|problem_|error_|layout_)/;

/**
 * Every source file's text, joined.
 * @param {URL} folder
 * @returns {string}
 */
function sources(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => readFileSync(`${entry.parentPath}/${entry.name}`, 'utf8'))
    .join('\n');
}

test('German and English have the same keys', () => {
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
});

test('every key is used outside the texts', () => {
  const code = sources(new URL('../src/', import.meta.url)).replace(/^.*i18n.*$/gm, '');
  const unused = Object.keys(en).filter((key) => !COMPUTED.test(key) && !code.includes(`.${key}`));
  assert.deepEqual(unused, []);
});

test('the language follows Home Assistant, and placeholders are filled', () => {
  assert.equal(languageOf({ locale: { language: 'de-AT' } }), 'de');
  assert.equal(languageOf({ language: 'fr' }), 'en');
  assert.equal(textsFor('fr'), en);
  assert.equal(fill('Ab {time}: {temperature}', { time: '06:00' }), 'Ab 06:00: {temperature}');
});
