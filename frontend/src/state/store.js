// The page's state: the last snapshot, why the subscription failed if it did, and what the page
// shows. Changes go through `update`, which tells the page to render again.

/**
 * @typedef {object} State
 * @property {import('../api/messages.js').Snapshot | null} snapshot the last one; null until the
 *   first arrives
 * @property {unknown} error why the subscription failed or the last snapshot did not fit; null
 */

/** The page's state and who listens to its changes. */
export class Store {
  /** An empty state. */
  constructor() {
    /** @type {State} */
    this.state = { snapshot: null, error: null };
    /** @type {Set<() => void>} */
    this.listeners = new Set();
  }

  /**
   * Listen to changes.
   * @param {() => void} listener
   * @returns {() => void} what stops listening
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Change the state and tell the listeners.
   * @param {Partial<State>} changes
   */
  update(changes) {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach((listener) => listener());
  }

  /**
   * A new snapshot: it replaces the last one and clears an error.
   * @param {import('../api/messages.js').Snapshot} snapshot
   */
  received(snapshot) {
    this.update({ snapshot, error: null });
  }

  /**
   * The subscription failed or a snapshot did not fit; the last snapshot stays shown.
   * @param {unknown} error
   */
  failed(error) {
    this.update({ error });
  }
}
