// Editing the home's week (administrators): its day types and which one each weekday is, saved at
// once (`weekheat/week/save`), refused when it was saved meanwhile. Weekheat then gives each room
// a plan for a new day type (its plan of the first one) and runs every room.

import { newPlanId } from '../../domain/plan-edit.js';
import { withNewType, withoutType, withTypeName, withWeekday } from '../../domain/week.js';
import { attempt } from './attempt.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../../api/messages.js').WeekJson} WeekJson */

/**
 * The home's week as shown: its draft, else as saved; null while Weekheat does not run.
 * @param {import('../store.js').State} state
 * @returns {WeekJson | null}
 */
export function weekOf(state) {
  return state.week?.week ?? state.snapshot?.week ?? null;
}

/**
 * Change the week's draft, making it from the saved week first.
 * @param {Context} ctx
 * @param {(week: WeekJson) => WeekJson} change
 */
function edit(ctx, change) {
  const { state } = ctx.store;
  const saved = state.snapshot?.week;
  if (!saved) return;
  const draft = state.week && !state.week.savedAs ? state.week : null;
  const base = draft ?? { revision: state.snapshot?.week_revision ?? '', week: saved };
  ctx.store.update({ week: { revision: base.revision, week: change(base.week), savedAs: null } });
}

/**
 * Open the week's editor, or close it (throwing its draft away).
 * @param {Context} ctx
 */
export function toggleWeek(ctx) {
  const open = ctx.store.state.ui.editingWeek;
  if (open) ctx.store.update({ week: null });
  ctx.store.updateUi({ editingWeek: !open });
}

/**
 * Change the week: rename a day type, add one, delete one, or choose a weekday's.
 * @param {Context} ctx
 * @param {WeekChange} change
 */
export function editWeek(ctx, change) {
  if (change.rename) {
    const { id, name } = change.rename;
    edit(ctx, (week) => withTypeName(week, id, name));
  } else if (change.add != null) {
    const id = newPlanId(Date.now(), crypto.getRandomValues(new Uint8Array(16)));
    edit(ctx, (week) => withNewType(week, { id, name: change.add ?? '' }));
  } else if (change.remove) {
    const id = change.remove;
    edit(ctx, (week) => withoutType(week, id));
  } else if (change.day) {
    const { day, id } = change.day;
    edit(ctx, (week) => withWeekday(week, day, id));
  }
}

/**
 * @typedef {object} WeekChange One change of the home's week.
 * @property {{id: string, name: string}} [rename] a day type's new name
 * @property {string} [add] a new day type's name
 * @property {string} [remove] the day type to delete
 * @property {{day: string, id: string}} [day] a weekday's day type
 */

/**
 * Save the week's draft. It keeps showing until the snapshot has it; refused, it stays.
 * @param {Context} ctx
 * @returns {Promise<boolean>}
 */
export async function saveWeek(ctx) {
  const draft = ctx.store.state.week;
  if (!draft || draft.savedAs || ctx.store.state.saving) return false;
  ctx.store.update({ saving: 'week' });
  let revision = '';
  const saved = await attempt(ctx, async () => {
    revision = await ctx.gateway.saveWeek(draft.revision, draft.week);
  });
  const week = saved ? { ...draft, savedAs: revision } : ctx.store.state.week;
  ctx.store.update({ saving: null, week });
  if (saved) ctx.store.updateUi({ editingWeek: false });
  return saved;
}
