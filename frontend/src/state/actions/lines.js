// Dragging the lines of a plan's day chart (decisions.md, round 22): hovering or focusing one,
// pressing it (by touch it waits for a short hold, and a move before that lets it go), moving it
// into the room's draft, letting go, and the arrow keys.

import { minuteAt, movedStart, MINUTE_STEP, tempAt, topOf } from '../../domain/chart-lines.js';
import { DAY_MINUTES } from '../../domain/time.js';
import { stepped, withPeriod } from '../../domain/plan-edit.js';
import { toMinute } from '../../domain/time.js';
import { limitsOf, plansOf } from '../drafts.js';
import { findRoom } from '../selectors.js';
import { setStart, stepPeriod } from './periods.js';
import { edit } from './plans.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../store.js').Grip} Grip */
/** @typedef {import('../../api/messages.js').PeriodJson} PeriodJson */

/**
 * @typedef {object} LineRef A line of a room's plan.
 * @property {string} room the room's id
 * @property {string} plan the plan's id
 * @property {import('../../domain/chart-lines.js').LineKind} kind its start or temperature
 * @property {number} index the period's
 */

/** @typedef {import('../../domain/chart-lines.js').Spot} Spot */

/**
 * @typedef {object} Press Where a line was pressed.
 * @property {Spot} spot the pointer in the chart
 * @property {boolean} touch whether by touch, which waits for the hold
 */

/** How long a touch must hold a line before it moves, in ms. */
export const HOLD_MS = 300;

/** How far a touch may move before the hold without letting the line go, in px. */
const SLOP_PX = 8;

/** The timer of the hold. */
const HOLD = 'line-hold';

/**
 * The periods of a line's plan, as edited.
 * @param {Context} ctx
 * @param {LineRef} line
 * @returns {PeriodJson[]}
 */
function periodsOf(ctx, line) {
  const room = findRoom(ctx.store.state, line.room);
  if (!room) return [];
  const plan = plansOf(ctx.store.state, room).plans.find((each) => each.id === line.plan);
  return plan?.periods ?? [];
}

/**
 * Show a line as under the pointer or the focus, or none; a pressed or held line stays.
 * @param {Context} ctx
 * @param {LineRef | null} line
 */
export function hoverLine(ctx, line) {
  const shown = ctx.store.state.ui.line;
  if (shown && shown.grip !== 'hover') return;
  if (!line && !shown) return;
  if (line && shown && sameLine(line, shown)) return;
  const grip = line
    ? { ...line, grip: /** @type {const} */ ('hover'), from: 0, x: 0, y: 0, offset: 0 }
    : null;
  ctx.store.updateUi({ line: grip });
}

/**
 * Are two lines the same?
 * @param {LineRef} a
 * @param {LineRef} b
 * @returns {boolean}
 */
function sameLine(a, b) {
  return a.room === b.room && a.plan === b.plan && a.kind === b.kind && a.index === b.index;
}

/**
 * Press a line: a mouse holds it at once, a touch after HOLD_MS.
 * @param {Context} ctx
 * @param {LineRef} line
 * @param {Press} press
 */
export function pressLine(ctx, line, { spot, touch }) {
  const period = periodsOf(ctx, line)[line.index];
  if (!period) return;
  const start = line.kind === 'start';
  const from = start ? toMinute(period.start) : (period.temperature ?? 0);
  const at = start ? (from / DAY_MINUTES) * spot.width : topOf(period, spot);
  const offset = (start ? spot.x : spot.y) - at;
  const grip = { ...line, grip: /** @type {const} */ ('pressed'), from, x: spot.x, y: spot.y };
  ctx.store.updateUi({ line: { ...grip, offset } });
  if (touch) ctx.timers.later(HOLD, () => holdLine(ctx), HOLD_MS);
  else holdLine(ctx);
}

/**
 * The pressed line is held: it follows the pointer from now on.
 * @param {Context} ctx
 */
export function holdLine(ctx) {
  const { line } = ctx.store.state.ui;
  if (line?.grip === 'pressed') ctx.store.updateUi({ line: { ...line, grip: 'held' } });
}

/**
 * The pointer moved. A held line follows it, as far from it as it was pressed (the line does not
 * jump to the pointer); a pressed one that moved too far before the hold is let go (the page
 * scrolls).
 * @param {Context} ctx
 * @param {Spot} spot
 */
export function moveLine(ctx, spot) {
  const { line } = ctx.store.state.ui;
  if (line?.grip === 'pressed' && Math.hypot(spot.x - line.x, spot.y - line.y) > SLOP_PX)
    releaseLine(ctx, { revert: false });
  if (line?.grip !== 'held') return;
  if (line.kind === 'temp') {
    const to = tempAt({ ...spot, y: spot.y - line.offset });
    setTemperature(ctx, line, { from: to, steps: 0 });
    return;
  }
  const minute = minuteAt({ ...spot, x: spot.x - line.offset });
  setStart(ctx, line, movedStart(periodsOf(ctx, line), line.index, minute));
}

/**
 * Set a period's temperature some steps from another, rounded to the plan step and kept within
 * the limits.
 * @param {Context} ctx
 * @param {LineRef} line
 * @param {{from: number, steps: number}} change the temperature in °C, and the steps from it
 */
function setTemperature(ctx, line, { from, steps }) {
  const limits = limitsOf(ctx.store.state);
  const change = (/** @type {PeriodJson} */ period) =>
    stepped({ ...period, temperature: from }, steps, limits);
  edit(ctx, line.room, (plans) => withPeriod(plans, line, change));
}

/**
 * Let go of the line; `revert` puts a held line back where it was pressed (the browser took the
 * pointer over).
 * @param {Context} ctx
 * @param {{revert: boolean}} options
 */
export function releaseLine(ctx, { revert }) {
  ctx.timers.cancel(HOLD);
  const { line } = ctx.store.state.ui;
  if (!line || line.grip === 'hover') return;
  if (revert && line.grip === 'held' && line.kind === 'start') setStart(ctx, line, line.from);
  if (revert && line.grip === 'held' && line.kind === 'temp')
    setTemperature(ctx, line, { from: line.from, steps: 0 });
  ctx.store.updateUi({ line: null });
}

/**
 * Move a line with the keyboard: a start by quarter hours, a temperature by plan steps.
 * @param {Context} ctx
 * @param {LineRef} line
 * @param {number} steps
 */
export function keyLine(ctx, line, steps) {
  if (line.kind === 'temp') {
    stepPeriod(ctx, line, steps);
    return;
  }
  const periods = periodsOf(ctx, line);
  if (line.index < 1 || !periods[line.index]) return;
  const start = toMinute(periods[line.index].start);
  setStart(ctx, line, movedStart(periods, line.index, start + steps * MINUTE_STEP));
}
