// Tests of frontend/src/domain/week.js: the home's week as administrators edit it, with the same
// problems as the integration's week.py (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  daysOfType,
  sameWeek,
  weekProblems,
  withNewType,
  withoutType,
  withTypeName,
  withWeekday,
} from '../../src/domain/week.js';

/** The home's week: Monday to Friday "Wochentag", Saturday and Sunday "Wochenende". */
const WEEK = {
  day_types: [
    { id: 'wt', name: 'Wochentag' },
    { id: 'we', name: 'Wochenende' },
  ],
  weekdays: { mon: 'wt', tue: 'wt', wed: 'wt', thu: 'wt', fri: 'wt', sat: 'we', sun: 'we' },
};

test('the default week has no problems; each kind of problem is named', () => {
  assert.deepEqual(weekProblems(WEEK), []);
  assert.deepEqual(weekProblems({ day_types: [], weekdays: {} }), ['no_type']);
  const day_types = [...WEEK.day_types, { id: 'we', name: 'wochen-ende' }, { id: 'x', name: '' }];
  assert.deepEqual(weekProblems({ ...WEEK, day_types }), [
    'no_type_name',
    'same_type_name',
    'same_type_id',
  ]);
  assert.deepEqual(weekProblems(withWeekday(WEEK, 'sun', 'gone')), ['weekdays']);
  const six = Object.fromEntries(Object.entries(WEEK.weekdays).filter(([day]) => day !== 'sun'));
  assert.deepEqual(weekProblems({ ...WEEK, weekdays: six }), ['weekdays']);
});

test('day types are added, renamed, given weekdays and deleted; nothing given changes', () => {
  const frozen = structuredClone(WEEK);
  const short = withWeekday(withNewType(WEEK, { id: 'ks', name: '' }), 'fri', 'ks');
  assert.deepEqual(daysOfType(short, 'ks'), ['fri']);
  const named = withTypeName(short, 'ks', 'Kurzer Schultag');
  assert.equal(named.day_types[2].name, 'Kurzer Schultag');
  assert.ok(!sameWeek(WEEK, named));
  const back = withoutType(withWeekday(named, 'fri', 'wt'), 'ks');
  assert.ok(sameWeek(WEEK, back));
  assert.deepEqual(WEEK, frozen);
});
