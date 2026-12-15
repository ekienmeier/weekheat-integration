// What the actions work with: the store, the gateway to Home Assistant, and the timers of the
// writes that wait.

/** Named timers: setting one cancels the one of the same name. */
export class Timers {
  /** No timers yet. */
  constructor() {
    /** @type {Map<string, ReturnType<typeof setTimeout>>} */
    this.running = new Map();
  }

  /**
   * Run `action` after `delay` ms, instead of what was waiting under `name`.
   * @param {string} name
   * @param {() => void} action
   * @param {number} delay
   */
  later(name, action, delay) {
    this.cancel(name);
    this.running.set(name, setTimeout(action, delay));
  }

  /**
   * Cancel what waits under `name`.
   * @param {string} name
   */
  cancel(name) {
    clearTimeout(this.running.get(name));
    this.running.delete(name);
  }

  /** Cancel every timer (the page left). */
  cancelAll() {
    [...this.running.keys()].forEach((name) => this.cancel(name));
  }
}

/**
 * @typedef {object} Context
 * @property {import('./store.js').Store} store
 * @property {import('../api/gateway.js').Gateway} gateway
 * @property {Timers} timers the write that waits, and how long a written value keeps showing
 */

/**
 * A context.
 * @param {import('./store.js').Store} store
 * @param {import('../api/gateway.js').Gateway} gateway
 * @returns {Context}
 */
export function makeContext(store, gateway) {
  return { store, gateway, timers: new Timers() };
}
