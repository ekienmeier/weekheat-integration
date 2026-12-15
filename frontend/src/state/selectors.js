// What the views and actions read from the state: a room, the setpoint a control shows, whether
// it can be set, and the scale of the setpoints.

import { snap } from '../domain/dial.js';

/** @typedef {import('./store.js').State} State */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/**
 * @typedef {object} Scale The setpoints a control can set.
 * @property {number} low the lowest, in °C
 * @property {number} high the highest
 * @property {number} step the step
 * @property {number} off at or below this, a setpoint means off
 */

/**
 * The scale of the setpoints, from the snapshot's limits.
 * @param {State} state
 * @returns {Scale}
 */
export function scaleOf(state) {
  const limits = state.snapshot?.limits ?? { min_c: 5, max_c: 30, step_c: 0.5, off_c: 5 };
  return { low: limits.min_c, high: limits.max_c, step: limits.step_c, off: limits.off_c };
}

/**
 * A setpoint rounded to the step and kept within the scale.
 * @param {State} state
 * @param {number} value
 * @returns {number}
 */
export function snapped(state, value) {
  return snap(value, scaleOf(state));
}

/**
 * The rooms in their order: the one just sent while the snapshot does not have it yet.
 * @param {State} state
 * @returns {RoomMessage[]}
 */
export function roomsInOrder(state) {
  const rooms = state.snapshot?.rooms ?? [];
  if (!state.order) return rooms;
  const position = (/** @type {RoomMessage} */ room) => {
    const index = state.order?.indexOf(room.id) ?? -1;
    return index < 0 ? Infinity : index;
  };
  return [...rooms].sort((one, other) => position(one) - position(other));
}

/**
 * A room by its id.
 * @param {State} state
 * @param {string} id
 * @returns {RoomMessage | undefined}
 */
export function findRoom(state, id) {
  return state.snapshot?.rooms.find((room) => room.id === id);
}

/**
 * The thermostat chosen in a room: '' for all, also when the chosen one is gone.
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {string}
 */
export function selectedOf(state, room) {
  const chosen = state.ui.selected[room.id] ?? '';
  return room.thermostats.includes(chosen) ? chosen : '';
}

/**
 * The setpoint being set on a control, if one is: dragged, or waiting to be written.
 * @param {State} state
 * @param {{room: string, th: string}} control
 * @returns {number | null}
 */
function settingOf(state, { room, th }) {
  const same = (/** @type {import('./store.js').Setting | null} */ item) =>
    item != null && item.room === room && item.th === th;
  if (same(state.drag)) return state.drag?.value ?? null;
  return same(state.pending) ? (state.pending?.value ?? null) : null;
}

/**
 * The setpoint a control shows: being set, else the thermostat's own, else the room's.
 * @param {State} state
 * @param {RoomMessage} room
 * @param {string} th '' for the whole room
 * @returns {number | null}
 */
export function shownValue(state, room, th) {
  const setting = settingOf(state, { room: room.id, th });
  if (setting != null) return setting;
  if (!th) return room.now.status?.setpoint_c ?? null;
  const own = room.now.thermostats.find((each) => each.status.entity_id === th);
  return own?.status.setpoint_c ?? null;
}

/**
 * The thermostats' own setpoints while they differ and the room's control is not being set;
 * null when they agree.
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {number[] | null}
 */
export function differingValues(state, room) {
  if (settingOf(state, { room: room.id, th: '' }) != null) return null;
  const values = room.now.thermostats
    .map((each) => each.status.setpoint_c)
    .filter((value) => typeof value === 'number');
  const rounded = new Set(values.map((value) => value.toFixed(1)));
  return rounded.size > 1 ? values : null;
}

/**
 * Whether a control can be set: the room's heating is on, and Weekheat runs the room (a
 * thermostat's own setpoint can also be set while the room is paused).
 * @param {RoomMessage} room
 * @param {string} th '' for the whole room
 * @returns {boolean}
 */
export function canSet(room, th) {
  return room.heating_on && (room.scheduled || th !== '');
}
