// Running an action against Home Assistant: a failure becomes the page's message (in Home
// Assistant's words, which are translated where Weekheat refuses), never an uncaught error (F4).

/**
 * Run an action; on failure keep its message for the page.
 * @param {import('../context.js').Context} ctx
 * @param {() => Promise<unknown>} action
 * @returns {Promise<boolean>} whether it succeeded
 */
export async function attempt(ctx, action) {
  try {
    await action();
    ctx.store.update({ message: null });
    return true;
  } catch (error) {
    console.warn('Weekheat:', error);
    ctx.store.update({ message: messageOf(error) });
    return false;
  }
}

/** Weekheat's error codes the page has its own words for (api/commands.py). */
const CODES = [
  'not_running',
  'unknown_room',
  'plans_changed',
  'plans_invalid',
  'week_changed',
  'week_invalid',
  'invalid_order',
  'no_calendar',
  'read_only',
  'several_days',
  'unauthorized',
];

/**
 * An error as the page shows it: Weekheat's code, and Home Assistant's message, else the text.
 * @param {unknown} error
 * @returns {import('../store.js').Message}
 */
export function messageOf(error) {
  const { message, code } = /** @type {{message?: unknown, code?: unknown}} */ (error ?? {});
  const words = typeof message === 'string' && message ? message : String(error);
  return { code: typeof code === 'string' && CODES.includes(code) ? code : null, words };
}

/**
 * Hide the message.
 * @param {import('../context.js').Context} ctx
 */
export function dismiss(ctx) {
  ctx.store.update({ message: null });
}
