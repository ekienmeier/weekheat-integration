// The sidebar page: its title, a notice when something is wrong, the rooms and the next days.

import { html, nothing } from 'lit';
import { fill } from '../i18n/text.js';
import { daysView } from './days.js';
import { roomsView } from './rooms.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */

/**
 * The notice above the content: an old bundle (F10), a failed subscription, or a failed action.
 * @param {ViewModel} model
 * @returns {unknown}
 */
function notice(model) {
  const { text } = model;
  if (model.outdated)
    return html`<div class="notice" role="alert">
      ${text.outdated}
      <button class="btn" @click=${model.actions.reload}>${text.reload}</button>
    </div>`;
  if (model.state.error) return html`<div class="notice" role="alert">${text.failed}</div>`;
  if (model.state.message)
    return html`<div class="notice message" role="alert">
      <span>${fill(text.action_failed, { message: model.state.message })}</span>
      <button class="btn" @click=${model.actions.dismiss}>${text.dismiss}</button>
    </div>`;
  return nothing;
}

/**
 * The content: the rooms and the next days, or why there are none.
 * @param {ViewModel} model
 * @returns {unknown}
 */
function content(model) {
  const { snapshot } = model.state;
  const { text } = model;
  if (!snapshot) return html`<p class="note">${text.loading}</p>`;
  if (!snapshot.running) return html`<p class="note">${text.not_running}</p>`;
  return html`<section aria-labelledby="rooms">
      <h2 id="rooms">${text.rooms}</h2>
      ${roomsView(model, snapshot.rooms)}
    </section>
    <section aria-labelledby="days">
      <h2 id="days">${text.days}</h2>
      ${daysView(model, snapshot.days)}
    </section>`;
}

/**
 * The page.
 * @param {ViewModel} model
 * @param {unknown} menu Home Assistant's menu button on a narrow screen, else nothing
 * @returns {unknown}
 */
export function pageView(model, menu) {
  return html`<header>${menu}<h1>${model.text.title}</h1></header>
    <main>${notice(model)}${content(model)}</main>`;
}
