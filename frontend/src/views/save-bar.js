// Below the Plan and Week views of a room being edited: what stops its draft from being saved,
// and the bar that saves it or throws it away.

import { html, nothing } from 'lit';
import { fill } from '../i18n/text.js';
import { isDirty, problemsOf } from '../state/drafts.js';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').RoomMessage} RoomMessage */

/**
 * The problems of the draft, in words.
 * @param {ViewModel} model
 * @param {string[]} problems
 * @returns {unknown}
 */
function problemsText(model, problems) {
  if (!problems.length) return nothing;
  const { text, state } = model;
  const limits = {
    min: state.snapshot?.limits.min_c ?? '',
    max: state.snapshot?.limits.max_c ?? '',
  };
  /** @type {Record<string, unknown>} */
  const texts = text;
  const words = problems.map((code) => {
    const own = texts[`problem_${code}`];
    return fill(typeof own === 'string' ? own : code, limits);
  });
  return html`<p class="error" role="alert">${words.join(' ')}</p>`;
}

/**
 * The save bar while the room's draft differs from what is saved.
 * @param {ViewModel} model
 * @param {RoomMessage} room
 * @returns {unknown}
 */
export function saveBar(model, room) {
  const { text, state, actions } = model;
  if (!isDirty(state, room)) return nothing;
  const problems = problemsOf(state, room);
  const saving = state.saving === room.id;
  return html`${problemsText(model, problems)}
    <div class="save-bar"><span>${text.unsaved}</span><span class="grow"></span>
      <button class="btn flat" @click=${() => actions.discard(room.id)}>${text.cancel}</button>
      <button class="btn" ?disabled=${problems.length > 0 || saving}
        @click=${() => actions.save(room.id)}>${saving ? text.saving : text.save}</button>
    </div>`;
}
