// Tests of frontend/src/state/actions/order.js and the rooms' order (T7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindActions } from '../../src/state/actions/index.js';
import { moved, moveRoom } from '../../src/state/actions/order.js';
import { roomsInOrder } from '../../src/state/selectors.js';
import { contextWith, SNAPSHOT } from './helpers.mjs';
import { SHELL } from './helpers.mjs';

/** The example snapshot with three rooms: a, b and c. */
const THREE = {
  ...SNAPSHOT,
  rooms: ['a', 'b', 'c'].map((id) => ({ ...SNAPSHOT.rooms[0], id, name: id.toUpperCase() })),
};

/**
 * A context on the three rooms.
 * @returns {ReturnType<typeof contextWith>}
 */
function setUp() {
  const made = contextWith();
  made.ctx.store.received(THREE);
  return made;
}

/**
 * The room ids as shown.
 * @param {import('../../src/state/context.js').Context} ctx
 * @returns {string[]}
 */
function shown(ctx) {
  return roomsInOrder(ctx.store.state).map((room) => room.id);
}

test('a room moves up or down, never past an end', () => {
  assert.deepEqual(moved(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']);
  assert.deepEqual(moved(['a', 'b', 'c'], 'a', 1), ['b', 'a', 'c']);
  assert.equal(moved(['a', 'b', 'c'], 'a', -1), null);
  assert.equal(moved(['a', 'b', 'c'], 'c', 1), null);
  assert.equal(moved(['a', 'b'], 'x', 1), null);
});

test('arranging closes the opened room, and Done ends it', () => {
  const { ctx } = setUp();
  const actions = bindActions(ctx, SHELL);
  actions.toggleRoom('a');
  actions.toggleArranging();
  assert.deepEqual([ctx.store.state.ui.arranging, ctx.store.state.ui.open], [true, null]);
  actions.toggleArranging();
  assert.equal(ctx.store.state.ui.arranging, false);
});

test('a move shows at once, is sent, and goes once the snapshot has it', async () => {
  const { ctx, gateway } = setUp();
  assert.equal(await moveRoom(ctx, 'b', -1), true);
  assert.deepEqual(gateway.calls, [['order', ['b', 'a', 'c']]]);
  assert.deepEqual(shown(ctx), ['b', 'a', 'c']);
  ctx.store.received(THREE);
  assert.deepEqual(shown(ctx), ['b', 'a', 'c']);
  const [first, second, third] = THREE.rooms;
  ctx.store.received({ ...THREE, rooms: [second, first, third] });
  assert.equal(ctx.store.state.order, null);
  assert.equal(await moveRoom(ctx, 'b', -1), false);
});

test('a refused move goes back, and a room the order does not name comes last', async () => {
  const { ctx, gateway } = setUp();
  gateway.failing = Object.assign(new Error('meanwhile'), { code: 'invalid_order' });
  assert.equal(await moveRoom(ctx, 'c', -1), false);
  assert.equal(ctx.store.state.order, null);
  assert.equal(ctx.store.state.message?.code, 'invalid_order');
  ctx.store.update({ order: ['c', 'a'] });
  assert.deepEqual(shown(ctx), ['c', 'a', 'b']);
});
