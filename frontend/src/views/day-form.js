// The exception form of a day in the day list: as the rules decide, a working day, a free day, or
// a working day with a plan (every room's plan names); a note; cancel and save.

import { html, nothing } from 'lit';
import { planNames } from '../domain/plans.js';
import { onValue } from './events.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../state/store.js').DayForm} DayForm */

/**
 * What a day can be made, as values and labels.
 * @param {ViewModel} model
 * @returns {Array<[string, string]>}
 */
function choices(model) {
  const { text, state } = model;
  const rooms = (state.snapshot?.rooms ?? []).map((room) => room.plans);
  /** @type {Array<[string, string]>} */
  const plans = planNames(rooms).map((name) => [`plan:${name}`, `${text.plan}: ${name}`]);
  return [
    ['auto', text.as_decided],
    ['working', text.working_day],
    ['free', text.free_day],
    ...plans,
  ];
}

/**
 * The buttons that choose what the day is made.
 * @param {ViewModel} model
 * @param {DayForm} form
 * @returns {unknown}
 */
function pickButtons(model, form) {
  const button = (/** @type {[string, string]} */ [value, label]) => {
    const on = form.pick === value;
    return html`<button class="pick ${on ? 'on' : ''}" aria-pressed=${on}
      @click=${() => model.actions.editDay({ pick: value })}>${label}</button>`;
  };
  return html`<div class="picks" role="group" aria-label=${model.text.day_is}>
    ${choices(model).map(button)}</div>`;
}

/**
 * The note, unless the day goes back to the rules.
 * @param {ViewModel} model
 * @param {DayForm} form
 * @returns {unknown}
 */
function noteField(model, form) {
  if (form.pick === 'auto') return nothing;
  const note = onValue((value) => model.actions.editDay({ note: value }));
  return html`<label class="field">${model.text.note}
    <input type="text" .value=${form.note} @input=${note} /></label>`;
}

/**
 * The exception form.
 * @param {ViewModel} model
 * @param {DayForm} form
 * @returns {unknown}
 */
export function dayForm(model, form) {
  const { text, actions, state } = model;
  const saving = state.saving === form.date;
  return html`<div class="panel">${pickButtons(model, form)}${noteField(model, form)}
    <div class="actions"><span class="grow"></span>
      <button class="btn flat" @click=${() => actions.toggleDay(form.date)}>${text.cancel}</button>
      <button class="btn" ?disabled=${saving} @click=${actions.saveDay}>
        ${saving ? text.saving : text.save}</button></div>
  </div>`;
}
