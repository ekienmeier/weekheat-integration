// Tests of frontend/src/state/live.js: following the snapshot while shown, and the page link (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { showRoom } from '../../src/state/actions/rooms.js';
import { Live } from '../../src/state/live.js';
import { SNAPSHOT } from './helpers.mjs';

/** @typedef {(message: object) => void} Receiver */
/** @typedef {import('../../src/api/gateway.js').Hass} Hass */

/**
 * A fake Home Assistant whose connection keeps the receivers and counts the ends.
 * @returns {{hass: Hass, receivers: Receiver[], ended: () => number}}
 */
function fakeHass() {
  /** @type {Receiver[]} */
  const receivers = [];
  let ended = 0;
  const connection = {
    subscribeMessage: async (/** @type {Receiver} */ receive) => {
      receivers.push(receive);
      return async () => void (ended += 1);
    },
  };
  const hass = /** @type {Hass} */ (
    /** @type {unknown} */ ({ connection, config: { time_zone: 'UTC' } })
  );
  return { hass, receivers, ended: () => ended };
}

/**
 * A live store that changes nothing outside and counts its renders.
 * @param {(path: string) => void} [navigate]
 * @returns {{live: Live, changes: () => number}}
 */
function newLive(navigate = () => {}) {
  let changes = 0;
  const live = new Live({ reload: () => {}, navigate }, () => (changes += 1));
  return { live, changes: () => changes };
}

test('started once, a live store follows the snapshot until it is stopped', async (context) => {
  context.mock.timers.enable({ apis: ['setInterval'] });
  const { live, changes } = newLive();
  const { hass, receivers, ended } = fakeHass();
  [hass, hass].forEach((twice) => live.start(twice));
  await live.subscription;
  assert.equal(receivers.length, 1);
  receivers[0]({ snapshot: SNAPSHOT });
  assert.equal(live.store.state.snapshot?.version, SNAPSHOT.version);
  context.mock.timers.tick(60 * 1000);
  assert.ok(changes() >= 2);
  await Promise.all([live.stop(), live.stop()]);
  assert.equal(ended(), 1);
});

test('a snapshot that does not fit shows as an error', async (context) => {
  context.mock.timers.enable({ apis: ['setInterval'] });
  const { live } = newLive();
  const { hass, receivers } = fakeHass();
  live.start(hass);
  await live.subscription;
  receivers[0]({ snapshot: { version: 1 } });
  assert.ok(live.store.state.error instanceof TypeError);
  await live.stop();
});

test('a refused subscription shows as an error', async (context) => {
  context.mock.timers.enable({ apis: ['setInterval'] });
  const { live } = newLive();
  const { hass } = fakeHass();
  const connection = { subscribeMessage: () => Promise.reject(new Error('no')) };
  live.start(/** @type {Hass} */ (/** @type {unknown} */ ({ ...hass, connection })));
  // Refused on purpose: the store shows it, checked below.
  await live.subscription?.catch(() => {});
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(String(live.store.state.error), 'Error: no');
  // Its subscription was refused, so ending it rejects the same way; nothing is left to end.
  await live.stop().catch(() => {});
});

test('the page link names the room, and the page opens it at its plans', () => {
  /** @type {string[]} */
  const went = [];
  const { live } = newLive((path) => went.push(path));
  live.actions.openPage('a b');
  live.actions.openSettings();
  assert.deepEqual(went, ['/weekheat?room=a%20b', '/config/integrations/integration/weekheat']);
  live.actions.showDayPage(1);
  assert.equal(live.store.state.ui.dayPage, 1);
  live.actions.chooseLayout('sliders');
  assert.equal(live.store.state.ui.layout, 'sliders');
  live.store.updateUi({ arranging: true });
  showRoom(live.context, 'x', 'plan');
  assert.deepEqual([live.store.state.ui.open, live.store.state.ui.tab.x], ['x', 'plan']);
  assert.equal(live.store.state.ui.arranging, false);
});
