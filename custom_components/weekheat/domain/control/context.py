"""Everything one run of a room decides on, and the small rules all run modes share.

From weekheat-card's room blueprint: its trigger ids (`RunCause`), its variables (`last`, the
`same_wanted` comparison), and how it turns a list of thermostats into writes. This module picks no
run mode and writes nothing itself (see `modes.py` and the modules of each mode).
"""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from enum import StrEnum

from ..constants import ABOVE_OFF_C, OFF_C, SAME_SETPOINT_C, SAME_WANTED_C
from ..room import RoomConfig, RoomReadings, ThermostatReading
from .memory import RoomMemory, Write


class Cause(StrEnum):
    """Why a room runs, as far as a run mode cares."""

    UPDATE = "update"  # anything else: a period, a timer, a window, the room sensor, a plan edit
    START = "start"  # Home Assistant started
    BACK = "back"  # a thermostat can be reached again
    SWITCH = "switch"  # the heating switch changed
    SETPOINT = "setpoint"  # a thermostat's setpoint changed (by hand, or by Weekheat)


@dataclass(frozen=True)
class RunCause:
    """Why a room runs."""

    kind: Cause = Cause.UPDATE  # the cause
    entity_id: str | None = None  # BACK and SETPOINT: the thermostat
    setpoint_c: float | None = None  # SETPOINT: its new setpoint in °C


@dataclass(frozen=True)
class RunContext:
    """One run's inputs."""

    config: RoomConfig  # the room
    memory: RoomMemory  # what it remembers, its thermostats' saved setpoints completed
    readings: RoomReadings  # what its devices report
    wanted_c: float  # the setpoint its plan wants now, in °C
    cause: RunCause = field(default_factory=RunCause)  # why it runs
    # Thermostats added while the room was held; they had no saved setpoint (round 3, point 4).
    added: frozenset[str] = frozenset()

    def reading(self, entity_id: str) -> ThermostatReading:
        """What a thermostat reports."""
        return self.readings.thermostat(entity_id)

    def is_new(self, entity_id: str, wanted_c: float) -> bool:
        """Whether a wanted setpoint differs from the one last applied to a thermostat."""
        last_c = self.memory.applied_c.get(entity_id)
        return last_c is None or abs(last_c - wanted_c) >= SAME_WANTED_C


def make_write(context: RunContext, entity_id: str, setpoint_c: float) -> Write | None:
    """A write of a setpoint that is not the plan's, or None if the thermostat cannot be reached."""
    reading = context.reading(entity_id)
    if not reading.is_available:
        return None
    return Write(entity_id, setpoint_c, needs_heat_mode=reading.is_off)


def turn_down(context: RunContext, entity_ids: Iterable[str]) -> tuple[Write, ...]:
    """Writes of Off to some thermostats, leaving out those that cannot be reached."""
    writes = (make_write(context, entity_id, OFF_C) for entity_id in entity_ids)
    return tuple(write for write in writes if write is not None)


def highest(setpoints: Iterable[float | None]) -> float | None:
    """The highest of some setpoints, ignoring None; None if there is none."""
    return max((setpoint for setpoint in setpoints if setpoint is not None), default=None)


def above_off(setpoints: Mapping[str, float | None]) -> list[str]:
    """The thermostats among some setpoints whose setpoint is above Off."""
    return [
        entity_id for entity_id, setpoint_c in setpoints.items() if (setpoint_c or 0) > ABOVE_OFF_C
    ]


def has_setpoint(context: RunContext, entity_id: str, setpoint_c: float) -> bool:
    """Whether a thermostat already has a setpoint (as far as it can tell)."""
    current_c = context.reading(entity_id).setpoint_c
    return current_c is not None and abs(current_c - setpoint_c) < SAME_SETPOINT_C


def give_back(
    context: RunContext, saved_c: Mapping[str, float | None], *, unless_set: bool
) -> tuple[Write, ...]:
    """Writes of saved setpoints back to the thermostats that can be reached; with `unless_set`
    not to those that already have theirs. A thermostat saved without a setpoint gets nothing."""
    writes = (
        make_write(context, entity_id, setpoint_c)
        for entity_id, setpoint_c in saved_c.items()
        if setpoint_c is not None
        and not (unless_set and has_setpoint(context, entity_id, setpoint_c))
    )
    return tuple(write for write in writes if write is not None)
