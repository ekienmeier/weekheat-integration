"""The day decision (domain/days.py), with the cases of weekheat-card's day script.

The home is the test home of weekheat-card's blueprint tests: Monday 2026-11-16, Workday with
Monday to Friday, an exceptions calendar, a holiday calendar, a family calendar with the keyword
rules "schulfrei" (free) and "Homeoffice" (plan Homeoffice).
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
    KeywordRule,
    decide_day,
    event_days,
)

MONDAY = date(2026, 11, 16)  # the test home's day: a plain Monday
SATURDAY = date(2026, 11, 21)  # the Saturday of that week
EXCEPTIONS = "calendar.weekheat_ausnahmen"  # the exceptions calendar
HOLIDAYS = "calendar.osterreich"  # the holiday calendar
FAMILY = "calendar.familie"  # the first keyword calendar
SCHOOL = "calendar.schule"  # the second keyword calendar
VIENNA = ZoneInfo("Europe/Vienna")  # the home's time zone
# The test home's day settings.
SETTINGS = DaySettings(
    workdays=frozenset({"mon", "tue", "wed", "thu", "fri"}),
    exceptions_calendar=EXCEPTIONS,
    holiday_calendar=HOLIDAYS,
    keyword_calendars=(FAMILY, SCHOOL),
    keyword_rules=(KeywordRule("schulfrei"), KeywordRule("Homeoffice", "Homeoffice")),
)


def event(calendar_id: str, title: str, day: date = MONDAY, days: int = 1) -> CalendarEvent:
    """An event of `days` days from `day` on."""
    return CalendarEvent(calendar_id, title, day, day + timedelta(days=days - 1))


def decide(*events: CalendarEvent, day: date = MONDAY, is_workday: bool | None = True) -> Day:
    """The decision for a day with the test home's settings."""
    return decide_day(DaySources(day, is_workday, events), SETTINGS)


def test_a_plain_monday_is_a_working_day() -> None:
    """No rule applies: a working day without a plan."""
    assert decide() == Day(MONDAY, is_free=False, kind=DayKind.PLAIN)
    assert decide().weekday == "mon"


def test_a_saturday_is_a_weekend_day() -> None:
    """Saturday is not one of Workday's workdays."""
    assert decide(day=SATURDAY, is_workday=False) == Day(
        SATURDAY, is_free=True, kind=DayKind.WEEKEND
    )


def test_a_holiday_is_free_and_named_by_the_holiday_calendar() -> None:
    """Workday says no workday on a Monday: a holiday, with the holiday calendar's name."""
    day = decide(event(HOLIDAYS, "Mariä Empfängnis"), is_workday=False)
    assert (day.is_free, day.kind, day.detail) == (True, DayKind.HOLIDAY, "Mariä Empfängnis")


def test_a_holiday_without_a_holiday_calendar_has_no_name() -> None:
    """Without the optional holiday calendar the holiday is still free."""
    settings = DaySettings(SETTINGS.workdays, EXCEPTIONS)
    day = decide_day(DaySources(MONDAY, is_workday=False), settings)
    assert (day.is_free, day.kind, day.detail) == (True, DayKind.HOLIDAY, None)


def test_without_workdays_answer_the_weekday_decides() -> None:
    """Workday could not say: a Monday is a working day, a Saturday still a weekend day."""
    assert decide(is_workday=None).kind is DayKind.PLAIN
    assert decide(day=SATURDAY, is_workday=None).kind is DayKind.WEEKEND


# Per case: the event on Monday, and what the day becomes: (free, the plan named, the rule).
CASES = {
    "a keyword event": (event(FAMILY, "Herbstferien schulfrei"), (True, None, DayKind.KEYWORD)),
    "an exception: free day": (event(EXCEPTIONS, "Freier Tag"), (True, None, DayKind.EXCEPTION)),
    "an exception naming a plan": (
        event(EXCEPTIONS, "Plan: Homeoffice – Handwerker"),
        (False, "Homeoffice", DayKind.EXCEPTION),
    ),
    "a keyword rule naming a plan": (
        event(FAMILY, "Homeoffice"),
        (False, "Homeoffice", DayKind.KEYWORD),
    ),
}


@pytest.mark.parametrize(("found", "wanted"), CASES.values(), ids=CASES.keys())
def test_the_day_scripts_cases(found: CalendarEvent, wanted: tuple[object, ...]) -> None:
    """The cases of the blueprint test test_the_day_script_picks_the_plan, on Monday."""
    day = decide(found)
    assert (day.is_free, day.plan_name, day.kind) == wanted


def test_an_exception_keeps_its_title_and_note() -> None:
    """The day list shows the exception and its note."""
    day = decide(event(EXCEPTIONS, "Freier Tag – Brückentag"))
    assert (day.detail, day.note) == ("Freier Tag – Brückentag", "Brückentag")


def test_an_exception_wins_over_a_weekend_and_a_holiday() -> None:
    """ "Werktag" on a Saturday and on a holiday makes them working days."""
    working = event(EXCEPTIONS, "Werktag", SATURDAY)
    assert decide(working, day=SATURDAY, is_workday=False).is_free is False
    assert decide(event(EXCEPTIONS, "Werktag"), is_workday=False).kind is DayKind.EXCEPTION


def test_events_that_are_no_exception_are_skipped() -> None:
    """The first event in the exceptions calendar that is an exception counts."""
    day = decide(event(EXCEPTIONS, "Zahnarzt"), event(EXCEPTIONS, "Freier Tag"))
    assert day.kind is DayKind.EXCEPTION


def test_keywords_only_act_on_working_days() -> None:
    """A "schulfrei" event on a Saturday or on a holiday changes nothing."""
    saturday = event(FAMILY, "schulfrei", SATURDAY)
    assert decide(saturday, day=SATURDAY, is_workday=False).kind is DayKind.WEEKEND
    assert decide(event(FAMILY, "schulfrei"), is_workday=False).kind is DayKind.HOLIDAY


def test_the_first_matching_rule_wins_and_says_where_it_was_found() -> None:
    """Both keywords on the day: the first rule ("schulfrei") decides, from the school calendar."""
    day = decide(event(FAMILY, "Homeoffice"), event(SCHOOL, "SCHULFREI: Konferenz"))
    assert (day.is_free, day.detail, day.calendar_id) == (True, "SCHULFREI: Konferenz", SCHOOL)


def test_keywords_count_only_in_keyword_calendars() -> None:
    """A "schulfrei" in the holiday or exceptions calendar is no keyword event."""
    assert (
        decide(event(HOLIDAYS, "schulfrei"), event(EXCEPTIONS, "schulfrei")).kind is DayKind.PLAIN
    )


def test_a_multi_day_event_counts_on_each_day() -> None:
    """Herbstferien from Saturday to Monday make Monday free; it ended Sunday: not."""
    holidays = event(FAMILY, "Herbstferien schulfrei", MONDAY - timedelta(days=2), days=3)
    assert decide(holidays).kind is DayKind.KEYWORD
    assert decide(event(FAMILY, "schulfrei", MONDAY - timedelta(days=2), days=2)).is_free is False


@pytest.mark.parametrize("keyword", ["", "  "])
def test_an_empty_keyword_never_matches(keyword: str) -> None:
    """A rule without a keyword would match every event."""
    settings = DaySettings(
        SETTINGS.workdays,
        EXCEPTIONS,
        keyword_calendars=(FAMILY,),
        keyword_rules=(KeywordRule(keyword),),
    )
    sources = DaySources(MONDAY, is_workday=True, events=(event(FAMILY, "Zahnarzt"),))
    assert decide_day(sources, settings).kind is DayKind.PLAIN


def test_a_rule_with_an_empty_plan_makes_the_day_free() -> None:
    """An empty plan name is no plan."""
    settings = DaySettings(
        SETTINGS.workdays,
        EXCEPTIONS,
        keyword_calendars=(FAMILY,),
        keyword_rules=(KeywordRule("Ferien", " "),),
    )
    sources = DaySources(MONDAY, is_workday=True, events=(event(FAMILY, "Ferien"),))
    day = decide_day(sources, settings)
    assert (day.is_free, day.plan_name) == (True, None)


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
