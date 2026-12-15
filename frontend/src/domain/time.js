// Times of day as minutes since midnight and as "HH:MM", the form plans are stored in.

/** Minutes in a day. */
export const DAY_MINUTES = 24 * 60;

/**
 * "HH:MM" as minutes since midnight; NaN when it is not a time.
 * @param {string} text
 * @returns {number}
 */
export function toMinute(text) {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
}

/**
 * Minutes since midnight as "HH:MM".
 * @param {number} minute
 * @returns {string}
 */
export function clockText(minute) {
  const pad = (/** @type {number} */ value) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/**
 * The minute of the day of a moment in a time zone.
 * @param {Date} moment
 * @param {string} timeZone
 * @returns {number}
 */
export function minuteIn(moment, timeZone) {
  /** @type {Intl.DateTimeFormatOptions} */
  const options = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone };
  return toMinute(new Intl.DateTimeFormat('en-GB', options).format(moment));
}
