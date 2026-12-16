// Tests of frontend/src/domain/formatting.js and format.js: each of Home Assistant's number and
// time formats, written as its frontend writes them (started from weekheat-card's tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dateIn,
  formatClock,
  formatDayMonth,
  formatMinute,
  formatNumber,
  formatTemp,
  tempColor,
  tempSpans,
  weekdayOf,
} from '../../src/domain/format.js';
import { formattingOf } from '../../src/domain/formatting.js';

/** Home Assistant's time zone in the tests. */
const VIENNA = 'Europe/Vienna';

/**
 * A number written under a user's settings.
 * @param {number} value
 * @param {import('../../src/domain/formatting.js').HaLocale} locale
 * @returns {string}
 */
function number(value, locale) {
  return formatNumber(value, formattingOf(locale, 'en'));
}

test("numbers follow Home Assistant's number format", () => {
  assert.equal(number(1234.5, { language: 'de', number_format: 'language' }), '1.234,5');
  assert.equal(number(1234.5, { language: 'en', number_format: 'language' }), '1,234.5');
  assert.equal(number(1234.5, { language: 'de', number_format: 'comma_decimal' }), '1,234.5');
  assert.equal(number(1234.5, { language: 'en', number_format: 'decimal_comma' }), '1.234,5');
  assert.equal(number(1234.5, { language: 'en', number_format: 'space_comma' }), '1\u202f234,5');
  assert.equal(number(1234.5, { language: 'de', number_format: 'none' }), '1234.5');
  assert.equal(number(20.25, { language: 'en' }), '20.3');
});

test("'system' numbers are the browser's, and a missing locale falls back to the language", () => {
  const system = formattingOf({ language: 'de', number_format: 'system' }, 'en');
  assert.equal(formatNumber(1234.5, system), (1234.5).toLocaleString(undefined));
  assert.equal(formatTemp(20.5, formattingOf(undefined, 'de')), '20,5 °C');
  assert.equal(formatTemp(null, formattingOf(undefined, 'de')), '–');
});

test("times follow Home Assistant's time format, in its time zone", () => {
  const at = '2026-12-15T06:00:00+01:00';
  const german = formattingOf({ language: 'de', time_format: 'language' }, 'en');
  assert.equal(formatClock(at, german, VIENNA), '06:00');
  const twelve = formattingOf({ language: 'en', time_format: '12' }, 'en');
  assert.match(formatClock(at, twelve, VIENNA), /^06:00\s?AM$/i);
  const twentyFour = formattingOf({ language: 'en-US', time_format: '24' }, 'en');
  assert.equal(formatClock('2026-12-15T05:30:00Z', twentyFour, VIENNA), '06:30');
});

test('dates: day and month, weekday, and today in a time zone', () => {
  assert.equal(formatDayMonth('2026-12-15', formattingOf({ language: 'de' }, 'en')), '15.12.');
  assert.equal(formatDayMonth('2026-12-15', formattingOf({ language: 'en-GB' }, 'en')), '15/12');
  assert.equal(weekdayOf('2026-12-15'), 2);
  assert.equal(dateIn(new Date('2026-12-15T23:30:00Z'), VIENNA), '2026-12-16');
  assert.equal(dateIn(new Date('2026-12-15T22:30:00Z'), 'UTC'), '2026-12-15');
});

test('a minute of the day is written on the user clock', () => {
  const de = formattingOf({ language: 'de', time_format: 'language' }, 'de');
  const us = formattingOf({ language: 'en', time_format: '12' }, 'en');
  assert.equal(formatMinute(390, de), '06:30');
  assert.match(formatMinute(390, us), /^06:30\s?AM$/);
});

test('the chart colours go from blue to orange-red', () => {
  assert.equal(tempColor(10), 'hsl(210, 70%, 55%)');
  assert.equal(tempColor(30), 'hsl(15, 70%, 50%)');
});

test('the fill is coloured in stretches of at most a degree, each by its middle', () => {
  const spans = tempSpans(5, 7.5);
  const ends = spans.map((span) => [span.from, span.to].map((value) => value.toFixed(3)));
  assert.deepEqual(ends, [
    ['5.000', '5.833'],
    ['5.833', '6.667'],
    ['6.667', '7.500'],
  ]);
  assert.equal(tempSpans(19, 20)[0].color, tempColor(19.5));
  assert.deepEqual(tempSpans(5, 5), []);
  assert.deepEqual(tempSpans(6, 5), []);
});
