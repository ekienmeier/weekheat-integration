// The rooms' other actions: opening a room, choosing a thermostat, the heating switch,
// *Zeitplan* (which asks first when it takes a room over from weekheat-card) and *Zurück zum
// Plan*. Weekheat's runtime decides what they do; these only call its entities.

import { findRoom } from '../selectors.js';
import { attempt } from './attempt.js';

/** @typedef {import('../context.js').Context} Context */

/**
 * Open a room, or close it when it is open.
 * @param {Context} ctx
 * @param {string} id
 */
export function toggleRoom(ctx, id) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ open: ui.open === id ? null : id, confirming: null });
}

/**
 * Choose the thermostat a room's dial sets: '' all of them.
 * @param {Context} ctx
 * @param {string} room
 * @param {string} th
 */
export function selectThermostat(ctx, room, th) {
  const { selected } = ctx.store.state.ui;
  ctx.store.updateUi({ selected: { ...selected, [room]: th } });
}

/**
 * Switch a room's heating on or off.
 * @param {Context} ctx
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function toggleHeating(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.climate;
  if (!room || !entity) return false;
  return attempt(ctx, () => ctx.gateway.setHeating(entity, !room.heating_on));
}

/**
 * Switch a room's *Zeitplan* on or off. Taking a room over from weekheat-card turns the card's
 * automation off, so the first press only asks; the second does it.
 * @param {Context} ctx
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function toggleScheduled(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.schedule;
  if (!room || !entity) return false;
  const asking = `schedule:${id}`;
  const takesOver = room.imported && !room.scheduled;
  if (takesOver && ctx.store.state.ui.confirming !== asking) {
    ctx.store.updateUi({ confirming: asking });
    return false;
  }
  ctx.store.updateUi({ confirming: null });
  return attempt(ctx, () => ctx.gateway.setScheduled(entity, !room.scheduled));
}

/**
 * "Zurück zum Plan": the room's thermostats go back to the plan's setpoint.
 * @param {Context} ctx
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function backToPlan(ctx, id) {
  const room = findRoom(ctx.store.state, id);
  const entity = room?.entities.back_to_plan;
  if (!room || !entity) return false;
  ctx.store.update({ pending: null, drag: null });
  return attempt(ctx, () => ctx.gateway.backToPlan(entity));
}

/**
 * Open a room at one of its views (the page opened from a room card's link).
 * @param {Context} ctx
 * @param {string} id
 * @param {import('../store.js').Tab} tab
 */
export function showRoom(ctx, id, tab) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ open: id, tab: { ...ui.tab, [id]: tab }, arranging: false });
}
