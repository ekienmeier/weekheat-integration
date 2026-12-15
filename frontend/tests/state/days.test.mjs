// Tests of frontend/src/state/actions/days.js: a day's exception form and setting its exception
// against a fake gateway (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { exceptionOf, saveDay } from '../../src/state/actions/days.js';
import { bindActions } from '../../src/state/actions/index.js';
import { contextWith, SNAPSHOT } from './helpers.mjs';
import { SHELL } from './helpers.mjs';

/** @typedef {import('../../src/state/view-model.js').Actions} Actions */

/** The example's first day. */
const [FIRST] = SNAPSHOT.days;

/**
 * Bound actions on the example snapshot, its days replaced.
 * @param {unknown[]} [days]
 * @returns {ReturnType<typeof contextWith> & {actions: Actions}}
 */
function setUp(days) {
  const { ctx, gateway } = contextWith();
  if (days) ctx.store.received({ ...SNAPSHOT, days });
  return { ctx, gateway, actions: bindActions(ctx, SHELL) };
}

/**
 * A decided exception day.
 * @param {{day_type: string, plan_name?: string | null, words?: string | null}} label
 * @returns {object}
 */
function exceptionDay({ day_type, plan_name = null, words = null }) {
  return { date: FIRST.date, label: { day_type, reason: 'reason_exception', words, plan_name } };
}

test('a day without an exception opens as decided; again closes it', () => {
  const { ctx, actions } = setUp();
  actions.toggleDay(FIRST.date);
  assert.deepEqual(ctx.store.state.ui.day, { date: FIRST.date, pick: 'auto', note: '' });
  actions.toggleDay(FIRST.date);
  assert.equal(ctx.store.state.ui.day, null);
});

test('a day with an exception opens filled in', () => {
  const cases = [
    [exceptionDay({ day_type: 'free_day', words: 'Urlaub' }), 'free', 'Urlaub'],
    [exceptionDay({ day_type: 'working_day' }), 'working', ''],
    [exceptionDay({ day_type: 'working_day', plan_name: 'Homeoffice' }), 'plan:Homeoffice', ''],
  ];
  for (const [day, pick, note] of cases) {
    const { ctx, actions } = setUp([day]);
    actions.toggleDay(FIRST.date);
    assert.deepEqual(ctx.store.state.ui.day, { date: FIRST.date, pick, note });
  }
});

test('the form stands for an exception, or none', () => {
  const form = { date: FIRST.date, note: ' ' };
  assert.equal(exceptionOf({ ...form, pick: 'auto' }), null);
  assert.deepEqual(exceptionOf({ ...form, pick: 'free' }), { is_free: true });
  assert.deepEqual(exceptionOf({ ...form, pick: 'plan:Homeoffice', note: ' Arzt ' }), {
    is_free: false,
    plan_name: 'Homeoffice',
    note: 'Arzt',
  });
});

test('saving sends the exception and closes the form', async () => {
  const { ctx, gateway, actions } = setUp();
  assert.equal(await saveDay(ctx), false);
  actions.editDay({ note: 'x' });
  actions.toggleDay(FIRST.date);
  actions.editDay({ pick: 'working' });
  assert.equal(await saveDay(ctx), true);
  assert.deepEqual(gateway.calls, [['exception', FIRST.date, { is_free: false }]]);
  assert.equal(ctx.store.state.ui.day, null);
});

test('a refused exception keeps the form open and says why', async () => {
  const { ctx, gateway, actions } = setUp();
  actions.toggleDay(FIRST.date);
  gateway.failing = Object.assign(new Error('read only'), { code: 'read_only' });
  actions.saveDay();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ctx.store.state.message?.code, 'read_only');
  assert.equal(ctx.store.state.ui.day?.date, FIRST.date);
});
