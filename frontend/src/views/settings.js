// The settings section at the bottom of the page, for administrators (decisions.md, round 14,
// point 2): a sentence on what is set in the integration's settings, what is set there now, and a
// button that opens them. Everyone else cannot open them, so they do not see it.

import { html, nothing } from 'lit';
import { WEEK_INDEX } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').SettingsMessage} SettingsMessage */

/**
 * The valve exercise as shown: its weekday and time, or off.
 * @param {ViewModel} model
 * @param {SettingsMessage} settings
 * @returns {string}
 */
function exerciseText(model, settings) {
  const { text } = model;
  const day = settings.exercise_weekday;
  if (!day) return text.exercise_off;
  return `${text.wd_long[WEEK_INDEX[day] ?? 0]}, ${settings.exercise_time}`;
}

/**
 * Some names joined, or that nothing is set.
 * @param {ViewModel} model
 * @param {Array<string | null>} names
 * @returns {string}
 */
function namesText(model, names) {
  const found = names.filter(Boolean);
  return found.length ? found.join(', ') : model.text.not_set;
}

/**
 * What is set now: the valve exercise and the calendars, each in a line.
 * @param {ViewModel} model
 * @param {SettingsMessage} settings
 * @returns {unknown}
 */
function summary(model, settings) {
  const { text } = model;
  const lines = [
    [text.exercise, exerciseText(model, settings)],
    [text.exceptions, namesText(model, [settings.exceptions_calendar])],
    [text.holidays, namesText(model, [settings.holiday_calendar, settings.workday_sensor])],
    [text.keywords, namesText(model, settings.keyword_calendars)],
  ];
  return html`<dl class="settings">
    ${lines.map(([name, value]) => html`<dt>${name}</dt><dd>${value}</dd>`)}</dl>`;
}

/**
 * The settings section; nothing for users who are no administrators.
 * @param {ViewModel} model
 * @returns {unknown}
 */
export function settingsView(model) {
  const { text, actions, state } = model;
  const settings = state.snapshot?.settings;
  if (!state.snapshot?.is_admin || !settings) return nothing;
  return html`<section aria-labelledby="settings">
    <h2 id="settings">${text.settings}</h2>
    <p class="dim small">${text.settings_help}</p>
    ${summary(model, settings)}
    <button class="btn" @click=${actions.openSettings}>${text.settings_open}</button>
  </section>`;
}
