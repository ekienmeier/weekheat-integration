// Tests of frontend/src/state/selectors.js (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSet,
  dayPageOf,
  differingValues,
  findRoom,
  scaleOf,
  selectedOf,
  shownValue,
  snapped,
} from '../../src/state/selectors.js';
import { Store } from '../../src/state/store.js';
import { contextWith, roomIn, withSecondAt } from './helpers.mjs';

test('the scale comes from the limits, with defaults before a snapshot', () => {
  const { ctx } = contextWith({ limits: { max_c: 26 } });
  assert.deepEqual(scaleOf(ctx.store.state), { low: 5, high: 26, step: 0.5, off: 5 });
  assert.equal(scaleOf(new Store().state).high, 30);
});

test('a setpoint is snapped to the step and kept within the scale', () => {
  const { state } = contextWith().ctx.store;
  assert.equal(snapped(state, 20.3), 20.5);
  assert.equal(snapped(state, 40), 30);
});

test('a room is found by its id', () => {
  const { state } = contextWith().ctx.store;
  assert.equal(findRoom(state, 'bad')?.name, 'Bad');
  assert.equal(findRoom(state, 'none'), undefined);
});

test('the chosen thermostat is all of them unless one of the room is chosen', () => {
  const { ctx } = contextWith();
  const room = roomIn(ctx);
  assert.equal(selectedOf(ctx.store.state, room), '');
  ctx.store.updateUi({ selected: { bad: 'climate.bad_b' } });
  assert.equal(selectedOf(ctx.store.state, room), 'climate.bad_b');
  ctx.store.updateUi({ selected: { bad: 'climate.gone' } });
  assert.equal(selectedOf(ctx.store.state, room), '');
});

test('a control shows what is being set, else its thermostat, else the room', () => {
  const { ctx } = contextWith({ room: withSecondAt(21) });
  const room = roomIn(ctx);
  assert.equal(shownValue(ctx.store.state, room, ''), 5);
  assert.equal(shownValue(ctx.store.state, room, 'climate.bad_b'), 21);
  assert.equal(shownValue(ctx.store.state, room, 'climate.gone'), null);
  ctx.store.update({ pending: { room: 'bad', th: '', value: 19 } });
  assert.equal(shownValue(ctx.store.state, room, ''), 19);
  ctx.store.update({ drag: { room: 'bad', th: '', value: 23 } });
  assert.equal(shownValue(ctx.store.state, room, ''), 23);
  assert.equal(shownValue(ctx.store.state, room, 'climate.bad_b'), 21);
});

test('differing setpoints are listed unless the room is being set', () => {
  const { ctx } = contextWith({ room: withSecondAt(21) });
  const room = roomIn(ctx);
  assert.deepEqual(differingValues(ctx.store.state, room), [5, 21]);
  ctx.store.update({ pending: { room: 'bad', th: '', value: 19 } });
  assert.equal(differingValues(ctx.store.state, room), null);
  const same = contextWith().ctx;
  assert.equal(differingValues(same.store.state, roomIn(same)), null);
});

test('a control can be set while the heating is on and Weekheat runs the room', () => {
  const room = roomIn(contextWith().ctx);
  assert.equal(canSet(room, ''), true);
  const paused = { ...room, scheduled: false };
  assert.equal(canSet(paused, ''), false);
  assert.equal(canSet(paused, 'climate.bad_a'), true);
  assert.equal(canSet({ ...room, heating_on: false }, 'climate.bad_a'), false);
});

test('the next days come in pages of 7: the first, the second, never past the last', () => {
  const { ctx } = contextWith();
  const { state } = ctx.store;
  const first = dayPageOf(state);
  assert.deepEqual([first.page, first.pages, first.days.length], [0, 2, 7]);
  assert.equal(first.days[0].date, state.snapshot?.days[0].date);
  ctx.store.updateUi({ dayPage: 1 });
  assert.equal(dayPageOf(ctx.store.state).days[0].date, state.snapshot?.days[7].date);
  ctx.store.updateUi({ dayPage: 5 });
  assert.equal(dayPageOf(ctx.store.state).page, 1);
  assert.deepEqual(dayPageOf(new Store().state), { days: [], page: 0, pages: 1 });
});
