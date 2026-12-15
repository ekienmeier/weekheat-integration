// How a room's or a thermostat's status shows: its words and colour class, in the room list and on
// the dial. One table for both, so that they always agree.

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomStatus} RoomStatus */
/** @typedef {import('../api/messages.js').ThermostatStatus} ThermostatStatus */

/** @type {Record<import('../api/messages.js').RoomState, string>} each state's colour class */
const LOOKS = {
  paused: 'dim',
  exercise: 'window',
  off: 'dim',
  window: 'window',
  warm_enough: 'ok',
  unreachable: 'bad',
  manual: 'manual',
  plan: 'dim',
};

/**
 * A room's status: its state in words, or "Heating" while it heats as planned.
 * @param {ViewModel} model
 * @param {RoomStatus | null} status
 * @returns {{word: string, look: string}}
 */
export function roomLook(model, status) {
  const { text } = model;
  if (!status) return { word: text.loading, look: 'dim' };
  if (status.state === 'plan' && status.is_heating) return { word: text.heating, look: 'heat' };
  return { word: text[`state_${status.state}`], look: LOOKS[status.state] };
}

/**
 * A thermostat's status: unreachable, off, changed by hand, heating, or nothing to say.
 * @param {ViewModel} model
 * @param {ThermostatStatus} status
 * @returns {{word: string, look: string}}
 */
export function thermostatLook(model, status) {
  const { text } = model;
  if (!status.is_available) return { word: text.state_unreachable, look: 'bad' };
  if (status.is_off) return { word: text.off, look: 'dim' };
  if (status.is_manual) return { word: text.state_manual, look: 'manual' };
  if (status.is_heating) return { word: text.heating, look: 'heat' };
  return { word: '', look: 'dim' };
}
