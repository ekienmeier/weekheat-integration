// Tests of frontend/src/state/store.js and view-model.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store } from '../../src/state/store.js';
import { viewModel } from '../../src/state/view-model.js';
import { VERSION } from '../../src/version.js';

/** A snapshot of this bundle's version. */
const SNAPSHOT = {
  ...JSON.parse(readFileSync(new URL('../fixtures/snapshot.json', import.meta.url), 'utf8')),
  version: VERSION,
};

/** Home Assistant's object as the view model reads it: German, in Vienna. */
const HASS = {
  connection: { subscribeMessage: async () => async () => {} },
  locale: { language: 'de', number_format: 'language', time_format: 'language' },
  config: { time_zone: 'Europe/Vienna' },
};

/** No actions: the tests do not click. */
const ACTIONS = { reload: () => {} };

test('a snapshot replaces the last and clears an error; listeners hear every change', () => {
  const store = new Store();
  let heard = 0;
  const stop = store.subscribe(() => (heard += 1));
  store.failed(new Error('refused'));
  store.received(SNAPSHOT);
  assert.deepEqual([store.state.snapshot, store.state.error, heard], [SNAPSHOT, null, 2]);
  stop();
  store.failed('again');
  assert.equal(heard, 2);
  assert.equal(store.state.snapshot, SNAPSHOT); // the last snapshot stays shown
});

test("the view model speaks the user's language and knows today in Home Assistant's zone", () => {
  const state = { snapshot: SNAPSHOT, error: null };
  const now = new Date('2026-12-15T23:30:00Z');
  const model = viewModel({ state, hass: HASS, now }, ACTIONS);
  assert.equal(model.text.today, 'Heute');
  assert.equal(model.today, '2026-12-16');
  assert.equal(model.format.language, 'de');
  assert.equal(model.outdated, false);
});

test('a snapshot of another version means the bundle is outdated (F10)', () => {
  const state = { snapshot: { ...SNAPSHOT, version: 'other' }, error: null };
  const english = { ...HASS, locale: { language: 'en-GB' } };
  const model = viewModel({ state, hass: english, now: new Date() }, ACTIONS);
  assert.equal(model.outdated, true);
  assert.equal(model.text.today, 'Today');
  const empty = viewModel(
    { state: { snapshot: null, error: null }, hass: HASS, now: new Date() },
    ACTIONS,
  );
  assert.equal(empty.outdated, false);
});
