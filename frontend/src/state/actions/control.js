// Setting a setpoint with the dial, its − and + buttons or the keyboard. A value shows at once and
// is written after a short wait, so that several steps make one write; a written value keeps
// showing for a while, until the snapshot has caught up.

import { findRoom, scaleOf, shownValue, snapped } from '../selectors.js';
import { attempt } from './attempt.js';

/** How long, in ms, to wait for more steps before writing: a drag ends at once, steps come fast. */
export const WRITE_DELAY = { drag: 300, step: 700 };

/** How long, in ms, a written value keeps showing while the snapshot does not have it yet. */
const HOLD_MS = 4000;

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../store.js').Setting} Setting */

/**
 * The entity a control writes: the thermostat's own, else the room's climate entity.
 * @param {Context} ctx
 * @param {Setting} setting
 * @returns {string | null}
 */
function entityOf(ctx, setting) {
  if (setting.th) return setting.th;
  return findRoom(ctx.store.state, setting.room)?.entities.climate ?? null;
}

/**
 * Write the value waiting in `pending` now; it keeps showing for HOLD_MS.
 * @param {Context} ctx
 * @returns {Promise<void>}
 */
export async function writePending(ctx) {
  ctx.timers.cancel('pending');
  const pending = ctx.store.state.pending;
  const entity = pending && entityOf(ctx, pending);
  if (!pending || !entity) return;
  const written = await attempt(ctx, () => ctx.gateway.setTemperature(entity, pending.value));
  const release = () => ctx.store.state.pending === pending && ctx.store.update({ pending: null });
  if (!written) release();
  else ctx.timers.later('hold', release, HOLD_MS);
}

/**
 * Show a setpoint at once and write it after a wait; a new value restarts the wait. A value
 * waiting for another control is written first.
 * @param {Context} ctx
 * @param {{room: string, th: string, value: number}} setting
 * @param {number} delay in ms
 */
export function setTarget(ctx, setting, delay) {
  const { state } = ctx.store;
  const other = state.pending;
  // Not awaited: the page goes on at once; writePending reports a failure itself (attempt).
  if (other && (other.room !== setting.room || other.th !== setting.th)) void writePending(ctx);
  ctx.store.update({ pending: { ...setting, value: snapped(state, setting.value) } });
  ctx.timers.later('pending', () => void writePending(ctx), delay);
}

/**
 * Move a control's setpoint by some steps (− and +, the arrow keys).
 * @param {Context} ctx
 * @param {{room: string, th: string}} control
 * @param {number} steps
 */
export function stepTarget(ctx, control, steps) {
  const { state } = ctx.store;
  const room = findRoom(state, control.room);
  if (!room) return;
  const scale = scaleOf(state);
  const base = shownValue(state, room, control.th) ?? room.now.plan_c ?? scale.low;
  setTarget(ctx, { ...control, value: base + steps * scale.step }, WRITE_DELAY.step);
}

/**
 * Show where the dial is being dragged to (written when it is let go).
 * @param {Context} ctx
 * @param {Setting} drag
 */
export function dragTo(ctx, drag) {
  const shown = ctx.store.state.drag;
  if (shown?.value === drag.value && shown.room === drag.room && shown.th === drag.th) return;
  ctx.store.update({ drag });
}

/**
 * Let go of the dial: write where it is (or, cancelled, nothing).
 * @param {Context} ctx
 * @param {boolean} cancelled the page scrolled instead
 */
export function endDrag(ctx, cancelled) {
  const drag = ctx.store.state.drag;
  ctx.store.update({ drag: null });
  if (drag && !cancelled) setTarget(ctx, drag, WRITE_DELAY.drag);
}

/**
 * Write what still waits, at once (the page is left).
 * @param {Context} ctx
 */
export function flush(ctx) {
  // Not awaited: the page is being left; writePending reports a failure itself (attempt).
  if (ctx.timers.running.has('pending')) void writePending(ctx);
}
