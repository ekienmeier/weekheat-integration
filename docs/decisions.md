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

## Open questions

None at the moment.
