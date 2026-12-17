// Tests of frontend/src/state/actions/lines.js: dragging the day chart's lines into the room's
// draft (decisions.md, round 22) (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EDIT_RANGE } from '../../src/domain/chart-lines.js';
import { bindActions } from '../../src/state/actions/index.js';
import { HOLD_MS } from '../../src/state/actions/lines.js';
import { isDirty, plansOf } from '../../src/state/drafts.js';
import { contextWith, roomIn, SHELL, SNAPSHOT } from './helpers.mjs';

/** The example room's Werktag: Off, 06:00 21, 07:00 17, 17:00 21, 21:00 18, 22:00 Off. */
const WORKING = SNAPSHOT.rooms[0].plans.plans[0];

/** The start of its 07:00 period, and the temperature of its 06:00 one. */
const START = { room: 'bad', plan: WORKING.id, kind: /** @type {const} */ ('start'), index: 2 };
const TEMP = { room: 'bad', plan: WORKING.id, kind: /** @type {const} */ ('temp'), index: 1 };

/**
 * A spot on an editable chart one pixel per minute wide and 100 px high.
 * @param {number} x
 * @param {number} y
 * @returns {import('../../src/domain/chart-lines.js').Spot}
 */
function at(x, y) {
  return { x, y, width: 1440, height: 100, range: EDIT_RANGE };
}

/**
 * Bound actions on the example snapshot.
 * @returns {{ctx: import('../../src/state/context.js').Context,
 *   actions: import('../../src/state/view-model.js').Actions}}
 */
function setUp() {
  const { ctx } = contextWith();
  return { ctx, actions: bindActions(ctx, SHELL) };
}

/**
 * A period of the Werktag as shown now.
 * @param {import('../../src/state/context.js').Context} ctx
 * @param {number} index
 * @returns {import('../../src/api/messages.js').PeriodJson}
 */
function periodIn(ctx, index) {
  const plan = plansOf(ctx.store.state, roomIn(ctx)).plans.find((each) => each.id === WORKING.id);
  return /** @type {import('../../src/api/messages.js').PlanJson} */ (plan).periods[index];
}

test('a mouse holds a start at once; it follows, without a jump, in quarter hours', () => {
  const { ctx, actions } = setUp();
  actions.pressLine(START, { spot: at(425, 50), touch: false });
  assert.equal(ctx.store.state.ui.line?.grip, 'held');
  actions.moveLine(at(500, 70));
  assert.equal(periodIn(ctx, 2).start, '08:15');
  actions.moveLine(at(0, 70));
  assert.equal(periodIn(ctx, 2).start, '06:15');
  actions.releaseLine({ revert: false });
  assert.equal(ctx.store.state.ui.line, null);
  assert.equal(isDirty(ctx.store.state, roomIn(ctx)), true);
});

test('a touch holds after a moment; a small move before that keeps it', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx, actions } = setUp();
  actions.pressLine(START, { spot: at(425, 50), touch: true });
  actions.moveLine(at(428, 52));
  assert.equal(ctx.store.state.ui.line?.grip, 'pressed');
  assert.equal(periodIn(ctx, 2).start, '07:00');
  context.mock.timers.tick(HOLD_MS);
  assert.equal(ctx.store.state.ui.line?.grip, 'held');
});

test('a touch that moves before the hold lets the line go: the page scrolls', (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx, actions } = setUp();
  actions.pressLine(START, { spot: at(425, 50), touch: true });
  actions.moveLine(at(425, 80));
  assert.equal(ctx.store.state.ui.line, null);
  context.mock.timers.tick(HOLD_MS);
  assert.equal(ctx.store.state.ui.line, null);
});

test('a top edge follows the pointer in steps within the limits; a cancel puts it back', () => {
  const { ctx, actions } = setUp();
  actions.pressLine(TEMP, { spot: at(400, 30), touch: false });
  actions.moveLine(at(400, 25.7));
  assert.equal(periodIn(ctx, 1).temperature, 22.5);
  actions.moveLine(at(400, -1000));
  assert.equal(periodIn(ctx, 1).temperature, 30);
  actions.releaseLine({ revert: true });
  assert.equal(periodIn(ctx, 1).temperature, 21);
  actions.pressLine(START, { spot: at(425, 50), touch: false });
  actions.moveLine(at(500, 70));
  actions.releaseLine({ revert: true });
  assert.equal(periodIn(ctx, 2).start, '07:00');
});

test('hovering shows a line, once; letting go of a hovered line keeps it', () => {
  const { ctx, actions } = setUp();
  actions.hoverLine(START);
  const shown = ctx.store.state.ui.line;
  assert.equal(shown?.grip, 'hover');
  actions.hoverLine(START);
  assert.equal(ctx.store.state.ui.line, shown);
  actions.releaseLine({ revert: false });
  assert.equal(ctx.store.state.ui.line, shown);
  actions.hoverLine(null);
  assert.equal(ctx.store.state.ui.line, null);
});

test('a hover does not replace a pressed line; a period that is gone is not pressed', () => {
  const { ctx, actions } = setUp();
  actions.hoverLine(null);
  actions.pressLine(TEMP, { spot: at(0, 0), touch: false });
  actions.hoverLine(START);
  assert.equal(ctx.store.state.ui.line?.kind, 'temp');
  actions.pressLine({ ...TEMP, index: 40 }, { spot: at(0, 0), touch: false });
  assert.equal(ctx.store.state.ui.line?.index, 1);
});

test('the keyboard moves a start by quarter hours and a temperature by steps', () => {
  const { ctx, actions } = setUp();
  actions.keyLine(START, 1);
  assert.equal(periodIn(ctx, 2).start, '07:15');
  actions.keyLine(TEMP, -1);
  assert.equal(periodIn(ctx, 1).temperature, 20.5);
  actions.keyLine({ ...START, index: 0 }, 1);
  assert.equal(periodIn(ctx, 0).start, '00:00');
  actions.keyLine({ ...START, room: 'nowhere' }, 1);
});
