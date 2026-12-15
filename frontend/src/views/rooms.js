// The rooms: each with its status, room temperature, setpoint, today's plan and its next change.

import { html, nothing } from 'lit';
import { formatClock, formatTemp } from '../domain/format.js';
import { fill } from '../i18n/text.js';
import { controlView } from './control.js';
import { roomLook } from './status.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/**
 * A room's next change: "From 06:00: 21 °C"; nothing without one.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function nextChange(model, room) {
  const change = room.now.next_change;
  if (!change) return nothing;
  const { text, format } = model;
  const off = change.setpoint_c <= (model.state.snapshot?.limits.off_c ?? 0);
  const temperature = off ? text.off : formatTemp(change.setpoint_c, format);
  const time = formatClock(change.at, format, model.timeZone);
  return html`<span class="dim">${fill(text.next_change, { time, temperature })}</span>`;
}

/**
 * A room's status line: its status in words, and today's plan.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function statusLine(model, room) {
  const { text } = model;
  const { word, look } = roomLook(model, room.now.status);
  const plan = room.now.plan_today ? fill(text.plan_today, { plan: room.now.plan_today }) : '';
  return html`<span class="state ${look}">${word}</span>
    ${plan ? html`<span class="dim">${plan}</span>` : nothing}`;
}

/**
 * A room's name, temperature and setpoint.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function roomHead(model, room) {
  const { text, format } = model;
  const status = room.now.status;
  const setpoint = formatTemp(status?.setpoint_c, format);
  return html`<div class="room-head">
    <h3>${room.name}</h3>
    <span class="temps">
      <span title=${text.current}>${formatTemp(status?.current_c, format)}</span>
      <span class="setpoint" title=${text.setpoint}>${setpoint}</span>
    </span>
  </div>`;
}

/**
 * One room: a button that opens its control, and the control while it is open.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function roomView(model, room) {
  const open = model.state.ui.open === room.id;
  const control = `control-${room.id}`;
  return html`<li class="room">
    <button class="room-button" aria-expanded=${open} aria-controls=${control}
      @click=${() => model.actions.toggleRoom(room.id)}>
      ${roomHead(model, room)}
      <div class="room-lines">${statusLine(model, room)} ${nextChange(model, room)}</div>
    </button>
    <div id=${control}>${open ? controlView(model, room) : nothing}</div>
  </li>`;
}

/**
 * The rooms in their order.
 * @param {ViewModel} model
 * @param {RoomMessage[]} rooms
 * @returns {unknown}
 */
export function roomsView(model, rooms) {
  if (!rooms.length) return html`<p class="note">${model.text.no_rooms}</p>`;
  return html`<ul class="rooms">${rooms.map((room) => roomView(model, room))}</ul>`;
}
