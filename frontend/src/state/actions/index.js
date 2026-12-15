// The actions bound to a context: what the views call on an event (guideline F7).

import { dismiss } from './attempt.js';
import { editDay, saveDay, toggleDay } from './days.js';
import { moveRoom, toggleArranging } from './order.js';
import { dragTo, endDrag, setTarget, stepTarget, WRITE_DELAY } from './control.js';
import { addPeriod, deletePeriod, setName, setOff, setStart, stepPeriod } from './periods.js';
import {
  addPlan,
  chooseTab,
  choosePlan,
  discard,
  removePlan,
  rename,
  save,
  setAdding,
  setDayPlan,
  toggleAdding,
  togglePeriod,
} from './plans.js';
import {
  backToPlan,
  selectThermostat,
  toggleHeating,
  toggleRoom,
  toggleScheduled,
} from './rooms.js';

/**
 * The actions of a context; `reload` loads the page again.
 * @param {import('../context.js').Context} ctx
 * @param {() => void} reload
 * @returns {import('../view-model.js').Actions}
 */
export function bindActions(ctx, reload) {
  return {
    reload,
    dismiss: () => dismiss(ctx),
    ...controlActions(ctx),
    ...planActions(ctx),
    ...periodActions(ctx),
    toggleDay: (date) => toggleDay(ctx, date),
    editDay: (change) => editDay(ctx, change),
    saveDay: () => void saveDay(ctx),
    toggleArranging: () => toggleArranging(ctx),
    moveRoom: (id, places) => void moveRoom(ctx, id, places),
  };
}

/**
 * The control's actions of a context.
 * @param {import('../context.js').Context} ctx
 * @returns {Omit<import('../view-model.js').BaseActions, 'reload' | 'dismiss'>}
 */
function controlActions(ctx) {
  return {
    toggleRoom: (id) => toggleRoom(ctx, id),
    select: (room, th) => selectThermostat(ctx, room, th),
    step: (control, steps) => stepTarget(ctx, control, steps),
    setTo: (setting) => setTarget(ctx, setting, WRITE_DELAY.step),
    drag: (setting) => dragTo(ctx, setting),
    endDrag: (cancelled) => endDrag(ctx, cancelled),
    toggleHeating: (id) => void toggleHeating(ctx, id),
    toggleScheduled: (id) => void toggleScheduled(ctx, id),
    backToPlan: (id) => void backToPlan(ctx, id),
  };
}

/**
 * The period editor's actions of a context.
 * @param {import('../context.js').Context} ctx
 * @returns {import('../view-model.js').PeriodActions}
 */
function periodActions(ctx) {
  return {
    togglePeriod: (period) => togglePeriod(ctx, period),
    stepPeriod: (period, steps) => stepPeriod(ctx, period, steps),
    setStart: (period, minute) => setStart(ctx, period, minute),
    setOff: (period, off) => setOff(ctx, period, off),
    addPeriod: (plan) => addPeriod(ctx, plan),
    deletePeriod: (period) => deletePeriod(ctx, period),
  };
}

/**
 * The editors' actions of a context.
 * @param {import('../context.js').Context} ctx
 * @returns {import('../view-model.js').PlanActions}
 */
function planActions(ctx) {
  return {
    chooseTab: (id, tab) => chooseTab(ctx, id, tab),
    choosePlan: (id, plan) => choosePlan(ctx, id, plan),
    rename: (plan) => rename(ctx, plan),
    setName: (plan, name) => setName(ctx, plan, name),
    setDayPlan: (id, choice) => setDayPlan(ctx, id, choice),
    toggleAdding: (id, template) => toggleAdding(ctx, id, template),
    setAdding: (change) => setAdding(ctx, change),
    addPlan: () => void addPlan(ctx),
    removePlan: (id, plan) => void removePlan(ctx, id, plan),
    discard: (id) => discard(ctx, id),
    save: (id) => void save(ctx, id),
  };
}
