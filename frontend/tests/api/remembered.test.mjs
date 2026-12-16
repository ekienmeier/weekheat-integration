// Tests of frontend/src/api/remembered.js (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberedLayout, rememberLayout } from '../../src/api/remembered.js';

/**
 * A storage in memory.
 * @returns {Pick<Storage, 'getItem' | 'setItem'>}
 */
function memory() {
  /** @type {Map<string, string>} */
  const kept = new Map();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
  };
}

test('the layout chosen is kept, and the dial is the default', () => {
  const storage = memory();
  assert.equal(rememberedLayout(storage), 'dial');
  rememberLayout('sliders', storage);
  assert.equal(rememberedLayout(storage), 'sliders');
  rememberLayout('dial', storage);
  assert.equal(rememberedLayout(storage), 'dial');
});

test('without storage, or when it fails, the choice is simply not kept', () => {
  const failing = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('full');
    },
  };
  assert.equal(rememberedLayout(failing), 'dial');
  assert.doesNotThrow(() => rememberLayout('sliders', failing));
  assert.equal(rememberedLayout(undefined), 'dial');
});
