// The sidebar page: its title, a notice when something is wrong, the home's week, the rooms, the
// next days and, for administrators, what is set in the integration's settings.

import { html, nothing } from 'lit';
import { fill } from '../i18n/text.js';
import { daysView } from './days.js';
import { roomsInOrder } from '../state/selectors.js';
import { arrangeView } from './arrange.js';
import { homeWeekView } from './home-week.js';
import { roomsView } from './rooms.js';
import { settingsView } from './settings.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */

/**
 * A failed action's message: Weekheat's own words for its codes, else Home Assistant's.
 * @param {ViewModel} model
 * @param {import('../state/store.js').Message} message
 * @returns {string}
 */
function messageText(model, { code, words }) {
  const { text } = model;
  const own = code ? text[/** @type {keyof typeof text} */ (`error_${code}`)] : null;
  return typeof own === 'string' ? own : fill(text.action_failed, { message: words });
}

/**
 * The notice above the content: an old bundle (F10), a failed subscription, or a failed action.
 * @param {ViewModel} model
 * @returns {unknown}
 */
export function noticeView(model) {
  const { text } = model;
  if (model.outdated)
    return html`<div class="notice" role="alert">
      ${text.outdated}
      <button class="btn" @click=${model.actions.reload}>${text.reload}</button>
    </div>`;
  if (model.state.error) return html`<div class="notice" role="alert">${text.failed}</div>`;
  if (model.state.message)
    return html`<div class="notice message" role="alert">
      <span>${messageText(model, model.state.message)}</span>
      <button class="btn" @click=${model.actions.dismiss}>${text.dismiss}</button>
    </div>`;
  return nothing;
}

/**
 * The rooms' heading, with *Anordnen* for administrators when there is something to order.
 * @param {ViewModel} model
 * @returns {unknown}
 */
function roomsHeading(model) {
  const { text, state, actions } = model;
  const { arranging } = state.ui;
  const can = state.snapshot?.is_admin && (state.snapshot?.rooms.length ?? 0) > 1;
  const button = html`<button class="link" aria-pressed=${arranging}
    @click=${actions.toggleArranging}>${arranging ? text.done : text.arrange}</button>`;
  return html`<div class="section-head"><h2 id="rooms">${text.rooms}</h2>
    ${can ? button : nothing}</div>`;
}

/**
 * The rooms in their order: to open, or to reorder.
 * @param {ViewModel} model
 * @returns {unknown}
 */
function roomsList(model) {
  const rooms = roomsInOrder(model.state);
  if (model.state.ui.arranging && rooms.length) return arrangeView(model, rooms);
  return roomsView(model, rooms);
}

/**
 * The content: the home's week, the rooms, the next days and the settings, or why there are
 * none.
 * @param {ViewModel} model
 * @returns {unknown}
 */
function content(model) {
  const { snapshot } = model.state;
  const { text } = model;
  if (!snapshot) return html`<p class="note">${text.loading}</p>`;
  if (!snapshot.running) return html`<p class="note">${text.not_running}</p>`;
  return html`${homeWeekView(model)}<section aria-labelledby="rooms">
      ${roomsHeading(model)}${roomsList(model)}
    </section>
    <section aria-labelledby="days">
      <h2 id="days">${text.days}</h2>
      ${daysView(model)}
    </section>
    ${settingsView(model)}`;
}

/**
 * The page.
 * @param {ViewModel} model
 * @param {unknown} menu Home Assistant's menu button on a narrow screen, else nothing
 * @returns {unknown}
 */
export function pageView(model, menu) {
  return html`<header>${menu}<h1>${model.text.title}</h1></header>
    <main>${noticeView(model)}${content(model)}</main>`;
}
