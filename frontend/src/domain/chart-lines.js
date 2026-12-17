// The day chart's geometry and the lines that can be dragged (decisions.md, round 22): a period's
// left border (its start; not the first's) and the top edge of a bar that is not Off (its
// temperature). Both follow the pointer (round 23): starts in quarter hours between the
// neighbours, temperatures on an editable chart's taller scale of the plan limits.

import { DAY_MINUTES, toMinute } from './time.js';

/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */

/** @typedef {{low: number, high: number}} Range a chart's temperatures at 28 % and the top, °C */

/** The range of a chart that cannot be edited (the room card's, a user's). */
export const CHART_RANGE = { low: 10, high: 26 };

/** The range of an editable chart: the plan limits, so every temperature can be pointed at. */
export const EDIT_RANGE = { low: 5, high: 30 };

/** The step of a dragged start, in minutes. */
export const MINUTE_STEP = 15;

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
 * @property {Range} range the chart's temperatures
 */

/** A bar's height for Off, and for its range's low and high temperature, in percent. */
const HEIGHT = { off: 16, low: 28, high: 100 };

/**
 * A bar's height in percent of the chart: low for Off, else by temperature.
 * @param {PeriodJson} period
 * @param {Range} range
 * @returns {number}
 */
export function barHeight(period, range) {
  if (period.off) return HEIGHT.off;
  const share = ((period.temperature ?? range.low) - range.low) / (range.high - range.low);
  return HEIGHT.low + (HEIGHT.high - HEIGHT.low) * Math.max(0, Math.min(1, share));
}

/**
 * Where a period's top edge is, in px from the chart's top.
 * @param {PeriodJson} period
 * @param {Spot} spot the chart's size and range
 * @returns {number}
 */
export function topOf(period, spot) {
  return spot.height * (1 - barHeight(period, spot.range) / 100);
}

/**
 * The temperature at a spot's height, not rounded (the inverse of `barHeight`).
 * @param {Spot} spot
 * @returns {number}
 */
export function tempAt(spot) {
  const height = (1 - spot.y / spot.height) * 100;
  const share = (height - HEIGHT.low) / (HEIGHT.high - HEIGHT.low);
  return spot.range.low + share * (spot.range.high - spot.range.low);
}

/**
 * The minute at a spot's place across the chart, not rounded.
 * @param {Spot} spot
 * @returns {number}
 */
export function minuteAt(spot) {
  return (spot.x / spot.width) * DAY_MINUTES;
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
    const distance = Math.abs(spot.y - topOf(periods[index], spot));
    found.push({ line: { kind: 'temp', index }, distance });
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
