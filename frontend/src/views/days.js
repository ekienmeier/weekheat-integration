// The next days: each with its name (today, tomorrow or the weekday), its date, its day type, and
// what makes it special (a holiday, a keyword, an exception). A day is a button that opens each
// room's plan for it and its exception form.

import { html, nothing } from 'lit';
import { formatDayMonth, weekdayOf } from '../domain/format.js';
import { textOf } from '../i18n/text.js';
import { dayForm } from './day-form.js';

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
 * What makes a day special, with its words; '' for a normal day.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {string}
 */
function reasonOf(model, day) {
  const { reason, words } = day.label;
  if (reason === 'normal') return '';
  return [textOf(model.text, `reason_${reason}`), words].filter(Boolean).join(' · ');
}

/**
 * A day's row: its name, date, what it is and why.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {unknown}
 */
function dayRow(model, day) {
  const { format } = model;
  const reason = reasonOf(model, day);
  const exception = day.label.reason === 'exception' ? 'exception' : '';
  return html`<span class="day-name">${dayName(model, day.date)}</span>
    <span class="dim">${formatDayMonth(day.date, format)}</span>
    <span class="day-type ${exception}">${day.label.day_type}</span>
    ${reason ? html`<span class="dim day-reason">${reason}</span>` : nothing}`;
}

/**
 * One day: a button that opens its exception form, and the form while it is open.
 * @param {ViewModel} model
 * @param {DayMessage} day
 * @returns {unknown}
 */
function dayView(model, day) {
  const form = model.state.ui.day;
  const open = form?.date === day.date;
  const special = day.label.reason !== 'normal';
  return html`<li class="day ${special ? 'special' : ''}">
    <button class="day-button" aria-expanded=${open}
      @click=${() => model.actions.toggleDay(day.date)}>${dayRow(model, day)}</button>
    ${open && form ? dayForm(model, form, day) : nothing}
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
