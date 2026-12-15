// What the views get: the state, the user's texts and formats, Home Assistant's time zone and
// today's date in it, and the actions the views may bind to events (guideline F7).

import { dateIn } from '../domain/format.js';
import { formattingOf } from '../domain/formatting.js';
import { languageOf, textsFor } from '../i18n/text.js';
import { VERSION } from '../version.js';

/**
 * @typedef {object} Actions What the views may do on an event.
 * @property {() => void} reload load the page again (after an update of Weekheat)
 * @property {() => void} dismiss hide the message of a failed action
 * @property {(id: string) => void} toggleRoom open a room, or close it
 * @property {(room: string, th: string) => void} select choose the thermostat a dial sets
 * @property {(control: Control, steps: number) => void} step move a setpoint by some steps
 * @property {(setting: Setting) => void} setTo set a setpoint
 * @property {(setting: Setting) => void} drag show where the dial is dragged to
 * @property {(cancelled: boolean) => void} endDrag let go of the dial
 * @property {(id: string) => void} toggleHeating switch a room's heating on or off
 * @property {(id: string) => void} toggleScheduled switch a room's Zeitplan on or off
 * @property {(id: string) => void} backToPlan put a room back to its plan
 */

/** @typedef {{room: string, th: string}} Control a room's dial: room and thermostat ('' all) */
/** @typedef {import('./store.js').Setting} Setting */

/**
 * @typedef {object} ViewModel
 * @property {import('./store.js').State} state
 * @property {import('../i18n/text.js').Texts} text the user's texts
 * @property {import('../domain/formatting.js').Formatting} format the user's formats
 * @property {string} timeZone Home Assistant's time zone
 * @property {string} today today's date in it, ISO 8601
 * @property {boolean} outdated the snapshot is from another version than this bundle (F10)
 * @property {Actions} actions
 */

/**
 * @typedef {object} Sources What the view model is made from.
 * @property {import('./store.js').State} state
 * @property {import('../api/gateway.js').Hass} hass
 * @property {Date} now
 */

/**
 * The view model for the moment `now`.
 * @param {Sources} sources
 * @param {Actions} actions
 * @returns {ViewModel}
 */
export function viewModel({ state, hass, now }, actions) {
  const language = languageOf(hass);
  const timeZone = hass.config.time_zone;
  const version = state.snapshot?.version;
  return {
    state,
    text: textsFor(language),
    format: formattingOf(hass.locale, language),
    timeZone,
    today: dateIn(now, timeZone),
    outdated: version != null && version !== VERSION,
    actions,
  };
}
