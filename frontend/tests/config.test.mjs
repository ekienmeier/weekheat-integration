// Tests of frontend/src/config.js: the room card's options (guideline F8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardConfig } from '../src/config.js';

test('the options get their defaults', () => {
  assert.deepEqual(cardConfig({ room: 'abc' }), {
    type: 'custom:weekheat-room-card',
    room: 'abc',
    layout: 'dial',
  });
  assert.equal(cardConfig({ layout: 'sliders' }).layout, 'sliders');
});

test('invalid options throw a message Home Assistant shows', () => {
  assert.throws(() => cardConfig({ layout: 'compact' }), /layout must be "dial" or "sliders"/);
  assert.throws(() => cardConfig({ room: 3 }), /room must be a room id/);
  assert.throws(
    () => cardConfig(/** @type {object} */ (/** @type {unknown} */ (null))),
    /needs options/,
  );
});
