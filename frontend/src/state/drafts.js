// A room's plans and week as the editors show them: the draft while there is one, else as saved.
// A draft is made on the first edit, never while rendering.

import { plansProblems, samePlans } from '../domain/plans.js';
import { scaleOf } from './selectors.js';

/** @typedef {import('./store.js').State} State */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */
/** @typedef {import('../api/messages.js').PlansJson} PlansJson */

/**
 * A room's plans and week as shown: its draft, else as saved.
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {PlansJson}
 */
export function plansOf(state, room) {
  return state.drafts[room.id]?.plans ?? room.plans;
}

/**
 * Does a room's draft differ from what is saved (and is not saved yet)?
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {boolean}
 */
export function isDirty(state, room) {
  const draft = state.drafts[room.id];
  return Boolean(draft && !draft.savedAs && !samePlans(draft.plans, room.plans));
}

/**
 * What stops a room's draft from being saved; empty when it can be.
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {string[]}
 */
export function problemsOf(state, room) {
  const limits = state.snapshot?.limits;
  if (!limits) return [];
  return plansProblems(plansOf(state, room), limits);
}

/**
 * The heating's limits, with the defaults of selectors.js before a snapshot.
 * @param {State} state
 * @returns {import('../api/messages.js').Limits}
 */
export function limitsOf(state) {
  const { low, high, step, off } = scaleOf(state);
  return state.snapshot?.limits ?? { min_c: low, max_c: high, step_c: step, off_c: off };
}

/**
 * The plan a room's Plan view shows: the one chosen, else today's, else the first.
 * @param {State} state
 * @param {RoomMessage} room
 * @returns {import('../api/messages.js').PlanJson | undefined}
 */
export function shownPlan(state, room) {
  const { plans } = plansOf(state, room);
  const chosen = plans.find((plan) => plan.id === state.ui.plan[room.id]);
  return chosen ?? plans.find((plan) => plan.name === room.now.plan_today) ?? plans[0];
}
