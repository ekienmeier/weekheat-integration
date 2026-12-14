"""What a room's plans want: the setpoint now, and when it changes next.

The setpoint a room wants is its day's plan's current period's (weekheat-card's *Core rule*). The
next change is the first later moment, today or on a following day, at which that setpoint
differs; periods with the same setpoint count as one, also across midnight. This module does not
decide the days (see `days.py`) and knows nothing of thermostats, windows or manual changes.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, time

from .constants import MINUTES_PER_HOUR
from .days import Day
from .periods import Period, current_period, minute_of_day
from .plans import RoomPlans, plan_for_day


@dataclass(frozen=True)
class Change:
    """A moment at which a room's wanted setpoint changes."""

    at: datetime  # when, in the home's time zone
    setpoint_c: float  # the setpoint from then on, in °C


def wanted_setpoint(room: RoomPlans, day: Day, minute: int) -> float:
    """The setpoint a room's plan wants at a minute of a decided day, in °C."""
    periods = plan_for_day(room, day).periods
    return current_period(periods, minute).period.setpoint_c


def moment(day: date, minute: int, now: datetime) -> datetime:
    """A minute of a day as a moment in `now`'s time zone.

    A time that the switch to summer time skips (02:30) comes out an hour later (03:30); a time
    that the switch back has twice is its first. The runtime's 15-minute tick catches a skipped
    one earlier (decisions.md, round 3, point 9).
    """
    hours, minutes = divmod(minute, MINUTES_PER_HOUR)
    wall_clock = datetime.combine(day, time(hours, minutes), tzinfo=now.tzinfo)
    return wall_clock.astimezone(UTC).astimezone(now.tzinfo)  # a skipped time becomes a real one


def first_other(periods: Sequence[Period], after_minute: int, setpoint_c: float) -> Period | None:
    """The first period starting after a minute whose setpoint differs from `setpoint_c`."""
    later = (period for period in periods if period.start_minute > after_minute)
    return next((period for period in later if period.setpoint_c != setpoint_c), None)


def next_change(room: RoomPlans, days: Sequence[Day], now: datetime) -> Change | None:
    """The room's next change after `now`.

    `days` are the decided days from today on, in order; the search ends with the last of them, so
    None means no change within them.
    """
    minute = minute_of_day(now)
    setpoint_c = wanted_setpoint(room, days[0], minute)
    after_minute = minute
    for day in days:
        found = first_other(plan_for_day(room, day).periods, after_minute, setpoint_c)
        if found is not None:
            return Change(moment(day.day, found.start_minute, now), found.setpoint_c)
        after_minute = -1  # on the following days, a period at 00:00 counts as well
    return None
