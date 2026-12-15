"""How a decided day is shown (domain/day_label.py)."""

from datetime import date

from custom_components.weekheat.domain.day_label import DayLabel, DayReason, day_label
from custom_components.weekheat.domain.days import Day, DayKind
from custom_components.weekheat.domain.exceptions import ExceptionDay, ExceptionKind

from .homes import WEEK, WEEKDAY, WEEKEND

DAY = date(2026, 12, 25)  # Christmas, a Friday


def test_a_normal_day_shows_its_day_type() -> None:
    """The day type's name is the words; an unknown day type shows the first."""
    assert day_label(Day(DAY, WEEKEND.type_id), WEEK) == DayLabel(
        DayReason.NORMAL, "Wochenende", "Wochenende"
    )
    assert day_label(Day(DAY, "gone"), WEEK).day_type == WEEKDAY.name


def test_an_exception_shows_its_note_else_its_title() -> None:
    """ "Feiertag – Christtag": the note; "Plan: Krank" alone: the title."""
    noted = ExceptionDay(ExceptionKind.HOLIDAY, note="Christtag")
    day = Day(DAY, "wt", DayKind.EXCEPTION, noted, detail="Feiertag – Christtag")
    assert day_label(day, WEEK) == DayLabel(DayReason.EXCEPTION, "Christtag", "Wochentag")
    bare = Day(DAY, "wt", DayKind.EXCEPTION, ExceptionDay(ExceptionKind.PLAN, "Krank"))
    assert day_label(Day(**{**bare.__dict__, "detail": "Plan: Krank"}), WEEK).words == (
        "Plan: Krank"
    )


def test_a_keyword_shows_its_event_and_a_holiday_its_name() -> None:
    """The keyword event's title; a holiday without a name has no words."""
    keyword = Day(DAY, "wt", DayKind.KEYWORD, detail=" Mama krank ")
    assert day_label(keyword, WEEK) == DayLabel(DayReason.KEYWORD, "Mama krank", "Wochentag")
    holiday = Day(DAY, "wt", DayKind.HOLIDAY, is_holiday=True)
    assert day_label(holiday, WEEK) == DayLabel(DayReason.HOLIDAY, None, "Wochentag")
