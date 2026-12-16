// The messages Weekheat sends the frontend, mirrored from custom_components/weekheat/api/
// messages.py (guideline F9), and `readSnapshot`, which checks a received snapshot against them.
// frontend/tests/api/messages.test.mjs runs it over the example Python writes, so the two sides
// cannot drift apart.

/**
 * @typedef {object} Limits The heating's limits.
 * @property {number} min_c the lowest setpoint a plan may have, in °C
 * @property {number} max_c the highest setpoint, in °C
 * @property {number} step_c a plan's setpoint step, in °C
 * @property {number} off_c the setpoint that means off, in °C
 */

/**
 * @typedef {object} RoomEntities The entity ids of a room's entities; null: not (yet) there.
 * @property {string | null} climate the room's climate entity
 * @property {string | null} schedule the *Zeitplan* switch
 * @property {string | null} back_to_plan the *Zurück zum Plan* button
 */

/**
 * @typedef {'paused' | 'exercise' | 'off' | 'window' | 'warm_enough' | 'unreachable' | 'manual'
 *   | 'plan'} RoomState a room's status, in the order of precedence
 */

/**
 * @typedef {object} RoomStatus What a room shows (domain/status.py).
 * @property {RoomState} state its status
 * @property {number} setpoint_c the setpoint it shows, in °C
 * @property {number | null} current_c the room temperature in °C; null: nothing reports one
 * @property {boolean} is_heating a valve is heating
 * @property {boolean} is_manual a setpoint differs from the plan's
 * @property {number} unreachable how many thermostats cannot be reached
 */

/**
 * @typedef {object} NextChange A room's next change.
 * @property {string} at when, ISO 8601 with the offset
 * @property {number} setpoint_c the setpoint it brings, in °C
 */

/**
 * @typedef {object} ThermostatStatus What one of a room's thermostats shows (domain/status.py).
 * @property {string} entity_id the thermostat
 * @property {boolean} is_available it can be reached
 * @property {boolean} is_off its HVAC mode is off
 * @property {number | null} setpoint_c its own setpoint in °C
 * @property {number | null} current_c its own temperature in °C
 * @property {boolean} is_heating it heats
 * @property {boolean} is_manual the room was changed by hand and it is not at the plan's setpoint
 */

/**
 * @typedef {object} ThermostatMessage One of a room's thermostats.
 * @property {string} name its name in Home Assistant
 * @property {ThermostatStatus} status what it shows
 */

/**
 * @typedef {object} RoomNow What a room shows now.
 * @property {RoomStatus | null} status its status; null: nothing known yet
 * @property {number | null} plan_c the setpoint its plan wants now, in °C
 * @property {ThermostatMessage[]} thermostats its thermostats, in the room's order
 * @property {string | null} plan_today the name of today's plan
 * @property {NextChange | null} next_change its next change within the decided days
 */

/**
 * @typedef {object} PeriodJson A period as stored.
 * @property {string} start "HH:MM"
 * @property {number} [temperature] its setpoint in °C, unless it is off
 * @property {boolean} [off] the period is off
 */

/**
 * @typedef {object} PlanJson A plan as stored.
 * @property {string} id its id, which the week names
 * @property {string} name its name
 * @property {PeriodJson[]} periods its periods from 00:00 on
 * @property {string[]} [keywords] the plan is used on a day whose calendar entries have one
 */

/**
 * @typedef {object} PlansJson A room's plans and week as stored (domain/plans.py, `RoomWeek`).
 * @property {PlanJson[]} plans its plans, in the order keywords are looked for
 * @property {Record<string, string>} day_types its plan id for each of the home's day types
 * @property {string} holiday the plan id of public holidays
 * @property {Record<string, string>} own_weekdays its own plan id for single weekdays ("mon" …)
 */

/**
 * @typedef {object} DayTypeJson One of the home's day types.
 * @property {string} id its id, which the week and the rooms name
 * @property {string} name its name, e.g. "Wochentag"
 */

/**
 * @typedef {object} WeekJson The home's week (domain/week.py, `HomeWeek`).
 * @property {DayTypeJson[]} day_types its day types, the first one the default
 * @property {Record<string, string>} weekdays the day type id of each weekday ("mon" … "sun")
 */

/**
 * @typedef {object} RoomMessage A room.
 * @property {string} id the room's sub-entry id
 * @property {string} name its name
 * @property {string[]} thermostats its thermostats' entity ids
 * @property {RoomEntities} entities its entities the frontend acts on
 * @property {boolean} imported it came from weekheat-card
 * @property {boolean} heating_on its heating is on
 * @property {boolean} scheduled Weekheat runs it (*Zeitplan*)
 * @property {RoomNow} now what it shows now
 * @property {PlansJson} plans its plans and week
 * @property {string} revision the plans' revision, sent back when saving them
 */

/**
 * @typedef {object} DayLabel What is shown of a decided day (domain/day_label.py).
 * @property {'normal' | 'holiday' | 'keyword' | 'exception'} reason what makes it what it is
 * @property {string | null} words the words for it (the day type's name on a normal day, the
 *   holiday's name, the entry's title or the exception's note); null: the reason alone
 * @property {string} day_type the name of the day type the week gives it
 */

/**
 * @typedef {'week' | 'holiday' | 'day_type' | 'plan'} ExceptionKind what an exception makes of
 *   its day: as the week says, like a holiday, like a day type, or a plan
 */

/**
 * @typedef {object} ExceptionJson A day's exception (domain/exceptions.py, `ExceptionDay`).
 * @property {ExceptionKind} kind what it makes of the day
 * @property {string | null} name the day type's or plan's name; null for the other kinds
 * @property {string | null} note its note
 */

/**
 * @typedef {object} RoomDay The plan a room uses on a decided day, and why.
 * @property {string} room_id the room
 * @property {string} plan_id the plan's id in the room's plans
 * @property {'exception' | 'keyword' | 'holiday' | 'own_weekday' | 'day_type'} reason why
 * @property {string | null} keyword the keyword found, for the reason "keyword"
 */

/**
 * @typedef {object} DayMessage A decided day.
 * @property {string} date ISO 8601
 * @property {DayLabel} label what is shown of it
 * @property {ExceptionJson | null} exception its exception; null: none
 * @property {RoomDay[]} rooms each room's plan, in the rooms' order
 */

/**
 * @typedef {object} SettingsMessage What is set in *Configure*; entities by their names.
 * @property {string | null} exceptions_calendar the exceptions calendar; null: no exceptions
 * @property {string | null} holiday_calendar the holiday calendar; null: none
 * @property {string[]} keyword_calendars the keyword calendars, in order
 * @property {string | null} workday_sensor the Workday sensor; null: none
 * @property {string | null} exercise_weekday the valve exercise's weekday key; null: off
 * @property {string} exercise_time its time of day, "HH:MM"
 */

/**
 * @typedef {object} Snapshot Everything the frontend shows.
 * @property {string} version the integration's version
 * @property {boolean} running Weekheat runs
 * @property {boolean} is_admin the user is an administrator
 * @property {Limits} limits the heating's limits
 * @property {RoomMessage[]} rooms the rooms in their order
 * @property {DayMessage[]} days the decided days from today on
 * @property {WeekJson | null} week the home's week; null while Weekheat does not run
 * @property {string | null} week_revision its revision, sent back when saving it
 * @property {SettingsMessage | null} settings what is set in *Configure*; null while Weekheat
 *   does not run
 */

/**
 * A check of a value: '' when it fits, else what it should be.
 * @typedef {(value: unknown) => string} Check
 */

/** @type {Check} */
const isString = (value) => (typeof value === 'string' ? '' : 'a string');
/** @type {Check} */
const isNumber = (value) => (typeof value === 'number' ? '' : 'a number');
/** @type {Check} */
const isBoolean = (value) => (typeof value === 'boolean' ? '' : 'true or false');

/**
 * A check that also lets null through.
 * @param {Check} check
 * @returns {Check}
 */
const orNull = (check) => (value) => (value === null ? '' : check(value));

/**
 * A check of an object's fields (more fields are allowed: a newer Weekheat may send them).
 * @param {Record<string, Check>} fields
 * @returns {Check}
 */
function shape(fields) {
  return (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return 'an object';
    const record = /** @type {Record<string, unknown>} */ (value);
    const found = Object.entries(fields).map(([key, check]) => [key, check(record[key])]);
    const wrong = found.find(([, problem]) => problem);
    return wrong ? `${wrong[0]}: ${wrong[1]}` : '';
  };
}

/**
 * A check of a list whose items all pass `check`.
 * @param {Check} check
 * @returns {Check}
 */
function listOf(check) {
  return (value) => {
    if (!Array.isArray(value)) return 'a list';
    const index = value.findIndex((item) => check(item));
    return index < 0 ? '' : `[${index}] ${check(value[index])}`;
  };
}

/** The checks of a room's status. */
const STATUS = shape({
  state: isString,
  setpoint_c: isNumber,
  current_c: orNull(isNumber),
  is_heating: isBoolean,
  is_manual: isBoolean,
  unreachable: isNumber,
});

/** The checks of a thermostat. */
const THERMOSTAT = shape({
  name: isString,
  status: shape({
    entity_id: isString,
    is_available: isBoolean,
    is_off: isBoolean,
    setpoint_c: orNull(isNumber),
    current_c: orNull(isNumber),
    is_heating: isBoolean,
    is_manual: isBoolean,
  }),
});

/** The checks of what a room shows now. */
const NOW = shape({
  status: orNull(STATUS),
  plan_c: orNull(isNumber),
  thermostats: listOf(THERMOSTAT),
  plan_today: orNull(isString),
  next_change: orNull(shape({ at: isString, setpoint_c: isNumber })),
});

/**
 * A check of an object whose values all pass `check`.
 * @param {Check} check
 * @returns {Check}
 */
function recordOf(check) {
  return (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return 'an object';
    const wrong = Object.entries(value).find(([, item]) => check(item));
    return wrong ? `${wrong[0]}: ${check(wrong[1])}` : '';
  };
}

/** The checks of a room's plans: only the outline, the editors read the rest. */
const PLANS = shape({
  plans: listOf(shape({ id: isString, name: isString })),
  day_types: recordOf(isString),
  holiday: isString,
  own_weekdays: recordOf(isString),
});

/** The checks of a room. */
const ROOM = shape({
  id: isString,
  name: isString,
  thermostats: listOf(isString),
  entities: shape({
    climate: orNull(isString),
    schedule: orNull(isString),
    back_to_plan: orNull(isString),
  }),
  imported: isBoolean,
  heating_on: isBoolean,
  scheduled: isBoolean,
  now: NOW,
  plans: PLANS,
  revision: isString,
});

/** The checks of a day. */
const DAY = shape({
  date: isString,
  label: shape({ day_type: isString, reason: isString, words: orNull(isString) }),
  exception: orNull(shape({ kind: isString })),
  rooms: listOf(shape({ room_id: isString, plan_id: isString, reason: isString })),
});

/** The checks of the home's week. */
const WEEK = shape({
  day_types: listOf(shape({ id: isString, name: isString })),
  weekdays: recordOf(isString),
});

/** The checks of what is set in *Configure*. */
const SETTINGS = shape({
  exceptions_calendar: orNull(isString),
  holiday_calendar: orNull(isString),
  keyword_calendars: listOf(isString),
  workday_sensor: orNull(isString),
  exercise_weekday: orNull(isString),
  exercise_time: isString,
});

/** The checks of a snapshot. */
const SNAPSHOT = shape({
  version: isString,
  running: isBoolean,
  is_admin: isBoolean,
  limits: shape({ min_c: isNumber, max_c: isNumber, step_c: isNumber, off_c: isNumber }),
  rooms: listOf(ROOM),
  days: listOf(DAY),
  week: orNull(WEEK),
  week_revision: orNull(isString),
  settings: orNull(SETTINGS),
});

/**
 * A snapshot as received, checked against the shapes above.
 * @param {unknown} received the event's `snapshot`
 * @returns {Snapshot}
 * @throws {TypeError} naming the first field that does not fit
 */
export function readSnapshot(received) {
  const problem = SNAPSHOT(received);
  if (problem) throw new TypeError(`Weekheat's snapshot does not fit: ${problem}`);
  return /** @type {Snapshot} */ (received);
}
