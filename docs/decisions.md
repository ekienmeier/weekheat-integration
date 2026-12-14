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

## Open questions

Round 1: scope. Each has a suggestion.

1. **Logic.** The integration does all of it in Python: the day decision, applying the periods,
   windows and doors, the room sensor, the heating switch, the valve exercise, catching up after
   Home Assistant starts. The three blueprints, the day script and the state helpers retire after the
   switch-over.
   *Suggestion: yes. This is what ends the re-imports, the state helpers and the room directory.*
2. **Plans.** The integration stores the plans itself (with the room, in Home Assistant's storage)
   instead of as `schedule` helpers. They are imported from the helpers at the switch-over; the
   helpers are deleted afterwards, after asking.
   *Suggestion: yes. An integration has no proper way to create or edit helpers, and the plans belong
   to the room. The helper list no longer holds a "Badezimmer Werktag" for each plan.*
3. **A room is a device**, with a room climate entity: its current temperature (room sensor, or the
   thermostats'), its setpoint (setting it is a manual change until the next period, for all of the
   room's thermostats), and heat/off (the heating switch). Plus a few sensors: today's plan, the next
   change and its temperature, the room's status (plan, manual, window open, off, paused). The home is
   one more device with today's and tomorrow's day (working or free, the reason, the plan).
   *Suggestion: yes; the exact entities in round 2. Native tile and thermostat cards then work for a
   room, and automations can use the room's state.*
4. **Day sources stay as they are**, outside Weekheat: the Workday sensor, the holiday calendar, the
   Local Calendar with the exceptions (an exception can also be added in Home Assistant's own
   calendar), the keyword calendars.
   *Suggestion: yes; Weekheat only points to them.*
5. **Where configuration lives.** Settings → Devices & services → Weekheat → *Configure*: the day
   settings (Workday sensor, exceptions and holiday calendars, keyword calendars, keyword rules) and
   the valve exercise. *+ Add room*: the name and the thermostats. A room's *Reconfigure*: its
   thermostats, windows and doors with the delay, the room sensor with the margin. Plans and the week
   stay in the frontend, because Home Assistant's forms cannot show a day chart.
   *Suggestion: yes.*
6. **Frontend.** A "Weekheat" page in the sidebar for every user: all rooms, the day list with the
   exceptions, and for administrators the plan and week editors. A Weekheat room card for dashboards.
   No settings page in the frontend; its links lead to Devices & services.
   *Suggestion: yes.*
7. **Rights as today.** Every user sees everything, sets thermostats, switches a room's heating and
   sets exceptions; plans, the week and the configuration are for administrators. The frontend talks
   to the integration's own WebSocket commands, which check the user.
   *Suggestion: yes.*
8. **Migration.** Setting up the integration finds the rooms made from the room blueprint and the
   day script, and offers to import them. Imported rooms start paused. A room is taken over when it
   is activated, which turns its automation off (the dialog says so).
   *Suggestion: yes.*
9. **Minimum Home Assistant version:** the one in use when the work starts (2026.12), so newer
   features such as sub-entries for rooms can be used freely.
   *Suggestion: yes; it is for this home first, and HACS shows the requirement to others.*
10. **Test thermostats.** The test instance gets simulated heat-only thermostats that behave like
    the real ones (one setpoint, 5 to 30 °C, a current temperature that follows the setpoint slowly,
    one that can be made unavailable), plus window contacts and a room sensor. Built from Home
    Assistant's own Generic Thermostat and helpers in the test instance's configuration.
    *Suggestion: yes; a small fake thermostat integration in the test instance only where Generic
    Thermostat behaves too differently (e.g. to make one unavailable).*
