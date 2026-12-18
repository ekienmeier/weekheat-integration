# Weekheat

Heating plans for Home Assistant, for homes with radiator thermostats that know exactly one thing:
a target temperature. Weekheat tells them which one, room by room, all week, and gives a
thermostat a new setpoint only when it needs one.

You draw each room a few day plans ("Workday", "Weekend", "Day off"), say which weekday is which
kind of day, and Weekheat does the rest: it follows the plans, notices public holidays, takes
exceptions from a calendar ("Thursday is a bridge day, heat like the weekend"), and switches a
room to its "Day off" plan when the family calendar says *School holiday*. Open a window and the
room turns down; turn a thermostat up by hand and Weekheat leaves it alone until the next period
starts.

![The Weekheat page: the week, the rooms and the next days](https://raw.githubusercontent.com/ekienmeier/weekheat-integration/main/docs/screenshots/page.png)

| A room's plan, on a phone | The room card on a dashboard |
|---|---|
| ![A room's plan with its day chart; the lines can be dragged](https://raw.githubusercontent.com/ekienmeier/weekheat-integration/main/docs/screenshots/plan.png) | ![Two room cards: one with a dial, one with sliders](https://raw.githubusercontent.com/ekienmeier/weekheat-integration/main/docs/screenshots/cards.png) |

![A day's exception: what each room uses and what the day is made](https://raw.githubusercontent.com/ekienmeier/weekheat-integration/main/docs/screenshots/exception.png)

Weekheat is the successor of [weekheat-card](https://github.com/ekienmeier/weekheat-card), a
dashboard card with blueprints; it can import the card's rooms (see *Coming from weekheat-card*).
**Status:** 0.x. It runs a real home's heating, but the version below 1.0 says what it means:
things may still change. Every update keeps your rooms and plans.

## What you get

- **A "Weekheat" page in the sidebar:** the home's week, the rooms with their temperature and
  setpoint, and the next days with the plan each room uses and why. A room opens to its control
  (a dial or sliders), its plans with a day chart whose lines you drag to change times and
  temperatures, and its week. A day opens to its exception.
- **A room card** for dashboards ("Weekheat room" in the card picker), with a dial or with
  sliders, the room's switches and today's plan.
- **A device per room** with these entities:

  | Entity | What it is |
  |---|---|
  | climate (the room's name) | The whole room: setting a temperature is a change by hand for all its thermostats; *off* switches the room's heating off |
  | sensor *Status* | As planned, Changed by hand, Window open, Warm enough, Off, Schedule off, Valve exercise, Unreachable |
  | sensor *Plan today*, *Next change*, *Next temperature* | Today's plan, and when and to what the setpoint changes next |
  | binary sensor *Window* | On once a window or door has been open for the window delay (rooms with windows) |
  | button *Back to plan* | Ends a change by hand |
  | switch *Schedule* | Off leaves the room alone (Weekheat writes nothing) |

- **A device "Weekheat"** for the home: sensors *Today* and *Tomorrow* (Normal, Public holiday,
  Keyword, Exception) with *Reason today* and *Reason tomorrow*, and a calendar "Weekheat" with
  the decided days ahead.
- **The logbook** says why Weekheat wrote each setpoint; **Repairs** says when a room's entity or a
  calendar is missing; **diagnostics** can be downloaded from the integration's page.

## Supported devices

Any `climate` entity that takes a target temperature in *heat* mode, such as a radiator
thermostat (used daily with Aqara W600 valves) or a Generic Thermostat. Thermostats that also cool,
or that need modes of their own, are not supported.
Optional, per room: window and door contacts (`binary_sensor`) and a room thermometer (`sensor`).
Optional for the days: the [Workday](https://www.home-assistant.io/integrations/workday/)
integration, a [Local Calendar](https://www.home-assistant.io/integrations/local_calendar/) for
exceptions, and any calendars for holidays and keywords. Without calendars the rooms simply follow
their plans by the week.

## Installation

Weekheat needs Home Assistant 2026.10 or newer. It is installed through the Marketplace (called
HACS before Home Assistant 2026.12) as a custom repository:

1. Open the Marketplace and choose **Add from a GitHub link**. Paste
   `https://github.com/ekienmeier/weekheat-integration`, type **Integration**. The first time,
   the Marketplace asks you to connect it to GitHub (a code you enter on github.com; it only reads
   public information).
2. Open *Weekheat* in the Marketplace and choose **Install**.
3. Restart Home Assistant.
4. Go to **Settings → Devices & services → Add integration** and choose **Weekheat**.

Without the Marketplace, copy `custom_components/weekheat/` of the latest release into your
configuration's `custom_components/` folder and restart; you then update by hand.

## Setting it up

The setup asks two things, both changeable later under **Settings → Devices & services → Weekheat
→ Configure**:

- **Calendars and holidays.** Every field may stay empty.
  - *Workday sensor*: a workday the Workday sensor says "no" to is a public holiday.
  - *Exceptions calendar*: a Local Calendar that Weekheat writes when you set an exception on
    its page (and that you may write yourself, see *Examples*).
  - *Holiday calendar*: each event in it is a public holiday, its title shown as the reason.
  - *Keyword calendars*: searched for the plans' keywords, in this order.
- **Valve exercise.** Once a week, at the day and time you choose, each room's valves open and
  close fully, twice, so they do not stick over the summer. *Wait per step* is how long each step
  holds (slow valves need about a minute). *No valve exercise* leaves it out.

Then add the rooms: on the Weekheat entry, **Add room**, with a name and its thermostats. A new room
gets two starter plans and starts running at once. Its **Reconfigure** sets the rest:

| Setting | What it does |
|---|---|
| Thermostats | The `climate` entities Weekheat writes |
| Windows and doors | Open for longer than the *window delay* (30 s unless changed), they turn the room down to 5 °C until they close |
| Room sensor | A thermometer in the room. Once the room is the *margin* (0.1 °C unless changed) above the setpoint, the valves are closed; they reopen when it is back down. For thermostats that measure next to the hot radiator and overshoot |

The plans, the week and the room order are set on the **Weekheat page** by administrators; every
user can change a room's temperature and set a day's exception.

## How it works

- **Plans** cover a whole day: periods with a start time and a temperature, or *Off* (5 °C).
- **The week** says which weekday is which **day type** (Workday, Weekend, or your own), and each
  room says which plan it uses on each day type and on public holidays. A room may also give a
  single weekday a plan of its own ("Friday: Home office").
- **A day's plan** is decided in this order: an exception, a keyword, a public holiday, the room's
  own weekday, the day type.
- **Keywords** belong to plans. A plan with the keyword "school holiday" is used on any day whose
  event in a keyword calendar has those words in its title ("School holiday – autumn"); case,
  accents and punctuation do not matter.
- **Changes by hand**, on the page, the card, the climate entity or the thermostat itself, hold
  until the next period starts, or until *Back to plan*.
- **Data update:** Weekheat reacts at once to its thermostats, windows, room sensors and its own
  switches. It decides the days at midnight, every 15 minutes (a calendar entry made today counts
  within 15 minutes) and whenever its settings, a plan or an exception change. A setpoint is only
  written when it differs from what the thermostat already has, so battery-powered valves are not
  woken for nothing.
- **After a restart** of Home Assistant, every room picks up where it was: changes by hand that
  are still current stay, everything else follows the plan.

## Examples

- **A sick day:** give the plan "Day off" the keyword "sick". An all-day event "Sam sick" in the
  family calendar heats that day like a day off, in every room whose plan has the keyword.
- **A bridge day:** on the Weekheat page, open the day and choose *Like a Weekend*, with a note.
  Weekheat writes it into the exceptions calendar, where it also shows as an event
  ("Day: Weekend – Bridge day"). Writing such an all-day event into the calendar yourself does
  the same; "Holiday", "Like the week" and "Plan: <name>" work too, each optionally followed by
  " – " and a note.
- **Holidays away:** a plan "Away" with everything at 16 °C and the keyword "vacation"; an event
  "Vacation" over two weeks in the family calendar.
- **An automation** that pauses a room while it is aired: switch the room's *Schedule* off and on
  again, or set its climate entity's temperature for a change by hand.

## Limitations

- **Heat only,** one setpoint per thermostat: no cooling, no heat pumps with modes of their own,
  no valve positions.
- **One plan per room:** the thermostats of a room all get the same setpoint (the room's climate
  entity can still set one thermostat on the page or card).
- **A plan is the same on every day it is used;** for a single date, use an exception, a keyword
  or a weekday's own plan.
- **One Weekheat per Home Assistant.**
- The page and the card are in **English and German**.

## Troubleshooting

- **A room does not do what you expect:** its *Status* sensor says why (Window open, Warm enough,
  Changed by hand …), and the **logbook** has an entry for every setpoint Weekheat wrote, with its
  reason.
- **The wrong plan on a day:** open the day on the Weekheat page; it shows each room's plan and why
  (exception, keyword, holiday, weekday, day type).
- **A thermostat is "Unreachable":** Weekheat keeps the other thermostats running and writes the
  missing one again once it answers.
- **Repairs** lists a room entity or calendar that Home Assistant no longer knows; the room keeps
  running without it.
- **The page says "Weekheat was updated":** reload the browser page.
- **Reporting a problem:** download the diagnostics (Settings → Devices & services → Weekheat → ⋮ →
  Download diagnostics) and attach them to an
  [issue](https://github.com/ekienmeier/weekheat-integration/issues). They contain your rooms'
  settings, plans and states and the titles of the coming days' calendar events; Weekheat holds
  no passwords or tokens. Look through them before you post them.

## Coming from weekheat-card

The setup finds weekheat-card's room automations and offers to import them, with their plans,
calendars and valve exercise (later: *Configure → Import from weekheat-card*). Imported rooms
start with their *Schedule* off, so the card's automation keeps heating them. Switching a room's
*Schedule* on takes it over: Weekheat switches the card's automation off. Once every room is taken
over, Repairs lists what the card left behind, for you to delete.

## Removing Weekheat

1. **Settings → Devices & services → Weekheat → ⋮ → Delete.** This removes its rooms, devices,
   entities and stored plans. The thermostats keep the setpoint they had last.
2. Remove the room cards from your dashboards.
3. In the Marketplace, open *Weekheat* and choose **Uninstall**, then restart Home Assistant.

Calendars, the Workday sensor and the exceptions calendar's events are yours and stay.

## Development

`tools/check.sh` runs every check (format, lint, types, tests with coverage); CI runs the same,
plus Home Assistant's hassfest and HACS's validation. It needs [uv](https://docs.astral.sh/uv/) and
Node 22 with [pnpm](https://pnpm.io) (`pnpm install`); `pnpm run build` rebuilds the frontend's
bundle, `pnpm run e2e` runs the Playwright run against a test instance in Docker
(`uv run tools/devha.py demo up`). How it is built: [docs/design.md](docs/design.md); the
decisions: [docs/decisions.md](docs/decisions.md); the rules for the code:
[docs/coding-guidelines.md](docs/coding-guidelines.md); Home Assistant's quality scale:
[docs/quality-scale.md](docs/quality-scale.md).

## License

MIT, see [LICENSE](LICENSE). Like weekheat-card, modelled on
[Temperate](https://github.com/xman2000/temperate-card).
