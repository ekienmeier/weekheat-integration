// Tests of frontend/src/domain/dial.js, the dial's geometry (from weekheat-card's tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAL,
  dialAngle,
  dialArc,
  dialPoint,
  dialValue,
  sliderPercent,
  sliderValue,
  snap,
} from '../../src/domain/dial.js';

/** The default scale. */
const SCALE = { low: 5, high: 30, step: 0.5 };

test('the angle of a setpoint, and the setpoint at a pointer', () => {
  assert.equal(dialAngle(5, 5, 30), 135);
  assert.equal(dialAngle(30, 5, 30), 405);
  assert.equal(dialAngle(17.5, 5, 30), 270);
  assert.equal(dialAngle(2, 5, 30), 135);
  const back = (/** @type {number} */ value) =>
    dialValue(...dialPoint(dialAngle(value, 5, 30)), SCALE);
  assert.deepEqual([5, 12.5, 21, 30].map(back), [5, 12.5, 21, 30]);
});

test('the gap at the bottom goes to the nearer end', () => {
  assert.equal(dialValue(DIAL.cx - 10, DIAL.cy + 80, SCALE), 5);
  assert.equal(dialValue(DIAL.cx + 10, DIAL.cy + 80, SCALE), 30);
  assert.equal(dialValue(DIAL.cx, DIAL.cy - 80, SCALE), 17.5);
});

test('setpoints snap to the step within the scale; arcs are SVG paths', () => {
  assert.equal(snap(20.3, SCALE), 20.5);
  assert.equal(snap(99, SCALE), 30);
  assert.equal(dialArc(135, 405), 'M43.43 156.57A80 80 0 1 1 156.57 156.57');
  assert.match(dialArc(135, 200), /A80 80 0 0 1 /);
});

test('the slider: a setpoint at a fraction of the bar, and its position', () => {
  assert.equal(sliderValue(0.5, SCALE), 17.5);
  assert.equal(sliderValue(-1, SCALE), 5);
  assert.equal(sliderValue(0.41, SCALE), 15.5);
  assert.equal(sliderPercent(17.5, SCALE), '50.00');
  assert.equal(sliderPercent(40, SCALE), '100.00');
});
