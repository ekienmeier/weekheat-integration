# Decisions

What was decided for Weekheat Integration and why, in the order it was decided. Open questions are at
the end; an answer moves its question up into a dated section.

## 2026-12-14: Start

1. **Why an integration.** weekheat-card keeps its configuration inside the card, on whatever
   dashboard the card sits on. Home Assistant's own place for configuration is Settings → Devices &
   services, and only an integration can use it. An integration also ends the card's workarounds: the
   room directory that administrators' cards publish for other users (frontend system data),
   re-importing blueprints after an update, and reading automation configurations, which only
   administrators may do.
2. **Own repository.** HACS gives a repository one type, and weekheat-card is a dashboard plugin.
   Local `~/dev/weekheat-integration`, GitHub `ekienmeier/weekheat-integration`, public, MIT. Domain
   `weekheat`, shown in Home Assistant as "Weekheat"; the project is called "Weekheat Integration".
3. **The frontend lives here.** The integration loads its own frontend into Home Assistant (a page in
   the sidebar, a card per room for dashboards), so one install is enough. It starts from a copy of
   the card's code (plan editor, dial, day list, the domain logic).
4. **weekheat-card is frozen:** fixes only, until the switch-over. The planned card per room (one card
   for each room's section on a dashboard) is built here, not in weekheat-card. Until then, the card's
   `rooms:` option shows one room per card.
5. **Test instance.** Development runs against a second Home Assistant in Docker on the development
   machine with simulated thermostats; the live instance is only read until the switch-over.
   Condition: the test instance must not interfere with the live one. So it gets a bridge network with
   one mapped port (no host network, hence no discovery of real devices over mDNS or SSDP), a fresh
   configuration with only the integrations it needs, no credentials or data from the live system,
   and its files in the git-ignored `.devha/`.
6. **Python tests run locally** in a project-local virtual environment made by `uv` (nothing
   system-wide), and in CI.
7. **Order:** this repository, then the scope (round 1 below), then the coding guidelines (Python
   based on hue-scp's code rules, JavaScript on weekheat-card's guidelines), then code.
8. **Behaviour.** weekheat-card's `docs/design.md` and its blueprint tests describe what Weekheat does
   (periods, manual changes, windows, room sensor, heating switch, valve exercise, Home Assistant
   restarts). The integration keeps that behaviour unless a decision here changes it.
9. **Switch-over room by room**, the bedroom first: a room is imported from its automation, and the
   automation is turned off when the integration takes the room over.
10. **Conventions from weekheat-card:** German and English (the configuration forms through Home
    Assistant's translation files), versions as in weekheat-card's README (*Versioning*), GitHub
    releases named exactly like their tag (`vX.Y.Z`), installed through HACS as a custom repository.

## 2026-12-14: Scope (round 1)

All ten suggestions accepted.

1. **Logic.** The integration does all of it in Python: the day decision, applying the periods,
   windows and doors, the room sensor, the heating switch, the valve exercise, catching up after
   Home Assistant starts. The three blueprints, the day script and the state helpers retire after the
   switch-over.
   *Why: this is what ends the re-imports, the state helpers and the room directory.*
2. **Plans.** The integration stores the plans itself (with the room, in Home Assistant's storage)
   instead of as `schedule` helpers. They are imported from the helpers at the switch-over; the
   helpers are deleted afterwards, after asking.
   *Why: an integration has no proper way to create or edit helpers, and the plans belong
   to the room. The helper list no longer holds a "Badezimmer Werktag" for each plan.*
3. **A room is a device**, with a room climate entity: its current temperature (room sensor, or the
   thermostats'), its setpoint (setting it is a manual change until the next period, for all of the
   room's thermostats), and heat/off (the heating switch). Plus a few sensors: today's plan, the next
   change and its temperature, the room's status (plan, manual, window open, off, paused). The home is
   one more device with today's and tomorrow's day (working or free, the reason, the plan).
   The exact entities: round 2. *Why: Home Assistant's own tile and thermostat cards then work for a
   room, and automations can use the room's state.*
4. **Day sources stay as they are**, outside Weekheat: the Workday sensor, the holiday calendar, the
   Local Calendar with the exceptions (an exception can also be added in Home Assistant's own
   calendar), the keyword calendars.
   Weekheat only points to them.
5. **Where configuration lives.** Settings → Devices & services → Weekheat → *Configure*: the day
   settings (Workday sensor, exceptions and holiday calendars, keyword calendars, keyword rules) and
   the valve exercise. *+ Add room*: the name and the thermostats. A room's *Reconfigure*: its
   thermostats, windows and doors with the delay, the room sensor with the margin. Plans and the week
   stay in the frontend, because Home Assistant's forms cannot show a day chart.
6. **Frontend.** A "Weekheat" page in the sidebar for every user: all rooms, the day list with the
   exceptions, and for administrators the plan and week editors. A Weekheat room card for dashboards.
   No settings page in the frontend; its links lead to Devices & services.
7. **Rights as today.** Every user sees everything, sets thermostats, switches a room's heating and
   sets exceptions; plans, the week and the configuration are for administrators. The frontend talks
   to the integration's own WebSocket commands, which check the user.
8. **Migration.** Setting up the integration finds the rooms made from the room blueprint and the
   day script, and offers to import them. Imported rooms start paused. A room is taken over when it
   is activated, which turns its automation off (the dialog says so).
9. **Minimum Home Assistant version:** the one in use when the work starts (2026.12), so newer
   features such as sub-entries for rooms can be used freely. (Lowered to 2026.10 the same day,
   see *Minimum version lowered*.)
   *Why: it is for this home first, and HACS shows the requirement to others.*
10. **Test thermostats.** The test instance gets simulated heat-only thermostats that behave like
    the real ones (one setpoint, 5 to 30 °C, a current temperature that follows the setpoint slowly,
    one that can be made unavailable), plus window contacts and a room sensor. Built from Home
    Assistant's own Generic Thermostat and helpers in the test instance's configuration.
    A small fake thermostat integration in the test instance only where Generic Thermostat behaves
    too differently (e.g. to make one unavailable).

## 2026-12-14: What Home Assistant shows (round 2)

All eleven suggestions accepted. Entity names follow Home Assistant's system language (German
here), with English translations.

1. **A device per room**, named like the room ("Badezimmer"), in the area of the same name when there
   is one (all four rooms have one, Wohnzimmer too), otherwise in none.
2. **The room's climate entity**, named like the room. Current temperature: the room sensor, else the
   thermostats' average. Setpoint: what the room wants now (plan or manual change; the average while
   the thermostats differ). Modes heat and off: the heating switch. Heating or idle: current below
   setpoint, because the HomeKit valves always report "heating". Setting it is a manual change for all
   of the room's thermostats until the next period.
   *Why: Home Assistant's tile and thermostat cards then work for the whole room.*
3. **The room's sensors:** *Status* (plan, manual, window open, off, paused, unreachable), *Plan
   heute* (the plan's name), *Nächste Änderung* (a time) and *Nächste Temperatur*.
4. **The room's controls:** a button *Zurück zum Plan* (ends a manual change), and a switch *Zeitplan*
   (off: Weekheat leaves the room alone, like pausing its automation today; shown as a configuration
   entity).
5. **Windows:** a binary sensor *Fenster* per room with windows: open once the delay has passed, so it
   shows what Weekheat reacts to.
6. **The home device "Weekheat"** with the sensors *Heute* and *Morgen* (working day or free day) and
   *Grund heute* and *Grund morgen* (weekend, the holiday's name, an exception's note, a keyword).
   A keyword's plan (e.g. Homeoffice) shows in each room's *Plan heute*.
7. **A calendar "Weekheat"** with the decided days ahead as all-day events ("Freier Tag · Christtag",
   "Werktag · Homeoffice"), read-only. Home Assistant's calendar page and calendar card then show the
   day list. Exceptions are still entered in the exceptions calendar.
8. **Problems go to Repairs** (Settings → Repairs) when an administrator has to fix them: a configured
   entity that no longer exists, a missing calendar, a skipped valve exercise. The frontend shows only
   what matters when using a room (a thermostat that cannot be reached).
   *Why: it is Home Assistant's place for this, and it replaces the card's banners.*
9. **Logbook:** every write by Weekheat appears in the room's logbook with its reason ("20 °C:
   Werktag, 17:30–21:30", "5 °C: Fenster offen").
   *Why: "Why is it cold in here?" can then be answered in Home Assistant itself.*
10. **Diagnostics:** *Download diagnostics* on the integration and on each room gives its
    configuration, plans and last decisions, for finding faults.
11. **Coding guidelines:** the draft in [coding-guidelines.md](coding-guidelines.md) is adopted.
    Its choices: 100 columns in Python and JavaScript (as in the card's code that is copied), `mypy
    --strict`, at least 95 % test coverage with every flow at 100 %, and hue-scp's rule tests
    (function and file sizes, docstrings, layers, the rule of three).

## 2026-12-14: Minimum version lowered

Round 1, point 9 is changed: the minimum Home Assistant version is **2026.10** instead of 2026.12.
*Why:* Home Assistant's test harness (`pytest-homeassistant-custom-component`) has had no release
since 2026-10-25; its newest one brings 2026.10.4. With 2026.10 as the minimum, the oldest
supported version is the one the tests run on. The minimum goes up when a newer feature is needed
or the harness catches up.

## 2026-12-14: The domain logic (round 3)

All nine suggestions accepted. The plan is in [design.md](design.md), *Code → Domain*.

1. **Plans without gaps.** A plan always covers 00:00–24:00 (it starts at 00:00, each period runs
   until the next). The import fills a gap in a schedule helper with the period before it (a plan
   not starting at 00:00 starts with Off). *Accepted.* Why: the card already writes plans
   this way; a gap ("nothing scheduled, leave the setpoint alone") only exists for helpers edited
   by hand, and it makes every rule ask "is there a temperature at all?".
2. **One plan, one day.** A plan has one list of periods for every weekday. The import takes
   Monday's blocks (as the card's plan view does) and names the plans whose weekdays differ in the
   import dialog. *Accepted.* Why: the week already says which plan a weekday uses; seven
   days inside a plan are a second, hidden week.
3. **Matching a day's plan name** (from an exception "Plan: Homeoffice" or a keyword rule) against
   a room's plans: equal when the names are equal ignoring case, accents, spaces and punctuation, so
   "Homeoffice" finds "Home office" and "home-office". The fallback "a plan whose name ends with it,
   if only one does" goes. *Accepted.* Why: the fallback exists for entity ids that keep an
   old room name, which plans in Weekheat's storage do not have; "Werktag" still never picks
   "Kurzer Werktag".
4. **Saved setpoints by thermostat.** While a window is open or the room sensor holds the valves
   closed, the setpoints to give back are kept per thermostat (not as a list by position), so the
   fingerprint `_th` goes. A thermostat added meanwhile gets the plan's temperature when the room
   is released; a removed one is forgotten. *Accepted.* Why: the list and the fingerprint
   only fit a 255-character helper; by thermostat, a changed list cannot give a setpoint to the
   wrong valve.
5. **The room's status and its order** (the *Status* sensor, round 2 point 3): paused, valve
   exercise, off, window open, warm enough (the room sensor holds the valves closed), unreachable
   (at least one thermostat), manual, plan; the first that applies is shown. *Accepted,
   which adds "valve exercise" and "warm enough" to round 2's list.* Why: the card shows both
   today; "heating" moves to the climate entity's heating/idle instead of being a status.
6. **A manual change while the room is held.** Setting the room's setpoint while a window is open
   or the room sensor holds the valves closed replaces the setpoint that comes back afterwards; the
   valves stay at 5 °C. With the heating switched off, setting a setpoint is refused with a message
   ("Heizung ist aus"). *Zurück zum Plan* works the same way (it replaces the saved setpoint with
   the plan's). *Accepted.* Why: today a change by hand while the window is open is
   overwritten when it closes, which feels like Weekheat ignoring you; the room entity now makes
   such a change easy.
7. **Fixed values instead of settings:** the room sensor's hold time (10 min between two switches)
   and the settle time (30 s to confirm a setpoint) become constants, not form fields.
   *Accepted.* Why: nobody has changed the defaults, and round 1 point 5 lists only the
   delay and the margin for a room.
8. **Applied late after a restart:** instead of a persistent notification, the write's logbook
   entry says so ("21 °C, verspätet: Home Assistant lief um 06:00 nicht"), and the room's
   diagnostics keep it. *Accepted.* Why: it needs no action (so no Repairs issue, round 2
   point 8), and the logbook is where round 2 point 9 puts every write with its reason.
9. **Timers instead of the 15-minute tick:** the runtime wakes at each room's next change (from
   `next_change`) and at midnight, and on every state change it listens to; a 15-minute tick stays
   only as a safety net that retries failed writes. *Accepted.* Why: without schedule
   helpers nothing announces a period's start any more; a timer does it on the minute, and the
   tick keeps today's safety net.

## 2026-12-14: Storage (round 4)

All seven suggestions accepted. The plan is in [design.md](design.md), *Code → Storage*.

1. **One store for the home.** All rooms' plans, weeks and memories are in one file,
   `.storage/weekheat`, by the room's sub-entry id. *Accepted.* Why: a plan can be copied
   from another room, the import writes all rooms at once, and diagnostics read one file; a home
   has a handful of rooms, so the file stays small.
2. **The memory survives restarts.** A room's memory (the setpoints last applied, the saved ones
   while held, the room sensor's last switch) is stored: at once when a window or the room sensor
   starts or ends a hold, otherwise at most 10 seconds after a run changed it. *Accepted.*
   Why: without it a restart would write every room's plan setpoint again (undoing manual
   changes) and forget the setpoints an open window must give back; the card's state helper did
   the same.
3. **The heating switch and *Zeitplan* are stored with the room**, not as entities' restored
   states. *Accepted.* Why: they decide what Weekheat writes, so they must be known before
   the entities exist, and they must not get lost when an entity is renamed or disabled.
4. **Plan ids are random**, made once (Home Assistant's ULIDs), and never change; the week refers
   to plans by id. *Accepted.* Why: a renamed plan keeps its place in the week, and two
   plans may briefly have names that compare equal while being edited.
5. **Periods are stored readably**: `{"start": "06:00", "temperature": 21}`, Off as
   `{"start": "22:00", "off": true}`. *Accepted.* Why: diagnostics and a look into
   `.storage` then read like the plan view; the domain still counts in minutes.
6. **What the import takes from weekheat-card** (offered when the integration is set up, round 1
   point 8): from each room automation the name, thermostats, windows with the delay and the room
   sensor with the margin; its schedule helpers as plans (Monday's blocks, gaps filled, the room's
   name taken off the plan's name), the week and the free-day plan; the heating switch's current
   state (the `input_boolean` is not followed afterwards); and the state helper's setpoints, so a
   manual change or an open window carries over. From the day script its inputs, from the room
   automations the valve exercise's day, time and wait. Not taken: the room hold, the settle time
   and the language (fixed or from Home Assistant now). *Accepted.* Why: a taken-over room
   then behaves the same in its first minute; the helpers stay until they are deleted after
   asking (round 1, point 2).
7. **Removing a room** (deleting its sub-entry) deletes its plans, week and memory too.
   *Accepted.* Why: a sub-entry cannot be restored, so the plans would be left behind with
   nothing to refer to them; copying a plan to another room first keeps it.

## 2026-12-14: The runtime (round 5)

All six suggestions accepted. The plan is in [design.md](design.md), *Code → Runtime*.

1. **How far ahead the days are decided.** The runtime keeps today and the next 7 days decided
   (for the rooms, *Heute*/*Morgen* and the next change); the calendar "Weekheat" decides any
   other range when Home Assistant asks for it. *Accepted.* Why: one `calendar.get_events`
   call for 8 days is cheap every 15 minutes, and a calendar card looking at next month still
   gets an answer.
2. **Writes within a room one after another**, each waiting up to 30 s for the thermostat to
   report it (as the room blueprint does); rooms write at the same time. *Accepted.* Why:
   it is what runs today without trouble on the Aqara valves over HomeKit; a room has at most a
   few thermostats, so it costs seconds.
3. **One logbook entry per run and room**, naming every write and its reason ("Badezimmer:
   21 °C – Werktag, ab 06:00"; "5 °C – Fenster offen"; "verspätet" after a restart), not one per
   thermostat. *Accepted.* Why: the logbook stays readable, and a thermostat that did not
   report its setpoint is named in the same entry.
4. **The import is offered twice:** while setting Weekheat up, when the card's room automations
   are found (a list to tick), and afterwards as *Import from weekheat-card* in *Configure*, as
   long as some are left. *Accepted.* Why: the switch-over goes room by room (round 1,
   point 9), so rooms not imported at first must still be importable later.
5. **Taking a room over** (switching its *Zeitplan* on the first time, from the frontend or from
   Home Assistant's own switch) turns the room's automation off. That is a write to the live Home
   Assistant, done only by this switch. *Accepted.* Why: two controllers on one thermostat
   would fight; round 1 point 8 already decided that activating a room takes it over, this only
   confirms that Home Assistant's switch does it too, not just the frontend's dialog.
6. **A configured entity that is gone** (a thermostat, window, room sensor or calendar deleted or
   renamed) raises a Repairs issue once Home Assistant has started; the room keeps running with
   the rest. *Accepted.* Why: round 2 point 8 puts such problems in Repairs, and H7 says a
   missing part must never stop the heating.

## 2026-12-14: Flows, the import and the entities (round 6)

All ten suggestions accepted. The plan is in [design.md](design.md), *Code → Surfaces*.

1. **Finding weekheat-card's setup.** The automations made from a blueprint file named
   `weekheat_room.yaml` (in any folder; here `ekienmeier/`) and the script from `weekheat_day.yaml`,
   read from what Home Assistant has loaded (the automations' own configuration,
   `schedule.get_schedule` for the plans, the helpers' states), never from YAML or `.storage`
   files. *Accepted.* Why: these are Home Assistant's public ways in, and the blueprint's
   folder depends on where it was imported.
2. **Setting up.** Confirm; then, if card rooms are found, one form *Import from weekheat-card*:
   every room ticked, and "day settings and valve exercise from the card" ticked. If none are
   found or that box is cleared, the day settings form follows. Imported rooms start paused (round
   1, point 8). *Accepted.* Why: for this home setup is one click, and nothing heats
   differently until a room's *Zeitplan* is switched on.
3. **Day settings without required fields.** The Workday sensor and the exceptions calendar may be
   left empty: without Workday, Monday to Friday are working days and there are no holidays;
   without an exceptions calendar there are no exceptions. *Accepted.* Why: Weekheat then
   runs right after setup even where Workday or a Local Calendar is not set up yet; that is how it
   already behaves before *Configure* has been saved.
4. ***Configure* is a menu:** *Day settings*, *Valve exercise*, and *Import from weekheat-card*
   (only while card rooms are left to import). *Accepted.* Why: three short forms
   instead of one long one, and the import stays reachable for the room-by-room switch-over
   (round 5, point 4).
5. ***+ Add room*:** a name and the thermostats (only those not already in a Weekheat room). The
   room gets the starter plans (Werktag, Freier Tag) and *Zeitplan* on, unless one of its
   thermostats is still run by a card automation that is on: then it starts paused, and the form
   says why. *Accepted.* Why: a new room heats at once, but never fights the card.
6. **A room's *Reconfigure*:** one form with thermostats, windows and their delay, room sensor and
   margin. Saving reloads Weekheat (every room restarts in about a second, the memory is stored).
   *Accepted.* Why: one way to apply every change, already tested (*Runtime*); a
   reconfiguration is rare.
7. **Entity ids from the room's name:** the device is the room, so `climate.schlafzimmer`,
   `sensor.schlafzimmer_status`, `switch.schlafzimmer_zeitplan` and so on; their unique ids come
   from the sub-entry, so renaming a room or an entity keeps its history. *Suggestion: so.*
   Why: Home Assistant's usual naming (`has_entity_name`); nothing in the live Home Assistant
   clashes with it.
8. **Order:** the flows and the import first, then the entities platform by platform (climate and
   *Zeitplan* first), then the frontend. *Accepted.* Why: without the flows no room exists
   outside the tests, and the import is the switch-over's first step.
9. **Trying the import:** the test instance gets weekheat-card's blueprints (copied from the frozen
   repository) and two rooms made with them on simulated thermostats, so the import runs end to end
   there, never against the live Home Assistant. Tests also use the shapes read from the live one,
   without personal data. *Accepted.* Why: the live Home Assistant stays read only, and
   the card's real blueprints are what the import must understand.
10. **The card's leftovers:** after a room is taken over, its schedule helpers, state helper and
    (switched off) automation stay. Once every card room is taken over, a Repairs issue lists them
    with links; the user deletes them, Weekheat does not. *Accepted.* Why: round 1
    point 2 says "after asking", and deleting another integration's helpers is not something an
    integration can do cleanly; a list is safe and enough for a handful of items.

## 2026-12-15: The frontend (round 7)

All ten suggestions accepted, point 6 changed: rooms can be reordered from the start. The plan is
in [design.md](design.md), *Code → Frontend*.

1. **Loading.** One bundle in the integration, served by it: the sidebar page "Weekheat"
   (`/weekheat`, icon `mdi:radiator`, for every user) and, loaded on every page, the room card, so
   no dashboard resource has to be added. *Accepted.* Why: one install brings everything
   (round 1, point 3), and an update of the integration updates the frontend with it.
2. **One snapshot from Weekheat.** The frontend subscribes to one WebSocket command and gets
   everything it shows (rooms with their status, next change and today's plan; plans and week; the
   decided days with their labels), sent again whenever something changes. It decides nothing the
   runtime decides. *Accepted.* Why: one truth for the entities, the page and the card
   (guideline D3); the card's room directory, its reading of automations and its own day decision
   all end.
3. **Writing.** The room's setpoint, heat/off, *Zurück zum Plan*, *Zeitplan* and one thermostat on
   its own go through Home Assistant's actions on the entities (every user). Plans and the week go
   through `weekheat/plans/save` (administrators), saved per room as a whole and refused if someone
   saved the room meanwhile. Exceptions go through `weekheat/exception/set` (every user): Weekheat
   writes the calendar event itself and decides the days again at once. *Accepted.* Why: the
   rights stay as today (round 1, point 7), the title format lives in one place
   (`domain/exceptions.py`), and an exception shows on the page and the sensors within a second
   instead of at the next 15-minute decision. *Follow-up* (the owner): the administrator-only rule
   for plans and the week should go later, after its consequences are thought through (see
   *Later*).
4. **What is copied from weekheat-card.** Its domain code for editing (periods, plans, dial,
   picker, time and number formatting), the texts, the store and drafts, and the views (control,
   dial, slider, plan chart and periods, week, days, picker). Left behind: everything for the
   blueprints and helpers (room setup, settings, room directory, their banners). The copy keeps the
   card's look. *Accepted.* Why: the card's UI is tested and in daily use; what is left
   behind is now done by Devices & services.
5. **The page:** the rooms as collapsible rows (as on the card: the room's control, *Plan*, *Woche*),
   then the day list. Settings are a link per room to its device in Devices & services, and one to
   Weekheat's *Configure*. *Accepted.* Why: the card's layout, without the settings that moved
   to Home Assistant's forms (round 1, point 6).
6. **Room order:** by name. *Changed* (the owner): rooms can be reordered from the start, see
   round 8, point 1. Why of the suggestion: Home Assistant has no order for sub-entries, and the card's order came from its YAML,
   which no longer exists.
7. **The room card** (`custom:weekheat-room-card`): one option, the room (picked in the card
   editor); it shows the room's control (dial, or sliders as a card option), status and *Zurück zum
   Plan*, and today's plan chart; plans are edited only on the page (a link "Plan" opens the page at
   that room). *Accepted.* Why: a card per room for each room's dashboard section (round 1,
   point 4), small enough for a section; editing belongs on the page.
8. **Days ahead: 14** in the day list, as on the card (today and the next 13), with an exception
   set by tapping a day. The runtime decides 14 days instead of 8. *Accepted.* Why: the
   card's users know two weeks; deciding 6 more days costs one longer calendar read every 15
   minutes.
9. **Build and tests:** pnpm, esbuild and Lit as in the card; `node --test` for the frontend's
   domain and state (domain at least 90 %); the built bundle committed and checked by
   `tools/check.sh` and CI (which gets Node 22 and pnpm); a Playwright run against the test instance
   for the page and the card, by hand before each release. *Accepted.* Why: the card's
   proven setup and guidelines F1–F8; the browser run needs the test instance, which CI does not
   have.
10. **Order of work:** the WebSocket commands and the snapshot (Python, tested) first; then the
    page with the rooms and the day list; then the plan and week editors; then the room card. The
    live Home Assistant is switched over only after you tried everything in the test instance, room
    by room, the bedroom first (round 1, point 9). *Accepted.* Why: each step is usable on
    its own, and the switch-over gets its own short plan when the frontend is done.

## 2026-12-15: Reordering and the frontend's coding guidelines (round 8)

All five suggestions accepted; section 7 of [coding-guidelines.md](coding-guidelines.md) is adopted.

1. **Reordering rooms.** Weekheat stores the order of its rooms (a list of room ids, new rooms at
   the end). On the page, an administrator switches to *Anordnen* and moves a room with up and down
   buttons; the page, the room card's room picker and the snapshot all use this order. Dragging
   can be added later. *Accepted.* Why: buttons work with a keyboard, a screen reader and a
   touch screen, and WCAG 2.2 (criterion 2.5.7) asks for a way without dragging anyway; who may
   reorder follows the rights decision in *Later*.
2. **The frontend's guidelines.** Section 7 of [coding-guidelines.md](coding-guidelines.md) is
   rewritten as a draft (marked *draft*): weekheat-card's JavaScript, card, security,
   accessibility and text rules, plus new ones for Lit elements, the sidebar panel, the WebSocket
   contract between Python and JavaScript, a bundle that is loaded twice and a bundle the browser
   still has from before an update; T7 and T8 for the frontend's tests; the tools in *Tools*.
   *Accepted:* adopted. Why: the Python rules were adopted before the first line of
   Python; the frontend gets the same before its first line.
3. **Stricter types than the card:** `tsc --checkJs` with `strict: true` (the card has `false`);
   the copied code gets its types fixed as it is copied. *Accepted.* Why: the frontend now
   handles data from a contract (round 7, point 2), where a missing field should fail the check,
   not the page.
4. **Lit linting:** `eslint-plugin-lit`, `eslint-plugin-wc` and `eslint-plugin-lit-a11y` besides
   the card's ESLint setup. *Accepted.* Why: they catch Lit's own mistakes (bindings,
   reserved names, elements defined twice) and accessibility mistakes in templates that the card's
   rules cannot see; all through pnpm with the one-week rule.
5. **Where the frontend lives:** `package.json` at the repository's root, the sources in
   `frontend/src/`, the tests in `frontend/tests/`, the bundle built to
   `custom_components/weekheat/frontend/weekheat.js` (committed). *Accepted.* Why: the
   integration folder holds only what Home Assistant loads; one `tools/check.sh` runs both sides.

## 2026-12-15: `__init__.py` wires the frontend's API

Guideline A2 is amended: `__init__.py` may import `api/`, only to set it up (the WebSocket
commands and the sidebar page); every other surface still never imports another, and the layer
test allows exactly this pair. *Why:* Home Assistant calls only `__init__.py` when Weekheat starts,
so it is the one place that can register them; moving the API into `runtime/` instead would mix
the frontend's message formats into the layer that runs the heating. Chosen by the owner.

## 2026-12-15: The icon (round 9)

The owner noticed that Weekheat has no icon yet (Devices & services shows a placeholder); it must
have one before the first release. All five suggestions accepted.

1. **Where the icon lives.** In the integration itself: `custom_components/weekheat/brand/`
   with `icon.png` (256 × 256) and `icon@2x.png` (512 × 512). Home Assistant 2026.10's `brands`
   integration serves a custom integration's own `brand/` folder (checked in its code:
   `Integration.has_branding`, `_serve_from_custom_integration`; `logo.png` and the dark variants
   fall back to `icon.png`). *Accepted,* and no pull request to home-assistant/brands.
   Why: the minimum version is 2026.10 anyway, the icon ships with each release, and nothing
   depends on someone else's review. *Checked 2026-12-15 on the clean instance:* the Marketplace
   (HACS in Home Assistant 2026.12) shows "icon not available" before installing. Once installed,
   it uses `/api/brands/integration/weekheat/icon.png`, which serves our `brand/` folder. Before
   installing, it asks `https://brands.home-assistant.io/marketplace/weekheat/icon.png`; per the
   brands repository's README, that site reads the `brand/` folder of an integration's latest
   release, so it answers 404 until the first release. Whether it also covers custom repositories
   (not only the Marketplace's own list) is to be seen after `0.1.0`.
   *Tried and dropped 2026-12-15:* a calendar or a clock in the top right corner, behind the
   weekend's lower fins (in a light blue-grey outline, also larger). The owner: they look odd next
   to the colourful radiator. The icon stays as it is.
2. **The motif.** A radiator whose seven fins have different heights, like a week's bars: one fin
   per day, the weekend's two lower. *Accepted.* Why: it says both halves of the name
   (heat, week), matches the sidebar's `mdi:radiator`, and stays readable at 32 px. Others
   considered: a flame over seven day marks (flames suggest gas, not radiators); the card's dial
   with week ticks (too fine at small sizes).
3. **Colours.** Warm orange to red fins on a transparent background, no text, one version for light
   and dark themes (only if it reads badly on dark, a `dark_icon.png`). *Accepted.* Why:
   heating's usual colours, and Home Assistant shows icons on both backgrounds.
   *Changed by the owner after the first preview:* each fin's colour follows its height, the
   tallest red, the shortest blue (stops blue, light blue, orange, red, so that no fin is the grey
   between blue and orange); the lower pipe and the feet blue-grey.
4. **How it is made.** A small script (`tools/brand.py`) draws the icon from a few numbers (the
   fins' heights, the colours) with Pillow, which the project's `.venv` already has, and writes
   both PNGs; a test checks that `brand/` holds them in the right sizes. The owner sees a preview
   before it is committed. *Accepted.* Why: the
   icon can be changed and rebuilt by anyone, and nothing new is installed on the Pi.
5. **A logo too?** No separate `logo.png` for now; it falls back to the icon. *Accepted.*
   Why: Home Assistant shows the logo only in a few places, and a wordmark can follow later.

## 2026-12-15: Versions and releases (round 10)

The owner wants semantic versions, an early version for the live installation and 1.0.0 once it is
stable enough. This fills in round 1, point 10 (versions as in weekheat-card's README) for the
integration. Points 1, 2, 3, 5 and 6 accepted as suggested; point 4 changed by the owner.

1. **The first version is `0.1.0`.** *Accepted.* Why: below 1.0 a minor version is a feature and a
   patch a fix, so the first complete release is 0.1.0; `0.0.1` would read as a fix to nothing.
2. **No pre-release suffix** (no `-alpha.1`). *Accepted.* Why: such a version is a GitHub
   pre-release, which HACS hides unless "show beta versions" is on, so updates would not show on
   the live installation; below 1.0 already says "not stable yet".
3. **The numbers below 1.0.** Minor (0.x.0): a new feature or a visible change on the page, the
   card or the entities. Patch (0.x.y): a fix. Changes to docs, tests or `tools/` alone get no
   version. Unlike the card, an update never loses data below 1.0 either: stored rooms and plans
   are migrated. *Accepted.* Why: from the first install it runs the real heating.
4. **1.0.0 and after.** 1.0.0 once all of these hold: every room of the live installation runs on
   Weekheat and weekheat-card's leftovers are deleted; a few weeks of everyday use without a fix;
   the storage format and the entity ids are settled; the climate entity's `native_*` names are
   done (*Later*); the README says what Weekheat is, in a light and slightly humorous tone, with
   up-to-date screenshots of its screens (the page, the card in both layouts, the setup and
   options forms, the entities). *Changed by the owner:* the screenshots and the "what this is"
   section are added (Why: people skip integrations whose screenshots do not show what they get),
   and the rule on updates reads: **every update migrates by itself wherever it can (storage,
   config entries, entities); a manual step only when no migration can do it, and the release
   notes say exactly what to do.** After 1.0 the major version goes up when an update can break
   what someone set up: a removed or renamed entity, option, card option or action, or a manual
   step. The screenshots are taken with Playwright from the test instance (never the live one),
   kept in `docs/screenshots/`, and taken again in each release whose screens changed; whether
   HACS shows the README's images is checked with the first release.
5. **A release.** The same version in `manifest.json`, `pyproject.toml` and
   `frontend/src/version.js` (a test checks all three); `pnpm run build`; `tools/check.sh`; the
   Playwright pass on the page and the card (round 7, point 9), with light and dark themes by
   eye; a commit `… (x.y.z)`, a tag `vx.y.z` and a GitHub release named like the tag with short
   notes. `tools/release.py X.Y.Z` sets the three versions. *Accepted.*
6. **No CHANGELOG file:** the GitHub release notes are the history, and HACS shows them with an
   update. *Accepted.*

## 2026-12-15: A clean install as any user (round 11)

The owner wants to install Weekheat exactly as anyone else would, in a test instance; the live
Home Assistant instead moves over from weekheat-card. All seven suggestions accepted.

1. **A second test instance, `clean`**, beside the development one: `tools/devha.py clean …`,
   its files in `.cleanha/`, port 8125, the same isolation (bridge network, one port, simulated
   thermostats, nothing from the live system). Nothing of the repository is mounted. *Why:* a
   mounted folder hides what a clean install finds (a file missing in the release, a wrong
   `hacs.json`).
2. **Installed through HACS**, as the README will say: the owner signs HACS in to GitHub once
   (a code in the browser; it is their account), then adds the custom repository, downloads
   Weekheat, restarts and adds the integration. The README's install section is written from
   these steps; the manual install (copying the folder) gets a sentence but is not the tested way.
3. **The version:** without a release HACS offers the newest commit of `main`, so the clean
   install is tried before `0.1.0` is tagged, and again with the release.
4. **Starting over:** `clean up` sets up Home Assistant like the development instance (user
   `dev`, German, Europe/Vienna, simulated thermostats) and puts HACS's files in place; after the
   owner's HACS sign-in, `clean save` keeps that state (without Weekheat) as the base, and
   `clean reset` goes back to it, so the Weekheat part can be repeated before each release without
   signing in again.
5. **The first run by hand:** the owner installs and sets up Weekheat while the logs are
   watched; then the steps become a Playwright run, which also takes the README's screenshots
   (round 10, point 4).
6. **A migration rehearsal:** `clean up --card` mirrors the live system as a user would have built
   it: weekheat-card from its GitHub release through HACS, its blueprints imported, four rooms
   with schedule and state helpers, the day and exercise scripts, made-up plans on simulated
   thermostats; then Weekheat through HACS, importing and taking over the rooms one by one, the
   bedroom first. The live system's shape is known from earlier reads; its data is not copied
   (round 6, point 9).
7. **Order:** the clean instance (points 1 to 4), the owner's first run (5), the release tooling
   (round 10, point 5) and `0.1.0`; the migration rehearsal (6) before the live installation.

## 2026-12-15: HACS is now Home Assistant's Marketplace

Found while building the clean instance (round 11): Home Assistant 2026.12 (the live version) has
HACS built in as the integration **Marketplace**, set up by itself. Its loader no longer loads a
`custom_components/hacs` ("now part of Home Assistant as 'marketplace'") and hands an old HACS
installation's data to the Marketplace; the live Home Assistant's HACS was taken over that way.
2026.10 (the minimum version) does not have it yet. The Marketplace still reads `hacs.json`, still
takes custom repositories, and needs a GitHub connection for them (browsing its catalog works
without one). So round 1, point 10 and round 11, points 2 to 4 hold with "the Marketplace" for
"HACS": `clean up` puts no HACS in place, the owner connects the Marketplace to GitHub once, and
the README names the Marketplace first and HACS for Home Assistant before it. Round 10, point 2
holds too: the Marketplace prefers pre-releases only where its switch *Pre-release* is on.

## 2026-12-15: Day types, the global week and keywords on plans (round 12)

The owner found the keyword rules (a text field "keyword: plan" in *Configure*) confusing: the line
only works if rooms happen to have a plan of that name, which is set somewhere else, and "free day"
ties the plans to one idea of the week. Worked out together over several messages; the result
replaces the working day / free day model of the card (round 1, round 3, points 2 and 3, the day
decision of `days.py`). To be built before any installation test (round 11 waits for it).

1. **Day types and the global week.** The home has day types, *Wochentag* and *Wochenende* to start
   with, more can be added (e.g. "Kurzer Schultag"), and one week layout: each weekday has a day
   type (Mo–Fr Wochentag, Sa–So Wochenende). Edited on the page by administrators, above the rooms.
   A day type in use by a weekday cannot be deleted.
2. **Each room** has its plans, the plan it uses for each day type, its holiday plan, and
   optionally its own plan for single weekdays (*eigener Plan* in its *Woche* tab, with a way back
   to *wie die Woche*). A room with its own complete week has changed all seven days. A new day
   type uses each room's plan of the first day type until another is picked.
3. **Keywords belong to plans.** A plan can carry keywords ("Verwenden, wenn im Kalender steht:"),
   edited as chips in the plan's editor. There are no global keyword rules and no name matching
   between keywords and plans. One plan can carry several keywords and also be a day type's or the
   holiday plan (e.g. "Wochenende" with `ferien` and `schulfrei`).
4. **The plan a room uses on a day,** the first that applies: an exception for the date (by hand),
   a keyword (the room's first plan, in its order, with a keyword in the calendar that day), a
   holiday (the room's holiday plan), the room's own plan for the weekday, the global week (the
   weekday's day type, then the room's plan for it). There is no weekend rule: the week says what
   each weekday is, and a keyword or a holiday beats it on any day, a keyword also beats a holiday.
   *Why:* a "Geschäftsreise" on a Saturday must work, and homes whose days off are not Saturday and
   Sunday need no different idea of a free day.
5. **Matching keywords:** whole words, compared like plan names (no case, hyphens, spaces or
   accents): "Mama krank" matches `krank`, "Krankenhausbesuch" does not, "Home Office" =
   "Home-Office" = "homeoffice". An event counts on every day it covers, all-day or timed, in the
   keyword calendars (still chosen in *Configure*). A late entry is noticed within 15 minutes
   (the README says so).
6. **Holidays** come from the holiday calendar (an event that day) or the Workday sensor (no
   workday on one of its working weekdays); its idea of the weekend is no longer used. A holiday
   on a weekend day is still a holiday.
7. **Exceptions by hand** choose: *Wie die Woche* (steps 4 and 5 of point 4 only), *Wie ein
   Feiertag*, *Wie ein <day type>* (the room's plan for that type), or *Plan: <name>* (rooms
   without such a plan go on as if there was no exception), each with a note. Titles in the
   exceptions calendar: "Wie die Woche", "Feiertag", "Tag: <day type>", "Plan: <name>"; the card's
   "Werktag" / "Working day" / "Arbeitstag" are read as *Wie die Woche*, "Freier Tag" / "Free day" /
   "Wochenende" / "Weekend" as *Wie ein Feiertag*.
8. **What Home Assistant shows:** without a home-wide working or free day, the home device's
   *Heute* and *Morgen* say why a day is special: *Normal*, *Feiertag*, *Stichwort*, *Ausnahme*
   (the day type when normal, the holiday's name, the event's title or the note in *Grund heute* /
   *Grund morgen*). The calendar "Weekheat" shows e.g. "Wochentag", "Feiertag · Christtag",
   "Stichwort · krank". Each room's "today's plan" sensor says what the room does. Opening a day
   in the page's day list shows each room's plan and why.
9. **The card import** translates without changing behaviour: the layout from the Workday sensor's
   working weekdays; per room the plan most of those weekdays use for *Wochentag*, its free-day
   plan for *Wochenende* and holidays, its own weekdays where its week differs; a rule with a plan
   becomes that keyword on each room's plan of that name, a rule without a plan the keyword on
   each room's free-day plan; the day script's calendars stay the keyword calendars. Checked
   against the live Home Assistant (read only, 2026-12-15): four rooms, each with "Werktag" and
   "Wochenende", the Schlafzimmer also "Home-Office"; weeks Mo–Fr Werktag, Sa–So Wochenende;
   Workday Mo–Fr. It becomes: Mo–Fr Wochentag, Sa–So Wochenende; every room Wochentag → Werktag,
   Wochenende and holidays → Wochenende; `schulfrei` and `ferien` on every "Wochenende",
   `Home-Office` and `krank` on the Schlafzimmer's "Home-Office"; no own weekdays. One intended
   change: "krank" or "Home-Office" on a Saturday now uses the Home-Office plan (the card's weekend
   rule came first).
10. **Stored format:** a new store version with a migration from today's (H9), so the test
    instance keeps its rooms. Built before `0.1.0` (round 10).
11. **Dropped from the earlier proposals of this discussion:** global "free day" keywords, and the
    hint for a keyword no room uses (without global keywords, Weekheat cannot tell a keyword from
    any other word in the calendar).

Edge cases, all as suggested: two triggers on one day as in point 4; keywords count on any day; a
holiday on a weekend is a holiday; plans are reused instead of copied; whole-word matching; timed
events count for their day; late entries within 15 minutes; one-offs through exceptions.

## 2026-12-15: Back to the plan and the valve exercise at setup (round 13)

Found while trying the clean install: switching a room off with Home Assistant's thermostat card
and pressing *Zurück zum Plan* did nothing, without saying why; and a new install has no valve
exercise unless one finds it in *Configure*.

1. ***Zurück zum Plan* switches the heating back on.** A room whose heating is off is switched on,
   then gets the plan's setpoint now. *Accepted* (replaces round 5, point 6, for this button;
   setting a temperature while the heating is off is still refused). Why: the thermostat card's
   Off is the usual way to switch a room off, and the button's name promises the plan. Switching
   a room off for the summer stays safe: Weekheat never switches a heating on by itself (not a
   new period, day, exception, keyword, restart or the valve exercise, which gives an off room its
   5 °C back afterwards); only a person does, with Heat, the *Heizung* switch, an automation, or
   this button in that room.
2. **The setup asks for the valve exercise.** After the day settings (when the card's settings are
   not taken over) a *Valve exercise* step follows, Saturdays at 13:00 preselected; *No valve
   exercise* can be chosen, and *Configure* changes it later. *Accepted* (the owner preferred a
   question during setup to a silent default). Why: most people never look for the setting, and
   valves stick most in summer while nobody thinks of heating. The exercise also runs in rooms
   whose heating is off; only rooms with *Zeitplan* off are left out.

## 2026-12-16: The days in pages, a settings section, exceptions without a calendar (round 14)

Found while trying the clean install: the list of the next 14 days is long, *Ventilpflege* is hard
to find in *Configure*, and without an exceptions calendar saving an exception fails with an error.

1. **The next days in pages of 7.** The page shows today and the next 6 days, then the 7 after
   them, with *‹ Diese Woche* and *Nächste Woche ›*; still 14 days (round 5, point 1). Opening a
   day's form keeps the page. *Accepted.* Why: a calendar grid of 14 days would be two half-empty
   rows, and a day's details (type, reason, words, plans per room) do not fit a grid cell on a
   phone.
2. **A settings section on the page, for administrators.** At the bottom, *Einstellungen*: one
   sentence that calendars, holidays, the valve exercise and rooms are set in the integration's
   settings, a link there (Settings → Devices & services → Weekheat), and what is set now (valve
   exercise, exceptions, holiday and keyword calendars, Workday sensor). *Accepted*; the texts in
   German are written in the passive voice ("… werden in den Einstellungen der Integration
   eingestellt.") rather than addressing the reader (the owner's wish).
   After trying it (the owner's wish): each source is named with its kind and quoted (*Kalender
   „Ausnahmen“*, *Sensor „Workday Sensor AT“*), and the valve exercise reads *Jeden Samstag um
   13:00*.
3. **Exceptions without an exceptions calendar.** Weekheat works without any calendar (plans by
   the home week, manual control, windows, valve exercise, holidays from Workday if set); only
   exceptions and keywords need calendars. Without an exceptions calendar, a day's form offers no
   exception but says that exceptions need a calendar (for example a local calendar
   *Ausnahmen*), with the link to the settings for administrators. *Accepted.*

## 2026-12-16: Sliders on the page, and the dial and sliders in the chart's colours (round 15)

1. **The page chooses between the dial and the sliders.** An opened room's control has two small
   pictures (a dial, a slider) at the right of *Steuerung | Plan | Woche*, named *Regler* and
   *Schieberegler* for screen readers (first a row of its own, which wasted space, the owner
   found); the choice holds for every room on the page and is kept in the
   browser (as Home Assistant keeps its display settings), so a phone and a computer each keep
   their own; the dial by default. *Accepted* (the owner finds the sliders easier on a phone).
   The room card keeps its own *Darstellung* option.
2. **The dial and the sliders in the day chart's colours.** The filled part of the ring and of the
   bar shows the plan chart's colours (blue when cold, orange-red when warm, `tempColor`) from
   the scale's lowest setpoint up to the setpoint, and the handle has the setpoint's colour; Off
   stays grey. *Accepted* (the owner's wish).

## 2026-12-16: Heizung and Zeitplan as tiles (round 16)

1. **The two switches are tiles.** Below the dial or the sliders, on the page and the room card:
   two tiles side by side, each half the width, with an icon, the name and the state in words
   (*Heizung · An / Aus*, *Zeitplan · Nach Plan / Aus – von Hand*); tapping one switches it. On,
   a tile is tinted (heating orange, Zeitplan in the primary colour); off, it is grey. *Zurück zum
   Plan* gets a row of its own below them. *Accepted* after mock-ups (left-aligned, centred,
   stretched; the owner chose stretched). Alternatives weighed: Home Assistant's switch rows (twice
   the height), icon buttons (unclear without labels on a phone), one mode selector *Aus | Von Hand
   | Nach Plan* (cannot show "off, valve exercise still runs").

## 2026-12-16: Zurück zum Plan as a small chip (round 17)

1. ***Zurück zum Plan* is a chip.** After a change by hand, a small pill centred between the
   control and the tiles: a restore icon, *Zurück zum Plan* and the plan's setpoint it returns to
   (*· 22 °C*), outlined and tinted in the colour of *Von Hand geändert*; it replaces the
   full-width button of round 16, which looked like the room's main action. *Accepted* after a
   mock-up with the dial and the sliders. Alternatives weighed: beside the status (no room for it
   in the dial), the plan's value as the button (hard to discover), a third tile (the tiles jump),
   the full-width button in orange outline (still a whole row).

## 2026-12-16: The room's status as an icon (round 18)

1. **The room list and the room card's head show the status as an icon only.** *Nach Plan*
   `mdi:calendar-clock` (grey), *Heizt* `mdi:fire` (orange), *Warm genug*
   `mdi:thermometer-check` (green), *Von Hand geändert* `mdi:hand-back-right` (amber), *Fenster
   offen* `mdi:window-open-variant` and *Ventilpflege* `mdi:pipe-valve` (blue, Home Assistant's
   cool colour, as in weekheat-card), *Aus* `mdi:fire-off` and *Pausiert* `mdi:calendar-remove`
   (grey), *Nicht erreichbar* `mdi:alert-circle` (red). The word is the icon's tooltip and what
   screen readers say; an opened room shows it on the dial and the sliders. *Accepted* after a
   mock-up of icons only against icons with words for the unusual states (the owner chose icons
   only: what is unclear, opening the room tells). The colours follow weekheat-card, also on the
   dial and the sliders (*Fenster offen* and *Ventilpflege* were amber like *Von Hand*).

## 2026-12-16: One word for Monday to Friday (round 19)

Found while trying the clean install: a new home's day type for Monday to Friday was called
*Wochentag*, its starter plan *Werktag* (English *Weekday* and *Working day*), and the page also
says *Wochentag* for any day of the week (*Eigene Wochentage*).

1. ***Werktag* for Monday to Friday.** The day type and its starter plan are both *Werktag*
   (English *Workday*), the others *Wochenende* (*Weekend*); *Wochentag* means only a day of the
   week, Monday to Sunday. *Accepted.*
2. **No migration.** Day types and plans are the user's to name, and only the test instances have
   the old names: the dev instance's day type is renamed by hand, the clean instance is reset to
   its saved base and Weekheat installed again. *Accepted.*
3. **The other texts are checked for words that mean the same** and the findings listed before
   anything else changes. *Accepted.*

## 2026-12-16: The texts' words, checked (round 20)

The check of round 19, point 3; each *Accepted* as suggested.

1. **"Von Hand" means only a setpoint changed by hand.** The Zeitplan tile off says *Aus*; the
   room's status with its Zeitplan off is *Zeitplan aus* (was *Pausiert*; English *Schedule off*),
   in the entity's states too, and "starts paused" in the import texts became "starts with its
   Zeitplan off". English texts say *schedule* (they said *Zeitplan*).
2. **German texts do not address the reader.** The setup, the import, the repairs, the errors and
   the room card's hints are passive or impersonal ("… wird auf der Weekheat-Seite eingestellt",
   "… muss zuerst eingeschaltet werden").
3. **The Marketplace, not HACS,** in the repair about weekheat-card's leftovers ("aus dem
   Marketplace (früher HACS)").
4. ***Kalender und Feiertage*** (English *Calendars and holidays*) names the step and the
   *Configure* menu item that were *Tageseinstellungen* (*Day settings*), and the repair about a
   missing entity there.
5. *Nach der Woche* (a room's reason) and *Wie die Woche* (an exception) stay: different roles.
   Changed after all (the owner read "nach" as "after"): a room's reason on a day without
   anything special is now *Plan für Werktag* (English *Plan for Werktag*), with the day's type;
   *Wie die Woche* stays.

## 2026-12-16: A smaller margin (round 21)

1. **A new room's margin (*Spielraum*) is 0.1 °C** (was 0.5 °C): with 0.5 °C the room sensor let
   the room get too warm before it closed the valves. A room imported from weekheat-card without
   a margin of its own still gets the card's 0.5 °C, so it behaves as before; rooms already set up
   keep theirs.

## 2026-12-17: Dragging the day chart's lines (round 22)

The owner's idea, with a mock-up of five states; 1–3 and 5 accepted, 4 left out.

1. **A plan's day chart can be edited by dragging its lines** (administrators): a period's left
   border moves its start, a bar's top edge its temperature. The period editor stays the exact
   way (and the way without dragging, WCAG 2.5.7).
2. **Only a line is grabbed, with a small reach:** ±6 px with a mouse, ±12 px by touch; where
   reaches overlap, the nearest line wins. Elsewhere the chart scrolls and taps as before (a tap
   on a bar still opens its period).
3. **Touch needs a short hold** (0.3 s) before the line moves, so a swipe always scrolls; a mouse
   drags at once, its pointer ↔ or ↕ over a line. A held or hovered line is drawn brighter, and a
   bubble above it shows the value.
4. **Steps:** starts in quarter hours, kept between the neighbours' starts (00:00 stays);
   temperatures in the plan step (0.5 °C) between 5 and 30 °C, one step per 10 px of the
   pointer's way, not by its height (the chart is 88 px high). The owner wants to try the 10 px
   before anything is tuned.
5. **Dragging never makes a period *Aus*** (mock-up state 4 dropped): *Aus* stays the period
   editor's switch. An *Aus* period has no top edge to drag.
6. **The keyboard:** each line is a slider (arrow keys one step, Page Up and Down four).
7. Every change goes into the draft; *Speichern* saves it, *Verwerfen* throws it away.

## 2026-12-17: The temperature line follows the pointer (round 23)

The owner found that a dragged top edge lagged behind the mouse: with 10 px of way per step
(round 22, point 4) it moved about 2 px per 10 px. Option 1 of three chosen.

1. **A dragged line follows the pointer**, the top edge as the border already did: the
   temperature is the one at the pointer's height, rounded to the plan step. A line keeps the
   distance it was grabbed at, so it does not jump to the pointer.
2. **An administrator's chart on the page is 160 px high** (was 88) and its scale is the plan
   limits, 5–30 °C (was 10–26), so every temperature can be pointed at; a step is about 2.3 px.
   The room card's and a user's chart stay as they were.

## 2026-12-17: The week's fields in two columns (round 24)

The owner found the room's *Woche* uneven: the day types in one column, the own weekdays in three.
Mock-ups of two and three columns; two chosen ("tidy and calm").

1. **Both sections of a room's *Woche* use two columns** (one on a narrow screen), the label beside
   the field, all labels one width, so the fields line up under each other. The home's week editor
   shares the weekdays' styles and shows them in two columns too.

## 2026-12-18: The road to 0.1.0 (round 25)

The release plan's phases: close the gaps (the room sensor's runtime test, the version test over
all three files, `tools/release.py`, `docs/quality-scale.md`, the Playwright run, the README, a
review), test the candidate on the clean instance, release, then the live installation. Answered
so far:

1. **The live installation takes over every room at once,** not the bedroom first (changes the
   plan's suggestion). Problems are fixed fast, as patch releases. *Why:* the owner wants one
   switch-over, not weeks of two systems side by side.
2. **3–5 screenshots in the 0.1.0 README,** of the page, its dialogs and the card, taken by the
   Playwright run; they are also 1.0.0's screenshots unless the screens change before then
   (fills in round 10, point 4).

3. **The quality scale is a list for 0.1.0:** `docs/quality-scale.md` names every rule up to Gold
   as done, exempt (with the reason) or open; only what is cheap or matters for safety is fixed
   now, the rest goes to *Later*. *Accepted.*
4. **The release notes are in English,** like the repository; German terms once as examples.
   *Accepted.*
5. **The migration rehearsal follows 0.1.0** and comes before the live installation (round 11,
   point 7); it takes over all four rooms at once, as the live installation will; a fix it finds
   is 0.1.1. *Accepted.*
6. **The first phase's order:** the room sensor's runtime test, the version test, the release
   tool, the quality scale, the review, the Playwright run, the README. *Accepted.*
7. **A safety net on the live system:** weekheat-card's leftovers stay for about a week after the
   switch-over, even when Repairs lists them. A room that misbehaves gets its card automation
   turned on and its *Zeitplan* off, and the card heats it again while the fix is made.
   *Accepted.*

## 2026-12-18: The Playwright run and its screenshots (round 26)

The development instance's data has the family's names in it (keyword events and calendar names),
which must not reach the README. All four suggestions accepted.

1. **A third test instance, `demo`:** `tools/devha.py demo …`, port 8126, its files in `.demoha/`,
   set up like the development one (Weekheat mounted, simulated thermostats, the same
   isolation). The run gives it neutral, made-up data each time: three rooms (Bedroom, Bathroom,
   Living room), their plans, a week, a "School holiday" keyword event and an exception. *Why:*
   repeatable, the development instance stays a playground, and no family names reach the
   screenshots.
2. **The screenshots are in English,** like the README and the Marketplace's audience; the run
   checks every step in German as well, without screenshots.
3. **Four screenshots** in `docs/screenshots/`: the page in light mode on a desktop (1280 px); a
   room's plan editor with the day chart on a phone in dark mode; the room card on a dashboard,
   dial and sliders side by side; the dialog for a day's exception.
4. **Playwright as a devDependency** (1.65.1, weekheat-card's version, so the browser already on
   the Pi fits); the run is `pnpm run e2e`, outside `tools/check.sh` and CI, as it needs a running
   instance.

## Later

- **Plans and the week for every user** (round 7, point 3, the owner's follow-up). Today
  administrators only (round 1, point 7). To think through before changing it: Home Assistant lets
  every user call every action anyway (set any thermostat, turn an automation off), so the rule
  protects against mistakes rather than against people; but a plan change lasts, affects a room
  every day and is easy to miss, unlike a setpoint that ends at the next period. Ideas to weigh:
  the logbook naming who changed a plan, an undo of the last plan change, a per-user setting.

- **The climate entity's `native_*` names** (found 2026-12-15 in the test instance, Home Assistant
  2026.12.2): it warns that `_attr_temperature_unit`, `current_temperature` and
  `target_temperature` stop working in 2027.11 and asks for `_attr_native_temperature_unit`,
  `native_current_temperature` and `native_target_temperature`. 2026.10, the minimum version, does
  not have them yet, so the switch waits until the minimum version is raised past their
  introduction, before 2027.11.

## Open questions

None at the moment.
