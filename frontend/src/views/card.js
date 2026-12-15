// The room card (`custom:weekheat-room-card`): the room's name, temperature and status, its
// control (dial or sliders) with its switches and *Zurück zum Plan*, today's plan as a chart, and
// a link that opens the room's plans on the page (decisions.md, round 7, point 7).

import { html } from 'lit';
import { formatTemp } from '../domain/format.js';
import { fill } from '../i18n/text.js';
import { findRoom } from '../state/selectors.js';
import { chartView } from './chart.js';
import { controlView } from './control.js';
import { noticeView } from './page.js';
import { roomLook } from './status.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../config.js').CardConfig} CardConfig */

/**
 * The card's head: the room's name and temperature, its status and today's plan.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function cardHead(model, room) {
  const { text, format } = model;
  const { word, look } = roomLook(model, room.now.status);
  const plan = room.now.plan_today ? fill(text.plan_today, { plan: room.now.plan_today }) : '';
  return html`<div class="card-head">
      <h2>${room.name}</h2>
      <span title=${text.current}>${formatTemp(room.now.status?.current_c, format)}</span>
    </div>
    <div class="room-lines"><span class="state ${look}">${word}</span>
      <span class="dim">${plan}</span></div>`;
}

/**
 * Today's plan as a chart, with the line at the time now, and the link to the page.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function today(model, room) {
  const plan = room.plans.plans.find((each) => each.name === room.now.plan_today);
  const link = html`<button class="link" @click=${() => model.actions.openPage(room.id)}>
    ${model.text.open_plans}</button>`;
  if (!plan) return html`<div class="card-foot">${link}</div>`;
  const shown = { plan: { room: room.id, plan: plan.id }, periods: plan.periods };
  return html`<div class="card-today">
      ${chartView(model, { ...shown, now: model.minute, selected: null, editable: false })}
    </div>
    <div class="card-foot">${link}</div>`;
}

/**
 * Why the card shows no room: none picked, Weekheat not running or loading, or the room is gone.
 * @param {ViewModel} model
 * @param {CardConfig} config
 * @returns {string}
 */
function missing(model, config) {
  const { text, state } = model;
  if (!config.room) return text.pick_room;
  if (!state.snapshot) return text.loading;
  if (!state.snapshot.running) return text.not_running;
  return text.room_gone;
}

/**
 * The card.
 * @param {ViewModel} model
 * @param {CardConfig} config
 * @returns {unknown}
 */
export function cardView(model, config) {
  const room = config.room ? findRoom(model.state, config.room) : undefined;
  if (!room || !model.state.snapshot?.running)
    return html`<p class="note">${missing(model, config)}</p>`;
  return html`${noticeView(model)}${cardHead(model, room)}
    ${controlView(model, room, config.layout)}${today(model, room)}`;
}
