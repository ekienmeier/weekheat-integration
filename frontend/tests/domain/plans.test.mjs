// Tests of frontend/src/domain/plans.js, plan-edit.js and time.js: the same problems as the
// integration's plan_check.py, and the draft's changes (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayPlanOf,
  nameKey,
  planNames,
  periodProblems,
  plansProblems,
  samePlans,
  usesOf,
} from '../../src/domain/plans.js';
import {
  newPlanId,
  NEW_PERIOD_C,
  stepped,
  switchedOff,
  withDayPlan,
  withNewPeriod,
  withNewPlan,
  withoutPeriod,
  withoutPlan,
  withPeriod,
} from '../../src/domain/plan-edit.js';
import { clockText, minuteIn, toMinute } from '../../src/domain/time.js';

/** The heating's limits in the tests. */
const LIMITS = { min_c: 5, max_c: 30, step_c: 0.5, off_c: 5 };

/** A plan of two periods. */
const PLAN = {
  id: 'a',
  name: 'Werktag',
  periods: [
    { start: '00:00', off: true },
    { start: '06:00', temperature: 21 },
  ],
};

/** A room with that plan and a free-day plan; Monday named, the other weekdays not. */
const ROOM = {
  plans: [PLAN, { id: 'b', name: 'Frei', periods: [{ start: '00:00', temperature: 18 }] }],
  week: { mon: 'a' },
  free_day: 'b',
};

test('times of day convert both ways, and in a time zone', () => {
  assert.equal(toMinute('06:30'), 390);
  assert.ok(Number.isNaN(toMinute('6:30')));
  assert.equal(clockText(390), '06:30');
  assert.equal(minuteIn(new Date('2026-12-15T05:30:00Z'), 'Europe/Vienna'), 390);
});

test('plan names compare without case, accents, spaces and punctuation', () => {
  assert.equal(nameKey('Home-Office'), nameKey('homeoffice'));
  assert.equal(nameKey('Straße'), 'strasse');
  assert.equal(nameKey('Café'), 'cafe');
});

test('period problems: the first at 00:00, increasing valid times, temperatures in range', () => {
  assert.deepEqual(periodProblems(PLAN.periods, LIMITS), []);
  assert.deepEqual(periodProblems([], LIMITS), ['first']);
  const bad = [
    { start: '01:00', temperature: 40 },
    { start: '00:30' },
    { start: '25:00', off: true },
  ];
  assert.deepEqual(periodProblems(bad, LIMITS), ['first', 'order', 'time', 'temperature']);
});

test('plans problems as plan_check.py names them', () => {
  assert.deepEqual(plansProblems(ROOM, LIMITS), []);
  assert.deepEqual(plansProblems({ ...ROOM, plans: [] }, LIMITS), ['no_plan']);
  const twice = { ...ROOM, plans: [PLAN, { ...PLAN, name: 'werk tag' }, { ...PLAN, name: ' ' }] };
  assert.deepEqual(plansProblems(twice, LIMITS), ['no_name', 'same_name', 'same_id', 'free_day']);
  const broken = { ...ROOM, week: { xyz: 'a', tue: 'gone' }, plans: [{ ...PLAN, periods: [] }] };
  assert.deepEqual(plansProblems(broken, LIMITS), ['week', 'free_day', 'periods']);
});

test("a weekday without a plan uses the room's first, and the uses follow from that", () => {
  assert.equal(dayPlanOf(ROOM, 'fri'), 'a');
  assert.deepEqual(usesOf(ROOM, 'a').days.length, 7);
  assert.deepEqual(usesOf(ROOM, 'b'), { days: [], freeDays: true });
  assert.equal(dayPlanOf({ ...ROOM, plans: [] }, 'fri'), undefined);
});

test('the same plans compare equal however the week names its default days', () => {
  assert.ok(samePlans(ROOM, { ...ROOM, week: { mon: 'a', tue: 'a' } }));
  assert.ok(!samePlans(ROOM, withDayPlan(ROOM, 'tue', 'b')));
  assert.ok(
    !samePlans(
      ROOM,
      withPeriod(ROOM, { plan: 'a', index: 1 }, (period) => ({ ...period, off: true })),
    ),
  );
});

test('a period steps within the limits, and switches Off and on again', () => {
  assert.equal(stepped({ start: '06:00', temperature: 21 }, 1, LIMITS).temperature, 21.5);
  assert.equal(stepped({ start: '06:00', temperature: 29.8 }, 1, LIMITS).temperature, 30);
  assert.equal(stepped({ start: '06:00', off: true }, -1, LIMITS).temperature, NEW_PERIOD_C - 0.5);
  assert.deepEqual(switchedOff({ start: '06:00', temperature: 21 }, true), {
    start: '06:00',
    off: true,
  });
  assert.deepEqual(switchedOff({ start: '06:00', off: true }, false), {
    start: '06:00',
    temperature: NEW_PERIOD_C,
  });
});

test('a new period comes an hour after the last, never past the day', () => {
  assert.deepEqual(withNewPeriod(PLAN).periods[2], { start: '07:00', temperature: 21 });
  const offLast = { ...PLAN, periods: [{ start: '00:00', off: true }] };
  assert.deepEqual(withNewPeriod(offLast).periods[1], {
    start: '01:00',
    temperature: NEW_PERIOD_C,
  });
  const late = { ...PLAN, periods: [{ start: '23:59', temperature: 18 }] };
  assert.equal(withNewPeriod(late), late);
  assert.deepEqual(withNewPeriod({ ...PLAN, periods: [] }).periods, [
    { start: '00:00', temperature: NEW_PERIOD_C },
  ]);
  assert.equal(withoutPeriod(PLAN, 1).periods.length, 1);
});

test('plans are added as copies and removed, and days choose plans; nothing given changes', () => {
  const frozen = structuredClone(ROOM);
  const added = withNewPlan(ROOM, { id: 'c', name: 'Neu', periods: PLAN.periods });
  assert.notEqual(added.plans[2].periods[0], PLAN.periods[0]);
  assert.deepEqual(withoutPlan(added, 'c'), ROOM);
  assert.equal(withDayPlan(ROOM, 'free', 'a').free_day, 'a');
  assert.deepEqual(ROOM, frozen);
});

test('new plan ids are ULIDs: 26 characters of base 32, ordered by time', () => {
  const zeros = new Uint8Array(16);
  const id = newPlanId(Date.UTC(2026, 11, 15), zeros);
  assert.match(id, /^[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.ok(newPlanId(Date.UTC(2026, 11, 16), zeros) > id);
});

test('an exception can name every room’s plans, each name once', () => {
  const other = {
    ...ROOM,
    plans: [
      { ...PLAN, name: 'werk-tag' },
      { ...PLAN, name: 'Homeoffice' },
    ],
  };
  assert.deepEqual(planNames([ROOM, other]), ['Werktag', 'Frei', 'Homeoffice']);
  assert.deepEqual(planNames([{ ...ROOM, plans: [{ ...PLAN, name: ' ' }] }]), []);
});
