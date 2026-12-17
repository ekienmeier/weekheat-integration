// Dragging the dial or a slider, and setting them with the keyboard (WAI-ARIA slider pattern:
// arrows one step, Page Up and Page Down four, Home and End the ends of the scale). Dragging is
// never needed: − and + do the same (WCAG 2.2, 2.5.7). Copied from weekheat-card and adapted.

import { DIAL, dialValue, sliderValue } from '../domain/dial.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../state/selectors.js').Scale} Scale */

/** How far, in dial units, a pointer may be inside or outside the ring to grab it. */
const RING = { inside: 28, outside: 22 };

/** @type {Record<string, number>} steps per key */
export const KEY_STEPS = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 4,
  PageDown: -4,
};

/**
 * A pointer's position in the dial's coordinates (0–200).
 * @param {PointerEvent} event
 * @returns {[number, number]}
 */
function inDial(event) {
  const box = /** @type {Element} */ (event.currentTarget).getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * 200;
  return [x, ((event.clientY - box.top) / box.height) * 200];
}

/**
 * Is a point of the dial on its ring (where it can be grabbed)?
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
function onRing(x, y) {
  const distance = Math.hypot(x - DIAL.cx, y - DIAL.cy);
  return distance >= DIAL.radius - RING.inside && distance <= DIAL.radius + RING.outside;
}

/**
 * The keyboard handler of a dial.
 * @param {ViewModel} model
 * @param {{room: string, th: string}} control
 * @param {Scale} scale
 * @returns {(event: KeyboardEvent) => void}
 */
function keyHandler(model, control, scale) {
  /** @type {Record<string, number>} */
  const ends = { Home: scale.low, End: scale.high };
  return (event) => {
    if (!(event.key in KEY_STEPS) && !(event.key in ends)) return;
    event.preventDefault();
    if (event.key in ends) model.actions.setTo({ ...control, value: ends[event.key] });
    else model.actions.step(control, KEY_STEPS[event.key]);
  };
}

/**
 * Grabbing the dial's ring: the pointer is captured, the dial follows it.
 * @param {ViewModel} model
 * @param {{room: string, th: string}} control
 * @param {Scale} scale
 * @returns {(event: PointerEvent) => void}
 */
function downHandler(model, control, scale) {
  return (event) => {
    const [x, y] = inDial(event);
    if (event.button > 0 || !onRing(x, y)) return;
    event.preventDefault();
    /** @type {Element} */ (event.currentTarget).setPointerCapture(event.pointerId);
    model.actions.drag({ ...control, value: dialValue(x, y, scale) });
  };
}

/**
 * @typedef {{down: (e: PointerEvent) => void, move: (e: PointerEvent) => void,
 *   up: () => void, cancel: () => void, key: (e: KeyboardEvent) => void}} Handlers
 */

/**
 * The handlers of a dial: grab the ring and drag, let go to write; the keyboard.
 * @param {ViewModel} model
 * @param {{room: string, th: string}} control
 * @param {Scale} scale
 * @returns {Handlers}
 */
export function dialHandlers(model, control, scale) {
  const { actions } = model;
  const at = (/** @type {PointerEvent} */ event) => dialValue(...inDial(event), scale);
  const down = downHandler(model, control, scale);
  const move = (/** @type {PointerEvent} */ event) =>
    model.state.drag && actions.drag({ ...control, value: at(event) });
  const up = () => actions.endDrag(false);
  const cancel = () => actions.endDrag(true);
  return { down, move, up, cancel, key: keyHandler(model, control, scale) };
}

/**
 * The setpoint under a pointer on a slider's bar.
 * @param {PointerEvent} event
 * @param {Scale} scale
 * @returns {number}
 */
function onBar(event, scale) {
  const slider = /** @type {Element} */ (event.currentTarget);
  const box = /** @type {Element} */ (slider.querySelector('.slider-bar')).getBoundingClientRect();
  return sliderValue((event.clientX - box.left) / box.width, scale);
}

/**
 * The handlers of a slider: press or drag the bar, let go to write; the keyboard.
 * @param {ViewModel} model
 * @param {{room: string, th: string}} control
 * @param {Scale} scale
 * @returns {Handlers}
 */
export function sliderHandlers(model, control, scale) {
  const { actions } = model;
  const down = (/** @type {PointerEvent} */ event) => {
    const target = /** @type {Element} */ (event.target);
    if (event.button > 0 || !target.closest('.slider-bar')) return;
    event.preventDefault();
    /** @type {Element} */ (event.currentTarget).setPointerCapture(event.pointerId);
    actions.drag({ ...control, value: onBar(event, scale) });
  };
  const move = (/** @type {PointerEvent} */ event) =>
    model.state.drag && actions.drag({ ...control, value: onBar(event, scale) });
  const ends = { up: () => actions.endDrag(false), cancel: () => actions.endDrag(true) };
  return { down, move, ...ends, key: keyHandler(model, control, scale) };
}
