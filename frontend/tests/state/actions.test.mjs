// Tests of frontend/src/state/actions/ and context.js against a fake gateway and fake timers (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindActions } from '../../src/state/actions/index.js';
import { flush, WRITE_DELAY } from '../../src/state/actions/control.js';
import { messageOf } from '../../src/state/actions/attempt.js';
import { contextWith } from './helpers.mjs';

/** @typedef {import('../../src/state/view-model.js').Actions} Actions */

/**
 * Let the awaited calls finish.
 * @returns {Promise<void>}
 */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/**
 * Bound actions on the example snapshot, its room changed.
 * @param {Partial<import('../../src/api/messages.js').RoomMessage>} [room]
 * @returns {ReturnType<typeof contextWith> & {actions: Actions, reloaded: () => number}}
 */
function setUp(room = {}) {
  const { ctx, gateway } = contextWith({ room });
  let reloaded = 0;
  const actions = bindActions(ctx, { reload: () => (reloaded += 1), navigate: () => {} });
  return { ctx, gateway, actions, reloaded: () => reloaded };
}

test('steps show at once and make one write after the wait', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx, gateway, actions } = setUp();
  actions.step({ room: 'bad', th: '' }, 1);
  actions.step({ room: 'bad', th: '' }, 1);
  assert.equal(ctx.store.state.pending?.value, 6);
  assert.deepEqual(gateway.calls, []);
  context.mock.timers.tick(WRITE_DELAY.step);
  await settle();
  assert.deepEqual(gateway.calls, [['temperature', 'climate.bad', 6]]);
  context.mock.timers.tick(4000);
  assert.equal(ctx.store.state.pending, null);
});

test('a thermostat is written itself, and another control writes the waiting one first', () => {
  const { gateway, actions } = setUp();
  actions.setTo({ room: 'bad', th: 'climate.bad_a', value: 20.2 });
  actions.setTo({ room: 'bad', th: '', value: 18 });
  assert.deepEqual(gateway.calls, [['temperature', 'climate.bad_a', 20]]);
});

test('a drag shows, and its end writes; a cancelled drag writes nothing', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx, gateway, actions } = setUp();
  const drag = { room: 'bad', th: '', value: 22 };
  actions.drag(drag);
  actions.drag({ ...drag });
  assert.deepEqual(ctx.store.state.drag, drag);
  actions.endDrag(true);
  assert.equal(ctx.store.state.pending, null);
  actions.drag(drag);
  actions.endDrag(false);
  context.mock.timers.tick(WRITE_DELAY.drag);
  assert.deepEqual(gateway.calls, [['temperature', 'climate.bad', 22]]);
});

test('a failed write shows its message, drops the value, and can be dismissed', async () => {
  const { ctx, gateway, actions } = setUp();
  gateway.failing = new Error('Thermostat refused');
  actions.setTo({ room: 'bad', th: '', value: 20 });
  flush(ctx);
  await settle();
  assert.deepEqual(ctx.store.state.message, { code: null, words: 'Thermostat refused' });
  assert.equal(ctx.store.state.pending, null);
  actions.dismiss();
  assert.equal(ctx.store.state.message, null);
});

test('nothing is written for an unknown room or without a climate entity', () => {
  const { ctx, gateway, actions } = setUp({
    entities: { climate: null, schedule: null, back_to_plan: null },
  });
  actions.step({ room: 'none', th: '' }, 1);
  actions.setTo({ room: 'bad', th: '', value: 20 });
  flush(ctx);
  flush(ctx);
  assert.deepEqual(gateway.calls, []);
});

test('a room opens and closes, and a thermostat is chosen', () => {
  const { ctx, actions } = setUp();
  actions.toggleRoom('bad');
  assert.equal(ctx.store.state.ui.open, 'bad');
  actions.select('bad', 'climate.bad_a');
  assert.deepEqual(ctx.store.state.ui.selected, { bad: 'climate.bad_a' });
  actions.toggleRoom('bad');
  assert.equal(ctx.store.state.ui.open, null);
});

test('the switches call the room entities', async () => {
  const { gateway, actions } = setUp();
  actions.toggleHeating('bad');
  actions.toggleScheduled('bad');
  actions.backToPlan('bad');
  actions.toggleHeating('none');
  await settle();
  assert.deepEqual(gateway.calls, [
    ['heating', 'climate.bad', false],
    ['scheduled', 'switch.bad_schedule', false],
    ['back', 'button.bad_back_to_plan'],
  ]);
});

test('taking a room over from weekheat-card asks first', async () => {
  const { ctx, gateway, actions } = setUp({ imported: true, scheduled: false });
  actions.toggleScheduled('bad');
  assert.equal(ctx.store.state.ui.confirming, 'schedule:bad');
  assert.deepEqual(gateway.calls, []);
  actions.toggleScheduled('bad');
  await settle();
  assert.equal(ctx.store.state.ui.confirming, null);
  assert.deepEqual(gateway.calls, [['scheduled', 'switch.bad_schedule', true]]);
});

test('reload is passed through, and an error without a message is shown as text', () => {
  const { actions, reloaded } = setUp();
  actions.reload();
  assert.equal(reloaded(), 1);
  assert.deepEqual(messageOf('boom'), { code: null, words: 'boom' });
  assert.deepEqual(messageOf(null), { code: null, words: 'null' });
  const refused = { code: 'plans_changed', message: 'The plans were saved meanwhile' };
  assert.deepEqual(messageOf(refused), { code: 'plans_changed', words: refused.message });
  assert.equal(messageOf({ code: 'home_assistant_error', message: 'x' }).code, null);
});
