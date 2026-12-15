"""How a decided day is shown home-wide: what makes it what it is, and the words that say why
(decisions.md, round 12, point 8).

*Heute* and *Morgen* show the reason: normal, holiday, keyword or exception. *Grund* shows the
day type's name on a normal day, the holiday's name, the title of the event a keyword was found
in, or the exception's note (its title without one); the runtime turns the reasons into texts in
Home Assistant's language. Which plan each room uses is `plans.py`'s.
"""

from dataclasses import dataclass
from enum import StrEnum

from .days import Day, DayKind
from .week import HomeWeek


class DayReason(StrEnum):
    """What makes a day what it is, home-wide (the sensors' states and their texts' keys)."""

    NORMAL = "normal"  # nothing special: the week decides
    HOLIDAY = "holiday"  # a public holiday
    KEYWORD = "keyword"  # a keyword of some room's plan is in the calendar
    EXCEPTION = "exception"  # an exception in the exceptions calendar


# The reason of each kind of day.
REASONS = {
    DayKind.NORMAL: DayReason.NORMAL,
    DayKind.HOLIDAY: DayReason.HOLIDAY,
    DayKind.KEYWORD: DayReason.KEYWORD,
    DayKind.EXCEPTION: DayReason.EXCEPTION,
}


@dataclass(frozen=True)
class DayLabel:
    """What is shown of a decided day."""

    reason: DayReason  # what makes it what it is
    words: str | None  # the words for it; None: the reason's text stands alone
    day_type: str  # the name of the day type the week gives it


def day_label(day: Day, week: HomeWeek) -> DayLabel:
    """How a decided day is shown."""
    named = next((kind for kind in week.day_types if kind.type_id == day.day_type_id), None)
    type_name = named.name if named else week.day_types[0].name
    words = {DayKind.NORMAL: type_name, DayKind.EXCEPTION: day.note or day.detail}.get(
        day.kind, day.detail
    )
    return DayLabel(REASONS[day.kind], (words or "").strip() or None, type_name)
