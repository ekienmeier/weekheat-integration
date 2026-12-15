// The room card editor's form: the room, from Weekheat's rooms in their order, and the layout.

import { html } from 'lit';
import { LAYOUTS } from '../config.js';
import { roomsInOrder } from '../state/selectors.js';
import { onValue } from './events.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../config.js').CardConfig} CardConfig */

/**
 * The room select: every room, and a first choice while none is picked.
 * @param {ViewModel} model
 * @param {CardConfig} config
 * @returns {unknown}
 */
function roomOptions(model, config) {
  const rooms = roomsInOrder(model.state);
  const none = config.room
    ? []
    : [html`<option value="" selected>${model.text.pick_room}</option>`];
  const option = (/** @type {{id: string, name: string}} */ room) =>
    html`<option value=${room.id} ?selected=${room.id === config.room}>${room.name}</option>`;
  return [...none, ...rooms.map(option)];
}

/**
 * The form.
 * @param {ViewModel} model
 * @param {CardConfig} config
 * @param {(change: Record<string, string>) => void} change
 * @returns {unknown}
 */
export function editorView(model, config, change) {
  const { text } = model;
  /** @type {Record<string, string>} */
  const names = { dial: text.layout_dial, sliders: text.layout_sliders };
  const layout = (/** @type {string} */ each) =>
    html`<option value=${each} ?selected=${each === config.layout}>${names[each]}</option>`;
  return html`<label class="field">${text.card_room}
      <select @change=${onValue((room) => change({ room }))}>${roomOptions(model, config)}</select>
    </label>
    <label class="field">${text.card_layout}
      <select @change=${onValue((value) => change({ layout: value }))}>
        ${LAYOUTS.map(layout)}</select>
    </label>`;
}
