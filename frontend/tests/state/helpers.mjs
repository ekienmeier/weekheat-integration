// What the tests of the state share: the example snapshot, a store holding it, and a fake gateway
// that keeps the actions it was asked for (T7).
import { readFileSync } from 'node:fs';
import { makeContext } from '../../src/state/context.js';
import { Store } from '../../src/state/store.js';

/** The example snapshot the integration's tests write. */
export const SNAPSHOT = JSON.parse(
  readFileSync(new URL('../fixtures/snapshot.json', import.meta.url), 'utf8'),
);

/** A fake gateway: it keeps each call, and fails while `failing` is set. */
export class FakeGateway {
  /** No calls yet. */
  constructor() {
    /** @type {unknown[][]} */
    this.calls = [];
    /** @type {Error | null} */
    this.failing = null;
  }

  /**
   * Keep a call, or fail.
   * @param {unknown[]} call
   */
  async keep(call) {
    this.calls.push(call);
    if (this.failing) throw this.failing;
  }

  /**
   * @param {string} entity
   * @param {number} value
   * @returns {Promise<void>}
   */
  setTemperature(entity, value) {
    return this.keep(['temperature', entity, value]);
  }

  /**
   * @param {string} entity
   * @param {boolean} on
   * @returns {Promise<void>}
   */
  setHeating(entity, on) {
    return this.keep(['heating', entity, on]);
  }

  /**
   * @param {string} entity
   * @param {boolean} on
   * @returns {Promise<void>}
   */
  setScheduled(entity, on) {
    return this.keep(['scheduled', entity, on]);
  }

  /**
   * @param {string} room
   * @param {string} revision
   * @param {unknown} plans
   * @returns {Promise<string>} the new revision
   */
  async savePlans(room, revision, plans) {
    await this.keep(['plans', room, revision, plans]);
    return 'saved-revision';
  }

  /**
   * @param {string} revision
   * @param {unknown} week
   * @returns {Promise<string>} the new revision
   */
  async saveWeek(revision, week) {
    await this.keep(['week', revision, week]);
    return 'saved-week';
  }

  /**
   * @param {string} date
   * @param {unknown} exception
   * @returns {Promise<void>}
   */
  setException(date, exception) {
    return this.keep(['exception', date, exception]);
  }

  /**
   * @param {string[]} ids
   * @returns {Promise<void>}
   */
  setOrder(ids) {
    return this.keep(['order', ids]);
  }

  /**
   * @param {string} entity
   * @returns {Promise<void>}
   */
  backToPlan(entity) {
    return this.keep(['back', entity]);
  }
}

/** @typedef {import('../../src/api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../../src/api/messages.js').Limits} Limits */
/** @typedef {import('../../src/state/context.js').Context} Context */

/**
 * The example room with thermostat b at `setpoint`.
 * @param {number} setpoint
 * @returns {Partial<RoomMessage>}
 */
export function withSecondAt(setpoint) {
  const { now } = SNAPSHOT.rooms[0];
  const [first, second] = now.thermostats;
  const changed = { ...second, status: { ...second.status, setpoint_c: setpoint } };
  return { now: { ...now, thermostats: [first, changed] } };
}

/**
 * A context with the example snapshot, its room and limits changed.
 * @param {{room?: Partial<RoomMessage>, limits?: Partial<Limits>}} [changes]
 * @returns {{ctx: Context, gateway: FakeGateway}}
 */
export function contextWith({ room = {}, limits = {} } = {}) {
  const snapshot = {
    ...SNAPSHOT,
    limits: { ...SNAPSHOT.limits, ...limits },
    rooms: [{ ...SNAPSHOT.rooms[0], ...room }],
  };
  const store = new Store();
  store.received(snapshot);
  const gateway = new FakeGateway();
  const ctx = makeContext(store, /** @type {Gateway} */ (/** @type {unknown} */ (gateway)));
  return { ctx, gateway };
}

/**
 * The example room in a context's state.
 * @param {Context} ctx
 * @returns {RoomMessage}
 */
export function roomIn(ctx) {
  const room = ctx.store.state.snapshot?.rooms[0];
  if (!room) throw new Error('no room');
  return room;
}

/** @typedef {import('../../src/api/gateway.js').Gateway} Gateway */

/** A shell that does nothing: no reload, no navigation. */
export const SHELL = { reload: () => {}, navigate: () => {} };
