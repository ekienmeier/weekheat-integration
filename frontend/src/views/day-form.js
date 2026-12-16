// An opened day in the day list: each room's plan that day and why, and the day's exception form:
// none, *wie die Woche*, *wie ein Feiertag*, like one of the day types, or one of the rooms'
// plans (decisions.md, round 12, point 7); a note; cancel and save. Without an exceptions
// calendar, a hint instead of the form (round 14, point 3).

import { html, nothing } from 'lit';
import { planNames } from '../domain/plans.js';
import { fill, textOf } from '../i18n/text.js';
import { weekOf } from '../state/actions/week.js';
import { roomsInOrder } from '../state/selectors.js';
import { onValue } from './events.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../state/store.js').DayForm} DayForm */
/** @typedef {import('../api/messages.js').DayMessage} DayMessage */

/**
 * What a day can be made, as values and labels.
 * @param {ViewModel} model
 * @returns {Array<[string, string]>}
 */
function choices(model) {
  const { text, state } = model;
  const rooms = (state.snapshot?.rooms ?? []).map((room) => room.plans);
  const types = (weekOf(state)?.day_types ?? []).map((kind) => kind.name);
  /** @type {Array<[string, string]>} */
  const fixed = [
    ['auto', text.no_exception],
    ['week', text.like_week],
    ['holiday', text.like_holiday],
  ];
  const like = types.map((name) => [`type:${name}`, fill(text.like_type, { name })]);
  const plans = planNames(rooms).map((name) => [`plan:${name}`, `${text.plan}: ${name}`]);
  return [...fixed, .../** @type {Array<[string, string]>} */ ([...like, ...plans])];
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
 * The note, unless the day has no exception.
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
 * Each room's plan that day, and why.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {unknown}
 */
function roomPlans(model, day) {
  const { text, state } = model;
  const row = (/** @type {import('../api/messages.js').RoomMessage} */ room) => {
    const found = day.rooms.find((each) => each.room_id === room.id);
    if (!found) return nothing;
    const plan = room.plans.plans.find((each) => each.id === found.plan_id);
    const values = { keyword: found.keyword ?? '', type: day.label.day_type };
    const why = fill(textOf(text, `why_${found.reason}`), values);
    return html`<li><span>${room.name}</span><span>${plan?.name ?? ''}</span>
      <span class="dim small">${why}</span></li>`;
  };
  return html`<ul class="room-days">${roomsInOrder(state).map(row)}</ul>`;
}

/**
 * Instead of the exception form without an exceptions calendar: that one is needed, and for
 * administrators the button to the settings (decisions.md, round 14, point 3).
 * @param {ViewModel} model
 * @returns {unknown}
 */
function noCalendar(model) {
  const { text, actions, state } = model;
  const open = html`<button class="btn flat" @click=${actions.openSettings}>
    ${text.settings_open}</button>`;
  return html`<p class="dim small">${text.exceptions_need_calendar}</p>
    <div class="actions"><span class="grow"></span>${state.snapshot?.is_admin ? open : nothing}
      <button class="btn flat" @click=${() => actions.toggleDay(state.ui.day?.date ?? '')}>
        ${text.close}</button></div>`;
}

/**
 * The exception form: what the day is made, a note, cancel and save.
 * @param {ViewModel} model
 * @param {DayForm} form
 * @returns {unknown}
 */
function exceptionForm(model, form) {
  const { text, actions, state } = model;
  const saving = state.saving === form.date;
  return html`<p class="dim small">${text.exception_help}</p>
    ${pickButtons(model, form)}${noteField(model, form)}
    <div class="actions"><span class="grow"></span>
      <button class="btn flat" @click=${() => actions.toggleDay(form.date)}>${text.cancel}</button>
      <button class="btn" ?disabled=${saving} @click=${actions.saveDay}>
        ${saving ? text.saving : text.save}</button></div>`;
}

/**
 * The opened day: the rooms' plans and the exception form, or why there is none.
 * @param {ViewModel} model
 * @param {DayForm} form
 * @param {DayMessage} day
 * @returns {unknown}
 */
export function dayForm(model, form, day) {
  const calendar = model.state.snapshot?.settings?.exceptions_calendar;
  return html`<div class="panel">${roomPlans(model, day)}
    ${calendar ? exceptionForm(model, form) : noCalendar(model)}</div>`;
}
