// An opened room: its three views, the control, *Plan* and *Woche*, chosen with buttons above;
// the control in the layout chosen for the page.

import { html, nothing, svg } from 'lit';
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
  return html`<div class="tabs"><div class="tab-group" role="group" aria-label=${room.name}>
    ${TABS.map(button)}</div>${layoutButtons(model, shown)}</div>`;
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

/** @type {Record<Layout, unknown>} each layout's picture: a ring with a knob, a bar with a knob */
const ICONS = {
  dial: svg`<path d="M6 17a8 8 0 1 1 12 0" /><circle cx="17.5" cy="8" r="2" class="knob" />`,
  sliders: svg`<path d="M3 12h18" /><circle cx="14" cy="12" r="3" class="knob" />`,
};

/**
 * The buttons that choose the control's layout, for every room on the page (round 15): two small
 * pictures beside the view buttons, only while the control is shown.
 * @param {ViewModel} model
 * @param {Tab} shown
 * @returns {unknown}
 */
function layoutButtons(model, shown) {
  const { text, actions, state } = model;
  if (shown !== 'control') return nothing;
  const names = { dial: text.layout_dial, sliders: text.layout_sliders };
  const button = (/** @type {Layout} */ layout) => {
    const on = state.ui.layout === layout;
    return html`<button class=${on ? 'on' : ''} aria-pressed=${on} aria-label=${names[layout]}
      title=${names[layout]} @click=${() => actions.chooseLayout(layout)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[layout]}</svg></button>`;
  };
  return html`<div class="layout-switch" role="group" aria-label=${text.card_layout}>
    ${button('dial')}${button('sliders')}</div>`;
}

/**
 * The control on the page, in the layout chosen.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function pageControl(model, room) {
  return controlView(model, room, model.state.ui.layout);
}
