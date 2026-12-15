// Tests of frontend/src/state/drafts.js and the editors' actions (state/actions/plans.js and
// periods.js) against a fake gateway (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindActions } from '../../src/state/actions/index.js';
import { addPlan, removePlan, save, templatesOf } from '../../src/state/actions/plans.js';
import { isDirty, limitsOf, plansOf, problemsOf, shownPlan } from '../../src/state/drafts.js';
import { Store } from '../../src/state/store.js';
import { contextWith, roomIn, SNAPSHOT } from './helpers.mjs';
import { SHELL } from './helpers.mjs';

/** @typedef {import('../../src/state/view-model.js').Actions} Actions */

/** The example room's first plan, Werktag, and its weekend and holiday plan. */
const [WORKING, FREE] = SNAPSHOT.rooms[0].plans.plans;

/**
 * Bound actions on the example snapshot.
 * @returns {ReturnType<typeof contextWith> & {actions: Actions}}
 */
function setUp() {
  const { ctx, gateway } = contextWith();
  return { ctx, gateway, actions: bindActions(ctx, SHELL) };
}

/** The first period after 00:00 of the example's Werktag. */
const SECOND = { room: 'bad', plan: WORKING.id, index: 1 };

/**
 * A plan of the example room as shown now.
 * @param {import('../../src/state/context.js').Context} ctx
 * @param {string} id
 * @returns {import('../../src/api/messages.js').PlanJson | undefined}
 */
function planIn(ctx, id) {
  return plansOf(ctx.store.state, roomIn(ctx)).plans.find((plan) => plan.id === id);
}

test('without a draft the saved plans show; the Plan view shows today’s plan first', () => {
  const { ctx, actions } = setUp();
  const room = roomIn(ctx);
  assert.equal(plansOf(ctx.store.state, room), room.plans);
  assert.equal(isDirty(ctx.store.state, room), false);
  assert.equal(shownPlan(ctx.store.state, room)?.name, room.now.plan_today);
  actions.choosePlan('bad', FREE.id);
  assert.equal(shownPlan(ctx.store.state, room)?.id, FREE.id);
  assert.deepEqual(limitsOf(ctx.store.state), SNAPSHOT.limits);
  assert.equal(limitsOf(new Store().state).max_c, 30);
});

test('editing a period makes a draft; editing it back is not dirty', () => {
  const { ctx, actions } = setUp();
  actions.togglePeriod(SECOND);
  assert.deepEqual(ctx.store.state.ui.period, SECOND);
  actions.stepPeriod(SECOND, 1);
  assert.equal(planIn(ctx, WORKING.id)?.periods[1].temperature, 21.5);
  assert.equal(isDirty(ctx.store.state, roomIn(ctx)), true);
  actions.stepPeriod(SECOND, -1);
  assert.equal(isDirty(ctx.store.state, roomIn(ctx)), false);
  actions.togglePeriod(SECOND);
  assert.equal(ctx.store.state.ui.period, null);
});

test('a period starts later, goes Off, and is deleted; a new one is edited at once', () => {
  const { ctx, actions } = setUp();
  actions.setStart(SECOND, 390);
  actions.setOff(SECOND, true);
  assert.deepEqual(planIn(ctx, WORKING.id)?.periods[1], { start: '06:30', off: true });
  actions.deletePeriod(SECOND);
  assert.equal(planIn(ctx, WORKING.id)?.periods.length, WORKING.periods.length - 1);
  actions.addPeriod({ room: 'bad', plan: WORKING.id });
  const index = WORKING.periods.length - 1;
  assert.deepEqual(ctx.store.state.ui.period, { room: 'bad', plan: WORKING.id, index });
});

test('a renamed plan to an existing name cannot be saved, and the problem says why', () => {
  const { ctx, actions } = setUp();
  actions.rename(WORKING.id);
  assert.equal(ctx.store.state.ui.renaming, WORKING.id);
  actions.setName({ room: 'bad', plan: WORKING.id }, FREE.name.toUpperCase());
  assert.deepEqual(problemsOf(ctx.store.state, roomIn(ctx)), ['same_name']);
  assert.deepEqual(problemsOf(new Store().state, roomIn(ctx)), []);
});

test('the day types, holidays and own weekdays choose plans; keywords change', () => {
  const { ctx, actions } = setUp();
  actions.setDayPlan('bad', { day: 'tue', plan: FREE.id });
  actions.setDayPlan('bad', { day: 'holiday', plan: WORKING.id });
  actions.setDayPlan('bad', { day: 'type:we', plan: WORKING.id });
  actions.changeKeyword({ room: 'bad', plan: WORKING.id }, { add: 'krank' });
  const plans = plansOf(ctx.store.state, roomIn(ctx));
  const chosen = [plans.own_weekdays.tue, plans.holiday, plans.day_types.we];
  assert.deepEqual(chosen, [FREE.id, WORKING.id, WORKING.id]);
  assert.deepEqual(planIn(ctx, WORKING.id)?.keywords, ['krank']);
  actions.discard('bad');
  assert.equal(isDirty(ctx.store.state, roomIn(ctx)), false);
});

test('a new plan copies its template, gets an id and is shown', () => {
  const { ctx, actions } = setUp();
  actions.chooseTab('bad', 'plan');
  actions.toggleAdding('bad', FREE.id);
  assert.equal(addPlan(ctx), null);
  actions.setAdding({ name: ' Home office ' });
  const id = /** @type {string} */ (addPlan(ctx));
  assert.deepEqual(planIn(ctx, id)?.periods, FREE.periods);
  assert.equal(planIn(ctx, id)?.name, 'Home office');
  assert.equal(shownPlan(ctx.store.state, roomIn(ctx))?.id, id);
  actions.toggleAdding('bad', '');
  actions.toggleAdding('bad', '');
  assert.equal(ctx.store.state.ui.adding, null);
});

test('a new plan can copy the room’s plans as edited, and every other room’s', () => {
  const { ctx } = setUp();
  ctx.store.updateUi({ adding: { room: 'bad', name: 'Extra', template: FREE.id } });
  addPlan(ctx);
  assert.equal(templatesOf(ctx.store.state, 'bad').length, 3);
  assert.equal(templatesOf(ctx.store.state, 'none').length, 2);
});

test('a plan in use is not deleted; another asks first, then goes', () => {
  const { ctx } = setUp();
  ctx.store.updateUi({ adding: { room: 'bad', name: 'Extra', template: FREE.id } });
  const id = /** @type {string} */ (addPlan(ctx));
  assert.equal(removePlan(ctx, 'bad', FREE.id), false);
  assert.equal(removePlan(ctx, 'bad', id), false);
  assert.equal(ctx.store.state.ui.confirming, `delete:${id}`);
  assert.equal(removePlan(ctx, 'bad', id), true);
  assert.equal(planIn(ctx, id), undefined);
  assert.equal(removePlan(ctx, 'none', id), false);
});

test('saving sends the draft with its revision; it shows until the snapshot has it', async () => {
  const { ctx, gateway, actions } = setUp();
  assert.equal(await save(ctx, 'bad'), false);
  actions.stepPeriod(SECOND, 1);
  const draft = ctx.store.state.drafts.bad;
  assert.equal(await save(ctx, 'bad'), true);
  assert.deepEqual(gateway.calls, [['plans', 'bad', SNAPSHOT.rooms[0].revision, draft.plans]]);
  assert.equal(ctx.store.state.drafts.bad.savedAs, 'saved-revision');
  assert.equal(isDirty(ctx.store.state, roomIn(ctx)), false);
  ctx.store.received(SNAPSHOT);
  assert.ok(ctx.store.state.drafts.bad);
  const caughtUp = { ...SNAPSHOT, rooms: [{ ...SNAPSHOT.rooms[0], revision: 'saved-revision' }] };
  ctx.store.received(caughtUp);
  assert.equal(ctx.store.state.drafts.bad, undefined);
});

test('a refused save keeps the draft and says why', async () => {
  const { ctx, gateway, actions } = setUp();
  actions.stepPeriod(SECOND, 1);
  gateway.failing = Object.assign(new Error('meanwhile'), { code: 'plans_changed' });
  actions.save('bad');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ctx.store.state.message?.code, 'plans_changed');
  assert.equal(ctx.store.state.drafts.bad.savedAs, null);
  assert.equal(ctx.store.state.saving, null);
});

test('editing an unknown room changes nothing', () => {
  const { ctx, actions } = setUp();
  actions.setDayPlan('none', { day: 'mon', plan: FREE.id });
  actions.setAdding({ name: 'x' });
  assert.deepEqual(ctx.store.state.drafts, {});
  assert.equal(ctx.store.state.ui.adding, null);
});
