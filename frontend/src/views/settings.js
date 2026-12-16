// The settings section at the bottom of the page, for administrators (decisions.md, round 14,
// point 2): a sentence on what is set in the integration's settings, what is set there now, and a
// button that opens them. Everyone else cannot open them, so they do not see it.

import { html, nothing } from 'lit';
import { fill } from '../i18n/text.js';
import { WEEK_INDEX } from './week.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').SettingsMessage} SettingsMessage */

/**
 * The valve exercise as shown: every week on its weekday at its time, or off.
 * @param {ViewModel} model
 * @param {SettingsMessage} settings
 * @returns {string}
 */
function exerciseText(model, settings) {
  const { text } = model;
  const day = settings.exercise_weekday;
  if (!day) return text.exercise_off;
  const weekday = text.wd_long[WEEK_INDEX[day] ?? 0];
  return fill(text.exercise_every, { day: weekday, time: settings.exercise_time });
}

/**
 * Entities of one kind as shown: the kind, then their names quoted, e.g. Kalender „Ausnahmen“;
 * '' without any.
 * @param {ViewModel} model
 * @param {string} kind the kind's text
 * @param {string[]} names
 * @returns {string}
 */
function named(model, kind, names) {
  const quoted = names.map((name) => fill(model.text.quoted, { name }));
  return quoted.length ? `${kind} ${quoted.join(', ')}` : '';
}

/**
 * Sources as shown, each with its kind, or that nothing is set.
 * @param {ViewModel} model
 * @param {Array<[string, Array<string | null>]>} sources each kind's text and its names
 * @returns {string}
 */
function sourcesText(model, sources) {
  const found = sources.map(([kind, names]) =>
    named(model, kind, /** @type {string[]} */ (names.filter(Boolean))),
  );
  return found.filter(Boolean).join(', ') || model.text.not_set;
}

/**
 * Where the holidays come from: the holiday calendar and the Workday sensor.
 * @param {ViewModel} model
 * @param {SettingsMessage} settings
 * @returns {string}
 */
function holidaysText(model, settings) {
  const { text } = model;
  return sourcesText(model, [
    [text.calendar, [settings.holiday_calendar]],
    [text.sensor, [settings.workday_sensor]],
  ]);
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
    [text.exceptions, sourcesText(model, [[text.calendar, [settings.exceptions_calendar]]])],
    [text.holidays, holidaysText(model, settings)],
    [text.keywords, sourcesText(model, [[text.calendar, settings.keyword_calendars]])],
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
