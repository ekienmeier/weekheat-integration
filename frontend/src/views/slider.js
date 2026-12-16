// The slider (the room card's *sliders* layout, from weekheat-card): the setpoint and status above
// a bar from the scale's lowest to its highest setpoint, filled up to the setpoint, with a tick
// for the temperature and a dot for the plan's setpoint while it differs. Press or drag the bar,
// or use the keyboard (WAI-ARIA slider pattern); − and + do the same without dragging.

import { html, nothing } from 'lit';
import { sliderPercent } from '../domain/dial.js';
import { formatTemp, tempColor, tempSpans } from '../domain/format.js';
import { scaleOf } from '../state/selectors.js';
import { valueText } from './dial.js';
import { sliderHandlers } from './pointer.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('./dial.js').DialShown} Shown */

/**
 * The colour of the fill and the knob: the day chart's from the scale's lowest to the setpoint,
 * none for Off (grey from the styles).
 * @param {ViewModel} model
 * @param {string} kind
 * @param {number} value
 * @returns {string} an inline style
 */
function colourOf(model, kind, value) {
  const { low, off } = scaleOf(model.state);
  if (value <= off) return '';
  if (kind === 'slider-knob') return `border-color:${tempColor(value)}`;
  if (kind !== 'slider-fill') return '';
  const colours = tempSpans(low, value).map((span) => span.color);
  return `background:linear-gradient(to right, ${[colours[0], ...colours].join(', ')})`;
}

/**
 * A mark on the bar at a setpoint: the fill, the plan's dot, the temperature's tick or the knob.
 * @param {ViewModel} model
 * @param {string} kind its class: slider-fill, slider-plan, slider-room or slider-knob
 * @param {number | null} value none: no mark
 * @returns {unknown}
 */
function mark(model, kind, value) {
  if (value == null) return nothing;
  const scale = scaleOf(model.state);
  const percent = sliderPercent(value, scale);
  const off = value <= scale.off && ['slider-fill', 'slider-knob'].includes(kind) ? ' off' : '';
  const place = kind === 'slider-fill' ? `width:${percent}%` : `left:${percent}%`;
  const style = [place, colourOf(model, kind, value)].filter(Boolean).join(';');
  return html`<div class="${kind}${off}" style=${style}></div>`;
}

/**
 * Above the bar: what it sets (one of several), the setpoint, the status, the temperature and the
 * plan's.
 * @param {ViewModel} model
 * @param {Shown} shown
 * @param {boolean} framed
 * @returns {unknown}
 */
function sliderTop(model, shown, framed) {
  const { text, format } = model;
  const name = framed ? html`<div class="slider-name">${shown.label}</div>` : nothing;
  const room = shown.current == null ? '' : `${text.current} ${formatTemp(shown.current, format)}`;
  const plan = shown.plan == null ? '' : `${text.plan} ${formatTemp(shown.plan, format)}`;
  return html`${name}<div class="slider-top">
    <span class="slider-value">${valueText(model, shown)}</span>
    <span class="slider-status ${shown.status.look}">${shown.status.word}</span>
    <span class="grow"></span>
    <span class="dim small">${[room, plan].filter(Boolean).join(' · ')}</span>
  </div>`;
}

/**
 * The − and + beside the bar.
 * @param {ViewModel} model
 * @param {Shown} shown
 * @param {number} steps
 * @returns {unknown}
 */
function stepButton(model, shown, steps) {
  const { text, actions } = model;
  return html`<button class="round small" aria-label=${steps < 0 ? text.colder : text.warmer}
    ?disabled=${!shown.enabled} @click=${() => actions.step(shown.control, steps)}>
    ${steps < 0 ? '−' : '+'}</button>`;
}

/**
 * The bar with its marks, and the scale's ends below it.
 * @param {ViewModel} model
 * @param {Shown} shown
 * @returns {unknown}
 */
function sliderBar(model, shown) {
  const { low, high } = scaleOf(model.state);
  return html`<div class="slider-row">${stepButton(model, shown, -1)}
      <div class="slider-bar"><div class="slider-track"></div>
        ${mark(model, 'slider-fill', shown.value)}${mark(model, 'slider-plan', shown.plan)}
        ${mark(model, 'slider-room', shown.current)}${mark(model, 'slider-knob', shown.value)}</div>
      ${stepButton(model, shown, 1)}</div>
    <div class="slider-scale"><span>${formatTemp(low, model.format)}</span>
      <span>${formatTemp(high, model.format)}</span></div>`;
}

/** @type {import('./pointer.js').Handlers} the handlers of a slider that cannot be set */
const IDLE = { down: () => {}, move: () => {}, up: () => {}, cancel: () => {}, key: () => {} };

/**
 * A slider for a room ('' all its thermostats) or one of them; framed when it is one of several.
 * @param {ViewModel} model
 * @param {Shown} shown
 * @param {boolean} framed
 * @returns {unknown}
 */
export function sliderView(model, shown, framed) {
  const scale = scaleOf(model.state);
  const on = shown.enabled ? sliderHandlers(model, shown.control, scale) : IDLE;
  const classes = ['slider', framed ? 'framed' : '', shown.enabled ? '' : 'disabled'].join(' ');
  return html`<div class=${classes}
    tabindex=${shown.enabled ? 0 : -1} role="slider" aria-label=${shown.label}
    aria-disabled=${!shown.enabled} aria-valuemin=${scale.low} aria-valuemax=${scale.high}
    aria-valuenow=${shown.value ?? nothing} aria-valuetext=${valueText(model, shown)}
    @pointerdown=${on.down} @pointermove=${on.move} @pointerup=${on.up}
    @pointercancel=${on.cancel} @keydown=${on.key}>
    ${sliderTop(model, shown, framed)}${sliderBar(model, shown)}
  </div>`;
}
