# Weekheat Integration

A Home Assistant integration for heating plans on heat-only thermostats (radiator valves with one
setpoint): named day plans per room, a week that says which plan a working day uses, a free-day plan,
and one decision per day for the whole home whether it is a working day or a free day.

It is the successor of [weekheat-card](https://github.com/ekienmeier/weekheat-card), which does the same
with a dashboard card and blueprints. As an integration, Weekheat is configured where Home Assistant
keeps configuration (Settings → Devices & services → Weekheat), each room is a device with its own
entities, and one install brings the frontend (a Weekheat page in the sidebar and a card per room).

## Status

In development; nothing to install yet. Weekheat can be set up, rooms can be added or imported
from weekheat-card, and they follow their plans. Each room has its climate entity, its sensors
(status, today's plan, next change), *Fenster*, *Zurück zum Plan* and *Zeitplan*; the home shows
today and tomorrow and has a calendar of the days ahead. Once every card room is taken over,
Repairs lists what weekheat-card left to delete. The sidebar page "Weekheat" shows the rooms and
the next days, and a room opens to its dial, its switches and *Zurück zum Plan*, its plans and its
week (administrators edit them); a day of the day list opens its exception, and administrators
can reorder the rooms. The room card shows one room on a dashboard, with a dial or with sliders.
The decisions are in [docs/decisions.md](docs/decisions.md), how it is built in
[docs/design.md](docs/design.md). Until it is ready, weekheat-card stays in use and gets fixes only.

## Development

`tools/check.sh` runs every check (format, lint, types, tests with coverage); CI runs the same, plus
Home Assistant's hassfest and HACS's validation. It needs [uv](https://docs.astral.sh/uv/), which
installs the tools and Home Assistant's test harness into the project's `.venv`, and Node 22 with
[pnpm](https://pnpm.io) (`pnpm install`) for the frontend; `pnpm run build` rebuilds the bundle. The rules for the
code are in [docs/coding-guidelines.md](docs/coding-guidelines.md).

## License

MIT, see [LICENSE](LICENSE). Like weekheat-card, modelled on
[Temperate](https://github.com/xman2000/temperate-card).
