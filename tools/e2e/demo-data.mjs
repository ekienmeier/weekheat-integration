// The demo instance's made-up home (decisions.md, round 26): neutral names, no one's real data.
// The entity ids are those of tools/devha/demo/simulation.yaml.

/** The home's week: Monday to Friday a workday, the weekend its own day type. */
export const WEEK = {
  day_types: [
    { id: 'workday', name: 'Workday' },
    { id: 'weekend', name: 'Weekend' },
  ],
  weekdays: {
    mon: 'workday',
    tue: 'workday',
    wed: 'workday',
    thu: 'workday',
    fri: 'workday',
    sat: 'weekend',
    sun: 'weekend',
  },
};

/** The keyword that the family calendar's event carries. */
export const KEYWORD = 'School holiday';

/**
 * A plan from its periods, written "HH:MM temperature" or "HH:MM off".
 * @param {string} id
 * @param {string} name
 * @param {string[]} periods
 * @returns {Record<string, unknown>}
 */
function plan(id, name, periods) {
  const parsed = periods.map((period) => {
    const [start, value] = period.split(' ');
    return value === 'off' ? { start, off: true } : { start, temperature: Number(value) };
  });
  return { id, name, periods: parsed, keywords: [] };
}

/**
 * A room's plans: a workday's, a weekend's and a day off's (with the keyword), as the week uses.
 * @param {string[][]} periods the three plans' periods
 * @returns {Record<string, unknown>}
 */
function plans([workday, weekend, dayOff]) {
  return {
    plans: [
      plan('workday', 'Workday', workday),
      plan('weekend', 'Weekend', weekend),
      { ...plan('day-off', 'Day off', dayOff), keywords: [KEYWORD] },
    ],
    day_types: { workday: 'workday', weekend: 'weekend' },
    holiday: 'weekend',
    own_weekdays: {},
  };
}

/** The rooms, in the page's order: their setup and their plans. */
export const ROOMS = [
  {
    name: 'Living room',
    thermostats: [
      'climate.thermostat_living_room_sofa',
      'climate.thermostat_living_room_dining_table',
    ],
    windows: ['binary_sensor.terrace_door'],
    room_sensor: 'sensor.living_room_sensor',
    plans: plans([
      ['00:00 off', '06:30 20', '08:00 18', '16:30 21.5', '22:30 off'],
      ['00:00 off', '08:00 21', '23:00 off'],
      ['00:00 off', '07:30 21', '12:00 20', '17:00 21.5', '22:30 off'],
    ]),
  },
  {
    name: 'Bedroom',
    thermostats: ['climate.thermostat_bedroom'],
    windows: ['binary_sensor.bedroom_window'],
    plans: plans([
      ['00:00 off', '06:00 20', '07:00 off', '21:30 18', '23:00 off'],
      ['00:00 off', '08:00 20', '09:30 off', '21:30 18', '23:30 off'],
      ['00:00 off', '07:30 20', '09:00 off', '21:30 18', '23:00 off'],
    ]),
  },
  {
    name: 'Bathroom',
    thermostats: ['climate.thermostat_bathroom'],
    windows: [],
    plans: plans([
      ['00:00 off', '05:30 23', '07:30 18', '19:00 22', '22:00 off'],
      ['00:00 off', '07:00 22', '22:00 off'],
      ['00:00 off', '07:00 22', '22:00 off'],
    ]),
  },
];
