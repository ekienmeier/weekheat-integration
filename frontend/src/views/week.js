// An opened room's *Woche* view: the room's plan for each of the home's day types and for public
// holidays, and its own plan for single weekdays (else *wie die Woche*). Everyone sees it;
// administrators change it, saved with the plans (one draft per room). Keywords and exceptions
// come first (decisions.md, round 12, point 4).

import { html, nothing } from 'lit';
import { dayPlanOf, WEEK } from '../domain/plans.js';
import { weekOf } from '../state/actions/week.js';
import { plansOf } from '../state/drafts.js';
import { onValue } from './events.js';
import { saveBar } from './save-bar.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../api/messages.js').WeekJson} WeekJson */

/** @type {Record<string, number>} a weekday's index in the texts' weekday lists (Sunday 0) */
export const WEEK_INDEX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/**
 * @typedef {object} Slot A choice of the room's week.
 * @property {string} slot 'holiday', 'type:<id>', or a weekday for its own plan
 * @property {string} label what it is called
 * @property {string} selected the plan chosen; '' for *wie die Woche*
 * @property {string} [same] the text of the *wie die Woche* option, for a weekday
 */

/**
 * A select of the room's plans for a slot of its week.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {Slot} slot
 * @returns {unknown}
 */
function planSelect(model, room, { slot, label, selected, same }) {
  const { state, actions } = model;
  const change = onValue((plan) => actions.setDayPlan(room.id, { day: slot, plan }));
  const option = (/** @type {string} */ id, /** @type {string} */ name) =>
    html`<option value=${id} ?selected=${id === selected}>${name}</option>`;
  const plans = plansOf(state, room).plans.map((plan) => option(plan.id, plan.name));
  return html`<select aria-label=${label} ?disabled=${!state.snapshot?.is_admin} @change=${change}>
    ${same == null ? nothing : option('', same)}${plans}</select>`;
}

/**
 * The room's plan for each day type, and for holidays.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {WeekJson} week
 * @returns {unknown}
 */
function typeRows(model, room, week) {
  const plans = plansOf(model.state, room);
  const row = (/** @type {Slot} */ slot) => html`<label class="week-row">
    <span>${slot.label}</span>${planSelect(model, room, slot)}</label>`;
  const types = week.day_types.map((kind) =>
    row({
      slot: `type:${kind.id}`,
      label: kind.name,
      selected: plans.day_types[kind.id] ?? plans.plans[0]?.id ?? '',
    }),
  );
  const holiday = { slot: 'holiday', label: model.text.holidays, selected: plans.holiday };
  return html`${types}${row(holiday)}`;
}

/**
 * One weekday: its short name and its own plan, or *wie die Woche* (naming the week's plan).
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {{day: string, week: WeekJson}} at
 * @returns {unknown}
 */
function ownDay(model, room, { day, week }) {
  const { text } = model;
  const plans = plansOf(model.state, room);
  const index = WEEK_INDEX[day] ?? 0;
  const byType = { ...plans, own_weekdays: {} };
  const planName = plans.plans.find((plan) => plan.id === dayPlanOf(byType, week, day))?.name;
  const same = `${text.like_week}: ${planName ?? ''}`;
  const selected = plans.own_weekdays[day] ?? '';
  const select = planSelect(model, room, { slot: day, label: text.wd_long[index], selected, same });
  return html`<label class="week-day ${selected ? 'own' : ''}">
    <span>${text.wd_short[index]}</span>${select}</label>`;
}

/**
 * The Week view.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function weekView(model, room) {
  const { text } = model;
  const week = weekOf(model.state);
  if (!week) return nothing;
  return html`<p class="dim small">${text.week_help}</p>
    <div class="week-types">${typeRows(model, room, week)}</div>
    <h3 class="small-head">${text.own_weekdays}</h3>
    <p class="dim small">${text.own_help}</p>
    <div class="week">${WEEK.map((day) => ownDay(model, room, { day, week }))}</div>
    ${saveBar(model, room)}`;
}
