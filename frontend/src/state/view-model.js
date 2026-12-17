// What the views get: the state, the user's texts and formats, Home Assistant's time zone and
// today's date in it, and the actions the views may bind to events (guideline F7).

import { dateIn } from '../domain/format.js';
import { formattingOf } from '../domain/formatting.js';
import { minuteIn } from '../domain/time.js';
import { languageOf, textsFor } from '../i18n/text.js';
import { VERSION } from '../version.js';

/** @typedef {{room: string, plan: string, index: number}} PeriodRef a period of a room's plan */
/** @typedef {{room: string, plan: string}} PlanRef a room's plan */

/**
 * @typedef {object} PeriodActions What the period editor may do.
 * @property {(period: PeriodRef) => void} togglePeriod edit a period, or stop
 * @property {(period: PeriodRef, steps: number) => void} stepPeriod move its temperature
 * @property {(period: PeriodRef, minute: number) => void} setStart change its start
 * @property {(period: PeriodRef, off: boolean) => void} setOff make it Off, or on again
 * @property {(plan: PlanRef) => void} addPeriod add one after the last
 * @property {(period: PeriodRef) => void} deletePeriod delete it
 */

/**
 * @typedef {object} LineActions What the day chart's lines may do (decisions.md, round 22).
 * @property {(line: LineRef | null) => void} hoverLine show a line under the pointer or focus
 * @property {(line: LineRef, press: import('./actions/lines.js').Press) => void} pressLine press
 *   a line (a touch holds it after a moment)
 * @property {(spot: import('../domain/chart-lines.js').Spot) => void} moveLine the pointer moved
 * @property {(options: {revert: boolean}) => void} releaseLine let go of the line
 * @property {(line: LineRef, steps: number) => void} keyLine move a line with the keyboard
 */

/** @typedef {import('./actions/lines.js').LineRef} LineRef a line of a room's plan's chart */

/**
 * @typedef {object} PlanActions What the Plan and Week views may do.
 * @property {(id: string, tab: import('./store.js').Tab) => void} chooseTab show a room's view
 * @property {(id: string, plan: string) => void} choosePlan show one of a room's plans
 * @property {(plan: string | null) => void} rename start or stop renaming a plan
 * @property {(plan: PlanRef, name: string) => void} setName rename a plan
 * @property {(id: string, choice: {day: string, plan: string}) => void} setDayPlan the plan of a
 *   slot of the room's week ('holiday', 'type:<id>', or a weekday's own)
 * @property {(plan: PlanRef, change: {add?: string, remove?: string}) => void} changeKeyword add
 *   or remove a plan's keyword
 * @property {(id: string, template: string) => void} toggleAdding open or close the new-plan form
 * @property {(change: {name?: string, template?: string}) => void} setAdding change that form
 * @property {() => void} addPlan add the plan of that form
 * @property {(id: string, plan: string) => void} removePlan delete a plan (asks first)
 * @property {(id: string) => void} discard throw the room's draft away
 * @property {(id: string) => void} save save the room's draft
 */

/**
 * @typedef {object} BaseActions What the views may do on an event.
 * @property {() => void} reload load the page again (after an update of Weekheat)
 * @property {(id: string) => void} openPage open the page /weekheat at a room's plans
 * @property {() => void} dismiss hide the message of a failed action
 * @property {() => void} openSettings open Weekheat's page in the integrations' settings
 * @property {(layout: import('../views/control.js').Layout) => void} chooseLayout show the page's
 *   control as a dial or sliders, and keep the choice in this browser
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

/**
 * @typedef {object} DayActions What the day list, the room order and the home's week may do.
 * @property {(date: string) => void} toggleDay open a day's exception form, or close it
 * @property {(page: number) => void} showDayPage show a page of the next days (0 or 1)
 * @property {(change: {pick?: string, note?: string}) => void} editDay change the form
 * @property {() => void} saveDay set the form's exception
 * @property {() => void} toggleArranging start or stop reordering the rooms
 * @property {(id: string, places: number) => void} moveRoom move a room up (-1) or down (1)
 * @property {() => void} toggleWeek open the home's week editor, or close it
 * @property {(change: import('./actions/week.js').WeekChange) => void} editWeek change the week
 * @property {() => void} saveWeek save the home's week
 */

/** @typedef {BaseActions & PlanActions & PeriodActions & LineActions & DayActions} Actions */

/** @typedef {{room: string, th: string}} Control a room's dial: room and thermostat ('' all) */
/** @typedef {import('./store.js').Setting} Setting */

/**
 * @typedef {object} ViewModel
 * @property {import('./store.js').State} state
 * @property {import('../i18n/text.js').Texts} text the user's texts
 * @property {import('../domain/formatting.js').Formatting} format the user's formats
 * @property {string} timeZone Home Assistant's time zone
 * @property {string} today today's date in it, ISO 8601
 * @property {number} minute the minute of the day now in it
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
    minute: minuteIn(now, timeZone),
    outdated: version != null && version !== VERSION,
    actions,
  };
}
