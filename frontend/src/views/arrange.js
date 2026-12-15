// *Anordnen*: the rooms as a list with up and down buttons (round 8, point 1: no dragging needed,
// WCAG 2.2, 2.5.7). The rooms are keyed, so a moved room keeps its buttons and their focus.

import { html } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { fill } from '../i18n/text.js';
import { keepingFocus } from './events.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/**
 * One room with its buttons; the first cannot move up, the last not down.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {{first: boolean, last: boolean}} ends
 * @returns {unknown}
 */
function arrangeRow(model, room, { first, last }) {
  const { text, actions } = model;
  const button = (/** @type {number} */ places, /** @type {string} */ label) => {
    const stuck = places < 0 ? first : last;
    const move = keepingFocus(() => stuck || actions.moveRoom(room.id, places));
    // aria-disabled, not disabled: a room moved to an end keeps the focus on its button.
    return html`<button class="round small" aria-label=${fill(label, { room: room.name })}
      aria-disabled=${stuck} @click=${move}>
      ${places < 0 ? '↑' : '↓'}</button>`;
  };
  return html`<li class="room arrange-row"><span class="grow">${room.name}</span>
    ${button(-1, text.move_up)}${button(1, text.move_down)}</li>`;
}

/**
 * The rooms being reordered.
 * @param {ViewModel} model
 * @param {RoomMessage[]} rooms in their order
 * @returns {unknown}
 */
export function arrangeView(model, rooms) {
  const row = (/** @type {RoomMessage} */ room, /** @type {number} */ index) =>
    arrangeRow(model, room, { first: index === 0, last: index === rooms.length - 1 });
  return html`<ul class="rooms">${repeat(rooms, (room) => room.id, row)}</ul>`;
}
