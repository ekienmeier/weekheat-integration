// An opened room: the thermostat chooser (several thermostats), the dial for the room or the one
// chosen, each thermostat's values, and the room's switches: heating, Zeitplan, Zurück zum Plan.

import { html, nothing } from 'lit';
import { formatNumber, formatTemp } from '../domain/format.js';
import { canSet, differingValues, selectedOf, shownValue } from '../state/selectors.js';
import { dialView } from './dial.js';
import { roomLook, thermostatLook } from './status.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../api/messages.js').ThermostatMessage} ThermostatMessage */

/**
 * The dial of the whole room: its status, its setpoint or the thermostats' differing ones.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {import('./dial.js').DialShown}
 */
function roomDial(model, room) {
  const { state, format } = model;
  const status = room.now.status;
  const values = differingValues(state, room);
  return {
    control: { room: room.id, th: '' },
    label: room.name,
    value: values ? null : shownValue(state, room, ''),
    mixed: values ? `${values.map((value) => formatNumber(value, format)).join(' / ')} °C` : '',
    current: status?.current_c ?? null,
    plan: status?.is_manual ? room.now.plan_c : null,
    status: roomLook(model, status),
    enabled: canSet(room, ''),
  };
}

/**
 * The dial of one thermostat: its own setpoint and temperature.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {ThermostatMessage} thermostat
 * @returns {import('./dial.js').DialShown}
 */
function thermostatDial(model, room, thermostat) {
  const own = thermostat.status;
  return {
    control: { room: room.id, th: own.entity_id },
    label: thermostat.name,
    value: shownValue(model.state, room, own.entity_id),
    current: own.current_c,
    plan: own.is_manual ? room.now.plan_c : null,
    status: thermostatLook(model, own),
    enabled: canSet(room, own.entity_id) && own.is_available,
  };
}

/**
 * The chooser above the dial: All, then each thermostat with its setpoint.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} selected '' for All
 * @returns {unknown}
 */
function chooser(model, room, selected) {
  const { text, format, actions } = model;
  const choice = (/** @type {ThermostatMessage | null} */ each) => {
    const th = each?.status.entity_id ?? '';
    const value = each?.status.setpoint_c;
    const look = each?.status.is_manual ? 'manual' : 'dim';
    const shown =
      value == null ? nothing : html`<span class=${look}>${formatNumber(value, format)}°</span>`;
    return html`<button class=${th === selected ? 'on' : ''} aria-pressed=${th === selected}
      @click=${() => actions.select(room.id, th)}>
      <span class="name">${each?.name ?? text.all_thermostats}</span>${shown}</button>`;
  };
  return html`<div class="thermostats" role="group" aria-label=${text.pick_thermostat}>
    ${[null, ...room.now.thermostats].map(choice)}</div>`;
}

/**
 * Below the dial of a room with several thermostats: each one's temperature and setpoint.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function thermostatList(model, room) {
  const { format } = model;
  return room.now.thermostats.map(({ name, status }) => {
    const look = thermostatLook(model, status);
    const setpoint = status.is_available ? formatTemp(status.setpoint_c, format) : look.word;
    return html`<div class="thermostat"><span>${name}</span>
      <span class="dim">${formatTemp(status.current_c, format)} →
        <span class=${look.look}>${setpoint}</span></span></div>`;
  });
}

/**
 * A switch-like button with its state: pressed or not.
 * @param {string} label
 * @param {boolean} on
 * @param {() => void} press
 * @returns {unknown}
 */
function toggle(label, on, press) {
  return html`<button class="toggle-button ${on ? 'on' : ''}" aria-pressed=${on} @click=${press}>
    <span class="toggle-dot" aria-hidden="true"></span>${label}</button>`;
}

/**
 * Zurück zum Plan, after a change by hand.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function backButton(model, room) {
  if (!room.now.status?.is_manual) return nothing;
  const back = () => model.actions.backToPlan(room.id);
  return html`<button class="btn" @click=${back}>${model.text.to_plan}</button>`;
}

/**
 * The room's switches: heating and Zeitplan, Zurück zum Plan after a change by hand, and the
 * question before Weekheat takes a room over from weekheat-card.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function switches(model, room) {
  const { text, actions, state } = model;
  const asking = state.ui.confirming === `schedule:${room.id}`;
  const question = asking ? html`<p class="ask" role="alert">${text.take_over}</p>` : nothing;
  return html`<div class="switches">
      ${toggle(text.heating_switch, room.heating_on, () => actions.toggleHeating(room.id))}
      ${toggle(asking ? text.take_over_yes : text.schedule, room.scheduled, () =>
        actions.toggleScheduled(room.id),
      )}
      <span class="grow"></span>${backButton(model, room)}
    </div>
    ${question}`;
}

/**
 * An opened room's control.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function controlView(model, room) {
  const several = room.now.thermostats.length > 1;
  const selected = selectedOf(model.state, room);
  const chosen = room.now.thermostats.find((each) => each.status.entity_id === selected);
  const dial = chosen ? thermostatDial(model, room, chosen) : roomDial(model, room);
  return html`<div class="control">
    ${several ? chooser(model, room, selected) : nothing}${dialView(model, dial)}
    ${several ? thermostatList(model, room) : nothing}${switches(model, room)}
  </div>`;
}
