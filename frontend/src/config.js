// The room card's options (its YAML): their defaults, and the check Home Assistant asks cards to
// make (guideline F8). An invalid configuration throws, and Home Assistant shows the message in
// place of the card.

/** @typedef {import('./views/control.js').Layout} Layout */

/**
 * @typedef {object} CardConfig The room card's options.
 * @property {string} type "custom:weekheat-room-card"
 * @property {string} room the room's id ('' until one is picked in the card editor)
 * @property {Layout} layout one dial, or sliders
 */

/** @type {Layout[]} the layouts a card can have */
export const LAYOUTS = ['dial', 'sliders'];

/**
 * The card's options with their defaults; throws if they are invalid.
 * @param {Record<string, unknown>} config the card's YAML
 * @returns {CardConfig}
 */
export function cardConfig(config) {
  if (!config || typeof config !== 'object') throw new Error('Weekheat: the card needs options.');
  const settings = { type: 'custom:weekheat-room-card', room: '', layout: 'dial', ...config };
  if (typeof settings.room !== 'string') throw new Error('Weekheat: room must be a room id.');
  if (!LAYOUTS.includes(/** @type {Layout} */ (settings.layout)))
    throw new Error('Weekheat: layout must be "dial" or "sliders".');
  return /** @type {CardConfig} */ (settings);
}
