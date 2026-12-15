// Editing a room's plans and week (administrators): the views' choices, the draft's changes, and
// saving the whole draft at once (`weekheat/plans/save`), refused when the room was saved
// meanwhile.

import {
  newPlanId,
  withDayPlan,
  withKeyword,
  withNewPlan,
  withoutPlan,
  withPlan,
} from '../../domain/plan-edit.js';
import { isInUse } from '../../domain/plans.js';
import { plansOf } from '../drafts.js';
import { findRoom } from '../selectors.js';
import { attempt } from './attempt.js';
import { weekOf } from './week.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../../api/messages.js').PlansJson} PlansJson */

/**
 * Change a room's draft, making it from the saved plans first.
 * @param {Context} ctx
 * @param {string} id the room
 * @param {(plans: PlansJson) => PlansJson} change
 */
export function edit(ctx, id, change) {
  const { state } = ctx.store;
  const room = findRoom(state, id);
  if (!room) return;
  const draft = state.drafts[id];
  const base = draft && !draft.savedAs ? draft : { revision: room.revision, plans: room.plans };
  const changed = { revision: base.revision, plans: change(base.plans), savedAs: null };
  ctx.store.update({ drafts: { ...state.drafts, [id]: changed } });
}

/**
 * Show a room's control, Plan or Week.
 * @param {Context} ctx
 * @param {string} id the room
 * @param {import('../store.js').Tab} tab
 */
export function chooseTab(ctx, id, tab) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ tab: { ...ui.tab, [id]: tab }, period: null, adding: null });
}

/**
 * Show one of a room's plans.
 * @param {Context} ctx
 * @param {string} id the room
 * @param {string} plan
 */
export function choosePlan(ctx, id, plan) {
  const { ui } = ctx.store.state;
  const changes = { period: null, renaming: null, adding: null, confirming: null };
  ctx.store.updateUi({ plan: { ...ui.plan, [id]: plan }, ...changes });
}

/**
 * Edit a period, or stop editing it.
 * @param {Context} ctx
 * @param {{room: string, plan: string, index: number}} period
 */
export function togglePeriod(ctx, period) {
  const open = ctx.store.state.ui.period;
  const same =
    open?.room === period.room && open.plan === period.plan && open.index === period.index;
  ctx.store.updateUi({ period: same ? null : period });
}

/**
 * Start renaming a plan, or stop.
 * @param {Context} ctx
 * @param {string | null} plan
 */
export function rename(ctx, plan) {
  ctx.store.updateUi({ renaming: plan });
}

/**
 * Choose the plan of a slot of the room's week: 'holiday', 'type:<id>', or a weekday's own plan
 * ('' goes back to the week's).
 * @param {Context} ctx
 * @param {string} id the room
 * @param {{day: string, plan: string}} choice
 */
export function setDayPlan(ctx, id, { day, plan }) {
  edit(ctx, id, (plans) => withDayPlan(plans, day, plan));
}

/**
 * Add a keyword to a plan, or remove one.
 * @param {Context} ctx
 * @param {{room: string, plan: string}} ref
 * @param {{add?: string, remove?: string}} change
 */
export function changeKeyword(ctx, { room, plan }, change) {
  edit(ctx, room, (plans) => withPlan(plans, plan, (each) => withKeyword(each, change)));
}

/**
 * Open the new-plan form (a copy of the plan shown), or close it.
 * @param {Context} ctx
 * @param {string} id the room
 * @param {string} template the plan it copies at first
 */
export function toggleAdding(ctx, id, template) {
  const { adding } = ctx.store.state.ui;
  const open = adding?.room === id ? null : { room: id, name: '', template };
  ctx.store.updateUi({ adding: open, period: null, renaming: null });
}

/**
 * Change the new-plan form.
 * @param {Context} ctx
 * @param {{name?: string, template?: string}} change
 */
export function setAdding(ctx, change) {
  const { adding } = ctx.store.state.ui;
  if (adding) ctx.store.updateUi({ adding: { ...adding, ...change } });
}

/**
 * The plans a new plan can copy: the room's own as shown, then every other room's as saved.
 * @param {import('../store.js').State} state
 * @param {string} id the room
 * @returns {import('../../api/messages.js').PlanJson[]}
 */
export function templatesOf(state, id) {
  const room = findRoom(state, id);
  const others = (state.snapshot?.rooms ?? []).filter((each) => each.id !== id);
  return [
    ...(room ? plansOf(state, room).plans : []),
    ...others.flatMap((each) => each.plans.plans),
  ];
}

/**
 * Add the plan of the new-plan form to the draft, a copy of its template, and show it.
 * @param {Context} ctx
 * @returns {string | null} the new plan's id; null without a name or template
 */
export function addPlan(ctx) {
  const { state } = ctx.store;
  const { adding } = state.ui;
  const template = templatesOf(state, adding?.room ?? '').find(
    (plan) => plan.id === adding?.template,
  );
  if (!adding || !adding.name.trim() || !template) return null;
  const id = newPlanId(Date.now(), crypto.getRandomValues(new Uint8Array(16)));
  const plan = { id, name: adding.name.trim(), periods: template.periods };
  edit(ctx, adding.room, (plans) => withNewPlan(plans, plan));
  choosePlan(ctx, adding.room, id);
  return id;
}

/**
 * Delete a plan from the draft: the first press asks, the second deletes. A plan the room's week
 * or holidays use cannot be deleted.
 * @param {Context} ctx
 * @param {string} id the room
 * @param {string} plan
 * @returns {boolean} whether it was deleted
 */
export function removePlan(ctx, id, plan) {
  const room = findRoom(ctx.store.state, id);
  const week = weekOf(ctx.store.state);
  if (!room || !week || isInUse(plansOf(ctx.store.state, room), week, plan)) return false;
  const asking = `delete:${plan}`;
  if (ctx.store.state.ui.confirming !== asking) {
    ctx.store.updateUi({ confirming: asking });
    return false;
  }
  edit(ctx, id, (plans) => withoutPlan(plans, plan));
  ctx.store.updateUi({ confirming: null, plan: { ...ctx.store.state.ui.plan, [id]: '' } });
  return true;
}

/**
 * Throw a room's draft away.
 * @param {Context} ctx
 * @param {string} id the room
 */
export function discard(ctx, id) {
  const drafts = { ...ctx.store.state.drafts };
  delete drafts[id];
  ctx.store.update({ drafts });
  ctx.store.updateUi({ period: null, renaming: null, confirming: null });
}

/**
 * Save a room's draft. It keeps showing until the snapshot has it; refused, it stays.
 * @param {Context} ctx
 * @param {string} id the room
 * @returns {Promise<boolean>}
 */
export async function save(ctx, id) {
  const draft = ctx.store.state.drafts[id];
  if (!draft || ctx.store.state.saving) return false;
  ctx.store.update({ saving: id });
  let revision = '';
  const saved = await attempt(ctx, async () => {
    revision = await ctx.gateway.savePlans(id, draft.revision, draft.plans);
  });
  const drafts = ctx.store.state.drafts;
  const kept = saved ? { ...drafts, [id]: { ...draft, savedAs: revision } } : drafts;
  ctx.store.update({ saving: null, drafts: kept });
  if (saved) ctx.store.updateUi({ period: null, renaming: null });
  return saved;
}
