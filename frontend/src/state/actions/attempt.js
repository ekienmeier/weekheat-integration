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

/**
 * The words of an error: Home Assistant's message, else the error's text.
 * @param {unknown} error
 * @returns {string}
 */
export function messageOf(error) {
  const message = /** @type {{message?: unknown}} */ (error ?? {}).message;
  return typeof message === 'string' && message ? message : String(error);
}

/**
 * Hide the message.
 * @param {import('../context.js').Context} ctx
 */
export function dismiss(ctx) {
  ctx.store.update({ message: null });
}
