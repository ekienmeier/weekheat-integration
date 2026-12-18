// The Playwright run's steps (decisions.md, round 26; T8 in docs/design.md): each does what a user
// does on the page or the card, checks what Home Assistant then holds, and leaves the demo home as
// it found it.
import { strict as assert } from 'node:assert';
import { ROOMS } from './demo-data.mjs';
import { BASE, rest } from './ha.mjs';
import { DASHBOARD } from './seed.mjs';

/**
 * @typedef {object} Run What a step works with.
 * @property {import('playwright').Page} page
 * @property {import('./browser.mjs').Variant} variant
 * @property {Record<string, string>} text the page's texts in the variant's language
 * @property {Record<string, unknown>} tokens
 * @property {import('./ha.mjs').Socket} socket
 * @property {(name: string, target?: import('playwright').Locator) => Promise<void>} shot
 */

const WAIT_MS = 20_000; // how long a write may take to reach Home Assistant
const BATHROOM = 'climate.thermostat_bathroom'; // the bathroom's only thermostat

/**
 * Wait until a check holds; raises with its last value after WAIT_MS.
 * @param {() => Promise<unknown>} read
 * @param {(value: object) => boolean} holds
 * @param {string} what for the error
 * @returns {Promise<object>}
 */
async function until(read, holds, what) {
  const deadline = Date.now() + WAIT_MS;
  let value = await read();
  while (!holds(value)) {
    if (Date.now() > deadline) throw new Error(`${what}: still ${JSON.stringify(value)}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    value = await read();
  }
  return value;
}

/**
 * Weekheat's snapshot now.
 * @param {Run} run
 * @returns {Promise<object>}
 */
async function snapshot(run) {
  return (await run.socket.first({ type: 'weekheat/subscribe' })).snapshot;
}

/**
 * A room's button on the page.
 * @param {Run} run
 * @param {string} name
 * @returns {import('playwright').Locator}
 */
const roomButton = (run, name) => run.page.locator('.room-button', { hasText: name });

/**
 * The page lists the rooms in their order; the screenshot of the whole page.
 * @param {Run} run
 */
export async function pageShowsTheRooms(run) {
  const names = await run.page.locator('.room-button h3').allInnerTexts();
  assert.deepEqual(
    names,
    ROOMS.map(({ name }) => name),
  );
  if (!run.variant.phone) await run.shot('page');
}

/**
 * A step warmer on the bathroom reaches its thermostat; *Back to plan* undoes it.
 * @param {Run} run
 */
export async function setpointReachesTheThermostat(run) {
  const setpoint = async () =>
    (await rest(run.tokens, `/api/states/${BATHROOM}`)).attributes.temperature;
  const before = await setpoint();
  await roomButton(run, 'Bathroom').click();
  await run.page.getByRole('button', { name: run.text.warmer, exact: true }).first().click();
  await until(setpoint, (value) => value !== before, 'The step warmer');
  await run.page.getByRole('button', { name: run.text.to_plan }).first().click();
  await until(setpoint, (value) => value === before, 'Back to plan');
  await roomButton(run, 'Bathroom').click();
}

/**
 * A day's button in *The next days*.
 * @param {Run} run
 * @param {number} index
 * @returns {import('playwright').Locator}
 */
const dayButton = (run, index) => run.page.locator('.day-button').nth(index);

/**
 * Choose what a day is and save it.
 * @param {Run} run
 * @param {string} pick the choice's label
 */
async function setDay(run, pick) {
  await dayButton(run, 1).click();
  await run.page.locator('.day .panel .pick', { hasText: pick }).first().click();
  await run.page.locator('.day .panel .actions .btn:not(.flat)').click();
}

/**
 * Tomorrow made like a holiday, then back to no exception; the dialog of the demo's exception.
 * @param {Run} run
 */
export async function exceptionIsSetAndRemoved(run) {
  const tomorrow = async () => (await snapshot(run)).days[1].exception;
  await setDay(run, run.text.like_holiday);
  await until(tomorrow, (exception) => exception?.kind === 'holiday', 'The exception');
  await setDay(run, run.text.no_exception);
  await until(tomorrow, (exception) => exception === null, 'No exception');
  if (!run.variant.shots || run.variant.phone) return;
  const day = run.page.locator('.day', { hasText: 'Bridge day' });
  await day.locator('.day-button').click();
  await run.shot('exception', day);
  await day.locator('.day-button').click();
}

/**
 * The living room's first start line (the workday's 06:30) in its editable chart.
 * @param {Run} run
 * @returns {Promise<{x: number, y: number}>} a spot on it
 */
async function startLine(run) {
  const chart = run.page.locator('.chart-box.editable .chart').first();
  await chart.scrollIntoViewIfNeeded();
  const box = await chart.boundingBox();
  const line = await run.page.locator('.chart-line.start').first().boundingBox();
  if (!box || !line) throw new Error('No start line in the chart');
  return { x: line.x + line.width / 2, y: box.y + box.height * 0.8 };
}

/**
 * Drag from a spot some pixels to the right: with the mouse, or held first on a touch screen.
 * @param {Run} run
 * @param {{x: number, y: number}} spot
 * @param {number} pixels
 */
async function drag(run, { x, y }, pixels) {
  if (run.variant.phone) {
    await touchDrag(run, { x, y }, pixels);
    return;
  }
  await run.page.mouse.move(x, y);
  await run.page.mouse.down();
  await run.page.mouse.move(x + pixels, y, { steps: 8 });
  await run.page.mouse.up();
}

/**
 * Hold a spot on the touch screen, then drag some pixels to the right.
 * @param {Run} run
 * @param {{x: number, y: number}} spot
 * @param {number} pixels
 */
async function touchDrag(run, { x, y }, pixels) {
  const cdp = await run.page.context().newCDPSession(run.page);
  const touch = (/** @type {string} */ type, /** @type {number} */ at) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at < 0 ? [] : [{ x: at, y }] });
  await touch('touchStart', x);
  await run.page.waitForTimeout(450); // a touch must hold 0.3 s before it drags (round 22)
  for (let step = 1; step <= 8; step++) await touch('touchMove', x + (pixels * step) / 8);
  await touch('touchEnd', -1);
}

/**
 * The living room's workday as Home Assistant holds it.
 * @param {Run} run
 * @returns {Promise<object>}
 */
async function livingRoom(run) {
  return (await snapshot(run)).rooms.find(({ name }) => name === 'Living room');
}

/**
 * Dragging the living room's 06:30 to the right and saving reaches Home Assistant; the seed's
 * plans are put back. The screenshot of the plan editor (on the phone).
 * @param {Run} run
 */
export async function draggedPlanIsSaved(run) {
  await roomButton(run, 'Living room').click();
  await run.page.locator('.tab-group button', { hasText: run.text.tab_plan }).click();
  await run.page.locator('.room .picks .pick', { hasText: 'Workday' }).click();
  if (run.variant.phone) await run.shot('plan');
  await drag(run, await startLine(run), 40);
  await run.page.locator('.save-bar .btn:not(.flat)').click();
  const start = async () => (await livingRoom(run)).plans.plans[0].periods[1].start;
  await until(start, (value) => value > '06:30', 'The dragged start');
  const { id, revision } = await livingRoom(run);
  const plans = ROOMS[0].plans;
  await run.socket.call({ type: 'weekheat/plans/save', room_id: id, revision, plans });
  await roomButton(run, 'Living room').click();
}

/**
 * The living room's dashboard cards show; the screenshot of both layouts.
 * @param {Run} run
 */
export async function cardsShow(run) {
  await run.page.goto(`${BASE}/${DASHBOARD}/heating`);
  const cards = run.page.locator('weekheat-room-card');
  await until(
    () => cards.count(),
    (count) => count === 2,
    'The cards',
  );
  await cards.nth(0).getByText('Living room').waitFor();
  await cards.nth(1).getByText('Bedroom').waitFor();
  if (run.variant.shots && !run.variant.phone) {
    await run.shot('cards', run.page.locator('hui-masonry-view #columns'));
  }
}
