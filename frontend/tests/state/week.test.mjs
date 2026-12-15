// Tests of frontend/src/state/actions/week.js: editing and saving the home's week against a fake
// gateway (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindActions } from '../../src/state/actions/index.js';
import { saveWeek, weekOf } from '../../src/state/actions/week.js';
import { Store } from '../../src/state/store.js';
import { contextWith, SHELL, SNAPSHOT } from './helpers.mjs';

/** @typedef {import('../../src/state/view-model.js').Actions} Actions */
/** @typedef {import('../../src/api/messages.js').WeekJson} WeekJson */

/**
 * Bound actions on the example snapshot, the week's editor open.
 * @returns {ReturnType<typeof contextWith> & {actions: Actions}}
 */
function setUp() {
  const { ctx, gateway } = contextWith();
  const actions = bindActions(ctx, SHELL);
  actions.toggleWeek();
  return { ctx, gateway, actions };
}

test('without a draft the saved week shows; none before a snapshot', () => {
  const { ctx } = contextWith();
  assert.equal(weekOf(ctx.store.state), SNAPSHOT.week);
  assert.equal(weekOf(new Store().state), null);
});

test('a new day type on Friday, renamed, is saved and closes the editor', async () => {
  const { ctx, gateway, actions } = setUp();
  actions.editWeek({ add: '' });
  const added = weekOf(ctx.store.state)?.day_types[2];
  assert.ok(added);
  actions.editWeek({ rename: { id: added.id, name: 'Home Office' } });
  actions.editWeek({ day: { day: 'fri', id: added.id } });
  assert.equal(await saveWeek(ctx), true);
  const [[call, revision, week]] = /** @type {[string, string, WeekJson][]} */ (gateway.calls);
  assert.deepEqual([call, revision, week.weekdays.fri], ['week', SNAPSHOT.week_revision, added.id]);
  assert.equal(ctx.store.state.ui.editingWeek, false);
});

test('a saved week shows until the snapshot has it', async () => {
  const { ctx, actions } = setUp();
  actions.editWeek({ day: { day: 'sat', id: 'wt' } });
  await saveWeek(ctx);
  assert.equal(weekOf(ctx.store.state)?.weekdays.sat, 'wt');
  assert.equal(await saveWeek(ctx), false);
  ctx.store.received(SNAPSHOT);
  assert.equal(weekOf(ctx.store.state)?.weekdays.sat, 'wt');
  ctx.store.received({ ...SNAPSHOT, week_revision: 'saved-week' });
  assert.equal(ctx.store.state.week, null);
});

test('deleting a day type, and closing the editor, throw the draft away', () => {
  const { ctx, actions } = setUp();
  actions.editWeek({ remove: 'we' });
  assert.equal(weekOf(ctx.store.state)?.day_types.length, 1);
  actions.editWeek({});
  actions.toggleWeek();
  assert.equal(weekOf(ctx.store.state), SNAPSHOT.week);
});

test('a refused week stays as edited and says why; no snapshot: nothing to edit', async () => {
  const { ctx, gateway, actions } = setUp();
  actions.editWeek({ remove: 'we' });
  gateway.failing = Object.assign(new Error('changed'), { code: 'week_changed' });
  assert.equal(await saveWeek(ctx), false);
  assert.equal(ctx.store.state.message?.code, 'week_changed');
  assert.equal(ctx.store.state.week?.week.day_types.length, 1);
  const empty = contextWith().ctx;
  empty.store.update({ snapshot: { ...SNAPSHOT, week: null } });
  bindActions(empty, SHELL).editWeek({ remove: 'we' });
  assert.equal(empty.store.state.week, null);
});
