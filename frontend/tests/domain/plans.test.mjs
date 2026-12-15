// Tests of frontend/src/domain/plans.js, plan-edit.js and time.js: the same problems as the
// integration's plan_check.py, and the draft's changes (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayPlanOf,
  isInUse,
  nameKey,
  planNames,
  periodProblems,
  plansProblems,
  samePlans,
  typeOf,
  usesOf,
} from '../../src/domain/plans.js';
import {
  newPlanId,
  NEW_PERIOD_C,
  stepped,
  switchedOff,
  withDayPlan,
  withKeyword,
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

/** A room with that plan for weekdays and a free plan for the weekend and holidays. */
const ROOM = {
  plans: [PLAN, { id: 'b', name: 'Frei', periods: [{ start: '00:00', temperature: 18 }] }],
  day_types: { wt: 'a', we: 'b' },
  holiday: 'b',
  own_weekdays: {},
};

/** The home's week: Monday to Friday "Wochentag", Saturday and Sunday "Wochenende". */
const WEEK = {
  day_types: [
    { id: 'wt', name: 'Wochentag' },
    { id: 'we', name: 'Wochenende' },
  ],
  weekdays: { mon: 'wt', tue: 'wt', wed: 'wt', thu: 'wt', fri: 'wt', sat: 'we', sun: 'we' },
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
  const found = ['no_name', 'same_name', 'same_id', 'week', 'holiday'];
  assert.deepEqual(plansProblems(twice, LIMITS), found);
  const plans = [{ ...PLAN, periods: [], keywords: ['krank', '-'] }];
  const broken = { ...ROOM, own_weekdays: { xyz: 'a' }, plans };
  assert.deepEqual(plansProblems(broken, LIMITS), ['week', 'holiday', 'periods', 'keyword']);
  const gone = { ...ROOM, own_weekdays: { tue: 'gone' } };
  assert.deepEqual(plansProblems(gone, LIMITS), ['week']);
});

test("a weekday's plan: its own, else its day type's, else the room's first", () => {
  assert.equal(typeOf(WEEK, 'sat'), 'we');
  assert.equal(typeOf({ ...WEEK, weekdays: {} }, 'sat'), 'wt');
  assert.equal(dayPlanOf(ROOM, WEEK, 'fri'), 'a');
  assert.equal(dayPlanOf(ROOM, WEEK, 'sun'), 'b');
  assert.equal(dayPlanOf(withDayPlan(ROOM, 'sun', 'a'), WEEK, 'sun'), 'a');
  assert.equal(dayPlanOf({ ...ROOM, day_types: { we: 'gone' } }, WEEK, 'sun'), 'a');
  assert.equal(dayPlanOf({ ...ROOM, plans: [] }, WEEK, 'fri'), undefined);
});

test('a plan is in use by a day type, an own weekday or holidays', () => {
  assert.deepEqual(usesOf(ROOM, WEEK, 'b'), { types: ['we'], days: [], holiday: true });
  const own = withDayPlan(withDayPlan(ROOM, 'type:we', 'a'), 'wed', 'c');
  assert.deepEqual(usesOf(own, WEEK, 'c'), { types: [], days: ['wed'], holiday: false });
  assert.ok(isInUse(own, WEEK, 'c'));
  assert.ok(!isInUse(withDayPlan(own, 'holiday', 'a'), WEEK, 'b'));
  assert.deepEqual(withDayPlan(own, 'wed', '').own_weekdays, {});
});

test('the same plans compare equal however their records are ordered', () => {
  const reordered = { ...ROOM, day_types: { we: 'b', wt: 'a' } };
  assert.ok(samePlans(ROOM, reordered));
  assert.ok(!samePlans(ROOM, withDayPlan(ROOM, 'tue', 'b')));
  assert.ok(!samePlans(ROOM, withDayPlan(ROOM, 'holiday', 'a')));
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
  assert.equal(withDayPlan(ROOM, 'holiday', 'a').holiday, 'a');
  assert.equal(withDayPlan(ROOM, 'type:we', 'a').day_types.we, 'a');
  assert.deepEqual(ROOM, frozen);
});

test('keywords are added once, compared as names are, and removed', () => {
  const sick = withKeyword(PLAN, { add: ' krank ' });
  assert.deepEqual(sick.keywords, ['krank']);
  assert.equal(withKeyword(sick, { add: 'KRANK' }).keywords?.length, 1);
  assert.equal(withKeyword(sick, { add: ' - ' }).keywords?.length, 1);
  assert.deepEqual(withKeyword(sick, { remove: 'krank' }).keywords, []);
  assert.equal(PLAN.keywords, undefined);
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
