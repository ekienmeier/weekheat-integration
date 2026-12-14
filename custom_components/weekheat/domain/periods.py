"""A plan's periods: which one runs at a minute of the day, and whether a list of them is valid.

A period starts at a minute of the day and runs until the next one starts; the last runs until
24:00. A plan's first period starts at 00:00, so a plan has no gaps (decisions.md, round 3,
point 1). From weekheat-card's `src/domain/periods.js`. This module knows nothing of plans' names,
the week or the day decision (see `plans.py`), and nothing of thermostats.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from itertools import pairwise

from .constants import DAY_MINUTES, MAX_C, MIN_C, MINUTES_PER_HOUR, OFF_C


@dataclass(frozen=True)
class Period:
    """One period of a plan."""

    start_minute: int  # the minute of the day it starts at, 0 (00:00) to 1439 (23:59)
    temperature_c: float  # its temperature in °C; ignored while it is Off
    is_off: bool = False  # an Off period: its setpoint is OFF_C

    @property
    def setpoint_c(self) -> float:
        """The setpoint this period schedules, in °C: OFF_C for an Off period."""
        return OFF_C if self.is_off else self.temperature_c


class PeriodProblem(StrEnum):
    """What stops a list of periods from being a plan."""

    FIRST = "first"  # it does not start at 00:00
    ORDER = "order"  # the starts do not increase
    TIME = "time"  # a start is not a minute of the day
    TEMPERATURE = "temperature"  # a temperature is outside MIN_C to MAX_C


@dataclass(frozen=True)
class PeriodNow:
    """The period that runs at some minute, and what comes after it that day."""

    index: int  # its position in the plan
    period: Period  # the period itself
    next_period: Period | None  # the next one that day with another setpoint; None: none follows


def period_problems(periods: Sequence[Period]) -> set[PeriodProblem]:
    """What is wrong with a list of periods as a plan; empty when it is a valid plan."""
    problems: set[PeriodProblem] = set()
    if not periods or periods[0].start_minute != 0:
        problems.add(PeriodProblem.FIRST)
    starts = [period.start_minute for period in periods]
    if any(later <= earlier for earlier, later in pairwise(starts)):
        problems.add(PeriodProblem.ORDER)
    if any(not 0 <= start < DAY_MINUTES for start in starts):
        problems.add(PeriodProblem.TIME)
    if any(not period.is_off and not MIN_C <= period.temperature_c <= MAX_C for period in periods):
        problems.add(PeriodProblem.TEMPERATURE)
    return problems


def current_period(periods: Sequence[Period], minute: int) -> PeriodNow:
    """The period of a valid plan (see `period_problems`) that runs at a minute of the day.

    Its next period is the first later one with another setpoint, so periods with the same setpoint
    count as one (weekheat-card's design, *Core rule*).
    """
    index = max(i for i, period in enumerate(periods) if period.start_minute <= minute)
    period = periods[index]
    later = (other for other in periods[index + 1 :] if other.setpoint_c != period.setpoint_c)
    return PeriodNow(index, period, next(later, None))


def minute_of_day(moment: datetime) -> int:
    """The minute of the day of a moment, on its own clock (the home's time zone)."""
    return moment.hour * MINUTES_PER_HOUR + moment.minute
