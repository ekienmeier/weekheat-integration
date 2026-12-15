// The period list of the Plan view: one row per period, and for administrators an editor for the
// period chosen (start, temperature, Off, delete). From the card.

import { onChecked, onValue } from './events.js';
import { html } from 'lit';
import { formatMinute, formatTemp } from '../domain/format.js';
import { toMinute } from '../domain/time.js';
import { periodName } from './chart.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */
/** @typedef {import('../state/view-model.js').PeriodRef} PeriodRef */

/**
 * @typedef {object} PeriodList What the list shows.
 * @property {{room: string, plan: string}} plan the plan
 * @property {PeriodJson[]} periods its periods, as edited
 * @property {number | null} editing the period being edited
 * @property {boolean} editable whether a row opens its period's editor
 */

/**
 * A period's row: its start and what it sets; a button that edits it where it can be edited.
 * @param {ViewModel} model
 * @param {PeriodList} list
 * @param {number} index
 * @returns {unknown}
 */
function periodRow(model, list, index) {
  const period = list.periods[index];
  const what = period.off ? model.text.off : formatTemp(period.temperature, model.format);
  const inside = html`<span>${formatMinute(toMinute(period.start), model.format)}</span>
    <span class="grow"></span><span>${what}</span>`;
  if (!list.editable) return html`<div class="period-row">${inside}</div>`;
  const edit = () => model.actions.togglePeriod({ ...list.plan, index });
  return html`<button class="period-row" aria-expanded="false" @click=${edit}>${inside}</button>`;
}

/**
 * The temperature stepper of the period editor (none for Off).
 * @param {ViewModel} model
 * @param {PeriodJson} period
 * @param {PeriodRef} at
 * @returns {unknown}
 */
function stepper(model, period, at) {
  const { text, actions } = model;
  const step = (/** @type {number} */ steps, /** @type {string} */ word) => html`<button
    class="round small" ?disabled=${Boolean(period.off)} aria-label=${word}
    @click=${() => actions.stepPeriod(at, steps)}>${steps < 0 ? '−' : '+'}</button>`;
  const value = period.off ? text.off : formatTemp(period.temperature, model.format);
  return html`<div class="temperature-step">
    ${step(-1, text.colder)}<span>${value}</span>${step(1, text.warmer)}</div>`;
}

/**
 * The start of the period being edited; the first always starts at 00:00.
 * @param {ViewModel} model
 * @param {PeriodJson} period
 * @param {PeriodRef} at
 * @returns {unknown}
 */
function startField(model, period, at) {
  const change = onValue((value) => {
    const minute = toMinute(value);
    if (!Number.isNaN(minute)) model.actions.setStart(at, minute);
  });
  return html`<input type="time" step="60" aria-label=${model.text.from} .value=${period.start}
    ?disabled=${at.index === 0} @change=${change} />`;
}

/**
 * The editor of a period: its start, temperature, Off, delete (not the first), and done.
 * @param {ViewModel} model
 * @param {PeriodList} list
 * @param {number} index
 * @returns {unknown}
 */
function periodEditor(model, list, index) {
  const { text, actions } = model;
  const period = list.periods[index];
  const at = { ...list.plan, index };
  const off = onChecked((checked) => actions.setOff(at, checked));
  const remove = html`<button class="link" @click=${() => actions.deletePeriod(at)}>
    ${text.delete}</button>`;
  return html`<div class="period-edit" role="group" aria-label=${periodName(model, period)}>
    ${startField(model, period, at)}${stepper(model, period, at)}
    <label class="check"><input type="checkbox" .checked=${Boolean(period.off)} @change=${off} />
      ${text.off}</label>
    ${index === 0 ? html`<span></span>` : remove}
    <button class="link" aria-expanded="true" @click=${() => actions.togglePeriod(at)}>
      ${text.done}</button></div>`;
}

/**
 * The period list.
 * @param {ViewModel} model
 * @param {PeriodList} list
 * @returns {unknown}
 */
export function periodList(model, list) {
  const row = (/** @type {unknown} */ _, /** @type {number} */ index) =>
    list.editable && list.editing === index
      ? periodEditor(model, list, index)
      : periodRow(model, list, index);
  return html`<div class="period-list">${list.periods.map(row)}</div>`;
}
