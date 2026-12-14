"""A room simulated around `domain/control/`, for the scenarios of weekheat-card's blueprint tests.

The room "Bad" has two thermostats and the starter plans (Werktag: 06:00 21 °C, 07:00 17 °C,
17:00 21 °C, 21:00 18 °C, 22:00 Off; Freier Tag on Saturdays and Sundays). The home starts on
Monday 2026-11-16 at 05:00 in Vienna. Thermostats take every setpoint written to them at once,
unless they are unavailable. Each method does what the runtime will do: read, decide, write,
confirm.
"""

from dataclasses import dataclass, field, replace
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from custom_components.weekheat.domain.constants import OFF_C
from custom_components.weekheat.domain.control.context import Cause, RunCause
from custom_components.weekheat.domain.control.memory import RoomMemory, RoomRun, confirm_write
from custom_components.weekheat.domain.control.run import decide_run
from custom_components.weekheat.domain.days import Day, DayKind
from custom_components.weekheat.domain.periods import minute_of_day
from custom_components.weekheat.domain.plans import (
    STARTER_FREE_DAY,
    STARTER_WORKING_DAY,
    Plan,
    RoomPlans,
    Week,
)
from custom_components.weekheat.domain.room import RoomConfig, RoomReadings, ThermostatReading
from custom_components.weekheat.domain.schedule import wanted_setpoint

A, B, C = "climate.bad_a", "climate.bad_b", "climate.bad_c"  # the thermostats
WINDOW = "binary_sensor.bad_window"  # the room's window, in rooms that have one
SENSOR = "sensor.bad_temperature"  # the room sensor, in rooms that have one
BAD = RoomConfig("Bad", (A, B))  # the room without windows and room sensor
START = datetime(2026, 11, 16, 5, 0, tzinfo=ZoneInfo("Europe/Vienna"))  # Monday, 05:00
FREE_WEEKDAYS = (5, 6)  # Saturday and Sunday, as `date.weekday()` counts them
# The starter plans: Werktag on every working day, Freier Tag on free days.
STARTER = RoomPlans(
    plans=(
        Plan("werktag", "Werktag", STARTER_WORKING_DAY),
        Plan("frei", "Freier Tag", STARTER_FREE_DAY),
    ),
    week=Week({}, free_day_plan_id="frei"),
)


def plain_day(day: date) -> Day:
    """A day decided by its weekday alone: Saturday and Sunday free."""
    is_free = day.weekday() in FREE_WEEKDAYS
    return Day(day, is_free=is_free, kind=DayKind.WEEKEND if is_free else DayKind.PLAIN)


@dataclass
class SimRoom:
    """The simulated room and its devices."""

    config: RoomConfig = BAD  # the room
    plans: RoomPlans = STARTER  # its plans and week
    now: datetime = START  # the simulated time
    memory: RoomMemory = field(default_factory=RoomMemory)  # what the room remembers
    # What each thermostat reports; a new one has OFF_C.
    thermostats: dict[str, ThermostatReading] = field(default_factory=dict)
    open_since: dict[str, datetime] = field(default_factory=dict)  # the open windows
    room_c: float | None = None  # the room sensor's value
    is_heating_on: bool = True  # the room's heating switch
    taken: list[tuple[str, float]] = field(default_factory=list)  # the writes thermostats took
    last_run: RoomRun | None = None  # the last run's result

    def reading(self, entity_id: str) -> ThermostatReading:
        """What a thermostat reports now."""
        return self.thermostats.get(
            entity_id, ThermostatReading(is_available=True, setpoint_c=OFF_C)
        )

    def readings(self) -> RoomReadings:
        """The room's readings now."""
        thermostats = {entity_id: self.reading(entity_id) for entity_id in self.config.thermostats}
        return RoomReadings(
            self.now, thermostats, dict(self.open_since), self.room_c, self.is_heating_on
        )

    def run(self, cause: RunCause | None = None) -> RoomRun:
        """One run of the room now, its writes carried out and confirmed."""
        wanted_c = wanted_setpoint(self.plans, plain_day(self.now.date()), minute_of_day(self.now))
        room_run = decide_run(
            self.config, self.memory, self.readings(), wanted_c, cause or RunCause()
        )
        self.memory, self.last_run = room_run.memory, room_run
        for write in room_run.writes:
            if self.reading(write.entity_id).is_available:
                self.set_thermostat(write.entity_id, write.setpoint_c)
                self.taken.append((write.entity_id, write.setpoint_c))
                self.memory = confirm_write(self.memory, write)
        return room_run

    def at(self, clock: str, days: int = 0) -> RoomRun:
        """Move to a time of day (`days` later) and run there."""
        day = self.now.date() + timedelta(days=days)
        self.now = datetime.combine(day, time.fromisoformat(clock), tzinfo=self.now.tzinfo)
        return self.run()

    def wait(self, seconds: int) -> RoomRun:
        """Let some seconds pass and run."""
        self.now += timedelta(seconds=seconds)
        return self.run()

    def take(self) -> list[tuple[str, float]]:
        """The writes taken since the last call."""
        taken, self.taken = self.taken, []
        return taken

    def set_thermostat(self, entity_id: str, setpoint_c: float) -> None:
        """Set a thermostat's setpoint (on, available) without a run."""
        self.thermostats[entity_id] = ThermostatReading(is_available=True, setpoint_c=setpoint_c)

    def by_hand(self, entity_id: str, setpoint_c: float) -> RoomRun:
        """Set a thermostat by hand; the room runs on the setpoint change."""
        self.set_thermostat(entity_id, setpoint_c)
        return self.run(RunCause(Cause.SETPOINT, entity_id, setpoint_c))

    def unavailable(self, entity_id: str) -> None:
        """Make a thermostat unreachable."""
        self.thermostats[entity_id] = replace(self.reading(entity_id), is_available=False)

    def setpoints(self) -> list[float | None]:
        """The thermostats' setpoints, in the room's order."""
        return [self.reading(entity_id).setpoint_c for entity_id in self.config.thermostats]
