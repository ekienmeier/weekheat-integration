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
 * A decided day with an exception.
 * @param {{kind: string, name?: string | null, note?: string | null}} exception
 * @returns {object}
 */
function exceptionDay({ kind, name = null, note = null }) {
  const label = { reason: 'exception', words: note, day_type: 'Wochentag' };
  return { ...FIRST, label, exception: { kind, name, note } };
}

test('a day without an exception opens without one; again closes it', () => {
  const { ctx, actions } = setUp();
  actions.toggleDay(FIRST.date);
  assert.deepEqual(ctx.store.state.ui.day, { date: FIRST.date, pick: 'auto', note: '' });
  actions.toggleDay(FIRST.date);
  assert.equal(ctx.store.state.ui.day, null);
});

test('a day with an exception opens filled in', () => {
  const cases = [
    [exceptionDay({ kind: 'holiday', note: 'Urlaub' }), 'holiday', 'Urlaub'],
    [exceptionDay({ kind: 'week' }), 'week', ''],
    [exceptionDay({ kind: 'day_type', name: 'Wochenende' }), 'type:Wochenende', ''],
    [exceptionDay({ kind: 'plan', name: 'Homeoffice' }), 'plan:Homeoffice', ''],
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
  assert.deepEqual(exceptionOf({ ...form, pick: 'holiday' }), { kind: 'holiday' });
  assert.deepEqual(exceptionOf({ ...form, pick: 'type:Wochenende' }), {
    kind: 'day_type',
    name: 'Wochenende',
  });
  assert.deepEqual(exceptionOf({ ...form, pick: 'plan:Homeoffice', note: ' Arzt ' }), {
    kind: 'plan',
    name: 'Homeoffice',
    note: 'Arzt',
  });
});

test('saving sends the exception and closes the form', async () => {
  const { ctx, gateway, actions } = setUp();
  assert.equal(await saveDay(ctx), false);
  actions.editDay({ note: 'x' });
  actions.toggleDay(FIRST.date);
  actions.editDay({ pick: 'week' });
  assert.equal(await saveDay(ctx), true);
  assert.deepEqual(gateway.calls, [['exception', FIRST.date, { kind: 'week' }]]);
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
