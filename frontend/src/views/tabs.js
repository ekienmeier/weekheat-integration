// An opened room: its three views, the control, *Plan* and *Woche*, chosen with buttons above.

import { html } from 'lit';
import { controlView } from './control.js';
import { planView } from './plan.js';
import { weekView } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../state/store.js').Tab} Tab */

/** @type {Tab[]} the views of an opened room, in their order */
const TABS = ['control', 'plan', 'week'];

/**
 * The buttons that choose the view.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {Tab} shown
 * @returns {unknown}
 */
function tabButtons(model, room, shown) {
  const { text, actions } = model;
  const button = (/** @type {Tab} */ tab) => html`<button class=${tab === shown ? 'on' : ''}
    aria-pressed=${tab === shown} @click=${() => actions.chooseTab(room.id, tab)}>
    ${text[`tab_${tab}`]}</button>`;
  return html`<div class="tabs" role="group" aria-label=${room.name}>${TABS.map(button)}</div>`;
}

/**
 * An opened room's view.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function openedView(model, room) {
  const shown = model.state.ui.tab[room.id] ?? 'control';
  const views = { control: controlView, plan: planView, week: weekView };
  return html`${tabButtons(model, room, shown)}${views[shown](model, room)}`;
}
