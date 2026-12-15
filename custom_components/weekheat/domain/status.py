"""What a room is doing right now: its status, the setpoint and temperature it shows, whether it
heats, and whether it was changed by hand.

The status is the first that applies of paused, valve exercise, off, window open, warm enough,
unreachable, manual and plan (decisions.md, round 3, point 5); the climate entity, the sensors and
the frontend all show this one result (guideline D3). From weekheat-card's `room-status.js`. This
module writes nothing and decides no run (see `control/`).
"""

from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from .constants import HEATING_MARGIN_C, SAME_SETPOINT_C
from .control.memory import RoomMemory
from .room import RoomConfig, RoomReadings, ThermostatReading


class RoomState(StrEnum):
    """A room's status, in the order of precedence."""

    PAUSED = "paused"  # the switch *Zeitplan* is off: Weekheat leaves the room alone
    EXERCISE = "exercise"  # the valve exercise is running
    OFF = "off"  # the heating switch is off
    WINDOW = "window"  # a window is open: the valves are at Off
    WARM_ENOUGH = "warm_enough"  # the room sensor holds the valves closed
    UNREACHABLE = "unreachable"  # at least one thermostat cannot be reached
    MANUAL = "manual"  # a thermostat's setpoint differs from the plan's
    PLAN = "plan"  # as planned


class Activity(StrEnum):
    """What the runtime is doing with a room, besides its runs."""

    RUNNING = "running"  # Weekheat controls the room
    PAUSED = "paused"  # the switch *Zeitplan* is off
    EXERCISE = "exercise"  # the valve exercise is running


@dataclass(frozen=True)
class StatusInput:
    """What a room's status is computed from."""

    config: RoomConfig  # the room
    memory: RoomMemory  # what it remembers (`control/`)
    readings: RoomReadings  # what its devices report
    wanted_c: float  # the setpoint its plan wants now, in °C
    activity: Activity = Activity.RUNNING  # what the runtime is doing with it


@dataclass(frozen=True)
class RoomStatus:
    """What a room shows."""

    state: RoomState  # its status
    setpoint_c: float  # the setpoint it shows, in °C: what comes back while it is held
    current_c: float | None  # the room temperature in °C; None: nothing reports one
    is_heating: bool  # a valve is heating (see `is_heating`)
    is_manual: bool  # a setpoint differs from the plan's (*Zurück zum Plan* can be offered)
    unreachable: int  # how many of its thermostats cannot be reached


@dataclass(frozen=True)
class ThermostatStatus:
    """What one of a room's thermostats shows."""

    entity_id: str  # the thermostat
    is_available: bool  # it can be reached
    is_off: bool  # its HVAC mode is off
    setpoint_c: float | None  # its own setpoint in °C; None: it reports none
    current_c: float | None  # its own temperature in °C; None: it reports none
    is_heating: bool  # it heats (see `is_heating`)
    is_manual: bool  # the room was changed by hand and this thermostat is not at the plan's


def thermostat_statuses(given: StatusInput, room: RoomStatus) -> list[ThermostatStatus]:
    """What each of the room's thermostats shows, in the room's order."""
    return [thermostat_status(given, room, entity_id) for entity_id in given.config.thermostats]


def thermostat_status(given: StatusInput, room: RoomStatus, entity_id: str) -> ThermostatStatus:
    """What one thermostat shows: its own readings, and whether it is one the room's change by
    hand left off the plan."""
    reading = given.readings.thermostat(entity_id)
    available = reading.is_available
    return ThermostatStatus(
        entity_id=entity_id,
        is_available=available,
        is_off=reading.is_off,
        setpoint_c=reading.setpoint_c,
        current_c=reading.current_c,
        is_heating=available and is_heating(reading, reading.setpoint_c),
        is_manual=room.is_manual and available and differs(reading, given.wanted_c),
    )


def average(values: Iterable[float | None]) -> float | None:
    """The average of some values, ignoring None; None if there is none."""
    numbers = [value for value in values if value is not None]
    return sum(numbers) / len(numbers) if numbers else None


def is_heating(reading: ThermostatReading, setpoint_c: float | None) -> bool:
    """Whether a thermostat heats: it says so, and its temperature is below its setpoint.

    Over HomeKit, Aqara valves report "heating" whenever the mode is heat, so a valve whose
    temperature is at most HEATING_MARGIN_C below the setpoint does not count.
    """
    current_c = reading.current_c
    if not reading.is_heating or current_c is None or setpoint_c is None:
        return reading.is_heating
    return current_c < setpoint_c - HEATING_MARGIN_C


def reachable(config: RoomConfig, readings: RoomReadings) -> list[ThermostatReading]:
    """The readings of the room's thermostats that can be reached."""
    found = (readings.thermostat(entity_id) for entity_id in config.thermostats)
    return [reading for reading in found if reading.is_available]


def shown_setpoint(
    memory: RoomMemory, available: list[ThermostatReading], wanted_c: float
) -> float:
    """The room's setpoint: while held the saved ones', else the thermostats' (their average while
    they differ); the plan's when there is none."""
    if memory.saved_c is not None:
        shown_c = average(memory.saved_c.values())
    else:
        shown_c = average(reading.setpoint_c for reading in available)
    return wanted_c if shown_c is None else shown_c


def differs(reading: ThermostatReading, wanted_c: float) -> bool:
    """Whether a reachable thermostat is not at the plan's setpoint (off counts as differing)."""
    setpoint_c = reading.setpoint_c
    return reading.is_off or setpoint_c is None or abs(setpoint_c - wanted_c) >= SAME_SETPOINT_C


def is_manual(memory: RoomMemory, available: list[ThermostatReading], wanted_c: float) -> bool:
    """Whether the room differs from its plan by hand. While the room sensor holds it, the saved
    setpoints count; an open window never is a manual change."""
    if memory.saved_c is None:
        return any(differs(reading, wanted_c) for reading in available)
    if not memory.is_room_closed:
        return False
    saved = (value for value in memory.saved_c.values() if value is not None)
    return any(abs(value - wanted_c) >= SAME_SETPOINT_C for value in saved)


def room_state(flags: dict[RoomState, bool]) -> RoomState:
    """The first state in RoomState's order whose flag is set; PLAN if none is."""
    return next((state for state in RoomState if flags.get(state)), RoomState.PLAN)


def room_temperature(readings: RoomReadings, available: list[ThermostatReading]) -> float | None:
    """The room temperature: the room sensor's, else the average of the thermostats'."""
    if readings.room_c is not None:
        return readings.room_c
    return average(reading.current_c for reading in available)


def state_flags(
    config: RoomConfig, memory: RoomMemory, readings: RoomReadings, activity: Activity
) -> dict[RoomState, bool]:
    """Which states apply to a room, except MANUAL."""
    return {
        RoomState.PAUSED: activity is Activity.PAUSED,
        RoomState.EXERCISE: activity is Activity.EXERCISE,
        RoomState.OFF: not readings.is_heating_on,
        RoomState.WINDOW: memory.is_held and not memory.is_room_closed,
        RoomState.WARM_ENOUGH: memory.is_room_closed,
        RoomState.UNREACHABLE: len(reachable(config, readings)) < len(config.thermostats),
    }


def room_status(given: StatusInput) -> RoomStatus:
    """What a room shows."""
    memory, readings = given.memory, given.readings
    available = reachable(given.config, readings)
    is_controlled = readings.is_heating_on and given.activity is Activity.RUNNING
    manual = is_controlled and is_manual(memory, available, given.wanted_c)
    flags = state_flags(given.config, memory, readings, given.activity) | {RoomState.MANUAL: manual}
    heats = any(is_heating(reading, reading.setpoint_c) for reading in available)
    return RoomStatus(
        state=room_state(flags),
        setpoint_c=shown_setpoint(memory, available, given.wanted_c),
        current_c=room_temperature(readings, available),
        is_heating=heats and not memory.is_room_closed,
        is_manual=manual,
        unreachable=len(given.config.thermostats) - len(available),
    )
