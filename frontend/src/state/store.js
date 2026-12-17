// The page's state: the last snapshot, what the page shows (the opened room, the thermostat chosen
// in each room), the setpoint being set, and a message after a failed action. Changes go through
// `update`, which tells the page to render again.

/** @typedef {import('../api/messages.js').Snapshot} Snapshot */

/**
 * @typedef {object} Setting A setpoint being set: shown at once, written after a short wait.
 * @property {string} room the room's id
 * @property {string} th the thermostat it sets; '' for the whole room
 * @property {number} value in °C
 */

/** @typedef {'control' | 'plan' | 'week'} Tab what an opened room shows */

/**
 * @typedef {object} Ui What the page shows.
 * @property {string | null} open the opened room's id
 * @property {Record<string, Tab>} tab what each opened room shows; 'control' when not set
 * @property {Record<string, string>} selected the thermostat chosen in each room; '' all
 * @property {Record<string, string>} plan the plan shown in each room's Plan view
 * @property {{room: string, plan: string, index: number} | null} period the period being edited
 * @property {Grip | null} line the chart's line under the pointer or the focus, or being dragged
 * @property {string | null} renaming the plan whose name is being edited
 * @property {{room: string, name: string, template: string} | null} adding the new-plan form
 * @property {DayForm | null} day the exception form of a day
 * @property {number} dayPage the page of the next days shown: 0 the first 7, 1 the next 7
 * @property {import('../views/control.js').Layout} layout the page's control: a dial or sliders
 * @property {boolean} arranging the rooms are being reordered (*Anordnen*)
 * @property {boolean} editingWeek the home's week is being edited
 * @property {string | null} confirming the action that asks before it acts, e.g. "schedule:<id>"
 */

/**
 * @typedef {object} Grip A line of a plan's day chart (decisions.md, round 22).
 * @property {string} room the room's id
 * @property {string} plan the plan's id
 * @property {import('../domain/chart-lines.js').LineKind} kind a period's start or temperature
 * @property {number} index the period's
 * @property {'hover' | 'pressed' | 'held'} grip under the pointer or the focus; pressed (by touch,
 *   waiting for the hold); held (it follows the pointer)
 * @property {number} from the start (minutes) or temperature (°C) when it was pressed
 * @property {number} x where it was pressed, in px from the chart's left
 * @property {number} y where it was pressed, in px from the chart's top
 * @property {number} offset how far from the line it was pressed, in px (across for a start, down
 *   for a temperature)
 */

/**
 * @typedef {object} DayForm The exception form of a day.
 * @property {string} date the day, ISO 8601
 * @property {string} pick what it is made: 'auto' (no exception), 'week' (as the week says),
 *   'holiday' (like a holiday), 'type:<name>' (like that day type) or 'plan:<name>' (that plan)
 * @property {string} note the exception's note
 */

/**
 * @typedef {object} Draft A room's plans and week being edited.
 * @property {string} revision the revision they were edited from, sent back when saving
 * @property {import('../api/messages.js').PlansJson} plans the edited plans and week
 * @property {string | null} savedAs the revision they were saved as; the draft shows until the
 *   snapshot has it
 */

/**
 * @typedef {object} WeekDraft The home's week being edited.
 * @property {string} revision the revision it was edited from, sent back when saving
 * @property {import('../api/messages.js').WeekJson} week the edited week
 * @property {string | null} savedAs the revision it was saved as; the draft shows until the
 *   snapshot has it
 */

/**
 * @typedef {object} Message Why the last action failed.
 * @property {string | null} code Weekheat's error code, which the page translates
 * @property {string} words Home Assistant's words, shown for any other error
 */

/**
 * @typedef {object} State
 * @property {Snapshot | null} snapshot the last one; null until the first arrives
 * @property {unknown} error why the subscription failed or the last snapshot did not fit; null
 * @property {Ui} ui what the page shows
 * @property {Setting | null} pending the setpoint waiting to be written, or just written
 * @property {Setting | null} drag where the dial is being dragged to
 * @property {Record<string, Draft>} drafts the plans and weeks being edited, by room id
 * @property {WeekDraft | null} week the home's week being edited
 * @property {string | null} saving the room whose plans, the day whose exception, or 'week'
 *   (the home's week) is being saved
 * @property {string[] | null} order the rooms' order just sent, shown until the snapshot has it
 * @property {Message | null} message why the last action failed
 */

/**
 * What the page shows before anything was chosen.
 * @returns {Ui}
 */
function emptyUi() {
  const rooms = { open: null, tab: {}, selected: {}, plan: {}, period: null, renaming: null };
  const plans = { adding: null, line: null };
  const page = { day: null, dayPage: 0, arranging: false, editingWeek: false, confirming: null };
  return { ...rooms, ...plans, layout: 'dial', ...page };
}

/**
 * The state before anything was received or chosen.
 * @returns {State}
 */
function emptyState() {
  return {
    snapshot: null,
    error: null,
    ui: emptyUi(),
    pending: null,
    drag: null,
    drafts: {},
    week: null,
    saving: null,
    order: null,
    message: null,
  };
}

/** The page's state and who listens to its changes. */
export class Store {
  /** An empty state. */
  constructor() {
    /** @type {State} */
    this.state = emptyState();
    /** @type {Set<() => void>} */
    this.listeners = new Set();
  }

  /**
   * Listen to changes.
   * @param {() => void} listener
   * @returns {() => void} what stops listening
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Change the state and tell the listeners.
   * @param {Partial<State>} changes
   */
  update(changes) {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach((listener) => listener());
  }

  /**
   * Change what the page shows.
   * @param {Partial<Ui>} changes
   */
  updateUi(changes) {
    this.update({ ui: { ...this.state.ui, ...changes } });
  }

  /**
   * A new snapshot: it replaces the last one and clears an error. A saved draft, a saved week and
   * a sent order go once the snapshot has them.
   * @param {Snapshot} snapshot
   */
  received(snapshot) {
    const revisions = new Map(snapshot.rooms.map((room) => [room.id, room.revision]));
    const kept = Object.entries(this.state.drafts).filter(
      ([room, draft]) => !draft.savedAs || revisions.get(room) !== draft.savedAs,
    );
    const ids = snapshot.rooms.map((room) => room.id).join();
    const order = this.state.order?.join() === ids ? null : this.state.order;
    const { week } = this.state;
    const weekKept = week?.savedAs && week.savedAs === snapshot.week_revision ? null : week;
    const drafts = Object.fromEntries(kept);
    this.update({ snapshot, error: null, drafts, week: weekKept, order });
  }

  /**
   * The subscription failed or a snapshot did not fit; the last snapshot stays shown.
   * @param {unknown} error
   */
  failed(error) {
    this.update({ error });
  }
}
