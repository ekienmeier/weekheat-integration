"""The valve exercise: when it runs, and the setpoints it moves the valves through.

Once a week at a set time (or on *Run now*), a room's reachable thermostats go to 30 °C and 5 °C,
twice, with a wait after each; then each gets back its setpoint and, if it was off, its mode. A
room's run follows, so a period that began in between is written (weekheat-card's design, *Valve
exercise*, and its `weekheat_exercise.yaml`). Paused rooms are not exercised. This module plans
the exercise; the runtime switches modes, writes, waits and gives back.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime, timedelta

from .constants import (
    EXERCISE_CLOSED_C,
    EXERCISE_MINUTE_DEFAULT,
    EXERCISE_OPEN_C,
    EXERCISE_ROUNDS,
    EXERCISE_WAIT_DEFAULT_SECONDS,
    WEEKDAYS,
)
from .periods import minute_of_day
from .room import RoomConfig, RoomReadings, ThermostatReading
from .schedule import moment


@dataclass(frozen=True)
class ExerciseSettings:
    """The home's valve exercise settings (*Configure* on the integration), alike in every room."""

    weekday: str | None = None  # the weekday key ("mon" … "sun") it runs on; None: never
    minute: int = EXERCISE_MINUTE_DEFAULT  # the minute of the day it starts at
    wait_seconds: int = EXERCISE_WAIT_DEFAULT_SECONDS  # how long each step holds the valves


@dataclass(frozen=True)
class ExerciseStep:
    """One step: a setpoint for every exercised thermostat, then a wait."""

    setpoint_c: float  # fully open or fully closed, in °C
    wait_seconds: int  # how long to hold it


@dataclass(frozen=True)
class ExercisePlan:
    """One room's exercise."""

    # The thermostats to exercise (the reachable ones), each with what to give back afterwards.
    before: Mapping[str, ThermostatReading]
    steps: tuple[ExerciseStep, ...]  # in order

    def switched_off(self) -> list[str]:
        """The thermostats that were off: switched to heat first, and back to off at the end."""
        return [entity_id for entity_id, reading in self.before.items() if reading.is_off]


def next_exercise(settings: ExerciseSettings, now: datetime) -> datetime | None:
    """When the exercise runs next, after `now`; None if it is switched off."""
    if settings.weekday is None:
        return None
    days_ahead = (WEEKDAYS.index(settings.weekday) - now.weekday()) % len(WEEKDAYS)
    if days_ahead == 0 and minute_of_day(now) >= settings.minute:
        days_ahead = len(WEEKDAYS)
    return moment(now.date() + timedelta(days=days_ahead), settings.minute, now)


def exercise_plan(
    config: RoomConfig, readings: RoomReadings, settings: ExerciseSettings
) -> ExercisePlan | None:
    """A room's exercise now; None if none of its thermostats can be reached."""
    before = {
        entity_id: readings.thermostat(entity_id)
        for entity_id in config.thermostats
        if readings.thermostat(entity_id).is_available
    }
    if not before:
        return None
    wait = settings.wait_seconds
    one_round = (ExerciseStep(EXERCISE_OPEN_C, wait), ExerciseStep(EXERCISE_CLOSED_C, wait))
    return ExercisePlan(before, one_round * EXERCISE_ROUNDS)
