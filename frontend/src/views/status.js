// How a room's or a thermostat's status shows: its words, colour class and icon; the icon in the
// room list and the room card's head, the words on the dial and the sliders. One table for all,
// so that they always agree.

import { html } from 'lit';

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
 * Each state's icon in the room list and the room card's head (decisions.md, round 18), as
 * weekheat-card had them where it had one.
 * @type {Record<import('../api/messages.js').RoomState, string>}
 */
const ICONS = {
  paused: 'mdi:calendar-remove',
  exercise: 'mdi:pipe-valve',
  off: 'mdi:fire-off',
  window: 'mdi:window-open-variant',
  warm_enough: 'mdi:thermometer-check',
  unreachable: 'mdi:alert-circle',
  manual: 'mdi:hand-back-right',
  plan: 'mdi:calendar-clock',
};

/**
 * A room's status: its state in words, its colour class and its icon, or "Heating" and the
 * flame while it heats as planned; no icon before anything is known.
 * @param {ViewModel} model
 * @param {RoomStatus | null} status
 * @returns {{word: string, look: string, icon: string | null}}
 */
export function roomLook(model, status) {
  const { text } = model;
  if (!status) return { word: text.loading, look: 'dim', icon: null };
  if (status.state === 'plan' && status.is_heating)
    return { word: text.heating, look: 'heat', icon: 'mdi:fire' };
  const { state } = status;
  return { word: text[`state_${state}`], look: LOOKS[state], icon: ICONS[state] };
}

/**
 * A room's status as an icon, its word for screen readers and as a tooltip; the word itself
 * while there is no icon.
 * @param {ViewModel} model
 * @param {RoomStatus | null} status
 * @returns {unknown}
 */
export function statusIcon(model, status) {
  const { word, look, icon } = roomLook(model, status);
  if (!icon) return html`<span class="state ${look}">${word}</span>`;
  return html`<span class="state state-icon ${look}" role="img" aria-label=${word} title=${word}>
    <ha-icon .icon=${icon}></ha-icon></span>`;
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
