// The home's week while administrators edit it: its day types and which one each weekday is. The
// same rules as domain/week.py, which checks again before anything is stored (decisions.md,
// round 12, point 1). Each function returns a new week and never changes the one it is given
// (guideline F2).

import { nameKey, WEEK } from './plans.js';

/** @typedef {import('../api/messages.js').WeekJson} WeekJson */

/**
 * Everything wrong with the home's week (domain/week.py, `week_problems`; the names of a day
 * type's problems carry "type" so that their texts differ from a plan's); empty when it can be
 * saved.
 * @param {WeekJson} week
 * @returns {string[]}
 */
export function weekProblems(week) {
  if (!week.day_types.length) return ['no_type'];
  const keys = week.day_types.map((kind) => nameKey(kind.name));
  const ids = new Set(week.day_types.map((kind) => kind.id));
  const days = Object.keys(week.weekdays);
  const found = [];
  if (!keys.every(Boolean)) found.push('no_type_name');
  if (keys.some((key, i) => key && keys.indexOf(key) !== i)) found.push('same_type_name');
  if (ids.size < week.day_types.length) found.push('same_type_id');
  const complete = days.length === WEEK.length && WEEK.every((day) => days.includes(day));
  if (!complete || Object.values(week.weekdays).some((id) => !ids.has(id))) found.push('weekdays');
  return found;
}

/**
 * Do two weeks say the same?
 * @param {WeekJson} one
 * @param {WeekJson} other
 * @returns {boolean}
 */
export function sameWeek(one, other) {
  const text = (/** @type {WeekJson} */ week) =>
    JSON.stringify([week.day_types, WEEK.map((day) => week.weekdays[day] ?? null)]);
  return text(one) === text(other);
}

/**
 * The weekdays of a day type.
 * @param {WeekJson} week
 * @param {string} id the day type
 * @returns {string[]}
 */
export function daysOfType(week, id) {
  return WEEK.filter((day) => week.weekdays[day] === id);
}

/**
 * The week with a day type renamed.
 * @param {WeekJson} week
 * @param {string} id
 * @param {string} name
 * @returns {WeekJson}
 */
export function withTypeName(week, id, name) {
  const day_types = week.day_types.map((kind) => (kind.id === id ? { ...kind, name } : kind));
  return { ...week, day_types };
}

/**
 * The week with a new day type at the end, used on no weekday yet.
 * @param {WeekJson} week
 * @param {{id: string, name: string}} kind
 * @returns {WeekJson}
 */
export function withNewType(week, kind) {
  return { ...week, day_types: [...week.day_types, kind] };
}

/**
 * The week without a day type (one a weekday uses cannot be deleted: the views do not offer it).
 * @param {WeekJson} week
 * @param {string} id
 * @returns {WeekJson}
 */
export function withoutType(week, id) {
  return { ...week, day_types: week.day_types.filter((kind) => kind.id !== id) };
}

/**
 * The week with a weekday's day type chosen.
 * @param {WeekJson} week
 * @param {string} day "mon" … "sun"
 * @param {string} id the day type
 * @returns {WeekJson}
 */
export function withWeekday(week, day, id) {
  return { ...week, weekdays: { ...week.weekdays, [day]: id } };
}
