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

/**
 * A minute of the day as a time: "06:00", or "6:00 AM" on a 12-hour clock.
 * @param {number} minute minutes since midnight
 * @param {Formatting} format
 * @returns {string}
 */
export function formatMinute(minute, format) {
  /** @type {Intl.DateTimeFormatOptions} */
  const options = { hour: '2-digit', minute: '2-digit', hour12: format.hour12, timeZone: 'UTC' };
  return new Intl.DateTimeFormat(format.language, options).format(Date.UTC(2000, 0, 1, 0, minute));
}

/** The day chart's colours: blue at COLD_C, orange-red at WARM_C and above (from the card). */
const COLD_C = 14;

/** See COLD_C. */
const WARM_C = 24;

/**
 * The colour of a temperature in the day chart.
 * @param {number} temperature in °C
 * @returns {string} a CSS colour
 */
export function tempColor(temperature) {
  const share = Math.max(0, Math.min(1, (temperature - COLD_C) / (WARM_C - COLD_C)));
  const hue = 210 - share * 195;
  return `hsl(${Math.round(hue)}, 70%, ${Math.round(55 - share * 5)}%)`;
}

/**
 * @typedef {object} TempSpan A stretch of temperatures in one colour.
 * @property {number} from its lowest, in °C
 * @property {number} to its highest
 * @property {string} color the colour of its middle (`tempColor`)
 */

/**
 * The temperatures from one to another in stretches of at most a degree, each in its colour, for
 * the dial's and the slider's fill in the day chart's colours; none when `to` is not above `from`.
 * @param {number} from in °C
 * @param {number} to in °C
 * @returns {TempSpan[]}
 */
export function tempSpans(from, to) {
  const count = Math.ceil(to - from);
  const width = (to - from) / count;
  return [...Array(Math.max(0, count)).keys()].map((index) => {
    const low = from + index * width;
    return { from: low, to: low + width, color: tempColor(low + width / 2) };
  });
}
