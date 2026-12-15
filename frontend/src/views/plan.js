// An opened room's *Plan* view: a button per plan (today's marked), the plan chosen as a day chart
// and a period list, where it is used, its keywords, and for administrators the editor: periods,
// keywords, renaming, deleting, a new plan, and the save bar.

import { onValue } from './events.js';
import { html, nothing } from 'lit';
import { isInUse, usesOf } from '../domain/plans.js';
import { weekOf } from '../state/actions/week.js';
import { plansOf, shownPlan } from '../state/drafts.js';
import { chartView } from './chart.js';
import { addPlanForm } from './plan-form.js';
import { periodList } from './periods.js';
import { keywordsView } from './keywords.js';
import { saveBar } from './save-bar.js';
import { WEEK_INDEX } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../api/messages.js').PlanJson} PlanJson */

/**
 * The plan buttons, and for administrators the + that opens the new-plan form.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {PlanJson | undefined} shown
 * @returns {unknown}
 */
function planButtons(model, room, shown) {
  const { text, actions, state } = model;
  const adding = state.ui.adding?.room === room.id;
  const button = (/** @type {PlanJson} */ plan) => {
    const on = plan.id === shown?.id && !adding;
    const today = plan.name === room.now.plan_today ? ' •' : '';
    return html`<button class="pick ${on ? 'on' : ''}" aria-pressed=${on}
      @click=${() => actions.choosePlan(room.id, plan.id)}>${plan.name}${today}</button>`;
  };
  const toggle = () => actions.toggleAdding(room.id, shown?.id ?? '');
  const add = html`<button class="pick ${adding ? 'on' : ''}" aria-label=${text.add_plan}
    aria-expanded=${adding} @click=${toggle}>+</button>`;
  const plans = plansOf(state, room).plans.map(button);
  return html`<div class="picks">${plans}${state.snapshot?.is_admin ? add : nothing}</div>`;
}

/**
 * Where a plan is used: its day types, the weekdays it is the room's own plan for, and holidays.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} id the plan
 * @returns {string}
 */
function usedOn(model, room, id) {
  const { text } = model;
  const week = weekOf(model.state);
  if (!week) return '';
  const { types, days, holiday } = usesOf(plansOf(model.state, room), week, id);
  const named = week.day_types.filter((kind) => types.includes(kind.id));
  const dayNames = days.map((day) => text.wd_short[WEEK_INDEX[day] ?? 0]).join(' ');
  const uses = [...named.map((kind) => kind.name), dayNames, holiday ? text.holidays : ''];
  const found = uses.filter(Boolean);
  return found.length ? `${text.used_on}: ${found.join(' · ')}` : text.not_used;
}

/**
 * Admin: add a period, rename or delete the plan, and its name while renaming.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {PlanJson} plan
 * @returns {unknown}
 */
function planActions(model, room, plan) {
  const { text, actions, state } = model;
  const ref = { room: room.id, plan: plan.id };
  const renaming = state.ui.renaming === plan.id;
  const rename = html`<button class="link" @click=${() => actions.rename(plan.id)}>
    ${text.rename}</button>`;
  return html`<div class="actions">
      <button class="btn flat" @click=${() => actions.addPeriod(ref)}>+ ${text.add_period}</button>
      <span class="grow"></span>${renaming ? nothing : rename}${deleteButton(model, room, plan)}
    </div>
    ${renaming ? nameField(model, ref, plan.name) : nothing}`;
}

/**
 * Delete, as a two-step button; a plan the room's week or holidays use cannot be deleted.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {PlanJson} plan
 * @returns {unknown}
 */
function deleteButton(model, room, plan) {
  const { text, actions, state } = model;
  const week = weekOf(state);
  if (!week || isInUse(plansOf(state, room), week, plan.id))
    return html`<span class="dim small">${text.in_use}</span>`;
  const asking = state.ui.confirming === `delete:${plan.id}`;
  return html`<button class="link ${asking ? 'asking' : ''}"
    @click=${() => actions.removePlan(room.id, plan.id)}>
    ${asking ? text.really_delete : text.delete}</button>`;
}

/**
 * The plan's name while it is renamed.
 * @param {ViewModel} model
 * @param {{room: string, plan: string}} ref
 * @param {string} name
 * @returns {unknown}
 */
function nameField(model, ref, name) {
  const input = onValue((value) => model.actions.setName(ref, value));
  return html`<label class="field">${model.text.name}
    <input type="text" .value=${name} @input=${input} /></label>`;
}

/**
 * The plan shown: where it is used, its chart and periods, and the editor for administrators.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {PlanJson} plan
 * @returns {unknown}
 */
function planDetail(model, room, plan) {
  const { state } = model;
  const editable = Boolean(state.snapshot?.is_admin);
  const ref = { room: room.id, plan: plan.id };
  const edit = state.ui.period;
  const editing = edit?.room === room.id && edit.plan === plan.id ? edit.index : null;
  const now = plan.name === room.now.plan_today ? model.minute : null;
  const shown = { plan: ref, periods: plan.periods, editable };
  return html`<p class="dim small">${usedOn(model, room, plan.id)}</p>
    ${chartView(model, { ...shown, now, selected: editing })}
    ${periodList(model, { ...shown, editing })}
    ${keywordsView(model, { room: room.id, plan, editable })}
    ${editable ? planActions(model, room, plan) : nothing}`;
}

/**
 * The Plan view.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function planView(model, room) {
  const shown = shownPlan(model.state, room);
  const buttons = planButtons(model, room, shown);
  if (model.state.ui.adding?.room === room.id) return html`${buttons}${addPlanForm(model, room)}`;
  const detail = shown ? planDetail(model, room, shown) : nothing;
  return html`${buttons}${detail}${saveBar(model, room)}`;
}
