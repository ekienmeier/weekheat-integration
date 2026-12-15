// The new-plan form of the Plan view: the new plan's name, and the plan whose periods it copies
// (the room's own, then every other room's).

import { onValue } from './events.js';
import { html } from 'lit';
import { templatesOf } from '../state/actions/plans.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/**
 * The plans a new plan can copy, with their rooms' names.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} selected
 * @returns {unknown}
 */
function templateOptions(model, room, selected) {
  const { state } = model;
  const roomOf = (/** @type {string} */ id) =>
    state.snapshot?.rooms.find((each) => each.plans.plans.some((plan) => plan.id === id)) ?? room;
  return templatesOf(state, room.id).map((plan) => {
    const label = `${roomOf(plan.id).name}: ${plan.name}`;
    return html`<option value=${plan.id} ?selected=${plan.id === selected}>${label}</option>`;
  });
}

/**
 * The form's buttons: cancel, and create once the plan has a name.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} name
 * @returns {unknown}
 */
function formButtons(model, room, name) {
  const { text, actions } = model;
  const close = () => actions.toggleAdding(room.id, '');
  return html`<div class="actions"><span class="grow"></span>
    <button class="btn flat" @click=${close}>${text.cancel}</button>
    <button class="btn" ?disabled=${!name.trim()} @click=${actions.addPlan}>${text.create}</button>
  </div>`;
}

/**
 * The new-plan form.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function addPlanForm(model, room) {
  const { text, actions, state } = model;
  const form = state.ui.adding ?? { name: '', template: '' };
  const name = onValue((value) => actions.setAdding({ name: value }));
  const template = onValue((value) => actions.setAdding({ template: value }));
  return html`<div class="panel">
    <label class="field">${text.name}
      <input type="text" .value=${form.name} @input=${name} /></label>
    <label class="field">${text.copy_from}<select @change=${template}>
      ${templateOptions(model, room, form.template)}</select></label>
    ${formButtons(model, room, form.name)}
  </div>`;
}
