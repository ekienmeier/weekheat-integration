// An opened room's *Woche* view: the plan of each weekday on working days, and of free days.
// Everyone sees it; administrators change it, saved with the plans (one draft per room).

import { html } from 'lit';
import { dayPlanOf, WEEK } from '../domain/plans.js';
import { plansOf } from '../state/drafts.js';
import { onValue } from './events.js';
import { saveBar } from './save-bar.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/** @type {Record<string, number>} a weekday's index in the texts' weekday lists (Sunday 0) */
const WEEK_INDEX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/**
 * A select of the room's plans for a day ('free': free days).
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {{day: string, label: string}} choice
 * @returns {unknown}
 */
function planSelect(model, room, { day, label }) {
  const { state, actions } = model;
  const plans = plansOf(state, room);
  const selected = day === 'free' ? plans.free_day : dayPlanOf(plans, day);
  const change = onValue((plan) => actions.setDayPlan(room.id, { day, plan }));
  const options = plans.plans.map(
    (plan) =>
      html`<option value=${plan.id} ?selected=${plan.id === selected}>${plan.name}</option>`,
  );
  return html`<select aria-label=${label} ?disabled=${!state.snapshot?.is_admin} @change=${change}>
    ${options}</select>`;
}

/**
 * One weekday: its short name and its plan.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} day
 * @returns {unknown}
 */
function weekDay(model, room, day) {
  const index = WEEK_INDEX[day] ?? 0;
  const label = model.text.wd_long[index];
  return html`<label class="week-day"><span>${model.text.wd_short[index]}</span>
    ${planSelect(model, room, { day, label })}</label>`;
}

/**
 * The Week view.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function weekView(model, room) {
  const { text } = model;
  const free = planSelect(model, room, { day: 'free', label: text.free_days });
  return html`<p class="dim small">${text.week_help}</p>
    <div class="week">${WEEK.map((day) => weekDay(model, room, day))}</div>
    <label class="week-row"><span>${text.free_days}</span>${free}</label>
    ${saveBar(model, room)}`;
}
