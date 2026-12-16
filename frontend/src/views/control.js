// A room's control, on the page and the room card: in the dial layout the thermostat chooser
// (several thermostats), the dial for the room or the one chosen and each thermostat's values; in
// the sliders layout one slider for the room and one per thermostat; then the room's switches:
// heating and Zeitplan as tiles, Zurück zum Plan.

import { html, nothing } from 'lit';
import { formatNumber, formatTemp } from '../domain/format.js';
import { canSet, differingValues, scaleOf, selectedOf, shownValue } from '../state/selectors.js';
import { dialView } from './dial.js';
import { sliderView } from './slider.js';
import { roomLook, thermostatLook } from './status.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../api/messages.js').ThermostatMessage} ThermostatMessage */

/**
 * What the whole room's dial or slider shows: its status, its setpoint or the thermostats'
 * differing ones.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {import('./dial.js').DialShown}
 */
function roomShown(model, room) {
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
 * What one thermostat's dial or slider shows: its own setpoint and temperature.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {ThermostatMessage} thermostat
 * @returns {import('./dial.js').DialShown}
 */
function thermostatShown(model, room, thermostat) {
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
 * One choice of the chooser: a thermostat with its setpoint, or All (null).
 * @param {ViewModel} model
 * @param {{room: string, selected: string}} at the room, and the thermostat chosen ('' All)
 * @param {ThermostatMessage | null} each
 * @returns {unknown}
 */
function choiceButton(model, { room, selected }, each) {
  const th = each?.status.entity_id ?? '';
  const value = each?.status.setpoint_c;
  const look = each?.status.is_manual ? 'manual' : 'dim';
  const shown =
    value == null
      ? nothing
      : html`<span class=${look}>${formatNumber(value, model.format)}°</span>`;
  const name = each?.name ?? model.text.all_thermostats;
  return html`<button class=${th === selected ? 'on' : ''} aria-pressed=${th === selected}
    title=${name} @click=${() => model.actions.select(room, th)}>
    <span class="name">${name}</span>${shown}</button>`;
}

/**
 * The chooser above the dial: All, then each thermostat with its setpoint.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {string} selected '' for All
 * @returns {unknown}
 */
function chooser(model, room, selected) {
  const at = { room: room.id, selected };
  const choice = (/** @type {ThermostatMessage | null} */ each) => choiceButton(model, at, each);
  return html`<div class="thermostats" role="group" aria-label=${model.text.pick_thermostat}>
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
 * @typedef {object} Tile A switch as a tile: its icon, name and state in words, half the width.
 * @property {string} kind its colour when on: 'heat' or 'plan'
 * @property {string} icon its Material Design icon, e.g. "mdi:fire"
 * @property {string} name its name
 * @property {string} state its state in words
 * @property {boolean} on whether it is on (tinted) or off (grey)
 * @property {() => void} press what tapping it does
 */

/**
 * A switch as a tile (decisions.md, round 16): tapping it switches.
 * @param {Tile} tile
 * @returns {unknown}
 */
function tileButton({ kind, icon, name, state, on, press }) {
  return html`<button class="tile ${kind} ${on ? 'on' : ''}" aria-pressed=${on} @click=${press}>
    <span class="tile-icon"><ha-icon .icon=${icon}></ha-icon></span>
    <span class="tile-text"><span class="tile-name">${name}</span>
      <span class="tile-state">${state}</span></span></button>`;
}

/**
 * The heating's tile: on or off.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function heatingTile(model, room) {
  const { text, actions } = model;
  const on = room.heating_on;
  const press = () => actions.toggleHeating(room.id);
  const state = on ? text.on : text.off;
  return tileButton({
    kind: 'heat',
    icon: 'mdi:fire',
    name: text.heating_switch,
    state,
    on,
    press,
  });
}

/**
 * The Zeitplan's tile: by the plan, or by hand; the question while Weekheat asks to take the room
 * over from weekheat-card.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {boolean} asking
 * @returns {unknown}
 */
function scheduleTile(model, room, asking) {
  const { text, actions } = model;
  const on = room.scheduled;
  const words = on ? text.by_plan : text.by_hand;
  return tileButton({
    kind: 'plan',
    icon: on ? 'mdi:calendar-clock' : 'mdi:calendar-remove',
    name: text.schedule,
    state: asking ? text.take_over_yes : words,
    on,
    press: () => actions.toggleScheduled(room.id),
  });
}

/**
 * The plan's setpoint a return to the plan sets, as shown: "21 °C", "Aus", or '' unknown.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {string}
 */
function planValue(model, room) {
  const value = room.now.plan_c;
  if (value == null) return '';
  return value <= scaleOf(model.state).off ? model.text.off : formatTemp(value, model.format);
}

/**
 * Zurück zum Plan after a change by hand (decisions.md, round 17): a small chip in the colour of
 * a change by hand, with the setpoint it returns to, centred above the tiles.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function backButton(model, room) {
  if (!room.now.status?.is_manual) return nothing;
  const value = planValue(model, room);
  return html`<div class="back-row"><button class="back-chip"
      @click=${() => model.actions.backToPlan(room.id)}>
      <ha-icon .icon=${'mdi:restore'}></ha-icon>${model.text.to_plan}
      ${value ? html`<span class="dim">· ${value}</span>` : nothing}</button></div>`;
}

/**
 * Zurück zum Plan after a change by hand; the room's switches as two tiles, heating and Zeitplan;
 * and the question before Weekheat takes a room over from weekheat-card.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function switches(model, room) {
  const { text, state } = model;
  const asking = state.ui.confirming === `schedule:${room.id}`;
  const question = asking ? html`<p class="ask" role="alert">${text.take_over}</p>` : nothing;
  return html`${backButton(model, room)}<div class="switches">
      ${heatingTile(model, room)}${scheduleTile(model, room, asking)}
    </div>
    ${question}`;
}

/**
 * The dial layout: the chooser, the dial for the room or the thermostat chosen, the thermostats.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function dialLayout(model, room) {
  const several = room.now.thermostats.length > 1;
  const selected = selectedOf(model.state, room);
  const chosen = room.now.thermostats.find((each) => each.status.entity_id === selected);
  const dial = chosen ? thermostatShown(model, room, chosen) : roomShown(model, room);
  return html`${several ? chooser(model, room, selected) : nothing}${dialView(model, dial)}
    ${several ? thermostatList(model, room) : nothing}`;
}

/**
 * The sliders layout: one slider for the room, and one per thermostat when there are several.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
function slidersLayout(model, room) {
  const { thermostats } = room.now;
  const all = { ...roomShown(model, room), label: model.text.all_thermostats };
  if (thermostats.length < 2) return sliderView(model, roomShown(model, room), false);
  const own = (/** @type {ThermostatMessage} */ each) =>
    sliderView(model, thermostatShown(model, room, each), true);
  return html`${sliderView(model, all, true)}${thermostats.map(own)}`;
}

/** @typedef {'dial' | 'sliders'} Layout how a control shows: one dial, or sliders */

/**
 * A room's control.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @param {Layout} [layout]
 * @returns {unknown}
 */
export function controlView(model, room, layout = 'dial') {
  const shown = layout === 'sliders' ? slidersLayout(model, room) : dialLayout(model, room);
  return html`<div class="control">${shown}${switches(model, room)}</div>`;
}
