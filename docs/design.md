# Weekheat Integration design

Status: started 2026-12-14; nothing runs yet beyond setting up the empty integration. This document
says how the integration is built and why; the decisions behind it are in
[decisions.md](decisions.md), the rules for the code in [coding-guidelines.md](coding-guidelines.md).

**What Weekheat does** (plans, the week, working and free days, manual changes, windows, the room
sensor, the heating switch, the valve exercise, Home Assistant restarts) is described in
weekheat-card's [design.md](https://github.com/ekienmeier/weekheat-card/blob/main/docs/design.md).
The integration keeps that behaviour (decisions.md, start, point 8); this document only describes
what is different and how it is built.

## Parts

| Part | What it is | One per |
|---|---|---|
| Config entry "Weekheat" | Set up once (Settings → Devices & services). *Configure*: the day settings and the valve exercise | home |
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
frontend/                     the frontend's sources (later), bundled into the integration
tests/                        pytest: behaviour, and the guidelines' rule tests
tools/                        check.sh and the tools for the test instance
```

Each layer imports only from the ones below it, and the surfaces (the flows, the platforms, the API,
`__init__.py`) never import each other (guideline A2, checked by `tests/test_layers.py`). The type of
the config entry lives in `runtime/entry.py` so that every surface can use it.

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
| week | Woche | Which plan a working day uses on each weekday |
| free-day plan | Plan für freie Tage | The plan every free day uses |
| working day, free day | Werktag, Freier Tag | The day decision, once for the whole home |
| exception | Ausnahme | A day set by hand in the exceptions calendar |
| keyword rule | Stichwort | A calendar keyword that makes a day free or names a plan |
| manual change | Manuell | A setpoint set by hand; it holds until the next period |
| heating switch | Heizung | A room's heat/off; off means 5 °C |
| window | Fenster | A window or door contact; open (after the delay) means 5 °C |
| room sensor | Raumsensor | A thermometer in the room; with the margin (Spielraum) it closes the valve when the room is warm enough |
| valve exercise | Ventilpflege | Opening and closing the valves now and then so they do not stick |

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
  | `test_room_plan.py` | applying periods, Off, writes only on a change | open |
  | `test_room_hold.py` | manual changes holding until the next period | open |
  | `test_plan_names.py` | the plan a day uses (week, free day, keywords, exceptions) | open |
  | `test_exercise.py` | the valve exercise | open |

- Checks against a running Home Assistant use the test instance in Docker, never the live one
  (decisions.md, start, point 5). `uv run tools/devha.py up` starts it at port 8124 (Home
  Assistant 2026.12.2, like the live one) and onboards it on its first start; `down` stops it,
  `status` says whether it answers. Its definition is `tools/devha/compose.yaml`, its configuration
  `tools/devha/configuration.yaml` (read-only in the container): no `default_config`, so nothing
  discovers devices on the network; the database (3 days) is a file in `.devha/config/`. It simulates three rooms:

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
