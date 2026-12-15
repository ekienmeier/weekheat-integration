// Numbers, temperatures, times and dates for display. The words come from the caller's texts
// (see i18n/), the locale and the clock from the user's settings (formatting.js), and times are
// shown in Home Assistant's time zone, so that this stays free of a language.

/** @typedef {import('./formatting.js').Formatting} Formatting */

/**
 * A number with at most one decimal, e.g. "20,5" in German.
 * @param {number} value
 * @param {Formatting} format the user's number format
 * @returns {string}
 */
export function formatNumber(value, format) {
  const options = { maximumFractionDigits: 1, useGrouping: format.grouping };
  return Number(value).toLocaleString(format.numbers, options);
}

/**
 * A temperature: "21 °C", "20,5 °C", or "–" when there is none.
 * @param {number | null | undefined} value
 * @param {Formatting} format
 * @returns {string}
 */
export function formatTemp(value, format) {
  return value == null ? '–' : `${formatNumber(value, format)} °C`;
}

/**
 * The time of day of a moment, in a time zone: "06:00", or "6:00 AM" on a 12-hour clock.
 * @param {string} iso a moment, ISO 8601 with its offset
 * @param {Formatting} format
 * @param {string} timeZone Home Assistant's time zone
 * @returns {string}
 */
export function formatClock(iso, format, timeZone) {
  /** @type {Intl.DateTimeFormatOptions} */
  const options = { hour: '2-digit', minute: '2-digit', hour12: format.hour12, timeZone };
  return new Intl.DateTimeFormat(format.language, options).format(new Date(iso));
}

/**
 * A date's day and month in the user's language: "15.12." in German, "15/12" in British English.
 * @param {string} date ISO 8601, a calendar date
 * @param {Formatting} format
 * @returns {string}
 */
export function formatDayMonth(date, format) {
  /** @type {Intl.DateTimeFormatOptions} */
  const options = { day: 'numeric', month: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(format.language, options).format(new Date(`${date}T12:00:00Z`));
}

/**
 * A date's weekday: 0 for Sunday to 6 for Saturday, as `Date.getDay`.
 * @param {string} date ISO 8601, a calendar date
 * @returns {number}
 */
export function weekdayOf(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/**
 * A calendar date in a time zone, ISO 8601: what "today" is in Home Assistant's time zone.
 * @param {Date} moment
 * @param {string} timeZone
 * @returns {string}
 */
export function dateIn(moment, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(moment);
}
