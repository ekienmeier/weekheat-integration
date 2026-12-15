// The WebSocket contract (guideline F9): the example snapshot the integration's tests write
// (tests/api/test_snapshot.py) is what readSnapshot accepts, and a changed shape is refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSnapshot } from '../../src/api/messages.js';

/**
 * The example snapshot, read afresh for each test so that one can change it.
 * @returns {ReturnType<typeof JSON.parse>} parsed JSON, changed freely by the tests
 */
function example() {
  const url = new URL('../fixtures/snapshot.json', import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

test("the integration's snapshot fits what the frontend reads", () => {
  const snapshot = readSnapshot(example());
  assert.equal(snapshot.rooms[0].name, 'Bad');
  assert.equal(snapshot.days.length, 14);
});

test('a missing or mistyped field is refused, naming it', () => {
  const missing = example();
  delete missing.rooms[0].now.status.setpoint_c;
  assert.throws(() => readSnapshot(missing), /rooms: \[0\] now: status: setpoint_c: a number/);
  const mistyped = example();
  mistyped.days = {};
  assert.throws(() => readSnapshot(mistyped), /days: a list/);
  assert.throws(() => readSnapshot(null), /an object/);
});

test('nulls where the contract allows them, and extra fields, are accepted', () => {
  const snapshot = example();
  snapshot.rooms[0].now = {
    status: null,
    plan_c: null,
    thermostats: [],
    plan_today: null,
    next_change: null,
  };
  snapshot.newer = 'from a newer Weekheat';
  assert.equal(readSnapshot(snapshot).rooms[0].now.status, null);
});

test("a room's week and the home's week are checked value by value", () => {
  const ownWrong = example();
  ownWrong.rooms[0].plans.own_weekdays = { tue: 3 };
  assert.throws(() => readSnapshot(ownWrong), /own_weekdays: tue: a string/);
  const weekWrong = example();
  weekWrong.week.weekdays = [];
  assert.throws(() => readSnapshot(weekWrong), /week: weekdays: an object/);
  const stopped = example();
  stopped.week = null;
  stopped.week_revision = null;
  assert.equal(readSnapshot(stopped).week, null);
});
