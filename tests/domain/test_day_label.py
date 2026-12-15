"""How a decided day is shown (domain/day_label.py)."""

from datetime import date

from custom_components.weekheat.domain.day_label import DayLabel, DayReason, DayType, day_label
from custom_components.weekheat.domain.days import Day, DayKind

DAY = date(2026, 12, 25)  # Christmas


def test_an_exception_shows_its_note_not_its_title() -> None:
    """ "Freier Tag – Christtag": the note; "Freier Tag" alone: no words."""
    noted = Day(
        DAY, is_free=True, kind=DayKind.EXCEPTION, detail="Freier Tag – x", note="Christtag"
    )
    assert day_label(noted) == DayLabel(DayType.FREE, DayReason.EXCEPTION, "Christtag", None)
    bare = Day(DAY, is_free=True, kind=DayKind.EXCEPTION, detail="Freier Tag")
    assert day_label(bare).words is None


def test_a_keyword_shows_its_event_and_plan() -> None:
    """A keyword's event title and the plan it names."""
    day = Day(DAY, is_free=False, kind=DayKind.KEYWORD, plan_name="Homeoffice", detail=" HO ")
    assert day_label(day) == DayLabel(DayType.WORKING, DayReason.KEYWORD, "HO", "Homeoffice")


def test_a_holiday_without_a_name_has_no_words() -> None:
    """The Workday sensor's holiday without a holiday calendar."""
    day = Day(DAY, is_free=True, kind=DayKind.HOLIDAY)
    assert day_label(day) == DayLabel(DayType.FREE, DayReason.HOLIDAY, None, None)
