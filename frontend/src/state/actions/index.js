// The actions bound to a context: what the views call on an event (guideline F7).

import { dismiss } from './attempt.js';
import { editDay, saveDay, toggleDay } from './days.js';
import { editWeek, saveWeek, toggleWeek } from './week.js';
import { moveRoom, toggleArranging } from './order.js';
import { dragTo, endDrag, setTarget, stepTarget, WRITE_DELAY } from './control.js';
import { hoverLine, keyLine, moveLine, pressLine, releaseLine } from './lines.js';
import { addPeriod, deletePeriod, setName, setOff, setStart, stepPeriod } from './periods.js';
import {
  addPlan,
  changeKeyword,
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

/** Weekheat's page in Home Assistant's integrations' settings (decisions.md, round 14). */
export const SETTINGS_PATH = '/config/integrations/integration/weekheat';

/**
 * Show the page's control as a dial or sliders, and keep the choice in this browser.
 * @param {import('../context.js').Context} ctx
 * @param {Shell} shell
 * @param {import('../../views/control.js').Layout} layout
 */
function chooseLayout(ctx, shell, layout) {
  ctx.store.updateUi({ layout });
  shell.rememberLayout?.(layout);
}

/**
 * @typedef {object} Shell What the actions ask of the element that shows them.
 * @property {() => void} reload load the page again (after an update of Weekheat)
 * @property {(path: string) => void} navigate go to another page of Home Assistant
 * @property {(layout: import('../../views/control.js').Layout) => void} [rememberLayout] keep the
 *   page's layout for the next visit; the room card has none
 */

/**
 * The actions of a context.
 * @param {import('../context.js').Context} ctx
 * @param {Shell} shell
 * @returns {import('../view-model.js').Actions}
 */
export function bindActions(ctx, shell) {
  return {
    reload: shell.reload,
    openPage: (id) => shell.navigate(`/weekheat?room=${encodeURIComponent(id)}`),
    openSettings: () => shell.navigate(SETTINGS_PATH),
    chooseLayout: (layout) => chooseLayout(ctx, shell, layout),
    dismiss: () => dismiss(ctx),
    ...controlActions(ctx),
    ...planActions(ctx),
    ...periodActions(ctx),
    ...lineActions(ctx),
    ...dayActions(ctx),
  };
}

/**
 * The day chart's line actions of a context (decisions.md, round 22).
 * @param {import('../context.js').Context} ctx
 * @returns {import('../view-model.js').LineActions}
 */
function lineActions(ctx) {
  return {
    hoverLine: (line) => hoverLine(ctx, line),
    pressLine: (line, press) => pressLine(ctx, line, press),
    moveLine: (to) => moveLine(ctx, to),
    releaseLine: (options) => releaseLine(ctx, options),
    keyLine: (line, steps) => keyLine(ctx, line, steps),
  };
}

/**
 * The day list's, the room order's and the home week's actions of a context.
 * @param {import('../context.js').Context} ctx
 * @returns {import('../view-model.js').DayActions}
 */
function dayActions(ctx) {
  return {
    toggleDay: (date) => toggleDay(ctx, date),
    showDayPage: (page) => ctx.store.updateUi({ dayPage: page }),
    editDay: (change) => editDay(ctx, change),
    saveDay: () => void saveDay(ctx),
    toggleArranging: () => toggleArranging(ctx),
    moveRoom: (id, places) => void moveRoom(ctx, id, places),
    toggleWeek: () => toggleWeek(ctx),
    editWeek: (change) => editWeek(ctx, change),
    saveWeek: () => void saveWeek(ctx),
  };
}

/**
 * The control's actions of a context.
 * @param {import('../context.js').Context} ctx
 * @returns {Omit<import('../view-model.js').BaseActions, 'reload' | 'dismiss' | 'openPage'
 *   | 'openSettings' | 'chooseLayout'>}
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
    changeKeyword: (ref, change) => changeKeyword(ctx, ref, change),
    ...draftActions(ctx),
  };
}

/**
 * The actions of a context that add, delete, save or throw away plans.
 * @param {import('../context.js').Context} ctx
 * @returns {Pick<import('../view-model.js').PlanActions, 'toggleAdding' | 'setAdding' | 'addPlan'
 *   | 'removePlan' | 'discard' | 'save'>}
 */
function draftActions(ctx) {
  return {
    toggleAdding: (id, template) => toggleAdding(ctx, id, template),
    setAdding: (change) => setAdding(ctx, change),
    addPlan: () => void addPlan(ctx),
    removePlan: (id, plan) => void removePlan(ctx, id, plan),
    discard: (id) => discard(ctx, id),
    save: (id) => void save(ctx, id),
  };
}
