"""The day decision (domain/days.py): what the home knows about a date (decisions.md, round 12).

The test home: Monday 2026-11-16, the week of homes.py, Workday with Monday to Friday, an
exceptions calendar, a holiday calendar, a family and a school calendar searched for keywords; its
rooms' plans carry the keywords "krank" and "Home Office".
"""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.weekheat.domain.days import (
    CalendarEvent,
    Day,
    DayKind,
    DaySettings,
    DaySources,
    decide_day,
    event_days,
)
from custom_components.weekheat.domain.exceptions import ExceptionDay, ExceptionKind

from .homes import WEEK, WEEKDAY, WEEKEND

MONDAY = date(2026, 11, 16)  # the test home's day: a plain Monday
SATURDAY = date(2026, 11, 21)  # the Saturday of that week
EXCEPTIONS = "calendar.weekheat_ausnahmen"  # the exceptions calendar
HOLIDAYS = "calendar.osterreich"  # the holiday calendar
FAMILY = "calendar.familie"  # the first keyword calendar
SCHOOL = "calendar.schule"  # the second keyword calendar
VIENNA = ZoneInfo("Europe/Vienna")  # the home's time zone
# The test home's day settings.
SETTINGS = DaySettings(
    WEEK,
    workdays=frozenset({"mon", "tue", "wed", "thu", "fri"}),
    exceptions_calendar=EXCEPTIONS,
    holiday_calendar=HOLIDAYS,
    keyword_calendars=(FAMILY, SCHOOL),
    keywords=("krank", "Home Office"),
)


def event(calendar_id: str, title: str, day: date = MONDAY, days: int = 1) -> CalendarEvent:
    """An event of `days` days from `day` on."""
    return CalendarEvent(calendar_id, title, day, day + timedelta(days=days - 1))


def decide(*events: CalendarEvent, day: date = MONDAY, is_workday: bool | None = True) -> Day:
    """The decision for a day with the test home's settings."""
    return decide_day(DaySources(day, is_workday, events), SETTINGS)


def test_a_plain_monday_is_a_normal_wochentag() -> None:
    """Nothing applies: the week's day type."""
    assert decide() == Day(MONDAY, WEEKDAY.type_id)
    assert decide().weekday == "mon"


def test_a_saturday_is_a_normal_wochenende() -> None:
    """Workday's "no" on its weekend is no holiday: the week says what Saturday is."""
    assert decide(day=SATURDAY, is_workday=False) == Day(SATURDAY, WEEKEND.type_id)


def test_a_holiday_is_named_by_the_holiday_calendar() -> None:
    """Workday says no on a Monday, the holiday calendar names it."""
    day = decide(event(HOLIDAYS, "Mariä Empfängnis"), is_workday=False)
    assert (day.kind, day.is_holiday, day.detail) == (DayKind.HOLIDAY, True, "Mariä Empfängnis")


def test_a_holiday_without_a_holiday_calendar_has_no_name() -> None:
    """Workday alone still makes the holiday."""
    settings = DaySettings(WEEK, SETTINGS.workdays, EXCEPTIONS)
    day = decide_day(DaySources(MONDAY, is_workday=False), settings)
    assert (day.kind, day.is_holiday, day.detail) == (DayKind.HOLIDAY, True, None)


def test_a_holiday_on_a_weekend_day_counts() -> None:
    """The holiday calendar knows holidays Workday cannot tell from its weekend (point 6)."""
    day = decide(event(HOLIDAYS, "Staatsfeiertag", SATURDAY), day=SATURDAY, is_workday=False)
    assert (day.kind, day.day_type_id, day.is_holiday) == (DayKind.HOLIDAY, WEEKEND.type_id, True)


def test_without_workdays_answer_there_is_no_holiday() -> None:
    """Workday could not say, and no holiday calendar event: a normal day."""
    assert decide(is_workday=None).kind is DayKind.NORMAL


# Exception titles and what the day keeps of them: (kind, named day type, note).
EXCEPTIONS_READ = {
    "as the week": ("Wie die Woche", ExceptionKind.WEEK, None, None),
    "the card's working day": ("Werktag", ExceptionKind.WEEK, None, None),
    "as a holiday with a note": ("Freier Tag – Brücke", ExceptionKind.HOLIDAY, None, "Brücke"),
    "a day type": ("Tag: wochenende", ExceptionKind.DAY_TYPE, WEEKEND.type_id, None),
    "an unknown day type": ("Tag: Ferien", ExceptionKind.DAY_TYPE, None, None),
    "a plan": ("Plan: Krank", ExceptionKind.PLAN, None, None),
}


@pytest.mark.parametrize(
    ("title", "kind", "type_id", "note"), EXCEPTIONS_READ.values(), ids=EXCEPTIONS_READ.keys()
)
def test_an_exception_is_kept_with_its_title(
    title: str, kind: ExceptionKind, type_id: str | None, note: str | None
) -> None:
    """The day keeps the exception, the day type it names, its title and note."""
    day = decide(event(EXCEPTIONS, title))
    assert day.exception is not None
    assert (day.kind, day.exception.kind, day.exception_type_id) == (
        DayKind.EXCEPTION,
        kind,
        type_id,
    )
    assert (day.detail, day.note) == (title, note)


def test_events_that_are_no_exception_are_skipped() -> None:
    """The first event in the exceptions calendar that is an exception counts."""
    day = decide(event(EXCEPTIONS, "Zahnarzt"), event(EXCEPTIONS, "Feiertag"))
    assert day.exception == ExceptionDay(ExceptionKind.HOLIDAY)


def test_a_keyword_of_any_room_makes_a_keyword_day() -> None:
    """ "Mama krank" in the family calendar; the titles are kept in the calendars' order."""
    day = decide(event(SCHOOL, "Elternabend"), event(FAMILY, "Mama krank"))
    assert (day.kind, day.detail) == (DayKind.KEYWORD, "Mama krank")
    assert day.titles == ("Mama krank", "Elternabend")


def test_titles_without_a_keyword_leave_a_normal_day() -> None:
    """The titles are still kept: a room's plans decide what they mean."""
    day = decide(event(FAMILY, "Zahnarzt"))
    assert (day.kind, day.titles) == (DayKind.NORMAL, ("Zahnarzt",))


def test_keywords_count_only_in_keyword_calendars() -> None:
    """A "krank" in the holiday or exceptions calendar is no keyword event (the holiday calendar's
    event makes a holiday, though)."""
    day = decide(event(HOLIDAYS, "krank"), event(EXCEPTIONS, "krank"))
    assert (day.kind, day.titles) == (DayKind.HOLIDAY, ())


def test_the_first_that_applies_names_the_day() -> None:
    """An exception before a keyword before a holiday; the holiday is kept for the rooms."""
    keyword = event(FAMILY, "krank")
    on_holiday = decide(keyword, is_workday=False)
    assert (on_holiday.kind, on_holiday.is_holiday) == (DayKind.KEYWORD, True)
    assert decide(keyword, event(EXCEPTIONS, "Feiertag")).kind is DayKind.EXCEPTION


def test_a_keyword_counts_on_a_weekend_day() -> None:
    """ "Home-Office" on a Saturday (round 12, point 4)."""
    day = decide(event(FAMILY, "Home-Office", SATURDAY), day=SATURDAY, is_workday=False)
    assert day.kind is DayKind.KEYWORD


def test_a_multi_day_event_counts_on_each_day() -> None:
    """ "krank" from Saturday to Monday counts on Monday; one that ended Sunday does not."""
    assert decide(event(FAMILY, "krank", MONDAY - timedelta(days=2), days=3)).titles == ("krank",)
    assert decide(event(FAMILY, "krank", MONDAY - timedelta(days=2), days=2)).titles == ()


def test_an_all_day_events_end_is_the_day_after() -> None:
    """Home Assistant's all-day event 2026-11-16 to 2026-11-17 covers Monday only."""
    assert event_days(MONDAY, date(2026, 11, 17), VIENNA) == (MONDAY, MONDAY)


# Timed events in Vienna: (start, end, the first and last day they cover).
TIMED = {
    "ending at midnight": ((2026, 11, 16, 9), (2026, 11, 17, 0), (MONDAY, MONDAY)),
    "over midnight": ((2026, 11, 16, 22), (2026, 11, 17, 1), (MONDAY, date(2026, 11, 17))),
}


@pytest.mark.parametrize(("start", "end", "days"), TIMED.values(), ids=TIMED.keys())
def test_a_timed_event_covers_the_days_of_its_times(
    start: tuple[int, ...], end: tuple[int, ...], days: tuple[date, date]
) -> None:
    """Times count in the home's zone; an event ending at midnight ends the day before."""
    utc = ZoneInfo("UTC")
    from_utc = datetime(*start, tzinfo=VIENNA).astimezone(utc)
    to_utc = datetime(*end, tzinfo=VIENNA).astimezone(utc)
    assert event_days(from_utc, to_utc, VIENNA) == days
