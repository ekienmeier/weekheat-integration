// The day chart of a plan: one bar per period, as wide as it lasts and as high as its
// temperature; Off hatched and low; a line at the time now on today's plan. From the card. Where
// it can be edited, its lines can be dragged (decisions.md, round 22).

import { html, nothing } from 'lit';
import { formatMinute, formatNumber, formatTemp, tempColor } from '../domain/format.js';
import { barHeight, CHART_RANGE, EDIT_RANGE, endOf } from '../domain/chart-lines.js';
import { DAY_MINUTES, toMinute } from '../domain/time.js';
import { chartLines, cursorOf } from './chart-lines.js';
import { chartHandlers } from './chart-pointer.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */

/**
 * @typedef {object} Chart What the chart shows.
 * @property {{room: string, plan: string}} plan the plan
 * @property {PeriodJson[]} periods its periods, as edited
 * @property {number | null} now the minute now, on today's plan
 * @property {number | null} selected the period being edited
 * @property {boolean} editable whether a bar opens its period's editor and the lines can be dragged
 */

/**
 * A period's bar, coloured by its temperature, with the temperature when it is wide enough; an
 * editable chart is taller and shows the plan limits (round 23).
 * @param {ViewModel} model
 * @param {Chart} chart
 * @param {{period: PeriodJson, width: number}} shown the period and its width in percent
 * @returns {unknown}
 */
function bar(model, chart, { period, width }) {
  const value = period.off ? model.text.off : formatNumber(period.temperature ?? 0, model.format);
  const color = period.off ? '' : `background:${tempColor(period.temperature ?? 0)}`;
  const range = chart.editable ? EDIT_RANGE : CHART_RANGE;
  const style = `height:${barHeight(period, range)}%;${color}`;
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
  const end = endOf(chart.periods, index);
  const width = ((end - start) / DAY_MINUTES) * 100;
  const on = chart.selected === index ? 'on' : '';
  const classes = `chart-segment ${period.off ? 'off' : ''} ${on}`;
  const style = `left:${(start / DAY_MINUTES) * 100}%;width:${width}%`;
  const inside = bar(model, chart, { period, width });
  if (!chart.editable) return html`<div class=${classes} style=${style}>${inside}</div>`;
  const edit = () => model.actions.togglePeriod({ ...chart.plan, index });
  return html`<button class=${classes} style=${style} aria-label=${periodName(model, period)}
    @click=${edit}>${inside}</button>`;
}

/**
 * The bars and the line at the time now.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {unknown}
 */
function bars(model, chart) {
  const now =
    chart.now == null
      ? nothing
      : html`<div class="chart-now" style="left:${(chart.now / DAY_MINUTES) * 100}%"></div>`;
  return html`<div class="chart" aria-hidden=${chart.editable ? 'false' : 'true'}>
    ${chart.periods.map((_, i) => segment(model, chart, i))}${now}</div>`;
}

/**
 * An editable chart: the bars, the lines and the pointer's handlers.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {unknown}
 */
function editableChart(model, chart) {
  const on = chartHandlers(model, chart);
  return html`<div class="chart-box editable ${cursorOf(model, chart)}"
    @pointerdown=${on.down} @pointermove=${on.move} @pointerup=${on.up}
    @pointercancel=${on.cancel} @pointerleave=${on.leave} @touchmove=${on.touchMove}
    @contextmenu=${on.menu}>${bars(model, chart)}${chartLines(model, chart)}</div>`;
}

/**
 * The day chart.
 * @param {ViewModel} model
 * @param {Chart} chart
 * @returns {unknown}
 */
export function chartView(model, chart) {
  const ticks = [0, 6, 12, 18, 24].map((hour) => html`<span>${hour}</span>`);
  const shown = chart.editable
    ? editableChart(model, chart)
    : html`<div class="chart-box">${bars(model, chart)}</div>`;
  return html`${shown}<div class="chart-ticks" aria-hidden="true">${ticks}</div>`;
}
