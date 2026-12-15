// The day chart of a plan: one bar per period, as wide as it lasts and as high as its
// temperature; Off hatched and low; a line at the time now on today's plan. From the card.

import { html, nothing } from 'lit';
import { formatMinute, formatNumber, formatTemp, tempColor } from '../domain/format.js';
import { DAY_MINUTES, toMinute } from '../domain/time.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */

/** The temperatures at the bottom and the top of the chart, in °C. */
const RANGE = { low: 10, high: 26 };

/**
 * @typedef {object} Chart What the chart shows.
 * @property {{room: string, plan: string}} plan the plan
 * @property {PeriodJson[]} periods its periods, as edited
 * @property {number | null} now the minute now, on today's plan
 * @property {number | null} selected the period being edited
 * @property {boolean} editable whether a bar opens its period's editor
 */

/**
 * A bar's height in percent: low for Off, else by temperature.
 * @param {PeriodJson} period
 * @returns {number}
 */
function barHeight(period) {
  if (period.off) return 16;
  const share = ((period.temperature ?? RANGE.low) - RANGE.low) / (RANGE.high - RANGE.low);
  return 28 + 72 * Math.max(0, Math.min(1, share));
}

/**
 * A period's bar, coloured by its temperature, with the temperature when it is wide enough.
 * @param {ViewModel} model
 * @param {PeriodJson} period
 * @param {number} width in percent of the day
 * @returns {unknown}
 */
function bar(model, period, width) {
  const value = period.off ? model.text.off : formatNumber(period.temperature ?? 0, model.format);
  const color = period.off ? '' : `background:${tempColor(period.temperature ?? 0)}`;
  const style = `height:${barHeight(period)}%;${color}`;
  return html`<div class="chart-bar" style=${style}>${width > 6 ? value : ''}</div>`;
}

/**
 * A period's name for screen readers: "06:00 21 °C".
 * @param {ViewModel} model
 * @param {PeriodJson} period
 * @returns {string}
 */
export function periodName(model, period) {
  const what = period.off ? model.text.off : formatTemp(period.temperature, model.format);
  return `${formatMinute(toMinute(period.start), model.format)} ${what}`;
}

/**
 * One period's bar in its place; a button that edits it where the plan can be edited.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {number} index
 * @returns {unknown}
 */
function segment(model, chart, index) {
  const period = chart.periods[index];
  const start = toMinute(period.start);
  const end = toMinute(chart.periods[index + 1]?.start ?? '24:00');
  const width = ((end - start) / DAY_MINUTES) * 100;
  const on = chart.selected === index ? 'on' : '';
  const classes = `chart-segment ${period.off ? 'off' : ''} ${on}`;
  const style = `left:${(start / DAY_MINUTES) * 100}%;width:${width}%`;
  const inside = bar(model, period, width);
  if (!chart.editable) return html`<div class=${classes} style=${style}>${inside}</div>`;
  const edit = () => model.actions.togglePeriod({ ...chart.plan, index });
  return html`<button class=${classes} style=${style} aria-label=${periodName(model, period)}
    @click=${edit}>${inside}</button>`;
}

/**
 * The day chart.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {unknown}
 */
export function chartView(model, chart) {
  const now =
    chart.now == null
      ? nothing
      : html`<div class="chart-now"
    style="left:${(chart.now / DAY_MINUTES) * 100}%"></div>`;
  const ticks = [0, 6, 12, 18, 24].map((hour) => html`<span>${hour}</span>`);
  return html`<div class="chart" aria-hidden=${chart.editable ? 'false' : 'true'}>
      ${chart.periods.map((_, i) => segment(model, chart, i))}${now}</div>
    <div class="chart-ticks" aria-hidden="true">${ticks}</div>`;
}
