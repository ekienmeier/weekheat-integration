// The pointer on an editable day chart (decisions.md, round 22): grabbing the line within reach
// (a mouse at once, a touch after a short hold), following it, letting go; a mouse's hover shows
// the line it would grab. While a touch holds a line, the page does not scroll.

import { lineAt, REACH } from '../domain/chart-lines.js';
import { DAY_MINUTES } from '../domain/time.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../domain/chart-lines.js').Spot} Spot */
/** @typedef {import('./chart.js').Chart} Chart */

/**
 * A pointer's spot in the chart.
 * @param {PointerEvent} event
 * @returns {Spot}
 */
function spotOf(event) {
  const box = /** @type {Element} */ (event.currentTarget).querySelector('.chart');
  const { left, top, width, height } = /** @type {Element} */ (box).getBoundingClientRect();
  return { x: event.clientX - left, y: event.clientY - top, width, height };
}

/**
 * Is a line of this chart pressed or held?
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {boolean}
 */
export function isGripped(model, chart) {
  const { line } = model.state.ui;
  return Boolean(line && line.grip !== 'hover' && line.plan === chart.plan.plan);
}

/**
 * Pressing the chart: the line within reach is grabbed; elsewhere nothing happens.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {(event: PointerEvent) => void}
 */
function downHandler(model, chart) {
  return (event) => {
    if (event.button > 0) return;
    const spot = spotOf(event);
    const touch = event.pointerType !== 'mouse';
    const line = lineAt(chart.periods, spot, touch ? REACH.touch : REACH.mouse);
    if (!line) return;
    if (!touch) event.preventDefault();
    /** @type {Element} */ (event.currentTarget).setPointerCapture(event.pointerId);
    model.actions.pressLine({ ...chart.plan, ...line }, { x: spot.x, y: spot.y, touch });
  };
}

/**
 * Moving over the chart: a grabbed line follows, a mouse shows the line it would grab.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {(event: PointerEvent) => void}
 */
function moveHandler(model, chart) {
  return (event) => {
    const spot = spotOf(event);
    if (isGripped(model, chart)) {
      const minute = (spot.x / spot.width) * DAY_MINUTES;
      model.actions.moveLine({ x: spot.x, y: spot.y, minute });
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const line = lineAt(chart.periods, spot, REACH.mouse);
    model.actions.hoverLine(line ? { ...chart.plan, ...line } : null);
  };
}

/**
 * Keeping the page still while a touch holds a line.
 * @param {ViewModel} model
 * @returns {(event: TouchEvent) => void}
 */
function stillWhileHeld(model) {
  return (event) => {
    if (model.state.ui.line?.grip === 'held') event.preventDefault();
  };
}

/**
 * @typedef {object} ChartHandlers
 * @property {(event: PointerEvent) => void} down
 * @property {(event: PointerEvent) => void} move
 * @property {() => void} up
 * @property {() => void} cancel
 * @property {() => void} leave
 * @property {{handleEvent: (event: TouchEvent) => void, passive: boolean}} touchMove keeps the
 *   page still while a line is held
 * @property {(event: Event) => void} menu keeps the long press from opening a menu
 */

/**
 * The pointer handlers of an editable chart.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {ChartHandlers}
 */
export function chartHandlers(model, chart) {
  const { actions, state } = model;
  const gripped = isGripped(model, chart);
  return {
    down: downHandler(model, chart),
    move: moveHandler(model, chart),
    up: () => actions.releaseLine({ revert: false }),
    cancel: () => actions.releaseLine({ revert: true }),
    leave: () => state.ui.line?.grip === 'hover' && actions.hoverLine(null),
    touchMove: { handleEvent: stillWhileHeld(model), passive: false },
    menu: (event) => gripped && event.preventDefault(),
  };
}
