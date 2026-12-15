// Tests of frontend/src/api/gateway.js against a fake connection (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Gateway } from '../../src/api/gateway.js';

/** The example snapshot the integration's tests write. */
const SNAPSHOT = JSON.parse(
  readFileSync(new URL('../fixtures/snapshot.json', import.meta.url), 'utf8'),
);

/** @typedef {import('../../src/api/gateway.js').Receiver} Receiver */

/** A fake connection that keeps what was subscribed and counts the ends. */
class FakeConnection {
  /** Nothing subscribed yet. */
  constructor() {
    /** @type {object[]} */
    this.sent = [];
    /** @type {Receiver[]} */
    this.receivers = [];
    this.ended = 0;
  }

  /**
   * Home Assistant's subscribeMessage.
   * @param {Receiver} receive
   * @param {object} message
   * @returns {Promise<() => Promise<void>>}
   */
  async subscribeMessage(receive, message) {
    this.receivers.push(receive);
    this.sent.push(message);
    return async () => {
      this.ended += 1;
    };
  }
}

/**
 * A gateway on a fake connection.
 * @returns {{gateway: Gateway, connection: FakeConnection}}
 */
function fakeGateway() {
  const connection = new FakeConnection();
  const gateway = new Gateway();
  gateway.use({ connection, config: { time_zone: 'UTC' } });
  return { gateway, connection };
}

test('subscribing sends weekheat/subscribe and hands on each snapshot, checked', async () => {
  const { gateway, connection } = fakeGateway();
  /** @type {unknown[]} */
  const got = [];
  const keep = (/** @type {unknown} */ value) => got.push(value);
  const end = await gateway.subscribe(keep, keep);
  assert.deepEqual(connection.sent, [{ type: 'weekheat/subscribe' }]);
  connection.receivers[0]({ snapshot: SNAPSHOT });
  connection.receivers[0]({ snapshot: { version: 1 } });
  assert.deepEqual([got[0], got[1] instanceof TypeError], [SNAPSHOT, true]);
  await end();
  assert.equal(connection.ended, 1);
});

test('without Home Assistant there is nothing to subscribe to', async () => {
  await assert.rejects(
    new Gateway().subscribe(
      () => {},
      () => {},
    ),
    /no Home Assistant/,
  );
});
