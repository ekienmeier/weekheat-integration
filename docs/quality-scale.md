# Weekheat and Home Assistant's Integration Quality Scale

Guideline H11: the [Integration Quality Scale](https://developers.home-assistant.io/docs/core/integration-quality-scale/)'s
rules up to **Gold** apply where they make sense for a custom integration. Each is listed here as
**done** (where), **exempt** (why) or **open** (what is missing). Nobody grades a custom
integration; this is Weekheat's own check, kept up to date with each release (decisions.md,
round 25, point 3: a list for 0.1.0, fixing only what is cheap or matters for safety).

Weekheat has no device or service of its own to talk to: it reads and writes Home Assistant's
climate entities, sensors and calendars (`iot_class: calculated`). Rules about connections,
credentials, polling and discovery are exempt for that reason.

Checked for 0.1.0, 2026-12-18.

## Bronze

| Rule | | Where, or why not |
|---|---|---|
| action-setup | exempt | Weekheat registers no actions of its own; its entities take Home Assistant's (`climate.set_temperature`, `switch.turn_on`, `button.press`). |
| appropriate-polling | done | Nothing is polled: rooms run on state changes and a 15-minute tick (`runtime/room.py`). |
| brands | done | The icon in `custom_components/weekheat/brand/` (round 9), drawn by `tools/brand.py`. |
| common-modules | done | Shared code in `runtime/` (entities' base classes in `runtime/entities.py`). |
| config-flow-test-coverage | done | Flows at 100 % (guideline T4), `tests/test_config_flow.py`, `tests/flows/`. |
| config-flow | done | Set up, options and rooms in the UI (`config_flow.py`, `flows/`); no YAML. |
| dependency-transparency | done | No requirements. |
| docs-actions | exempt | No actions of its own. |
| docs-high-level-description | open | To write in the README before 0.1.0: README, *What it is*. |
| docs-installation-instructions | open | To write in the README before 0.1.0: README, *Installation*. |
| docs-removal-instructions | open | To write in the README before 0.1.0: README, *Removing Weekheat*. |
| entity-event-setup | done | Listeners start with the room runners and stop on unload (guideline H3, `tests/test_init.py`). |
| entity-unique-id | done | Room's sub-entry id and a fixed key (guideline H4, `runtime/ids.py`). |
| has-entity-name | done | `_attr_has_entity_name` with translated names (H4). |
| runtime-data | done | `entry.runtime_data` (H2, `runtime/entry.py`). |
| test-before-configure | exempt | Nothing to connect to; the forms check what they are given (thermostats, calendars). |
| test-before-setup | exempt | Nothing to connect to; a missing thermostat or calendar is reported per room, and Weekheat runs on (H7). |
| unique-config-entry | done | `single_config_entry` in the manifest. |

## Silver

| Rule | | Where, or why not |
|---|---|---|
| action-exceptions | done | Refused actions raise `HomeAssistantError` subclasses with translation keys (H5; e.g. heating off, room paused). |
| config-entry-unloading | done | `async_unload_entry`, tested (H3). |
| docs-configuration-parameters | open | To write in the README before 0.1.0: README, *Setting it up* (options, calendars, the valve exercise). |
| docs-installation-parameters | open | To write in the README before 0.1.0: README, *Setting it up*. |
| entity-unavailable | exempt | Weekheat's entities are calculated and always have a value; a thermostat that cannot be reached shows in the room's status and diagnostics, and is written once it is back. |
| integration-owner | done | `codeowners` in the manifest. |
| log-when-unavailable | exempt | No connection of its own; a write a thermostat refuses is logged as a warning (`runtime/writer.py`). |
| parallel-updates | done | `PARALLEL_UPDATES = 0` in every platform (nothing polled). |
| reauthentication-flow | exempt | No credentials. |
| test-coverage | done | Above 95 % (T4; 99 % at 0.1.0). |

## Gold

| Rule | | Where, or why not |
|---|---|---|
| devices | done | A device per room and one for the home (`runtime/entities.py`). |
| diagnostics | done | On the integration, a room and the home (`diagnostics.py`). |
| discovery-update-info | exempt | Nothing to discover. |
| discovery | exempt | Nothing to discover: rooms are made of thermostats the user picks. |
| docs-data-update | open | To write in the README before 0.1.0: README: how rooms run (state changes, the 15-minute tick, calendar checks). |
| docs-examples | open | To write in the README before 0.1.0: README, *Examples* (keywords, a sick day, a holiday). |
| docs-known-limitations | open | To write in the README before 0.1.0: README, *Limitations* (heat only, one setpoint per thermostat). |
| docs-supported-devices | open | To write in the README before 0.1.0: README: any `climate` entity with a target temperature in heat mode. |
| docs-supported-functions | open | To write in the README before 0.1.0: README: the entities and the page. |
| docs-troubleshooting | open | To write in the README before 0.1.0: README, *Troubleshooting*. |
| docs-use-cases | open | To write in the README before 0.1.0: README, *What it is*. |
| dynamic-devices | done | Adding a room (sub-entry) adds its device without a restart. |
| entity-category | done | *Zeitplan* is a configuration entity; the rest are controls and states. |
| entity-device-class | done | Window, enum, timestamp and temperature sensors. |
| entity-disabled-by-default | exempt | Every entity is used by the page, the card or automations. |
| entity-translations | done | Names and states from `translations/` (H4, H5). |
| exception-translations | done | `translations/*.json`, `exceptions`. |
| icon-translations | open | No `icons.json` yet: the entities use their device classes' icons. *Later*: the status sensor's states with the page's status icons. |
| reconfiguration-flow | done | A room's *Reconfigure*; Weekheat's own settings through *Configure* (options). |
| repair-issues | done | weekheat-card's leftovers and missing entities (`runtime/repairs.py`). |
| stale-devices | done | Removing a room removes its device (`tests/flows/test_room_flow.py`). |

## Platinum (not required)

| Rule | | |
|---|---|---|
| async-dependency | done | No dependencies. |
| inject-websession | exempt | No web requests. |
| strict-typing | done | `mypy --strict` (A6). |
