// The home's week above the rooms: which weekday is which day type. Everyone sees it;
// administrators open its editor to rename, add and delete day types (one a weekday uses cannot
// be deleted) and to choose each weekday's, then save it at once (decisions.md, round 12,
// point 1).

import { html, nothing } from 'lit';
import { WEEK } from '../domain/plans.js';
import { daysOfType, sameWeek, weekProblems } from '../domain/week.js';
import { textOf } from '../i18n/text.js';
import { weekOf } from '../state/actions/week.js';
import { onValue } from './events.js';
import { WEEK_INDEX } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').WeekJson} WeekJson */
/** @typedef {import('../api/messages.js').DayTypeJson} DayTypeJson */

/**
 * A weekday's short name.
 * @param {ViewModel} model
 * @param {string} day
 * @returns {string}
 */
function short(model, day) {
  return model.text.wd_short[WEEK_INDEX[day] ?? 0];
}

/**
 * The week in a line per day type: its name and its weekdays.
 * @param {ViewModel} model
 * @param {WeekJson} week
 * @returns {unknown}
 */
function summary(model, week) {
  const line = (/** @type {DayTypeJson} */ kind) => {
    const days = daysOfType(week, kind.id).map((day) => short(model, day));
    return html`<li><span class="type-name">${kind.name}</span>
      <span class="dim">${days.length ? days.join(' ') : model.text.no_weekday}</span></li>`;
  };
  return html`<ul class="home-week">${week.day_types.map(line)}</ul>`;
}

/**
 * A day type's name field, and its delete button unless a weekday uses it.
 * @param {ViewModel} model
 * @param {{week: WeekJson, kind: DayTypeJson}} at
 * @returns {unknown}
 */
function typeRow(model, { week, kind }) {
  const { text, actions } = model;
  const rename = onValue((name) => actions.editWeek({ rename: { id: kind.id, name } }));
  const used = daysOfType(week, kind.id).length > 0;
  const remove = html`<button class="link" @click=${() => actions.editWeek({ remove: kind.id })}>
    ${text.delete}</button>`;
  return html`<div class="type-row"><input type="text" aria-label=${text.day_type_name}
      .value=${kind.name} @input=${rename} />${used ? nothing : remove}</div>`;
}

/**
 * A weekday's day type.
 * @param {ViewModel} model
 * @param {{week: WeekJson, day: string}} at
 * @returns {unknown}
 */
function dayRow(model, { week, day }) {
  const change = onValue((id) => model.actions.editWeek({ day: { day, id } }));
  const options = week.day_types.map(
    (kind) =>
      html`<option value=${kind.id} ?selected=${week.weekdays[day] === kind.id}>
        ${kind.name}</option>`,
  );
  const label = model.text.wd_long[WEEK_INDEX[day] ?? 0];
  return html`<label class="week-day"><span>${short(model, day)}</span>
    <select aria-label=${label} @change=${change}>${options}</select></label>`;
}

/**
 * What stops the week from being saved, in words.
 * @param {ViewModel} model
 * @param {string[]} problems
 * @returns {unknown}
 */
function problemsText(model, problems) {
  if (!problems.length) return nothing;
  const words = problems.map((code) => textOf(model.text, `problem_${code}`));
  return html`<p class="error" role="alert">${words.join(' ')}</p>`;
}

/**
 * The editor: the day types, a new one, each weekday's, and cancel and save.
 * @param {ViewModel} model
 * @param {WeekJson} week
 * @returns {unknown}
 */
function editor(model, week) {
  const { text, actions } = model;
  const types = week.day_types.map((kind) => typeRow(model, { week, kind }));
  return html`<div class="panel"><p class="dim small">${text.home_week_help}</p>${types}
      <button class="btn flat" @click=${() => actions.editWeek({ add: '' })}>
        + ${text.add_day_type}</button>
      <div class="week">${WEEK.map((day) => dayRow(model, { week, day }))}</div>
      ${saveRow(model, week)}
    </div>`;
}

/**
 * What stops the week from being saved, and cancel and save.
 * @param {ViewModel} model
 * @param {WeekJson} week
 * @returns {unknown}
 */
function saveRow(model, week) {
  const { text, actions, state } = model;
  const problems = weekProblems(week);
  const saved = state.snapshot?.week;
  const changed = saved ? !sameWeek(saved, week) : false;
  const saving = state.saving === 'week';
  return html`${problemsText(model, problems)}
    <div class="actions"><span class="grow"></span>
      <button class="btn flat" @click=${actions.toggleWeek}>${text.cancel}</button>
      <button class="btn" ?disabled=${!changed || problems.length > 0 || saving}
        @click=${actions.saveWeek}>${saving ? text.saving : text.save}</button></div>`;
}

/**
 * The home's week section: its heading (with *Bearbeiten* for administrators), the week, and
 * the editor while it is open.
 * @param {ViewModel} model
 * @returns {unknown}
 */
export function homeWeekView(model) {
  const { text, state, actions } = model;
  const week = weekOf(state);
  if (!week) return nothing;
  const open = state.ui.editingWeek;
  const button = html`<button class="link" aria-expanded=${open} @click=${actions.toggleWeek}>
    ${text.edit}</button>`;
  return html`<section aria-labelledby="week">
    <div class="section-head"><h2 id="week">${text.home_week}</h2>
      ${state.snapshot?.is_admin && !open ? button : nothing}</div>
    ${open ? editor(model, week) : summary(model, week)}
  </section>`;
}
