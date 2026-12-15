// The one place that talks to Home Assistant (guideline F9): Weekheat's WebSocket commands, and
// Home Assistant's own actions on Weekheat's entities. It always uses the newest `hass`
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
 * @property {(domain: string, service: string, data?: object, target?: object) => Promise<unknown>}
 *   callService call an action of Home Assistant
 * @property {(message: object) => Promise<unknown>} callWS send a WebSocket command; rejects with
 *   `{code, message}`
 */

/**
 * @typedef {object} ExceptionSent A day's exception as `weekheat/exception/set` takes it.
 * @property {import('./messages.js').ExceptionKind} kind what it makes of the day
 * @property {string} [name] the day type's or plan's name
 * @property {string} [note] its note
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

  /**
   * Call one of Home Assistant's actions on an entity.
   * @param {string} action "domain.service"
   * @param {string} entityId
   * @param {object} [data]
   * @returns {Promise<unknown>} rejects with Home Assistant's error (its `message` says why)
   */
  async act(action, entityId, data = {}) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    const [domain, service] = action.split('.');
    return this.hass.callService(domain, service, data, { entity_id: entityId });
  }

  /**
   * Set a climate entity's setpoint: a room's (Weekheat's runtime then sets its thermostats) or
   * one thermostat's own (a change by hand, as the runtime treats it).
   * @param {string} entityId
   * @param {number} setpoint in °C
   * @returns {Promise<unknown>}
   */
  setTemperature(entityId, setpoint) {
    return this.act('climate.set_temperature', entityId, { temperature: setpoint });
  }

  /**
   * Switch a room's heating on or off (its climate entity's HVAC mode).
   * @param {string} entityId the room's climate entity
   * @param {boolean} on
   * @returns {Promise<unknown>}
   */
  setHeating(entityId, on) {
    return this.act('climate.set_hvac_mode', entityId, { hvac_mode: on ? 'heat' : 'off' });
  }

  /**
   * Switch a room's *Zeitplan* on or off.
   * @param {string} entityId the room's switch
   * @param {boolean} on
   * @returns {Promise<unknown>}
   */
  setScheduled(entityId, on) {
    return this.act(on ? 'switch.turn_on' : 'switch.turn_off', entityId);
  }

  /**
   * Press a room's *Zurück zum Plan*.
   * @param {string} entityId the room's button
   * @returns {Promise<unknown>}
   */
  backToPlan(entityId) {
    return this.act('button.press', entityId);
  }

  /**
   * Save a room's plans and week (administrators), edited from `revision`.
   * @param {string} roomId
   * @param {string} revision
   * @param {import('./messages.js').PlansJson} plans
   * @returns {Promise<string>} their new revision
   */
  async savePlans(roomId, revision, plans) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    const message = { type: 'weekheat/plans/save', room_id: roomId, revision, plans };
    const answer = /** @type {{revision: string}} */ (await this.hass.callWS(message));
    return answer.revision;
  }

  /**
   * Save the home's week (administrators), edited from `revision`.
   * @param {string} revision
   * @param {import('./messages.js').WeekJson} week
   * @returns {Promise<string>} its new revision
   */
  async saveWeek(revision, week) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    const message = { type: 'weekheat/week/save', revision, week };
    const answer = /** @type {{revision: string}} */ (await this.hass.callWS(message));
    return answer.revision;
  }

  /**
   * Make an exception a day's, or remove the day's exception (null): every user may.
   * @param {string} date ISO 8601
   * @param {ExceptionSent | null} exception
   * @returns {Promise<void>}
   */
  async setException(date, exception) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    await this.hass.callWS({ type: 'weekheat/exception/set', date, exception });
  }

  /**
   * Show the rooms in this order (administrators); it names every room once.
   * @param {string[]} roomIds
   * @returns {Promise<void>}
   */
  async setOrder(roomIds) {
    if (!this.hass) throw new Error('Weekheat: no Home Assistant yet');
    await this.hass.callWS({ type: 'weekheat/rooms/order', room_ids: roomIds });
  }
}
