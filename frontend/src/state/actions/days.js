// The day list: a day's exception form, and setting or removing its exception
// (`weekheat/exception/set`, every user). Weekheat writes the calendar event and decides the days
// again; the next snapshot shows it.

import { attempt } from './attempt.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../store.js').DayForm} DayForm */

/**
 * A day's form, filled in with its exception if it has one.
 * @param {Context} ctx
 * @param {string} date
 * @returns {DayForm}
 */
function formOf(ctx, date) {
  const day = ctx.store.state.snapshot?.days.find((each) => each.date === date);
  const exception = day?.exception;
  if (!exception) return { date, pick: 'auto', note: '' };
  const named = exception.kind === 'day_type' ? 'type' : exception.kind;
  const pick = exception.name ? `${named}:${exception.name}` : exception.kind;
  return { date, pick, note: exception.note ?? '' };
}

/**
 * Open a day's exception form, or close it.
 * @param {Context} ctx
 * @param {string} date
 */
export function toggleDay(ctx, date) {
  const open = ctx.store.state.ui.day;
  ctx.store.updateUi({ day: open?.date === date ? null : formOf(ctx, date) });
}

/**
 * Change the open form: what the day is made, or its note.
 * @param {Context} ctx
 * @param {{pick?: string, note?: string}} change
 */
export function editDay(ctx, change) {
  const open = ctx.store.state.ui.day;
  if (open) ctx.store.updateUi({ day: { ...open, ...change } });
}

/** @type {Record<string, import('../../api/messages.js').ExceptionKind>} a pick's kind */
const KINDS = { week: 'week', holiday: 'holiday', type: 'day_type', plan: 'plan' };

/**
 * The exception a form stands for; null: none.
 * @param {DayForm} form
 * @returns {import('../../api/gateway.js').ExceptionSent | null}
 */
export function exceptionOf({ pick, note }) {
  if (pick === 'auto') return null;
  const at = pick.indexOf(':');
  const kind = KINDS[at < 0 ? pick : pick.slice(0, at)] ?? 'week';
  const named = at < 0 ? {} : { name: pick.slice(at + 1) };
  const said = note.trim() ? { note: note.trim() } : {};
  return { kind, ...named, ...said };
}

/**
 * Set the open form's exception; the form closes once it is set, and stays when it is refused.
 * @param {Context} ctx
 * @returns {Promise<boolean>}
 */
export async function saveDay(ctx) {
  const form = ctx.store.state.ui.day;
  if (!form || ctx.store.state.saving) return false;
  ctx.store.update({ saving: form.date });
  const saved = await attempt(ctx, () => ctx.gateway.setException(form.date, exceptionOf(form)));
  ctx.store.update({ saving: null });
  if (saved) ctx.store.updateUi({ day: null });
  return saved;
}
