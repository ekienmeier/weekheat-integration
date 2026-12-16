# Weekheat Integration

A Home Assistant integration for heating plans on heat-only thermostats (radiator valves with one
setpoint): named day plans per room, a week of day types for the whole home (*Wochentag*,
*Wochenende*, or your own), each room's plan per day type and for public holidays, and keywords:
write "krank" or "Home Office" in your family calendar and the rooms whose plans carry that word
use them that day (a late entry is noticed within 15 minutes).

It is the successor of [weekheat-card](https://github.com/ekienmeier/weekheat-card), which does the same
with a dashboard card and blueprints. As an integration, Weekheat is configured where Home Assistant
keeps configuration (Settings → Devices & services → Weekheat), each room is a device with its own
entities, and one install brings the frontend (a Weekheat page in the sidebar and a card per room).

## Status

In development; nothing to install yet. Weekheat can be set up, rooms can be added or imported
from weekheat-card, and they follow their plans. Each room has its climate entity, its sensors
(status, today's plan, next change), *Fenster*, *Zurück zum Plan* and *Zeitplan*; the home shows
today and tomorrow and has a calendar of the days ahead. Once every card room is taken over,
Repairs lists what weekheat-card left to delete. The sidebar page "Weekheat" shows the home's week,
the rooms and the next days, and a room opens to its dial, its switches and *Zurück zum Plan*, its
plans with their keywords and its week (administrators edit them and the home's week); a day of
the day list shows each room's plan and opens its exception, and administrators can reorder the
rooms. The room card shows one room on a dashboard, with a dial or with sliders.
Calendars are optional: without them the rooms follow their plans by the home's week, and only
exceptions (an exceptions calendar, e.g. a local calendar) and keywords need one.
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
