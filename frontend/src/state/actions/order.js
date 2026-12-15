// *Anordnen*: an administrator moves a room up or down. Each move is sent at once
// (`weekheat/rooms/order`) and shows at once; the snapshot then confirms it.

import { roomsInOrder } from '../selectors.js';
import { attempt } from './attempt.js';

/** @typedef {import('../context.js').Context} Context */

/**
 * Start reordering the rooms, or stop. Opened rooms close while reordering.
 * @param {Context} ctx
 */
export function toggleArranging(ctx) {
  const { ui } = ctx.store.state;
  ctx.store.updateUi({ arranging: !ui.arranging, open: null });
}

/**
 * The order with one room moved some places; null when it cannot move that way.
 * @param {string[]} ids
 * @param {string} id
 * @param {number} places -1 up, 1 down
 * @returns {string[] | null}
 */
export function moved(ids, id, places) {
  const from = ids.indexOf(id);
  const to = from + places;
  if (from < 0 || to < 0 || to >= ids.length) return null;
  const rest = ids.filter((each) => each !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}

/**
 * Move a room up (-1) or down (1), and send the new order.
 * @param {Context} ctx
 * @param {string} id
 * @param {number} places
 * @returns {Promise<boolean>}
 */
export async function moveRoom(ctx, id, places) {
  const order = moved(
    roomsInOrder(ctx.store.state).map((room) => room.id),
    id,
    places,
  );
  if (!order) return false;
  ctx.store.update({ order });
  const sent = await attempt(ctx, () => ctx.gateway.setOrder(order));
  if (!sent && ctx.store.state.order === order) ctx.store.update({ order: null });
  return sent;
}
