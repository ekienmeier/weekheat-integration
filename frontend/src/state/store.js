// The page's state: the last snapshot, what the page shows (the opened room, the thermostat chosen
// in each room), the setpoint being set, and a message after a failed action. Changes go through
// `update`, which tells the page to render again.

/** @typedef {import('../api/messages.js').Snapshot} Snapshot */

/**
 * @typedef {object} Setting A setpoint being set: shown at once, written after a short wait.
 * @property {string} room the room's id
 * @property {string} th the thermostat it sets; '' for the whole room
 * @property {number} value in °C
 */

/**
 * @typedef {object} Ui What the page shows.
 * @property {string | null} open the opened room's id
 * @property {Record<string, string>} selected the thermostat chosen in each room; '' all
 * @property {string | null} confirming the action that asks before it acts, e.g. "schedule:<id>"
 */

/**
 * @typedef {object} State
 * @property {Snapshot | null} snapshot the last one; null until the first arrives
 * @property {unknown} error why the subscription failed or the last snapshot did not fit; null
 * @property {Ui} ui what the page shows
 * @property {Setting | null} pending the setpoint waiting to be written, or just written
 * @property {Setting | null} drag where the dial is being dragged to
 * @property {string | null} message why the last action failed (Home Assistant's words)
 */

/** The page's state and who listens to its changes. */
export class Store {
  /** An empty state. */
  constructor() {
    /** @type {State} */
    this.state = {
      snapshot: null,
      error: null,
      ui: { open: null, selected: {}, confirming: null },
      pending: null,
      drag: null,
      message: null,
    };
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
   * Change what the page shows.
   * @param {Partial<Ui>} changes
   */
  updateUi(changes) {
    this.update({ ui: { ...this.state.ui, ...changes } });
  }

  /**
   * A new snapshot: it replaces the last one and clears an error.
   * @param {Snapshot} snapshot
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
