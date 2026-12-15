// Editing a plan's periods in a room's draft: the start, the temperature, Off, adding and
// deleting one.

import {
  stepped,
  switchedOff,
  withNewPeriod,
  withoutPeriod,
  withPeriod,
  withPlan,
} from '../../domain/plan-edit.js';
import { clockText } from '../../domain/time.js';
import { limitsOf } from '../drafts.js';
import { edit } from './plans.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {{room: string, plan: string, index: number}} PeriodRef a period of a room's plan */

/**
 * Move a period's temperature by some steps.
 * @param {Context} ctx
 * @param {PeriodRef} at
 * @param {number} steps
 */
export function stepPeriod(ctx, at, steps) {
  const limits = limitsOf(ctx.store.state);
  edit(ctx, at.room, (plans) => withPeriod(plans, at, (period) => stepped(period, steps, limits)));
}

/**
 * Change a period's start.
 * @param {Context} ctx
 * @param {PeriodRef} at
 * @param {number} minute minutes since midnight
 */
export function setStart(ctx, at, minute) {
  const start = clockText(minute);
  edit(ctx, at.room, (plans) => withPeriod(plans, at, (period) => ({ ...period, start })));
}

/**
 * Make a period Off, or on again.
 * @param {Context} ctx
 * @param {PeriodRef} at
 * @param {boolean} off
 */
export function setOff(ctx, at, off) {
  edit(ctx, at.room, (plans) => withPeriod(plans, at, (period) => switchedOff(period, off)));
}

/**
 * Add a period an hour after a plan's last, and edit it.
 * @param {Context} ctx
 * @param {{room: string, plan: string}} plan
 */
export function addPeriod(ctx, plan) {
  edit(ctx, plan.room, (plans) => withPlan(plans, plan.plan, withNewPeriod));
  const shown = ctx.store.state.drafts[plan.room]?.plans.plans.find(
    (each) => each.id === plan.plan,
  );
  const index = (shown?.periods.length ?? 1) - 1;
  ctx.store.updateUi({ period: { ...plan, index } });
}

/**
 * Delete a period.
 * @param {Context} ctx
 * @param {PeriodRef} at
 */
export function deletePeriod(ctx, at) {
  edit(ctx, at.room, (plans) => withPlan(plans, at.plan, (plan) => withoutPeriod(plan, at.index)));
  ctx.store.updateUi({ period: null });
}

/**
 * Rename a plan.
 * @param {Context} ctx
 * @param {{room: string, plan: string}} plan
 * @param {string} name
 */
export function setName(ctx, plan, name) {
  edit(ctx, plan.room, (plans) => withPlan(plans, plan.plan, (each) => ({ ...each, name })));
}
