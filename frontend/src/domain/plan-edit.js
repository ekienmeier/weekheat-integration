// Changing a room's plans and week while they are a draft: each function returns a new draft and
// never changes the one it is given (guideline F2).

import { clockText, DAY_MINUTES, toMinute } from './time.js';

/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */
/** @typedef {import('../api/messages.js').PlanJson} PlanJson */
/** @typedef {import('../api/messages.js').PlansJson} PlansJson */
/** @typedef {import('../api/messages.js').Limits} Limits */

/** The temperature of a new period, and of an Off period switched on again, in °C. */
export const NEW_PERIOD_C = 20;

/**
 * The room with one plan changed.
 * @param {PlansJson} room
 * @param {string} id the plan
 * @param {(plan: PlanJson) => PlanJson} change
 * @returns {PlansJson}
 */
export function withPlan(room, id, change) {
  return { ...room, plans: room.plans.map((plan) => (plan.id === id ? change(plan) : plan)) };
}

/**
 * The room with one period of a plan changed.
 * @param {PlansJson} room
 * @param {{plan: string, index: number}} at
 * @param {(period: PeriodJson) => PeriodJson} change
 * @returns {PlansJson}
 */
export function withPeriod(room, { plan, index }, change) {
  return withPlan(room, plan, (each) => ({
    ...each,
    periods: each.periods.map((period, i) => (i === index ? change(period) : period)),
  }));
}

/**
 * A period's temperature moved by some steps, kept within the limits.
 * @param {PeriodJson} period
 * @param {number} steps
 * @param {Limits} limits
 * @returns {PeriodJson}
 */
export function stepped(period, steps, limits) {
  const value = (period.temperature ?? NEW_PERIOD_C) + steps * limits.step_c;
  const snapped = Math.round(value / limits.step_c) * limits.step_c;
  return { ...period, temperature: Math.min(limits.max_c, Math.max(limits.min_c, snapped)) };
}

/**
 * A period made Off, or on again (with a temperature if it had none).
 * @param {PeriodJson} period
 * @param {boolean} off
 * @returns {PeriodJson}
 */
export function switchedOff(period, off) {
  if (off) return { start: period.start, off: true };
  return { start: period.start, temperature: period.temperature ?? NEW_PERIOD_C };
}

/**
 * A plan with a period added an hour after the last (with its temperature); the same plan when
 * the day is full.
 * @param {PlanJson} plan
 * @returns {PlanJson}
 */
export function withNewPeriod(plan) {
  const last = plan.periods[plan.periods.length - 1];
  const after = last ? toMinute(last.start) : -60;
  const start = Math.min(DAY_MINUTES - 1, after + 60);
  if (start <= after) return plan;
  const temperature = last && !last.off ? (last.temperature ?? NEW_PERIOD_C) : NEW_PERIOD_C;
  return { ...plan, periods: [...plan.periods, { start: clockText(start), temperature }] };
}

/**
 * A plan without one of its periods.
 * @param {PlanJson} plan
 * @param {number} index
 * @returns {PlanJson}
 */
export function withoutPeriod(plan, index) {
  return { ...plan, periods: plan.periods.filter((_, i) => i !== index) };
}

/**
 * The room with a new plan, a copy of another's periods.
 * @param {PlansJson} room
 * @param {{id: string, name: string, periods: PeriodJson[]}} plan
 * @returns {PlansJson}
 */
export function withNewPlan(room, plan) {
  const periods = plan.periods.map((period) => ({ ...period }));
  return { ...room, plans: [...room.plans, { ...plan, periods }] };
}

/**
 * The room without a plan (the week still names it: the check says so).
 * @param {PlansJson} room
 * @param {string} id
 * @returns {PlansJson}
 */
export function withoutPlan(room, id) {
  return { ...room, plans: room.plans.filter((plan) => plan.id !== id) };
}

/**
 * The room with a weekday's plan chosen ('free' for free days).
 * @param {PlansJson} room
 * @param {string} day "mon" … "sun", or "free"
 * @param {string} id the plan
 * @returns {PlansJson}
 */
export function withDayPlan(room, day, id) {
  if (day === 'free') return { ...room, free_day: id };
  return { ...room, week: { ...room.week, [day]: id } };
}

/** Crockford's base 32, the alphabet of ULIDs. */
const BASE32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * A new plan id: a ULID, as the integration makes them (decisions.md, *Plan ids are random*).
 * @param {number} now milliseconds since 1970
 * @param {Uint8Array} random 16 random bytes
 * @returns {string}
 */
export function newPlanId(now, random) {
  const time = Array.from({ length: 10 }, (_, i) => BASE32[Math.floor(now / 32 ** (9 - i)) % 32]);
  const rest = Array.from(random.slice(0, 16), (byte) => BASE32[byte % 32]);
  return [...time, ...rest].join('');
}
