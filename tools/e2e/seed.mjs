// The demo instance's data, made afresh for each run (decisions.md, round 26): what was there is
// removed (Weekheat, Workday, the local calendars, the dashboard), then created again through
// Home Assistant's own flows and Weekheat's WebSocket commands, as a user's clicks would.
import { KEYWORD, ROOMS, WEEK } from './demo-data.mjs';
import { rest, Socket } from './ha.mjs';

const REMOVED = ['weekheat', 'workday', 'local_calendar']; // the integrations made afresh
/** The dashboard with the room cards, by its address. */
export const DASHBOARD = 'weekheat-demo';
const CALENDARS = { exceptions: 'Exceptions', family: 'Family' }; // the local calendars

/**
 * Run a config flow (or a sub-entry flow) through its forms; its last answer.
 * @param {Record<string, unknown>} tokens
 * @param {{path: string, start: Record<string, unknown>}} flow
 * @param {Record<string, unknown>[]} forms the answers, form by form
 * @returns {Promise<object>}
 */
async function runFlow(tokens, { path, start }, forms) {
  let answer = await rest(tokens, path, { body: start });
  for (const form of forms) {
    answer = await rest(tokens, `${path}/${answer.flow_id}`, { body: form });
  }
  const done = answer.type === 'create_entry' || answer.reason === 'reconfigure_successful';
  if (!done) throw new Error(`${path}: ${JSON.stringify(answer)}`);
  return answer;
}

/**
 * Start a config flow of an integration.
 * @param {string} handler
 * @returns {{path: string, start: Record<string, unknown>}}
 */
const configFlow = (handler) => ({ path: '/api/config/config_entries/flow', start: { handler } });

/**
 * Remove the integrations' entries of an earlier run.
 * @param {Record<string, unknown>} tokens
 * @param {Socket} socket
 */
async function removeEntries(tokens, socket) {
  const entries = await socket.call({ type: 'config_entries/get' });
  for (const entry of entries.filter(({ domain }) => REMOVED.includes(domain))) {
    const path = `/api/config/config_entries/entry/${entry.entry_id}`;
    await rest(tokens, path, { method: 'DELETE' });
  }
}

/**
 * Remove the dashboard of an earlier run.
 * @param {Socket} socket
 */
async function removeDashboard(socket) {
  const dashboards = await socket.call({ type: 'lovelace/dashboards/list' });
  const found = dashboards.find(({ url_path: path }) => path === DASHBOARD);
  if (found) await socket.call({ type: 'lovelace/dashboards/delete', dashboard_id: found.id });
}

/**
 * Workday for Austria with English holiday names, and the two local calendars.
 * @param {Record<string, unknown>} tokens
 */
async function createSources(tokens) {
  const english = { country_settings: { language: 'en_US' } };
  await runFlow(tokens, configFlow('workday'), [{ country: 'AT' }, english]);
  for (const name of Object.values(CALENDARS)) {
    await runFlow(tokens, configFlow('local_calendar'), [{ calendar_name: name }]);
  }
}

/**
 * The entity id of a state with a name.
 * @param {Record<string, unknown>} tokens
 * @param {string} name
 * @returns {Promise<string>}
 */
async function entityNamed(tokens, name) {
  const states = await rest(tokens, '/api/states');
  const found = states.find((state) => state.attributes.friendly_name === name);
  if (!found) throw new Error(`No entity named ${name}`);
  return found.entity_id;
}

/**
 * Weekheat itself: its day settings and the valve exercise; its entry id.
 * @param {Record<string, unknown>} tokens
 * @returns {Promise<string>}
 */
async function createWeekheat(tokens) {
  const days = {
    workday_sensor: await entityNamed(tokens, 'Workday Sensor AT'),
    exceptions_calendar: await entityNamed(tokens, CALENDARS.exceptions),
    keyword_calendars: [await entityNamed(tokens, CALENDARS.family)],
  };
  const exercise = { exercise_weekday: 'sat', exercise_time: '13:00' };
  const answer = await runFlow(tokens, configFlow('weekheat'), [{}, days, exercise]);
  return answer.result.entry_id;
}

/**
 * A room: added with its name and thermostats, then its windows and room sensor set; its id.
 * @param {{tokens: Record<string, unknown>, socket: Socket}} ha
 * @param {string} entryId
 * @param {(typeof ROOMS)[number]} room
 * @returns {Promise<string>}
 */
async function createRoom({ tokens, socket }, entryId, room) {
  const path = '/api/config/config_entries/subentries/flow';
  const added = { name: room.name, thermostats: room.thermostats };
  await runFlow(tokens, { path, start: { handler: [entryId, 'room'] } }, [added]);
  const found = await socket.call({ type: 'config_entries/subentries/list', entry_id: entryId });
  const roomId = found.find(({ title }) => title === room.name).subentry_id;
  const sensor = room.room_sensor ? { room_sensor: room.room_sensor } : {};
  const changed = { thermostats: room.thermostats, windows: room.windows, ...sensor };
  await runFlow(tokens, { path, start: { handler: [entryId, 'room'], subentry_id: roomId } }, [
    changed,
  ]);
  return roomId;
}

/**
 * Weekheat's snapshot once it runs with every room.
 * @param {Socket} socket
 * @returns {Promise<object>}
 */
async function snapshotWithRooms(socket) {
  for (let tries = 0; tries < 30; tries++) {
    const event = await socket.first({ type: 'weekheat/subscribe' }).catch(() => null);
    if (event?.snapshot?.rooms?.length === ROOMS.length) return event.snapshot;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('Weekheat did not start with its rooms');
}

/**
 * The home's week, the rooms' plans and their order.
 * @param {Socket} socket
 * @param {string[]} roomIds in ROOMS' order
 */
async function savePlans(socket, roomIds) {
  const before = await snapshotWithRooms(socket);
  await socket.call({ type: 'weekheat/week/save', revision: before.week_revision, week: WEEK });
  const snapshot = await snapshotWithRooms(socket); // the week changes the rooms' revisions
  for (const [index, room] of ROOMS.entries()) {
    const revision = snapshot.rooms.find(({ id }) => id === roomIds[index]).revision;
    const message = { room_id: roomIds[index], revision, plans: room.plans };
    await socket.call({ type: 'weekheat/plans/save', ...message });
  }
  await socket.call({ type: 'weekheat/rooms/order', room_ids: roomIds });
}

/**
 * The first Monday to Friday at least `days` days from today, as "YYYY-MM-DD".
 * @param {number} days
 * @returns {string}
 */
export function weekdayAfter(days) {
  const day = new Date();
  day.setDate(day.getDate() + days);
  while (day.getDay() === 0 || day.getDay() === 6) day.setDate(day.getDate() + 1);
  const month = String(day.getMonth() + 1).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${String(day.getDate()).padStart(2, '0')}`;
}

/**
 * The day after a date, as "YYYY-MM-DD".
 * @param {string} date
 * @returns {string}
 */
function dayAfter(date) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

/** The dates of the keyword event and of the exception. */
export const DATES = { keyword: weekdayAfter(2), exception: weekdayAfter(5) };

/**
 * The family calendar's "School holiday" and an exception: a bridge day like the weekend.
 * @param {Record<string, unknown>} tokens
 * @param {Socket} socket
 */
async function createDays(tokens, socket) {
  const event = {
    entity_id: await entityNamed(tokens, CALENDARS.family),
    summary: KEYWORD,
    start_date: DATES.keyword,
    end_date: dayAfter(DATES.keyword),
  };
  await rest(tokens, '/api/services/calendar/create_event', { body: event });
  const exception = { kind: 'day_type', name: 'Weekend', note: 'Bridge day' };
  await socket.call({ type: 'weekheat/exception/set', date: DATES.exception, exception });
}

/**
 * The dashboard "Heating": the living room's card with the dial, the bedroom's with sliders.
 * @param {Socket} socket
 * @param {string[]} roomIds in ROOMS' order
 */
async function createDashboard(socket, roomIds) {
  const dashboard = { url_path: DASHBOARD, title: 'Heating', icon: 'mdi:radiator' };
  await socket.call({ type: 'lovelace/dashboards/create', ...dashboard, mode: 'storage' });
  const cards = [
    { type: 'custom:weekheat-room-card', room: roomIds[0], layout: 'dial' },
    { type: 'custom:weekheat-room-card', room: roomIds[1], layout: 'sliders' },
  ];
  const view = { title: 'Heating', path: 'heating', type: 'masonry', cards };
  await socket.call({
    type: 'lovelace/config/save',
    url_path: DASHBOARD,
    config: { views: [view] },
  });
}

/**
 * Make the demo home afresh.
 * @param {Record<string, unknown>} tokens
 */
export async function seed(tokens) {
  const socket = await Socket.open(tokens);
  await removeEntries(tokens, socket);
  await removeDashboard(socket);
  await createSources(tokens);
  const entryId = await createWeekheat(tokens);
  const roomIds = [];
  for (const room of ROOMS) roomIds.push(await createRoom({ tokens, socket }, entryId, room));
  await savePlans(socket, roomIds);
  await createDays(tokens, socket);
  await createDashboard(socket, roomIds);
  socket.close();
}
