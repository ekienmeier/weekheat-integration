"""The shapes of what Weekheat sends the frontend (guideline F9): defined here once, mirrored as
JSDoc typedefs in the frontend's `api/`, and checked against each other through the examples
`tests/api/` writes to `frontend/tests/fixtures/`.

A message is a dataclass, sent as `dataclasses.asdict` of it; a room's status and a day's label
are the domain's own dataclasses (`domain/status.py`, `domain/day_label.py`), and so is a
thermostat's status, and its plans are
the store's JSON (`PlansJson`, `storage/codec.py`). What the frontend sends is checked by the
schemas in `commands.py`.
"""

from dataclasses import dataclass

from ..domain.day_label import DayLabel
from ..domain.exceptions import ExceptionDay
from ..domain.plans import PlanReason
from ..domain.status import RoomStatus, ThermostatStatus
from ..storage.codec import PlansJson, WeekJson


@dataclass(frozen=True)
class Limits:
    """The heating's limits, which the frontend uses and never defines itself (guideline D5)."""

    min_c: float  # the lowest setpoint a plan may have, in °C
    max_c: float  # the highest setpoint, in °C
    step_c: float  # a plan's setpoint step, in °C
    off_c: float  # the setpoint that means off, in °C


@dataclass(frozen=True)
class RoomEntities:
    """The entity ids of a room's entities the frontend acts on; None: not (yet) there."""

    climate: str | None  # the room's climate entity: setpoint, heating on and off
    schedule: str | None  # the *Zeitplan* switch
    back_to_plan: str | None  # the *Zurück zum Plan* button


@dataclass(frozen=True)
class NextChange:
    """A room's next change within the decided days."""

    at: str  # when, ISO 8601 with the offset
    setpoint_c: float  # the setpoint it brings, in °C


@dataclass(frozen=True)
class ThermostatMessage:
    """One of a room's thermostats: its name and what it shows (`ThermostatStatus`)."""

    name: str  # its name in Home Assistant, else its entity id
    status: ThermostatStatus  # what it shows


@dataclass(frozen=True)
class RoomNow:
    """What a room shows now."""

    status: RoomStatus | None  # its status; None: nothing known yet
    plan_c: float | None  # the setpoint its plan wants now, in °C; None: nothing known yet
    thermostats: list[ThermostatMessage]  # its thermostats, in the room's order
    plan_today: str | None  # the name of today's plan; None: none
    next_change: NextChange | None  # its next change; None: none within the decided days


@dataclass(frozen=True)
class RoomMessage:
    """A room as the frontend shows it."""

    id: str  # the room's sub-entry id
    name: str  # its name
    thermostats: list[str]  # its thermostats' entity ids
    entities: RoomEntities  # its entities the frontend acts on
    imported: bool  # it came from weekheat-card and the card's automation is still there
    heating_on: bool  # its heating is on
    scheduled: bool  # Weekheat runs it (*Zeitplan*)
    now: RoomNow  # what it shows now
    plans: PlansJson  # its plans and week, as stored
    revision: str  # the plans' revision, sent back when saving them


@dataclass(frozen=True)
class RoomDayMessage:
    """The plan a room uses on a decided day, and why (`domain/plans.py`, `plan_choice`)."""

    room_id: str  # the room's sub-entry id
    plan_id: str  # the plan's id in the room's plans
    reason: PlanReason  # why the room uses it
    keyword: str | None  # the keyword found, for the reason "keyword"


@dataclass(frozen=True)
class DayMessage:
    """A decided day as the frontend shows it."""

    date: str  # the date, ISO 8601
    label: DayLabel  # what is shown of it
    exception: ExceptionDay | None  # the exception set for it; None: none
    rooms: list[RoomDayMessage]  # each room's plan, in the rooms' order


@dataclass(frozen=True)
class SettingsMessage:
    """What is set in *Configure*, as the page's settings section shows it (round 14, point 2);
    entities by their names."""

    exceptions_calendar: str | None  # the exceptions calendar; None: none, so no exceptions
    holiday_calendar: str | None  # the holiday calendar; None: none
    keyword_calendars: list[str]  # the keyword calendars, in order
    workday_sensor: str | None  # the Workday sensor; None: none
    exercise_weekday: str | None  # the valve exercise's weekday key ("mon" … "sun"); None: off
    exercise_time: str  # its time of day, "HH:MM"


@dataclass(frozen=True)
class Snapshot:
    """Everything the frontend shows, sent on subscribing and after every change."""

    version: str  # the integration's version: a different one makes the frontend reload (F10)
    running: bool  # Weekheat runs; otherwise there are no rooms and no days
    is_admin: bool  # the user is an administrator (plans, week and order may be changed)
    limits: Limits  # the heating's limits
    rooms: list[RoomMessage]  # the rooms in their order
    days: list[DayMessage]  # the decided days from today on
    week: WeekJson | None  # the home's week; None while Weekheat does not run
    week_revision: str | None  # its revision, which `weekheat/week/save` must name
    settings: SettingsMessage | None  # what is set in *Configure*; None while Weekheat does not run
