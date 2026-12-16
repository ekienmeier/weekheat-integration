// An opened room: its three views, the control, *Plan* and *Woche*, chosen with buttons above;
// the control in the layout chosen for the page.

import { html } from 'lit';
import { controlView } from './control.js';
import { planView } from './plan.js';
import { weekView } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../state/store.js').Tab} Tab */
/** @typedef {import('./control.js').Layout} Layout */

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
  const views = { control: pageControl, plan: planView, week: weekView };
  return html`${tabButtons(model, room, shown)}${views[shown](model, room)}`;
}

/** @type {Layout[]} the layouts the page's control can have, in their order */
const LAYOUTS = ['dial', 'sliders'];

/**
 * The buttons that choose the control's layout, for every room on the page (round 15).
 * @param {ViewModel} model
 * @returns {unknown}
 */
function layoutButtons(model) {
  const { text, actions, state } = model;
  const names = { dial: text.layout_dial, sliders: text.layout_sliders };
  const button = (/** @type {Layout} */ layout) => {
    const on = state.ui.layout === layout;
    return html`<button class="pick ${on ? 'on' : ''}" aria-pressed=${on}
      @click=${() => actions.chooseLayout(layout)}>${names[layout]}</button>`;
  };
  return html`<div class="picks layout-choice" role="group" aria-label=${text.card_layout}>
    ${LAYOUTS.map(button)}</div>`;
}

/**
 * The control on the page: the layout's buttons, then the control in the layout chosen.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function pageControl(model, room) {
  return html`${layoutButtons(model)}${controlView(model, room, model.state.ui.layout)}`;
}
