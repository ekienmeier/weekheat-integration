// The next days: each with its name (today, tomorrow or the weekday), its date, whether it is a
// working day or a free day, and why.

import { html, nothing } from 'lit';
import { formatDayMonth, weekdayOf } from '../domain/format.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').DayMessage} DayMessage */

/** One day in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A day's name: today, tomorrow, or its weekday.
 * @param {ViewModel} model
 * @param {string} date ISO 8601
 * @returns {string}
 */
function dayName(model, date) {
  const { text, today } = model;
  const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  if (date === today) return text.today;
  if (date === tomorrow) return text.tomorrow;
  return text.wd_short[weekdayOf(date)];
}

/**
 * Why a day is what it is: the rule, the calendars' words, the plan named; '' for a weekday.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {string}
 */
function reasonOf(model, day) {
  const { reason, words, plan_name: plan } = day.label;
  return [model.text[reason], words, plan].filter(Boolean).join(' · ');
}

/**
 * One day.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {unknown}
 */
function dayView(model, day) {
  const { text, format } = model;
  const free = day.label.day_type === 'free_day';
  const reason = reasonOf(model, day);
  return html`<li class="day ${free ? 'free' : ''}">
    <span class="day-name">${dayName(model, day.date)}</span>
    <span class="dim">${formatDayMonth(day.date, format)}</span>
    <span class="day-type">${free ? text.free_day : text.working_day}</span>
    ${reason ? html`<span class="dim day-reason">${reason}</span>` : nothing}
  </li>`;
}

/**
 * The decided days from today on.
 * @param {ViewModel} model
 * @param {DayMessage[]} days
 * @returns {unknown}
 */
export function daysView(model, days) {
  return html`<ul class="days">${days.map((day) => dayView(model, day))}</ul>`;
}
