// A plan's keywords as chips: the plan is used on a day whose keyword calendars have one of them
// as whole words (decisions.md, round 12, points 3 and 5). Administrators remove a chip with its
// × and add one by typing it and pressing Enter or *Hinzufügen*; the save bar saves them with
// the plans.

import { html, nothing } from 'lit';

/** @typedef {import('../state/view-model.js').ViewModel} ViewModel */
/** @typedef {import('../api/messages.js').PlanJson} PlanJson */

/**
 * One keyword, with its × for administrators.
 * @param {ViewModel} model
 * @param {{room: string, plan: string}} ref
 * @param {{keyword: string, editable: boolean}} chip
 * @returns {unknown}
 */
function chip(model, ref, { keyword, editable }) {
  const remove = () => model.actions.changeKeyword(ref, { remove: keyword });
  const button = html`<button class="chip-remove" aria-label=${`${model.text.delete} ${keyword}`}
    @click=${remove}>×</button>`;
  return html`<span class="chip">${keyword}${editable ? button : nothing}</span>`;
}

/**
 * The field that adds a keyword, with its button.
 * @param {ViewModel} model
 * @param {{room: string, plan: string}} ref
 * @returns {unknown}
 */
function addField(model, ref) {
  const { text } = model;
  const add = (/** @type {Element | null} */ input) => addFrom(model, ref, input);
  const key = (/** @type {KeyboardEvent} */ event) => {
    if (event.key === 'Enter') add(/** @type {Element} */ (event.target));
  };
  const click = (/** @type {Event} */ event) =>
    add(/** @type {Element} */ (event.currentTarget).previousElementSibling);
  return html`<span class="keyword-add"><input type="text" aria-label=${text.add_keyword}
      placeholder=${text.add_keyword} @keydown=${key} /><button class="btn flat"
      @click=${click}>${text.add}</button></span>`;
}

/**
 * Add the keyword typed into the field, and empty it.
 * @param {ViewModel} model
 * @param {{room: string, plan: string}} ref
 * @param {Element | null} field
 */
function addFrom(model, ref, field) {
  const input = /** @type {HTMLInputElement | null} */ (field);
  const typed = input?.value ?? '';
  if (!typed.trim() || !input) return;
  model.actions.changeKeyword(ref, { add: typed });
  input.value = '';
}

/**
 * The plan's keywords; nothing for a user who is no administrator when it has none.
 * @param {ViewModel} model
 * @param {{room: string, plan: PlanJson, editable: boolean}} shown
 * @returns {unknown}
 */
export function keywordsView(model, { room, plan, editable }) {
  const keywords = plan.keywords ?? [];
  if (!keywords.length && !editable) return nothing;
  const ref = { room, plan: plan.id };
  const chips = keywords.map((keyword) => chip(model, ref, { keyword, editable }));
  return html`<div class="keywords"><span class="dim small">${model.text.keywords_label}</span>
    <div class="chips">${chips}${editable ? addField(model, ref) : nothing}</div></div>`;
}
