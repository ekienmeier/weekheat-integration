// The one place that talks to Home Assistant (guideline F9): Weekheat's WebSocket commands, and
// later Home Assistant's own actions on Weekheat's entities. It always uses the newest `hass`
// object the page or card was given.

import { readSnapshot } from './messages.js';

/**
 * @typedef {(message: {snapshot: unknown}) => void} Receiver gets each message of a subscription
 */

/**
 * @typedef {object} Connection The part of Home Assistant's WebSocket connection used here.
 * @property {(receive: Receiver, message: object) => Promise<() => Promise<void>>}
 *   subscribeMessage subscribe to a command's messages; resolves to what ends it
 */

/**
 * @typedef {object} Hass The part of Home Assistant's `hass` object used here.
 * @property {Connection} connection the WebSocket connection
 * @property {{language?: string, number_format?: string, time_format?: string}} [locale]
 * @property {string} [language] the user's language
 * @property {{time_zone: string}} config Home Assistant's configuration
 */

/** Calls to Home Assistant, through the current `hass` object. */
export class Gateway {
  /** A gateway without Home Assistant yet. */
  constructor() {
    /** @type {Hass | null} */
    this.hass = null;
  }

  /**
   * Use a newer `hass` object: Home Assistant gives a new one on every state change.
   * @param {Hass} hass
   */
  use(hass) {
    this.hass = hass;
  }

  /**
   * Follow Weekheat's snapshot: `onSnapshot` gets each one, checked; `onError` gets a snapshot
   * that does not fit or a refused subscription.
   * @param {(snapshot: import('./messages.js').Snapshot) => void} onSnapshot
   * @param {(error: unknown) => void} onError
   * @returns {Promise<() => Promise<void>>} what ends the subscription
   */
  async subscribe(onSnapshot, onError) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    /** @param {{snapshot: unknown}} message */
    const receive = (message) => {
      try {
        onSnapshot(readSnapshot(message.snapshot));
      } catch (error) {
        onError(error);
      }
    };
    return this.hass.connection.subscribeMessage(receive, { type: 'weekheat/subscribe' });
  }
}
