// Tests of frontend/src/domain/chart-lines.js: the day chart's geometry and the lines that can be
// dragged (decisions.md, round 22) (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  barHeight,
  CHART_RANGE,
  EDIT_RANGE,
  endOf,
  lineAt,
  minuteAt,
  movedStart,
  REACH,
  tempAt,
  topOf,
} from '../../src/domain/chart-lines.js';

/** A plan like the example's Werktag. */
const PERIODS = [
  { start: '00:00', off: true },
  { start: '06:00', temperature: 21 },
  { start: '07:00', temperature: 17 },
  { start: '17:00', temperature: 21 },
  { start: '22:00', off: true },
];

/**
 * A spot on a chart one pixel per minute wide and 100 px high, of the room card's range.
 * @param {number} x
 * @param {number} y
 * @param {import('../../src/domain/chart-lines.js').Range} range
 * @returns {import('../../src/domain/chart-lines.js').Spot}
 */
function at(x, y, range = CHART_RANGE) {
  return { x, y, width: 1440, height: 100, range };
}

test('a bar is low for Off and between 28 and 100 % by temperature in its range', () => {
  assert.equal(barHeight({ start: '00:00', off: true }, CHART_RANGE), 16);
  assert.equal(barHeight({ start: '00:00', temperature: 10 }, CHART_RANGE), 28);
  assert.equal(barHeight({ start: '00:00', temperature: 21 }, CHART_RANGE), 77.5);
  assert.equal(barHeight({ start: '00:00', temperature: 40 }, CHART_RANGE), 100);
  assert.equal(barHeight({ start: '00:00', temperature: 5 }, EDIT_RANGE), 28);
  assert.equal(barHeight({ start: '00:00', temperature: 30 }, EDIT_RANGE), 100);
  assert.equal(endOf(PERIODS, 1), 420);
  assert.equal(endOf(PERIODS, 4), 1440);
});

test('a start is grabbed within reach of its border, never the first', () => {
  assert.deepEqual(lineAt(PERIODS, at(365, 60), REACH.mouse), { kind: 'start', index: 1 });
  assert.equal(lineAt(PERIODS, at(370, 60), REACH.mouse), null);
  assert.deepEqual(lineAt(PERIODS, at(370, 60), REACH.touch), { kind: 'start', index: 1 });
  assert.equal(lineAt(PERIODS, at(3, 60), REACH.touch), null);
});

test('a top edge is grabbed within reach above its bar; Off has none; the nearest wins', () => {
  assert.deepEqual(lineAt(PERIODS, at(390, 26), REACH.mouse), { kind: 'temp', index: 1 });
  assert.equal(lineAt(PERIODS, at(390, 40), REACH.mouse), null);
  assert.equal(lineAt(PERIODS, at(100, 84), REACH.touch), null);
  assert.deepEqual(lineAt(PERIODS, at(362, 22.5), REACH.touch), { kind: 'temp', index: 1 });
  assert.deepEqual(lineAt(PERIODS, at(361, 40), REACH.touch), { kind: 'start', index: 1 });
});

test('a start moves in quarter hours, a quarter hour inside its neighbours', () => {
  assert.equal(movedStart(PERIODS, 2, 500), 495);
  assert.equal(movedStart(PERIODS, 2, 300), 375);
  assert.equal(movedStart(PERIODS, 2, 1100), 1005);
  assert.equal(movedStart(PERIODS, 4, 2000), 1425);
  const tight = [{ start: '00:00' }, { start: '00:10' }, { start: '00:20' }];
  assert.equal(movedStart(tight, 1, 30), 10);
});

test('a spot gives the temperature at its height and the minute across, unrounded', () => {
  const top = topOf({ start: '00:00', temperature: 22.5 }, at(0, 0, EDIT_RANGE));
  assert.ok(Math.abs(top - 21.6) < 1e-9);
  assert.ok(Math.abs(tempAt(at(0, 21.6, EDIT_RANGE)) - 22.5) < 1e-9);
  assert.ok(Math.abs(tempAt(at(0, 72, EDIT_RANGE)) - 5) < 1e-9);
  assert.equal(minuteAt(at(495, 0)), 495);
});
