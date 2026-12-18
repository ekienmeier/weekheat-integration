// The lines of an editable day chart (decisions.md, round 22): each period's start (not the
// first's) and each top edge (not Off's) as a slider for the keyboard, drawn when it is under the
// pointer, focused or held, with a bubble showing its value.

import { html, nothing } from 'lit';
import { barHeight, EDIT_RANGE, endOf } from '../domain/chart-lines.js';
import { formatMinute, formatTemp } from '../domain/format.js';
import { DAY_MINUTES, toMinute } from '../domain/time.js';
import { fill } from '../i18n/text.js';
import { limitsOf } from '../state/drafts.js';
import { KEY_STEPS } from './pointer.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../state/store.js').Grip} Grip */
/** @typedef {import('../domain/chart-lines.js').Line} Line */
/** @typedef {import('./chart.js').Chart} Chart */

/** How far from the chart's ends a bubble's middle stays, in percent. */
const BUBBLE_EDGE = 6;

/**
 * The line of this chart under the pointer or the focus, or held; none.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {Grip | null}
 */
export function shownLine(model, chart) {
  const { line } = model.state.ui;
  return line && line.room === chart.plan.room && line.plan === chart.plan.plan ? line : null;
}

/**
 * Where a period lies, in percent of the day.
 * @param {Chart} chart
 * @param {number} index
 * @returns {{left: number, right: number}}
 */
function placeOf(chart, index) {
  const left = (toMinute(chart.periods[index].start) / DAY_MINUTES) * 100;
  return { left, right: (endOf(chart.periods, index) / DAY_MINUTES) * 100 };
}

/**
 * A line's value as text: its start's time or its temperature.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {Line} line
 * @returns {string}
 */
function valueText(model, chart, line) {
  const period = chart.periods[line.index];
  if (line.kind === 'start') return formatMinute(toMinute(period.start), model.format);
  return formatTemp(period.temperature, model.format);
}

/**
 * A line's value as a number with its ends: minutes, or °C within the limits.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {Line} line
 * @returns {{now: number, min: number, max: number}}
 */
function valueRange(model, chart, line) {
  const period = chart.periods[line.index];
  if (line.kind === 'start') return { now: toMinute(period.start), min: 0, max: DAY_MINUTES };
  const limits = limitsOf(model.state);
  return { now: period.temperature ?? limits.min_c, min: limits.min_c, max: limits.max_c };
}

/**
 * A line's look: drawn when under the pointer or focused ('hot'), thick while held.
 * @param {Grip | null} shown
 * @param {Line} line
 * @returns {string}
 */
function lookOf(shown, line) {
  if (!shown || shown.kind !== line.kind || shown.index !== line.index) return '';
  return shown.grip === 'held' ? 'held' : 'hot';
}

/**
 * Where a line is drawn.
 * @param {Chart} chart
 * @param {Line} line
 * @returns {string}
 */
function lineStyle(chart, line) {
  const { left, right } = placeOf(chart, line.index);
  if (line.kind === 'start') return `left:${left}%`;
  const bottom = barHeight(chart.periods[line.index], EDIT_RANGE);
  return `left:${left}%;width:${right - left}%;bottom:${bottom}%`;
}

/**
 * The arrow keys and Page Up and Down on a line.
 * @param {ViewModel} model
 * @param {import('../state/view-model.js').LineRef} ref
 * @returns {(event: KeyboardEvent) => void}
 */
function keyHandler(model, ref) {
  return (event) => {
    if (!(event.key in KEY_STEPS)) return;
    event.preventDefault();
    model.actions.keyLine(ref, KEY_STEPS[event.key]);
  };
}

/**
 * A line as a slider: the arrow keys move it, the focus shows it.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {Line} line
 * @returns {unknown}
 */
function lineSlider(model, chart, line) {
  const { actions, text } = model;
  const ref = { ...chart.plan, ...line };
  const key = keyHandler(model, ref);
  const words = line.kind === 'start' ? text.line_start : text.line_temp;
  const look = lookOf(shownLine(model, chart), line);
  const { now, min, max } = valueRange(model, chart, line);
  return html`<div class="chart-line ${line.kind} ${look}" style=${lineStyle(chart, line)}
    role="slider" tabindex="0" aria-label=${fill(words, { number: String(line.index + 1) })}
    aria-valuenow=${now} aria-valuemin=${min} aria-valuemax=${max}
    aria-valuetext=${valueText(model, chart, line)} @keydown=${key}
    @focus=${() => actions.hoverLine(ref)} @blur=${() => actions.hoverLine(null)}></div>`;
}

/**
 * The bubble above the line shown, with its value.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {Line} line
 * @returns {unknown}
 */
function bubble(model, chart, line) {
  const { left, right } = placeOf(chart, line.index);
  const middle = line.kind === 'start' ? left : (left + right) / 2;
  const across = Math.min(100 - BUBBLE_EDGE, Math.max(BUBBLE_EDGE, middle));
  const bottom = line.kind === 'start' ? 100 : barHeight(chart.periods[line.index], EDIT_RANGE);
  return html`<div class="chart-bubble" style="left:${across}%;bottom:${bottom}%">
    ${valueText(model, chart, line)}</div>`;
}

/**
 * The lines of an editable chart, and the bubble of the one shown.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {unknown}
 */
export function chartLines(model, chart) {
  /** @type {Line[]} */
  const lines = chart.periods.flatMap((period, index) => {
    const start = index > 0 ? [{ kind: /** @type {const} */ ('start'), index }] : [];
    return period.off ? start : [...start, { kind: /** @type {const} */ ('temp'), index }];
  });
  const shown = shownLine(model, chart);
  const valid = shown && chart.periods[shown.index] ? shown : null;
  return html`<div class="chart-lines">
    ${lines.map((line) => lineSlider(model, chart, line))}
    ${valid ? bubble(model, chart, valid) : nothing}</div>`;
}

/**
 * The pointer's look over the chart: ↔ over a start, ↕ over a top edge.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {string}
 */
export function cursorOf(model, chart) {
  return shownLine(model, chart)?.kind ?? '';
}
