// The day chart's geometry and the lines that can be dragged (decisions.md, round 22): a period's
// left border (its start; not the first's) and the top edge of a bar that is not Off (its
// temperature). Starts move in quarter hours between the neighbours; temperatures one plan step
// per PX_PER_STEP of the pointer's way.

import { DAY_MINUTES, toMinute } from './time.js';

/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */

/** The temperatures at the bottom and the top of the chart, in °C. */
export const CHART_RANGE = { low: 10, high: 26 };

/** The step of a dragged start, in minutes. */
export const MINUTE_STEP = 15;

/** The pointer's way for one temperature step, in px. */
export const PX_PER_STEP = 10;

/** How far from a line a pointer still grabs it, in px. */
export const REACH = { mouse: 6, touch: 12 };

/** @typedef {'start' | 'temp'} LineKind a period's start or its temperature */

/**
 * @typedef {object} Line A line of the chart.
 * @property {LineKind} kind which
 * @property {number} index the period's
 */

/**
 * @typedef {object} Spot A point in the chart and the chart's size, in px.
 * @property {number} x from the left
 * @property {number} y from the top
 * @property {number} width
 * @property {number} height
 */

/**
 * A bar's height in percent of the chart: low for Off, else by temperature.
 * @param {PeriodJson} period
 * @returns {number}
 */
export function barHeight(period) {
  if (period.off) return 16;
  const share =
    ((period.temperature ?? CHART_RANGE.low) - CHART_RANGE.low) /
    (CHART_RANGE.high - CHART_RANGE.low);
  return 28 + 72 * Math.max(0, Math.min(1, share));
}

/**
 * Where a period ends, in minutes: the next one's start, or midnight.
 * @param {PeriodJson[]} periods
 * @param {number} index
 * @returns {number}
 */
export function endOf(periods, index) {
  const next = periods[index + 1];
  return next ? toMinute(next.start) : DAY_MINUTES;
}

/**
 * A period's lines with their distance from a spot.
 * @param {PeriodJson[]} periods
 * @param {number} index
 * @param {Spot} spot
 * @returns {{line: Line, distance: number}[]}
 */
function linesNear(periods, index, spot) {
  const perMinute = spot.width / DAY_MINUTES;
  const left = toMinute(periods[index].start) * perMinute;
  const right = endOf(periods, index) * perMinute;
  const found = [];
  if (index > 0) found.push({ line: { kind: 'start', index }, distance: Math.abs(spot.x - left) });
  if (!periods[index].off && spot.x >= left && spot.x <= right) {
    const top = spot.height * (1 - barHeight(periods[index]) / 100);
    found.push({ line: { kind: 'temp', index }, distance: Math.abs(spot.y - top) });
  }
  return /** @type {{line: Line, distance: number}[]} */ (found);
}

/**
 * The line a pointer grabs: the nearest within reach; none farther away.
 * @param {PeriodJson[]} periods
 * @param {Spot} spot
 * @param {number} reach in px
 * @returns {Line | null}
 */
export function lineAt(periods, spot, reach) {
  const near = periods
    .flatMap((_, index) => linesNear(periods, index, spot))
    .filter((each) => each.distance <= reach)
    .sort((a, b) => a.distance - b.distance);
  return near[0]?.line ?? null;
}

/**
 * A period's start moved towards a minute: in quarter hours, at least a quarter hour after the
 * previous start and before the next; the start it has when there is no room.
 * @param {PeriodJson[]} periods
 * @param {number} index not the first
 * @param {number} minute
 * @returns {number}
 */
export function movedStart(periods, index, minute) {
  const low = toMinute(periods[index - 1].start) + MINUTE_STEP;
  const high = endOf(periods, index) - MINUTE_STEP;
  if (low > high) return toMinute(periods[index].start);
  const snapped = Math.round(minute / MINUTE_STEP) * MINUTE_STEP;
  return Math.min(high, Math.max(low, snapped));
}

/**
 * The temperature steps of a pointer's way up (a way down is negative).
 * @param {number} up in px
 * @returns {number}
 */
export function stepsOf(up) {
  return Math.round(up / PX_PER_STEP);
}
