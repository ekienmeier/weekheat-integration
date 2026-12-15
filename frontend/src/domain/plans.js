// What stops a room's plans and week from being saved, shown while they are edited. The same
// rules as domain/plan_check.py and domain/periods.py, which check again before anything is
// stored (decisions.md, round 3; the integration's check is the one that counts).

import { DAY_MINUTES, toMinute } from './time.js';

/** @typedef {import('../api/messages.js').PeriodJson} PeriodJson */
/** @typedef {import('../api/messages.js').PlansJson} PlansJson */
/** @typedef {import('../api/messages.js').Limits} Limits */
/** @typedef {import('../api/messages.js').WeekJson} WeekJson */

/** The weekdays as the week names them, Monday first. */
export const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/**
 * A plan name as it is compared: without case, accents, spaces and punctuation, so "Home
 * office" and "home-office" are the same name (domain/plans.py, `name_key`).
 * @param {string} name
 * @returns {string}
 */
export function nameKey(name) {
  const folded = name.toLowerCase().replaceAll('ß', 'ss').normalize('NFKD');
  return [...folded].filter((char) => /[\p{L}\p{N}]/u.test(char)).join('');
}

/**
 * What is wrong with a plan's periods: "first", "order", "time", "temperature"; empty when none.
 * @param {PeriodJson[]} periods
 * @param {Limits} limits
 * @returns {string[]}
 */
export function periodProblems(periods, limits) {
  const starts = periods.map((period) => toMinute(period.start));
  const found = new Set();
  if (!periods.length || starts[0] !== 0) found.add('first');
  if (starts.some((start, i) => i > 0 && start <= starts[i - 1])) found.add('order');
  if (starts.some((start) => !(start >= 0 && start < DAY_MINUTES))) found.add('time');
  const outside = (/** @type {number | undefined} */ value) =>
    value == null || value < limits.min_c || value > limits.max_c;
  if (periods.some((period) => !period.off && outside(period.temperature)))
    found.add('temperature');
  return [...found];
}

/**
 * Missing and repeated names and ids.
 * @param {PlansJson} room
 * @returns {string[]}
 */
function nameProblems(room) {
  const keys = room.plans.map((plan) => nameKey(plan.name));
  const found = [];
  if (!keys.every(Boolean)) found.push('no_name');
  if (keys.some((key, i) => key && keys.indexOf(key) !== i)) found.push('same_name');
  if (new Set(room.plans.map((plan) => plan.id)).size < room.plans.length) found.push('same_id');
  return found;
}

/**
 * A week or holiday plan that points at nothing.
 * @param {PlansJson} room
 * @returns {string[]}
 */
function weekProblems(room) {
  const ids = new Set(room.plans.map((plan) => plan.id));
  const byType = Object.values(room.day_types);
  const own = Object.entries(room.own_weekdays);
  const found = [];
  if (
    byType.some((id) => !ids.has(id)) ||
    own.some(([day, id]) => !WEEK.includes(day) || !ids.has(id))
  )
    found.push('week');
  if (!ids.has(room.holiday)) found.push('holiday');
  return found;
}

/**
 * Whether a plan has an empty keyword.
 * @param {PlansJson} room
 * @returns {boolean}
 */
function emptyKeyword(room) {
  return room.plans.some((plan) => (plan.keywords ?? []).some((keyword) => !nameKey(keyword)));
}

/**
 * Everything wrong with a room's plans and week (domain/plan_check.py); empty when they can be
 * saved.
 * @param {PlansJson} room
 * @param {Limits} limits
 * @returns {string[]}
 */
export function plansProblems(room, limits) {
  if (!room.plans.length) return ['no_plan'];
  const periods = room.plans.some((plan) => periodProblems(plan.periods, limits).length);
  return [
    ...nameProblems(room),
    ...weekProblems(room),
    ...(periods ? ['periods'] : []),
    ...(emptyKeyword(room) ? ['keyword'] : []),
  ];
}

/**
 * The plan names an exception can name: every room's, each once (compared as names are), in the
 * rooms' order.
 * @param {PlansJson[]} rooms
 * @returns {string[]}
 */
export function planNames(rooms) {
  const names = rooms.flatMap((room) => room.plans.map((plan) => plan.name));
  return names.filter(
    (name, i) =>
      nameKey(name) && names.findIndex((other) => nameKey(other) === nameKey(name)) === i,
  );
}

/**
 * The day type id of a weekday: the week's, else its first day type's (domain/week.py).
 * @param {WeekJson} week
 * @param {string} day "mon" … "sun"
 * @returns {string}
 */
export function typeOf(week, day) {
  return week.weekdays[day] || (week.day_types[0]?.id ?? '');
}

/**
 * The plan a weekday uses when nothing else applies: the room's own for it, else the room's plan
 * for the weekday's day type, else its first plan (as domain/plans.py, `week_choice`, decides).
 * @param {PlansJson} room
 * @param {WeekJson} week the home's week
 * @param {string} day "mon" … "sun"
 * @returns {string | undefined} the plan's id
 */
export function dayPlanOf(room, week, day) {
  const ids = new Set(room.plans.map((plan) => plan.id));
  const own = room.own_weekdays[day];
  if (own && ids.has(own)) return own;
  const byType = room.day_types[typeOf(week, day)];
  return byType && ids.has(byType) ? byType : room.plans[0]?.id;
}

/**
 * Where a plan is used: the day types it is the room's plan for (of the home's week), the
 * weekdays it is the room's own plan for, and whether holidays use it.
 * @param {PlansJson} room
 * @param {WeekJson} week the home's week
 * @param {string} id the plan
 * @returns {{types: string[], days: string[], holiday: boolean}}
 */
export function usesOf(room, week, id) {
  const types = week.day_types.filter((kind) => room.day_types[kind.id] === id);
  const days = WEEK.filter((day) => room.own_weekdays[day] === id);
  return { types: types.map((kind) => kind.id), days, holiday: room.holiday === id };
}

/**
 * Is a plan used by the room's week or holidays (and so cannot be deleted)?
 * @param {PlansJson} room
 * @param {WeekJson} week
 * @param {string} id
 * @returns {boolean}
 */
export function isInUse(room, week, id) {
  const uses = usesOf(room, week, id);
  return uses.types.length > 0 || uses.days.length > 0 || uses.holiday;
}

/**
 * Do two rooms' plans and weeks say the same?
 * @param {PlansJson} one
 * @param {PlansJson} other
 * @returns {boolean}
 */
export function samePlans(one, other) {
  return canonical(one) === canonical(other);
}

/**
 * An object's entries sorted by key, the same for the same content.
 * @param {Record<string, string>} record
 * @returns {string[][]}
 */
function sorted(record) {
  return Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1));
}

/**
 * A room's plans and week as one text, the same for the same content.
 * @param {PlansJson} room
 * @returns {string}
 */
function canonical(room) {
  const period = (/** @type {PeriodJson} */ each) => [
    each.start,
    each.off ? 'off' : each.temperature,
  ];
  const plans = room.plans.map((plan) => [
    plan.id,
    plan.name,
    plan.periods.map(period),
    plan.keywords ?? [],
  ]);
  const week = [sorted(room.day_types), room.holiday, sorted(room.own_weekdays)];
  return JSON.stringify([plans, week]);
}
