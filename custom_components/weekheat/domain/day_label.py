"""How a decided day is shown: a working day or a free day, the rule behind it as a text key, and
the words from the calendars (decisions.md, round 2, points 6 and 7).

*Grund* shows the holiday's name, an exception's note, or the title of the event a keyword was
found in; without such words, the rule's own text ("Wochenende", "Ausnahme"). The
runtime turns the keys into texts in Home Assistant's language.
"""

from dataclasses import dataclass
from enum import StrEnum

from .days import Day, DayKind


class DayType(StrEnum):
    """A working day or a free day (the sensors' states)."""

    WORKING = "working_day"  # a working day
    FREE = "free_day"  # a free day


class DayReason(StrEnum):
    """The rule that decided a day, as the key of its text."""

    WEEKDAY = "reason_weekday"  # no rule applied: an ordinary weekday
    WEEKEND = "reason_weekend"  # not a workday of the Workday sensor
    HOLIDAY = "reason_holiday"  # a public holiday
    EXCEPTION = "reason_exception"  # an exception in the exceptions calendar
    KEYWORD = "reason_keyword"  # a keyword in a calendar


# The reason of each rule.
REASONS = {
    DayKind.PLAIN: DayReason.WEEKDAY,
    DayKind.WEEKEND: DayReason.WEEKEND,
    DayKind.HOLIDAY: DayReason.HOLIDAY,
    DayKind.EXCEPTION: DayReason.EXCEPTION,
    DayKind.KEYWORD: DayReason.KEYWORD,
}


@dataclass(frozen=True)
class DayLabel:
    """What is shown of a decided day."""

    day_type: DayType  # a working day or a free day
    reason: DayReason  # the rule that decided it
    words: str | None  # the calendars' words for it; None: the reason's text stands alone
    plan_name: str | None  # the plan an exception or keyword names; None: the usual one


def day_label(day: Day) -> DayLabel:
    """How a decided day is shown."""
    words = day.note if day.kind is DayKind.EXCEPTION else day.detail
    day_type = DayType.FREE if day.is_free else DayType.WORKING
    return DayLabel(day_type, REASONS[day.kind], (words or "").strip() or None, day.plan_name)
