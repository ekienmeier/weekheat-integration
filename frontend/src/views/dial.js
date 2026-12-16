// The dial: a 270° ring with the setpoint's handle, a tick for the temperature, a dot for the
// plan's setpoint when it differs, and the texts in the middle; − and + below. Copied from
// weekheat-card and adapted to the snapshot.

import { html, svg, nothing } from 'lit';
import { DIAL, dialAngle, dialArc, dialPoint } from '../domain/dial.js';
import { formatNumber, formatTemp, tempColor, tempSpans } from '../domain/format.js';
import { scaleOf } from '../state/selectors.js';
import { dialHandlers } from './pointer.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */

/**
 * @typedef {object} DialShown What a dial shows.
 * @property {{room: string, th: string}} control the room, and the thermostat it sets ('' all)
 * @property {string} label what it sets, for screen readers
 * @property {number | null} value the setpoint shown (null: none, or several differing)
 * @property {string} [mixed] the differing setpoints ("18 / 22 °C") when value is null
 * @property {number | null} current the temperature, in °C
 * @property {number | null} plan the plan's setpoint, shown while it differs
 * @property {{word: string, look: string}} status the status word and its colour class
 * @property {boolean} enabled whether it can be set
 */

/**
 * A point of the dial as SVG attribute values.
 * @param {number} angle
 * @param {number} radius
 * @returns {string[]} x and y, with two decimals
 */
function at(angle, radius) {
  return dialPoint(angle, radius).map((value) => value.toFixed(2));
}

/**
 * The angle of a setpoint on the scale.
 * @param {ViewModel} model
 * @param {number} value
 * @returns {number}
 */
function angleOf(model, value) {
  const { low, high } = scaleOf(model.state);
  return dialAngle(value, low, high);
}

/** How far each stretch of the fill reaches into the next, in degrees, so that no seam shows. */
const OVERLAP = 0.6;

/**
 * The ring filled up to the setpoint in the day chart's colours: a stretch per degree, a round
 * end at the start; nothing at or below the scale's lowest.
 * @param {ViewModel} model
 * @param {number} value
 * @returns {unknown}
 */
function fill(model, value) {
  const spans = tempSpans(scaleOf(model.state).low, value);
  if (!spans.length) return nothing;
  const [x, y] = at(DIAL.start, DIAL.radius);
  const stretch = (/** @type {import('../domain/format.js').TempSpan} */ span) => {
    const to = Math.min(angleOf(model, span.to) + OVERLAP, angleOf(model, value));
    return svg`<path d=${dialArc(angleOf(model, span.from), to)} class="dial-fill"
      style="stroke:${span.color}"/>`;
  };
  return svg`<circle cx=${x} cy=${y} r="6" style="fill:${spans[0].color}"/>${spans.map(stretch)}`;
}

/**
 * The fill up to the setpoint and its handle in the setpoint's colour; grey for Off.
 * @param {ViewModel} model
 * @param {number | null} value
 * @returns {unknown}
 */
function fillAndHandle(model, value) {
  if (value == null) return nothing;
  const [x, y] = at(angleOf(model, value), DIAL.radius);
  if (value <= scaleOf(model.state).off)
    return svg`<circle cx=${x} cy=${y} r="9" class="dial-handle off"/>`;
  return svg`${fill(model, value)}<circle cx=${x} cy=${y} r="9" class="dial-handle"
    style="stroke:${tempColor(value)}"/>`;
}

/**
 * The temperature as a tick across the ring, and the plan's setpoint as a dot inside it.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {unknown}
 */
function marks(model, { current, plan }) {
  const tick = (/** @type {number} */ angle) => {
    const [[x1, y1], [x2, y2]] = [at(angle, DIAL.radius - 9), at(angle, DIAL.radius + 9)];
    return svg`<line x1=${x1} y1=${y1} x2=${x2} y2=${y2} class="dial-room"/>`;
  };
  const dot = (/** @type {number} */ angle) => {
    const [x, y] = at(angle, DIAL.radius - 17);
    return svg`<circle cx=${x} cy=${y} r="3" class="dial-plan"/>`;
  };
  return svg`${current == null ? nothing : tick(angleOf(model, current))}
    ${plan == null ? nothing : dot(angleOf(model, plan))}`;
}

/**
 * The setpoint as screen readers say it: "21 °C", "Off", or the differing ones.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {string}
 */
export function valueText(model, { value, mixed }) {
  if (value == null) return mixed || '–';
  return value <= scaleOf(model.state).off ? model.text.off : formatTemp(value, model.format);
}

/**
 * The setpoint in big digits, the word for Off, or the differing setpoints.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {unknown}
 */
function bigValue(model, shown) {
  const { value, mixed } = shown;
  if (value == null) {
    const [y, look] = mixed ? [110, 'mixed'] : [116, ''];
    return svg`<text x="100" y=${y} class="dial-value ${look}">${mixed || '–'}</text>`;
  }
  if (value <= scaleOf(model.state).off)
    return svg`<text x="100" y="112" class="dial-value off">${model.text.off}</text>`;
  const unit = svg`<tspan class="dial-unit" dy="-17">°C</tspan>`;
  const number = formatNumber(value, model.format);
  return svg`<text x="100" y="116" class="dial-value">${number}${unit}</text>`;
}

/**
 * The texts in the middle: the status word, the setpoint, the temperature and the plan's.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {unknown}
 */
function middle(model, shown) {
  const { text, format } = model;
  const { word, look } = shown.status;
  const room = shown.current == null ? '' : `${text.current} ${formatTemp(shown.current, format)}`;
  const plan = shown.plan == null ? '' : `${text.plan} ${formatTemp(shown.plan, format)}`;
  return svg`<text x="100" y="72" class="dial-status ${look}">${word}</text>
    ${bigValue(model, shown)}
    <text x="100" y="140" class="dial-small">${room}</text>
    <text x="100" y="156" class="dial-small">${plan}</text>`;
}

/**
 * The dial's SVG: a slider for the pointer and the keyboard.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {unknown}
 */
function dialSvg(model, shown) {
  const scale = scaleOf(model.state);
  const on = dialHandlers(model, shown.control, scale);
  const ring = svg`<path d=${dialArc(DIAL.start, DIAL.start + DIAL.sweep)} class="dial-track"/>`;
  const live = shown.enabled ? on : null;
  return html`<svg viewBox="0 0 200 200" tabindex=${shown.enabled ? 0 : -1} role="slider"
    aria-label=${shown.label} aria-disabled=${!shown.enabled}
    aria-valuemin=${scale.low} aria-valuemax=${scale.high}
    aria-valuenow=${shown.value ?? nothing} aria-valuetext=${valueText(model, shown)}
    @pointerdown=${live?.down} @pointermove=${live?.move} @pointerup=${live?.up}
    @pointercancel=${live?.cancel} @keydown=${live?.key}>
    ${ring}${fillAndHandle(model, shown.value)}${marks(model, shown)}${middle(model, shown)}
  </svg>`;
}

/**
 * The dial with its − and + buttons.
 * @param {ViewModel} model
 * @param {DialShown} shown
 * @returns {unknown}
 */
export function dialView(model, shown) {
  const { text, actions } = model;
  const step = (/** @type {number} */ steps) => () => actions.step(shown.control, steps);
  const disabled = !shown.enabled;
  return html`<div class="dial-box ${disabled ? 'disabled' : ''}">${dialSvg(model, shown)}
    <div class="dial-buttons">
      <button class="round" aria-label=${text.colder} ?disabled=${disabled} @click=${step(-1)}>
        −
      </button>
      <button class="round" aria-label=${text.warmer} ?disabled=${disabled} @click=${step(1)}>
        +
      </button>
    </div>
  </div>`;
}
