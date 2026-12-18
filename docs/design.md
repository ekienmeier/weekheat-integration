# Weekheat Integration design

Status: started 2026-12-14; the empty integration can be set up, and the domain logic is ported
(*Code → Domain*), its data stored (*Code → Storage*), the rooms run (*Code → Runtime*), and Weekheat
and its rooms are set up through Devices & services, with the import from weekheat-card (*Code →
Surfaces*), each room with its entities, and the home device with the days and their calendar;
the frontend is next. This document
says how the integration is built and why; the decisions behind it are in
[decisions.md](decisions.md), the rules for the code in [coding-guidelines.md](coding-guidelines.md).

**What Weekheat does** (plans, the week, keywords and holidays, manual changes, windows, the room
sensor, the heating switch, the valve exercise, Home Assistant restarts) is described in
weekheat-card's [design.md](https://github.com/ekienmeier/weekheat-card/blob/main/docs/design.md).
The integration keeps that behaviour (decisions.md, start, point 8); this document only describes
what is different and how it is built.

## Parts

| Part | What it is | One per |
|---|---|---|
| Config entry "Weekheat" | Set up once (Settings → Devices & services). *Configure*: *Calendars and holidays* (the day settings) and the valve exercise | home |
| Room | A sub-entry of the config entry (*+ Add room*, *Reconfigure*): name, thermostats, windows, room sensor; its plans and week in Weekheat's storage | room |
| Room device | Named like the room, in the area of the same name: the room's climate entity, its sensors (*Status*, *Plan heute*, *Nächste Änderung*, *Nächste Temperatur*), *Fenster*, the button *Zurück zum Plan* and the switch *Zeitplan* | room |
| Home device "Weekheat" | *Heute*, *Morgen*, *Grund heute*, *Grund morgen*, and the calendar "Weekheat" with the decided days | home |
| Frontend | A "Weekheat" page in the sidebar and a Weekheat room card, served by the integration | home |
| Repairs, logbook, diagnostics | Problems an administrator must fix; every write with its reason; a download for finding faults | home |

Outside Weekheat and only pointed to: the thermostats, window contacts and room sensors, the Workday
sensor, the holiday calendar, the exceptions calendar (a Local Calendar) and the keyword calendars.

## Code

```
custom_components/weekheat/   the integration (what HACS installs)
  const.py                    names all layers share (base)
  domain/                     pure logic and the shapes of rooms, plans, days (no Home Assistant)
  storage/                    Weekheat's stored data; the import from weekheat-card's blueprints
  runtime/                    the running rooms and day decision; the only code that writes thermostats
  __init__.py                 setting the config entry up and down (wiring only)
  config_flow.py, flows/      the setup, options and room flows
  climate.py, sensor.py, …    the platforms: thin entities on top of the runtime
  api/                        the WebSocket commands of the frontend
  translations/               the texts, German and English
  brand/                      the icon (icon.png, icon@2x.png), drawn by tools/brand.py
frontend/src/                 the frontend's sources, bundled into custom_components/weekheat/frontend/
frontend/tests/               node --test: the frontend's domain, state and API, and the contract fixtures
tests/                        pytest: behaviour, and the guidelines' rule tests
tools/                        check.sh, the tools for the test instance, brand.py (the icon)
```

Each layer imports only from the ones below it, and the surfaces (the flows, the platforms, the API,
`__init__.py`) never import each other (guideline A2, checked by `tests/test_layers.py`). The type of
the config entry lives in `runtime/entry.py` so that every surface can use it.

### Domain

`domain/` is weekheat-card's logic in pure Python: its `src/domain/*.js` and what its blueprints
compute (the day script, the room automation's run modes, the valve exercise). The runtime reads
Home Assistant's states and the clock, turns them into the dataclasses below, asks `domain/` what to
do and carries it out (writes, waits, timers). Nothing in `domain/` waits, writes or reads a clock.
All dataclasses are frozen; temperatures are `float` in °C (names end in `_c`), times of day are
minutes since midnight (`_minute`), durations carry their unit. Status: every module below is
done (2026-12-14), with its tests in `tests/domain/`; the
points marked *(Q n)* follow round 3 in [decisions.md](decisions.md) (all accepted). Round 12
replaced the card's working and free days with day types, the home's week and keywords on plans
(*Day types, the week and keywords* below).

| Module | What it holds | From weekheat-card |
|---|---|---|
| `constants.py` | Off (5 °C), the range 5–30 °C, the plan step, the tolerances (`SAME_SETPOINT_C` 0.25, `SAME_WANTED_C` 0.05, `HEATING_MARGIN_C` 0.2), `BY_HAND_FROM_C` (10), the exercise's 30/5 °C, the limits and defaults of the window delay, margin and exercise wait, the room hold (10 min) and the settle time (30 s) *(Q 7)*, the weekdays | `constants.js`, the blueprints' variables |
| `periods.py` | `Period` (start minute, temperature, Off; its `setpoint_c`), `PeriodProblem` (first, order, time, temperature); `period_problems`, `current_period` → `PeriodNow` (the period, the next one with another setpoint), `minute_of_day` | `periods.js` |
| `names.py` | `name_key` (names compared without case, accents, spaces and punctuation *(Q 3)*), `has_keyword` (a keyword as whole words of an event title) | new |
| `week.py` | `DayType` (id, name), `HomeWeek` (the day types, a day type id by weekday; `type_of`, `named`), `default_week`, `week_for` (the card's workdays as a week), `WeekProblem`, `week_problems` | new |
| `plans.py` | `Plan` (id, name, periods: one list for every weekday, no gaps *(Q 1, Q 2)*, keywords), `RoomWeek` (plan id by day type, holiday plan id, own plan id by weekday), `RoomPlans`; `PlanReason`, `PlanChoice`, `plan_choice` (exception → keyword → holiday → own weekday → day type; a plan that is gone: the room's first), `room_keywords`, the starter plans | `plans.js` |
| `card_week.py` | `KeywordRule` (the card's and before round 12), `card_room_week` (a card room's week in the home's week: the plan most of a type's weekdays had, a tie to the free-day plan, the others the room's own weekdays), `with_rules` (rules as keywords on plans) | new |
| `schedule.py` | `next_change(plans, week, days, now)`: the time and setpoint of the room's next change, across midnight and across days with 23 or 25 hours | `room-status.js` (the dial), new |
| `exceptions.py` | `ExceptionKind` (week, holiday, day type, plan), `ExceptionDay` (kind, name, note); `parse_exception` (also the card's titles), `exception_title` | `exceptions.js`, the day script |
| `days.py` | `DayKind` (normal, holiday, keyword, exception), `CalendarEvent` (calendar, title, first and last day; `event_days` turns an all-day or timed event into them), `DaySettings` (the week, Workday's weekdays, the calendars, every room's keywords), `DaySources` (one date's Workday answer and the events read), `Day` (its day type, exception, holiday, the keyword calendars' titles); `decide_day`, each missing source left out | `weekheat_day.yaml` |
| `room.py` | `RoomConfig` (name, thermostats, windows with the delay, room sensor with the margin), `ThermostatReading` (reachable, off, setpoint, temperature, heating), `RoomReadings` (the thermostats, windows open since, room temperature, heating switch, schedule switch, now) | `room.js` |
| `control/` | The room automation's run, split by mode: `memory.py` (`RoomMemory`: the setpoint last applied and the one saved per thermostat *(Q 4)*, valves held closed, the room sensor's last switch; `Write`, `RoomRun`, `confirm_write` for a thermostat that reported its new setpoint), `context.py` (`RunCause`, `RunContext`), `modes.py` (`RunMode`: skip, off, open, hold, room_sensor, restore, plan, close; `run_mode`), `plan.py`, `windows.py`, `held.py`, `room_sensor.py` (the writes of each mode), `run.py` (`decide_run(config, memory, readings, wanted, cause)` → `RoomRun`: mode, writes (late after a restart *(Q 8)*), the memory after) | `weekheat_room.yaml` |
| `manual.py` | `set_room_setpoint` (a manual change for all the room's thermostats; `HeatingOffError` while the heating is off) and `back_to_plan`, also while a window or the room sensor holds the room *(Q 6)* → `ManualChange` | new |
| `status.py` | `RoomState` (the status sensor's values, in their order *(Q 5)*), `Activity` (running, paused, exercise), `StatusInput`, `RoomStatus` (state, setpoint shown, room temperature, heating, manual, unreachable thermostats); `room_status`, `is_heating` | `room-status.js`, `thermostat-status.js` |
| `report.py` | `Reason` (the logbook texts' keys), `RunReport`; `run_reason`, `run_report`: why a run wrote, with the plan and the start of its period | the room automation's logbook messages |
| `exercise.py` | `ExerciseSettings` (weekday, minute, wait); `next_exercise`, `exercise_plan` → `ExercisePlan` (the reachable thermostats with what to give back, the `ExerciseStep`s 30, 5, 30, 5 °C) | `weekheat_exercise.yaml`, the room automation |
| `day_label.py` | `DayReason` (normal, holiday, keyword, exception), `DayLabel` (reason, words, the day type's name); `day_label`: how a decided day is shown on the home device and in the calendar | the day script's reasons |

Left out on purpose: the schedule helpers' blocks, the state helper's size, its fingerprint `_th`
*(Q 4)*, slugs and entity ids of plans *(Q 3)*, the blueprints' versions: they exist only because
the card keeps its data in helpers and blueprints. The frontend's display logic (`dial.js`,
`format.js`, `picker.js`) comes with the frontend.

The tests mirror the blueprint tests' scenarios one by one (`tests/domain/`), with the time passed
in; the same scenarios run once more against the runtime in Home Assistant's test harness.

**Day types, the week and keywords** (round 12, built 2026-12-15). The day is no longer decided
once for the home as a working or free day. The home has day types and a week (`HomeWeek`: which
day type each weekday is); `decide_day` only finds what is special about a date: its exception,
whether it is a holiday (the holiday calendar has an event, or Workday says no on one of its
working weekdays), the titles of the keyword calendars' events, and from these the home-wide
`DayKind` the home device shows (exception → keyword, if any room's keyword is in a title →
holiday → normal). Each room then picks its own plan (`plan_choice`): the exception's (*Wie die
Woche* skips keywords and holidays, *Feiertag* is the holiday plan, *Tag: X* the plan for day
type X, *Plan: X* the plan of that name, if the room has one), else its first plan with a keyword
in a title, else its holiday plan, else its own plan for the weekday, else its plan for the
weekday's day type. The runtime's `DayKeeper` decides the days with the store's week and every
room's keywords, and decides again after plans or the week are saved.

### Storage

What Weekheat keeps, and where (status: done 2026-12-14, tests in `tests/storage/`; the points
marked *(R n)* follow round 4 in [decisions.md](decisions.md)):

| What | Where | Set by |
|---|---|---|
| The day settings, the valve exercise | the config entry's options | *Configure* |
| A room's name, thermostats, windows with the delay, room sensor with the margin | the room's sub-entry data | *+ Add room*, *Reconfigure* |
| A room's plans (with their keywords) and week (a plan per day type, the holiday plan, its own weekdays) | Weekheat's store, by the room's sub-entry id *(R 1, R 4, R 5)* | the frontend |
| The home's week (day types, a day type per weekday) | the same store (round 12) | the frontend |
| A room's memory (`RoomMemory`), its heating switch and its switch *Zeitplan* | the same store *(R 2, R 3)* | the runtime |

The store is one file, `.storage/weekheat` (Home Assistant's `Store`, version 1.3, written
atomically; 1.2 added the rooms' order, round 8, point 1, which a 1.1 store gets from its rooms as
they were stored; 1.3 the home's week, round 12, point 10: an older store gets *Werktag* (Monday
to Friday) and *Wochenende*, named in Home Assistant's language, and each room its week through
`card_room_week`). `storage/` turns its JSON into the domain's dataclasses and back in one place
(guideline A5) and migrates older versions (H9):

| Module | What it holds |
|---|---|
| `storage/codec.py` | JSON ↔ `Period`, `Plan`, `RoomWeek`, `HomeWeek`, `RoomMemory`; `RoomRecord` (plans, week, memory, heating switch, *Zeitplan*); `plans_revision` and `week_revision` (hashes, so a save from an old copy is noticed); the migrations from 1.1 and 1.2 |
| `storage/store.py` | `WeekheatStore`: load (with migrations), the records by room in their order (`async_set_order`), save (at once after an edit, delayed after a run *(R 2)*), remove a room's record with its sub-entry *(R 7)* |
| `storage/settings.py` | The config entry's options ↔ `DayOptions` (the day settings with the Workday sensor; `day_settings` adds its workdays, the home's week and the rooms' keywords) and `ExerciseSettings`; the keyword rules options held before round 12 (`legacy_rules`, moved onto the plans when Weekheat starts and then dropped); a sub-entry's title and data ↔ `RoomConfig` |
| `storage/card_import.py` | weekheat-card's rooms → `ImportedRoom` (a `RoomConfig` and a paused record): the room automation's inputs, its schedule helpers (Monday's blocks, gaps filled, temperatures limited to 5–30 °C), its state helper (by the card's fingerprint), the day script's and the exercise's inputs *(R 6)*; `CardImportError` for a room without a plan found. Pure: the runtime reads Home Assistant and passes what it found |

### Runtime

The running Weekheat (`entry.runtime_data`, guideline H2): it reads Home Assistant, asks `domain/`
and carries out the answer. The only code that writes thermostats (H6). Status: planned
2026-12-14; the points marked *(T n)* follow round 5 in [decisions.md](decisions.md). Done
2026-12-14 (tests in `tests/runtime/`, a test home with fake thermostats, Workday and calendars):
`entry.py`, `days.py`, `day_sources.py` (reading Workday and the calendars; an event that cannot be
read is left out with a warning), `readings.py` (the states a run reads), `room.py`, `writer.py`,
`logbook.py` (one entry per run that wrote, e.g. "Bad: 21 °C – Werktag, ab 06:00", texts in the
translation files' `common` section; the entry has no entity until the room's entities exist) ,
`repairs.py` and `exercise.py` (each room in its runner, so its runs wait; Weekheat's own events of
the exercise's setpoints are not changes by hand; stopped midway, it still gives everything back).
`card_reader.py` came with the flows (the card import).

| Module | What it does |
|---|---|
| `runtime/entry.py` | `WeekheatRuntime`: the store, the day keeper and the rooms; set up and torn down with the config entry (H3) |
| `runtime/days.py` | `DayKeeper`: reads the Workday sensor (`workday.check_date`) and the calendars (`calendar.get_events`, one calendar at a time, so a failing one leaves the others), decides the days ahead *(T 1)*, decides again at midnight, every 15 minutes and when the options or an exception change, and tells the rooms |
| `runtime/room.py` | `RoomRunner`: one per room. Listens to its thermostats, windows (with a timer for the delay, from the window's `last_changed`, so a restart keeps counting), room sensor; wakes at the next change (`schedule.next_change`), at midnight and every 15 minutes (round 3, point 9). Runs one at a time, queued like the room blueprint (`mode: queued`). Stores its memory (round 4, point 2) |
| `runtime/day_sources.py`, `runtime/readings.py` | Read Workday, the calendars and the room's states for `days.py` and `room.py` |
| `runtime/logbook.py` | The logbook entry of a run *(T 3)*: `domain/report.py`'s reason as a text in Home Assistant's language, fired as a `logbook_entry` event |
| `runtime/repairs.py` | A Repairs issue for each entity of the day settings or a room that Home Assistant does not know once it runs *(T 6)*; checked every 15 minutes, withdrawn when the entity is back and on unload |
| `runtime/writer.py` | Carries out a run's writes: switches an off thermostat to heat, sets the setpoint, waits up to the settle time for the thermostat to report it, then `confirm_write` *(T 2)* |
| `runtime/exercise.py` | The valve exercise at its time and on *Run now*: marks the room, moves the valves, gives everything back, then runs the room |
| `runtime/exception_writer.py` | Sets or removes a date's exception from the frontend: deletes the date's exception events, writes the new all-day event (`exception_title`, in Home Assistant's language) and decides the days again; refuses a missing or read-only calendar and an exception over several days |
| `runtime/card_reader.py` | Finds weekheat-card's room automations, schedule helpers, state helpers and day script in Home Assistant for the import *(T 4)*, and turns an automation off when its room is taken over *(T 5)* |

### Surfaces: flows and entities

The forms in Devices & services and the entities, thin layers on the runtime (guideline A2).
Status: planned 2026-12-14; the points marked *(F n)* follow round 6 in
[decisions.md](decisions.md). Done 2026-12-14 (tests in `tests/flows/`, with a fake card at the
same place the reader looks): the card reader, the setup, *Configure* and the room forms
(`flows/forms.py` has the fields, `flows/importing.py` the import both use). The import was tried in
the test instance *(F 9)*, see *Testing*. Done 2026-12-14 (tests in `tests/entities/`, the test
home's thermostats are climate entities on a test platform): the room's climate entity and its
switch *Zeitplan*; 2026-12-15 its sensors, *Fenster* and *Zurück zum Plan*, and the logbook
entries attached to the climate entity; then the home device "Weekheat" with its day sensors
and calendar, diagnostics (round 2, point 10) and the card's leftovers in Repairs *(F 10)*. Open:
nothing before the frontend.

Each room is a device named like the room, in the area of the same name if there is one (none is
created); its entities' unique ids are the room's sub-entry id and the entity's key
(`<sub-entry>_room`, `<sub-entry>_schedule`). New entity ids would get the area's name in front
(Home Assistant's default since 2026), which for a room in its own area gives `climate.bad_bad`;
so each entity asks for its id itself, from the room's name and its own name in Home Assistant's
language: `climate.bad`, `switch.bad_zeitplan` *(F 7)*. The runner tells its entities when the
room changed (`RoomRunner.add_listener`), so none of them polls.

- **Climate entity** (`climate.<room>`, named like the room): the current temperature and setpoint
  of `domain/status.py`; heat and off are the heating switch, stored with the room; setting a
  temperature is a manual change for all its thermostats until the next period. Refused (a
  message in Home Assistant's language) while the heating is off or *Zeitplan* is off.
- **Switch *Zeitplan*** (a configuration entity): off, Weekheat leaves the room alone; on, it runs
  the room at once. Switching it on while the card automation the room was imported from is on
  turns that automation off first, which is the "first time" of round 5, point 5: once it is off,
  nothing more happens.
- **Sensors:** *Status* (an enum sensor: `domain/status.py`'s state, its states translated),
  *Plan heute* (the name of today's plan), *Nächste Änderung* (a timestamp) and *Nächste
  Temperatur* (°C): the plans' next change within the decided days, also while the room is paused
  or off; unknown if they do not change within them.
- ***Fenster*** (a window binary sensor, only for a room with windows): on once a window has been
  open for the room's delay, as the runs count it.
- ***Zurück zum Plan*** (a button): the plan's setpoint for every thermostat now, written in the
  background like a setpoint on the climate entity; refused while *Zeitplan* is off; a room whose
  heating is off is switched on first (round 13, point 1).
- **Logbook:** a room's entries carry its climate entity, so they show in its logbook.

The home device "Weekheat" (a service device on the entry itself, no sub-entry) shows the days
(round 2, points 6 and 7), from the day keeper, updated whenever a decision changes:

- ***Heute*** and ***Morgen*** (enum sensors: normal, holiday, keyword, exception; round 12,
  point 8) and ***Grund heute*** and ***Grund morgen***: the day type's name on a normal day, the
  holiday's name, the title of the event a keyword was found in, or an exception's note; without
  such words, the reason's text ("Feiertag", "Ausnahme"). `domain/day_label.py` picks what is
  shown, `runtime/texts.py` words it. Each room's *Plan heute* says what the room does.
- **The calendar "Weekheat"** (`calendar.weekheat`): the decided days (today and the next 13) as
  all-day events, "Werktag" on a normal day, "Feiertag · Christtag", "Stichwort · Mama krank",
  "Ausnahme · Arzt". Read-only.

***Download diagnostics*** on the integration gives the options, the decided days and every room;
on a room's device, that room (its configuration, stored record, what it shows now, its last run
with cause and writes, the card automation it came from); on the home device, the days.

**The card's leftovers** *(F 10)*: once every room automation of the card is a Weekheat room (its
entity id is the room's unique id) and switched off, one Repairs issue lists what the card left
(the automations, their schedule helpers, state helpers and heating switches, the day and exercise
scripts) with links to where they are deleted; Weekheat deletes nothing. Checked once Home
Assistant runs, every 15 minutes and whenever a card automation changes, so it shows right after
the last takeover and goes once everything is deleted.

Texts that Weekheat puts together itself (these, the logbook's, the starter plans' names) are in
the translation files' `common` section and are read once when the entities are set up, so a
change of Home Assistant's language shows after a reload.

The entities are thin: `runtime/room_view.py` reads today's plan, the next change and the
windows from the runner; `runtime/entities.py` adds each platform's entities to every room
(`RoomEntity.is_for` leaves *Fenster* out of a room without windows).

A flow cannot know a new sub-entry's id, so it stores the room's record under the sub-entry's
unique id (the card automation's entity id for an imported room, a new ULID otherwise); when
Weekheat starts, the store moves it to the sub-entry id and drops the records of removed rooms
(`WeekheatStore.async_adopt`). A room without any record gets the starter plans, named in Home
Assistant's language. Before unloading, the store writes a delayed save at once, so a reload (every
change of the options or a room reloads Weekheat) reads every change.

| Module | What it does |
|---|---|
| `runtime/card_reader.py` | Reads weekheat-card's setup from what Home Assistant has loaded, never from files *(F 1)*: the automations made from `weekheat_room.yaml` (their blueprint inputs, as the variables the blueprint hands them on to: Home Assistant keeps only the configuration with the inputs filled in), their schedule helpers (`schedule.get_schedule`), state helpers and heating switches (states), and the script made from `weekheat_day.yaml`; turns it into `storage/card_import.py`'s `CardRoom`s. Turns a room's automation off when *Zeitplan* takes the room over (round 5, point 5) |
| `config_flow.py` | Setting up *(F 2, F 3)*: confirm; then the import of the card's rooms and settings if any are found, else the day settings and the valve exercise (Saturdays at 13:00 preselected, round 13) |
| `flows/forms.py`, `flows/importing.py` | The forms' fields and what a filled-in form gives back; the import of card rooms, shared by the setup and *Configure* |
| `flows/options.py` | *Configure* *(F 4)*: *Calendars and holidays* (the day settings), valve exercise, *Import from weekheat-card* |
| `flows/room.py` | *+ Add room* and a room's *Reconfigure* *(F 5, F 6)* |
| `runtime/entities.py` | What a room's entities share: the device, unique and entity ids, being told of changes |
| `runtime/ids.py`, `runtime/room_view.py` | The entities' unique ids (and the climate entity's id for the logbook); what the sensors read |
| `climate.py`, `switch.py`, `sensor.py`, `binary_sensor.py`, `button.py` | The room's climate entity, *Zeitplan*, sensors, *Fenster* and *Zurück zum Plan*; `sensor.py` also the home's day sensors |
| `runtime/texts.py` | Weekheat's `common` texts in Home Assistant's language; a day's reason and calendar summary |
| `calendar.py` | The calendar "Weekheat" of the decided days |
| `diagnostics.py` | *Download diagnostics* on the integration, a room's device and the home device |
| `runtime/leftovers.py` | The Repairs issue with the card's leftovers *(F 10)*; `runtime/repairs.py` runs its checks |

What live Home Assistant has (read 2026-12-14): four room automations (`automation.weekheat_<room>`,
blueprint `ekienmeier/weekheat_room.yaml`), nine schedule helpers, four state helpers, the day script
`script.weekheat_day` and `script.weekheat_exercise`. Its thermostats are
`climate.radiatorthermostat_*`, so the rooms' `climate.<room>` do not clash.

### Frontend

Status: planned 2026-12-15; step 1, the API, done 2026-12-15 (`api/`, tests in `tests/api/`);
step 2, the tooling and a first page, done 2026-12-15 (the page's registration in
`api/panel.py`; the tools as in section 7 of the guidelines; the page shows the rooms with their
status, temperatures, today's plan and next change, and the next 14 days, live from the snapshot;
tried in the test instance, also at a phone's width); step 3, the room control, done 2026-12-15
(a room's row opens its control, *The page* below; tried in the test instance: steps written,
*Zurück zum Plan* back to the plan's setpoint); step 4, the plan and week editors, done
2026-12-15 (*The page* below; tried in the test instance: a period changed and saved, a plan
created and deleted, the week read as the runtime reads it); step 5, exceptions on the day list,
done 2026-12-15 (*The page* below; tried in the test instance: a free day with a note set and
removed); step 6, *Anordnen*, done 2026-12-15 (*The page* below; tried in the test instance, also
with the keyboard); step 7, the room card, done 2026-12-15 (*The room card* below); the points marked *(W n)* follow round 7 in
[decisions.md](decisions.md) (all accepted, point 6 changed: rooms can be reordered) and round 8
(reordering with up and down buttons; the frontend's coding guidelines adopted, section 7 of
[coding-guidelines.md](coding-guidelines.md); `tsc` strict; Lit's ESLint plugins; the sources in
`frontend/`). What round 1 already fixed: a "Weekheat" page in the
sidebar for every user (all rooms, the day list with the exceptions, the plan and week editors for
administrators), a room card for dashboards, no settings page (its links lead to Devices &
services), one install for everything, and a start from a copy of weekheat-card's code.

**Loading** *(W 1)*: one bundle, `custom_components/weekheat/frontend/weekheat.js`, served by the
integration (`hass.http` static path, with the version in the URL so an update is never cached).
It is registered as the sidebar panel `/weekheat` and loaded on every page
(`frontend.add_extra_js_url`), so the room card exists on dashboards without adding a resource. As
built (`api/panel.py`): the folder is served under `/weekheat_static` without cache headers; the
URL carries the version and a short hash of the bundle (`?v=<version>-<hash>`), because an install
from a commit keeps the version and browsers kept the old bundle at the same URL (seen on the clean
instance, 2026-12-17); the page and that extra module URL are added
when the config entry is set up and removed when it unloads; without Home Assistant's frontend
(a minimal installation, or the tests) there is no page.

**Data** *(W 2, W 3)*: the frontend reads only through Weekheat's WebSocket commands, which check
the user (round 1, point 7):

| Command | Who | What |
|---|---|---|
| `weekheat/subscribe` | everyone | A snapshot, sent again on every change: the rooms (name, entity ids, what `RoomRunner.status` shows, today's plan, the next change, the thermostats with their own setpoints), their plans and week, the decided days with their labels (`domain/day_label.py`), exceptions and each room's plan and reason, the home's week with its revision, what is set in *Configure* (calendars, Workday sensor, valve exercise, by their names), whether the user is an administrator |
| `weekheat/plans/save` | administrators | A room's plans and week as a whole, with the revision it was edited from; refused if the room was saved meanwhile, or if a plan breaks `period_problems` |
| `weekheat/week/save` | administrators | The home's week (day types, a day type per weekday), with the revision it was edited from; each room gets its plan of the first day type for a new one (`runtime/week_writer.py`), then every room runs; refused if saved meanwhile or if `week_problems` finds anything |
| `weekheat/exception/set` | everyone | Sets or removes the exception of a date (its kind: like the week, a holiday, a day type, or a plan; a name; a note); Weekheat writes the event in the exceptions calendar (`exception_title`) and decides the days again |
| `weekheat/rooms/order` | administrators | The rooms' order, naming every room once (round 8, point 1) |

As built (`api/`): `__init__.py` registers the commands in `async_setup` (the one place a surface
imports another, decisions.md *`__init__.py` wires the frontend's API*). `messages.py` holds the
shapes the frontend reads (guideline F9: `Snapshot` with `Limits`, `RoomMessage` with
`RoomEntities` and `RoomNow` (status, the plan's setpoint now, the thermostats as
`ThermostatMessage` with the domain's `ThermostatStatus`, today's plan, `NextChange`), `DayMessage` with the domain's `DayLabel`; a room's status is the
domain's `RoomStatus`, its plans the store's `PlansJson`); `snapshot.py` builds the snapshot;
`subscription.py` follows the rooms, the days and the config entry and sends a new snapshot
0.2 s after a change, gathering what changes meanwhile (also while Weekheat reloads: without rooms
while it is unloaded); `commands.py` checks each message (`probatio` schemas) and answers with an
error code the frontend translates: `not_running`, `unknown_room`, `plans_changed`, `plans_invalid`
(the message lists `plan_check.py`'s problems: no plan, a plan without a name, two plans with the
same name or id, invalid periods, an empty keyword, a week or holiday plan naming no plan),
`week_changed`, `week_invalid`, `invalid_order`,
`no_calendar`, `read_only`, `several_days`, and Home Assistant's `unauthorized` for a user who is
no administrator (H8). `tests/api/test_snapshot.py` writes an example snapshot to
`frontend/tests/fixtures/snapshot.json` and fails when it changed, so a changed shape is committed
with the frontend's typedefs.

Everything else goes through Home Assistant's own actions on Weekheat's entities, which every user
may call: the room's setpoint and heat/off (`climate.*` on `climate.<room>`), one thermostat on its
own (its own `climate.set_temperature`: a change by hand, as the runtime already treats it),
*Zurück zum Plan* (`button.press`) and *Zeitplan* (`switch.*`, with the card's takeover dialog for
an imported room). The frontend decides nothing the runtime decides (guideline D3): status, next
change and days come from the snapshot. Its own `domain/` is what editing needs: periods and their
problems while a plan is a draft, the dial's geometry, the picker, formatting.

**From weekheat-card** *(W 4)*: copied and adapted `domain/` (periods, plans, dial, picker, time,
format, formatting), `i18n/`, `state/` (store, drafts), the views control, dial, slider, chart,
plan, plan periods, week, days and picker. Left behind: everything that existed for the
blueprints and helpers (`ha/blueprints`, `directory`, `helpers`, `rooms-admin`, `settings`, the
setup and settings views, their banners); `ha/` becomes one gateway over the commands above.

**The page** *(W 5, W 6, W 8)*: the rooms as collapsible rows as on the card (control, *Plan*,
*Woche*), in an order Weekheat stores and that can be changed (round 8, point 1), then the next 14
days (the runtime decides 14 instead of 8). A room's *Einstellungen* link opens its device in
Devices & services. As built (step 3): a room's row is a button (`aria-expanded`) that opens its
control (`views/control.js`): with several thermostats a chooser (*Alle* and each with its own
setpoint), the dial copied from the card (`views/dial.js`, `views/pointer.js`: ring, handle,
temperature tick, the plan's dot while it differs; drag, − and +, the keyboard as a WAI-ARIA
slider), each thermostat's temperature and setpoint, the switches *Heizung* and *Zeitplan* (an
imported room asks before it is taken over: the first press asks, the second takes over) and
*Zurück zum Plan* while the room was changed by hand. A value shows at once and is written after a
short wait (0.7 s after a step, 0.3 s after a drag), so several steps make one
`climate.set_temperature`; it keeps showing 4 s until the snapshot has it, and a value still waiting
is written when the page is left. A failed action shows Home Assistant's message above the rooms
until it is dismissed. The actions (`state/actions/`) work on a context (store, gateway, timers)
and are bound once for the views (`state/actions/index.js`); `state/selectors.js` reads the
state; `views/status.js` gives the status words and colours for the room list and the dial alike.

As built (step 4): an opened room has three views, chosen with buttons above (*Steuerung*,
*Plan*, *Woche*; `views/tabs.js`). *Plan* (`views/plan.js`) has a button per plan (today's marked
with •), where the plan is used, its day chart (`views/chart.js`: bars by temperature, Off
hatched, a line at the time now on today's plan) and its period list (`views/periods.js`); every
user sees them. Administrators edit: a bar or row opens the period's editor (start, − and +, Off,
delete; the first period always starts at 00:00), *+ Zeitraum* adds one an hour after the last,
a plan is renamed, deleted (a plan the room's week or holidays use cannot be; the first press
asks) or added as a copy of any room's plan (`views/plan-form.js`, a new ULID made in the
browser); its keywords are chips (`views/keywords.js`: × removes one, a field adds one). *Woche*
(`views/week.js`) chooses the room's plan for each day type and for holidays, and its own plan for
single weekdays (*Wie die Woche: <plan>* goes back); a plan that is gone falls back to the room's
first, as `domain/plans.py` decides. A room's plans and week are one draft
(`state/drafts.js`, the edits pure functions in `domain/plan-edit.js`), saved at once with
`weekheat/plans/save` and the revision it was edited from; the save bar names what stops it from
being saved (`domain/plans.js`, the same problems as `plan_check.py`, which checks again), a save
refused because the room was saved meanwhile keeps the draft and says so, and a saved draft keeps
showing until the snapshot has its revision. Weekheat's error codes have the page's own words.

As built (step 5, round 12): each day of the day list shows its day type and what makes it special,
and is a button that opens each room's plan that day with the reason, and its exception form
(`views/day-form.js`, `state/actions/days.js`), filled in with the day's exception: *Keine
Ausnahme*, *Wie die Woche*, *Wie ein Feiertag*, *Wie ein <day type>* for each day type, or *Plan:
<name>* for every room's plan names (each once, compared as names are), and a note. Saving sends `weekheat/exception/set` (every user);
Weekheat writes the calendar event and decides the days again, and the next snapshot shows the day
marked ✎. A missing or read-only exceptions calendar and an exception over several days are
refused with the page's own words.

As built (round 14): the day list shows 7 days at a time, with *‹ Diese Woche* and *Nächste Woche
›* and the page's first and last date between them (`dayPageOf` in `state/selectors.js`). Without
an exceptions calendar, an opened day shows its rooms' plans and a hint that exceptions need a
calendar instead of the form (with the button to the settings for administrators). Administrators
see *Einstellungen* at the bottom (`views/settings.js`): one sentence that calendars, holidays, the
valve exercise and rooms are set in the integration's settings, what is set now (the snapshot's
`settings`: valve exercise, exceptions, holiday calendar and Workday sensor, keyword calendars, by
their names) and *Einstellungen öffnen* (`/config/integrations/integration/weekheat`).

As built (round 15): an opened room's control on the page has two small pictures (*Regler*,
*Schieberegler*) at the right of its view buttons, for every room, kept in the browser's `localStorage` (`api/remembered.js`); the room card keeps
its *Darstellung* option. The dial's ring and the slider's bar are filled in the day chart's
colours up to the setpoint (`tempSpans` in `domain/format.js`: a stretch per degree), the handle
in the setpoint's colour, Off in grey.

As built (round 16): the room's switches are two tiles of half the width each (`tileButton` in
`views/control.js`): an icon (`ha-icon`, `mdi:fire`, `mdi:calendar-clock` or
`mdi:calendar-remove`), the name and the state in words, tinted while on. *Zurück zum Plan*
(round 17) is a small chip centred above them, in the colour of a change by hand, with the plan's
setpoint it returns to.

As built (round 18): the room list and the room card's head show a room's status as an icon
(`statusIcon` in `views/status.js`, one table with the words and colours), its word as the
tooltip and for screen readers; the dial and the sliders keep the word.

As built (round 22): on the page, an administrator's day chart has draggable lines
(`views/chart.js` with `chart-pointer.js` and `chart-lines.js`, `state/actions/lines.js`, the
geometry in `domain/chart-lines.js`). The pointer grabs the nearest line within reach (±6 px with a
mouse, ±12 px by touch): a period's left border moves its start in quarter hours between its
neighbours, a bar's top edge its temperature in plan steps (5–30 °C); Off has no top edge. Both
follow the pointer, keeping the distance they were grabbed at (round 23); the editable chart is
160 px high on a 5–30 °C scale (the room card's: 88 px, 10–26 °C). A mouse drags at once (↔ or ↕ over a line), a touch after a 0.3 s hold
(a move before that lets the page scroll; while held, the page stays still). The line shown is
drawn, with a bubble showing its value; each line is also a slider for the keyboard. Every change
goes into the room's draft; a cancelled pointer puts the line back. The room card's chart cannot
be edited.

As built (step 6): administrators see *Anordnen* beside the rooms' heading (with more than one
room); the rooms then show as a list with ↑ and ↓ per room (`views/arrange.js`). Each move is sent
at once (`weekheat/rooms/order`, `state/actions/order.js`) and shows at once; the page keeps the
order it sent until the snapshot has it, and a refused move goes back. The buttons at the ends are
`aria-disabled` rather than disabled, and a moved room's button gets the focus back, so the
keyboard can keep moving the same room.

**The room card** *(W 7)*: `custom:weekheat-room-card`, its one option the room, picked in the
card editor from Weekheat's rooms.

As built (step 7): two options, `room` (a room id) and `layout` (`dial`, the default, or
`sliders`); `config.js` fills the defaults and throws a message Home Assistant shows for anything
else (guideline F8). The card (`elements/room-card.js`, `views/card.js`) shows the room's name,
temperature and status, its control, today's plan with a line at the time now, and a link
*Pläne und Woche* that opens the page at the room's *Plan* (`/weekheat?room=<id>`, through Home
Assistant's own navigation, `api/navigate.js`). The control is the page's (`views/control.js`):
with `dial` the dial and the chooser for several thermostats; with `sliders` one slider for a
room with one thermostat, else a slider *Alle* and one per thermostat (`views/slider.js`, the
card's slider: − and +, a drag on the bar, the keyboard as a WAI-ARIA slider, the plan's mark).
Without a room the card asks for one, and it says so when Weekheat is not running or the room is
gone. The card editor (`elements/room-card-editor.js`, `views/card-editor.js`) offers the rooms
in their order and the two layouts. The page and every card each follow the snapshot with their
own subscription (`state/live.js`: store, gateway, bound actions, the minute tick; it ends when
the element leaves the page); `set hass` renders again only when the language or time zone
changed, so the card stays cheap. The card is in the card picker (`window.customCards`, in the
page's language) with a preview. Tried in the test instance: both layouts, a slider step written
to one thermostat, *Zurück zum Plan*, the link, the editor, a phone's width.

**The sources** (`frontend/src/`): `index.js` defines the elements; `elements/` holds them
(`panel.js`: Home Assistant's interface and the wiring, `define.js`: `defineElement`); `api/` talks
to Home Assistant (`gateway.js`) and mirrors `api/messages.py` (`messages.js`: the typedefs and
`readSnapshot`, which refuses a snapshot that does not fit); `state/` holds the store, the
actions and selectors, and builds the view model (texts, formats, today in Home Assistant's time zone, an outdated bundle); `views/` are
pure functions from the view model to Lit templates; `domain/` formats numbers, temperatures, times
and dates, and has the dial's geometry (`dial.js`, from the card), times of day (`time.js`), and
the plans' checks and edits (`plans.js`, `plan-edit.js`); `i18n/` has the texts. `version.js` names the integration's version
(`tests/test_frontend.py` checks it), so a snapshot of another version shows "reload".

**Build and tests** *(W 9)*: pnpm, esbuild and Lit as in the card; `node --test` for the frontend's
`domain/` and `state/` (at least 90 % of `domain/`, guideline T4); the bundle is committed and
`tools/check.sh` fails when it is not up to date; the Playwright run against the demo instance (*Testing*).

## Terms

The same word for the same thing in code, docs and both languages (guideline N7). New terms are added
here first.

| Term | German (as shown) | Meaning |
|---|---|---|
| room | Raum | One or more thermostats that share one plan per day |
| thermostat | Thermostat | A heat-only radiator valve with one setpoint (a `climate` entity) |
| plan | Plan | A named day plan of a room: periods covering 00:00–24:00 |
| period | Periode | Part of a plan: a start time and a temperature, or Off |
| Off | Aus | 5 °C, never HVAC off (frost protection stays) |
| day type | Tagtyp | A kind of day of the home's week, e.g. *Werktag*, *Wochenende*, *Kurzer Schultag* |
| week (home) | Woche | Which day type each weekday is, once for the whole home |
| week (room) | Woche | A room's plan for each day type and for holidays, and its own plan for single weekdays |
| holiday | Feiertag | A day the holiday calendar or Workday names; rooms use their holiday plan |
| exception | Ausnahme | A day set by hand in the exceptions calendar |
| keyword | Stichwort | A word on a plan: a day whose keyword calendars have it uses that plan |
| manual change | Manuell | A setpoint set by hand; it holds until the next period |
| heating switch | Heizung | A room's heat/off; off means 5 °C |
| window | Fenster | A window or door contact; open (after the delay) means 5 °C |
| room sensor | Raumsensor | A thermometer in the room; with the margin (Spielraum) it closes the valve when the room is warm enough |
| valve exercise | Ventilpflege | Opening and closing the valves now and then so they do not stick |

## Releasing

`uv run tools/release.py X.Y.Z "What the release brings" [--co-author "…"]` prepares a release
(decisions.md, round 10, point 5): on a clean `main` it sets the version in `manifest.json`,
`pyproject.toml` (and `uv.lock`) and `frontend/src/version.js` (a test checks that all three
agree), rebuilds the bundle, runs `tools/check.sh` and commits "What the release brings (X.Y.Z)".
Tagging `vX.Y.Z`, pushing and the GitHub release named like the tag (`gh release create`) publish
it and wait for the owner's go-ahead.

## Testing

- `tools/check.sh` runs format, lint, types and the tests with coverage (at least 95 %).
- Behaviour is tested with Home Assistant's test harness (`pytest-homeassistant-custom-component`),
  with fake thermostats and the time moved by the test. The harness's newest release (2026-10-25)
  brings Home Assistant **2026.10.4**; that is also the oldest version Weekheat supports
  (decisions.md, *Minimum version lowered*), so the tests cover the minimum.
- weekheat-card's blueprint tests are the specification (guideline T3). Each gets a counterpart here
  before the switch-over:

  | weekheat-card test | What it covers | Here |
  |---|---|---|
  | `test_room_plan.py` | applying periods, Off, writes only on a change | domain: `tests/domain/test_control_plan.py`; runtime: `tests/runtime/test_room_runs.py` |
  | `test_room_hold.py` | windows, the room sensor, the heating switch, changed thermostats | domain: `tests/domain/test_control_hold.py` (changed thermostats as round 3, point 4); runtime: windows, changed and unavailable thermostats and the room sensor in `tests/runtime/test_room_runs.py` |
  | `test_plan_names.py` | the plan a day uses (week, day types, holidays, keywords, exceptions) | domain: `tests/domain/test_days.py`, `test_plans.py`; runtime: holiday, exception, keyword in `tests/runtime/test_room_runs.py` |
  | `test_exercise.py` | the valve exercise | domain: `tests/domain/test_exercise.py`; runtime: `tests/runtime/test_exercise.py` (*Run now*, the waits, giving back) |

- Checks against a running Home Assistant use the test instance in Docker, never the live one
  (decisions.md, start, point 5). `uv run tools/devha.py up` starts it at port 8124 (Home
  Assistant 2026.12.2, like the live one) and onboards it on its first start; `down` stops it,
  `status` says whether it answers. Its definition is `tools/devha/compose.yaml`, its configuration
  `tools/devha/configuration.yaml` (read-only in the container): no `default_config`, so nothing
  discovers devices on the network; the database (3 days) is a file in `.devha/config/`. Its
  devices are those of `tools/devha/simulation.yaml`, a package both instances load; it simulates
  three rooms:

  | Room | Thermostats | Also |
  |---|---|---|
  | Schlafzimmer | `climate.thermostat_schlafzimmer` | window `binary_sensor.fenster_schlafzimmer` |
  | Bad | `climate.thermostat_bad` | |
  | Wohnzimmer | `climate.thermostat_wohnzimmer_couch`, `climate.thermostat_wohnzimmer_esstisch` | door `binary_sensor.terrassentur`, room sensor `sensor.raumsensor_wohnzimmer` |

  A thermostat is a Generic Thermostat on a simulated valve and air temperature; an automation
  warms the air while the valve is open and cools it while it is closed. Windows and the room
  sensor are set through their helpers (`input_boolean.*_offen`, `input_number.raumsensor_*`).
  The integration is mounted from `custom_components/weekheat/`; a change needs a restart of Home
  Assistant to load.
- weekheat-card runs Schlafzimmer and Bad in the test instance as it does in the live one
  (decisions.md, round 6, point 9): its blueprints (v0.15.0) are copied to `tools/devha/card/` and
  mounted where Home Assistant keeps blueprints imported to `ekienmeier/`; the configuration has
  their schedule helpers, state helpers, heating switches, room automations and scripts. The card
  needs Workday and a Local Calendar, which can only be set up in the user interface; they are
  config entries in `.devha/config/` ("Workday Sensor AT", "Weekheat Ausnahmen"). Tried there on
  2026-12-14: the setup imports both rooms paused, with their plans, last setpoints, the day
  settings and the exercise; *+ Add room* makes the Wohnzimmer, which runs at once.
- The clean instance (decisions.md, round 11) is a new Home Assistant where Weekheat is installed
  as anyone installs it: `uv run tools/devha.py clean up` starts it at port 8125 (files in
  `.cleanha/`, definition in `tools/devha/clean/`) and onboards it like the development instance.
  Its configuration is what a new installation writes (`default_config`, the three `!include`d
  files) plus the simulated devices; nothing of the repository is mounted. Weekheat comes through
  Home Assistant's Marketplace (built in, HACS's successor), from GitHub: the owner connects the
  Marketplace to GitHub once in the browser, then `clean save` keeps that state as the base
  (Home Assistant is stopped for the copy), and `clean reset` goes back to it, so each install is
  tried from the same clean start. `save` and `reset` copy the folder in a container of the same
  image, because Home Assistant's files belong to the container's root. Its discovery sees only
  the container's bridge network.
- Dragging the day chart's lines (rounds 22, 23) was tried on 2026-12-17: by script in the
  development instance (a mouse, and touch through the browser's DevTools protocol: a swipe
  scrolls, a hold and drag moves the start and the temperature, a tap opens the period), and by
  the owner with a mouse and on an iPhone 13 Pro Max: "feels just right".
- The demo instance (decisions.md, round 26) is where the Playwright run works and takes the
  README's screenshots: `uv run tools/devha.py demo up` starts it at port 8126 (files in
  `.demoha/`, definition in `tools/devha/demo/`), in English, Weekheat mounted like in the
  development instance, its own simulated devices with English names
  (`tools/devha/demo/simulation.yaml`: Living room with Sofa and Dining table, a terrace door and a
  room sensor; Bedroom with a window; Bathroom). The development instance stays a playground, and
  no family names reach the screenshots.
- **The Playwright run** *(T8)*: `pnpm run e2e` (`tools/e2e/`; Playwright 1.65.1, a
  devDependency, uses the browser already on the Pi). It needs the demo instance running and is
  not part of `tools/check.sh` or CI. First `seed.mjs` makes the demo home afresh through Home
  Assistant's own flows and Weekheat's commands: it removes Weekheat, Workday, the local calendars
  and the dashboard of an earlier run, then creates Workday (Austria, English holiday names), the
  calendars "Exceptions" and "Family", Weekheat with three rooms, their plans
  (`demo-data.mjs`: Workday, Weekend, Day off with the keyword "School holiday"), the week, a
  "School holiday" event, an exception ("Bridge day", like the weekend) and a dashboard "Heating"
  with two room cards (dial and sliders). Then each step runs in four variants (English and German,
  light and dark, desktop and phone) and checks what Home Assistant holds afterwards: the page
  lists the rooms in order; a step warmer on the bathroom reaches its thermostat and *Back to
  plan* undoes it; tomorrow is made like a holiday and back; the living room's 06:30 is dragged
  (mouse, or a held touch on the phone) and saved, then the seed's plans are put back; both
  cards show on the dashboard. The English variants take the four screenshots in
  `docs/screenshots/`: `page.png` (desktop, light), `exception.png` (the bridge day's form),
  `cards.png` (both layouts), `plan.png` (the plan editor on a phone, dark). First green run:
  2026-12-18.
