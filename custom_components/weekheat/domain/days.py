"""The day decision: what the home knows about a date, for every room alike (decisions.md,
round 12).

A day has its day type from the home's week, an exception set by hand, whether it is a holiday,
and the titles of the events in the keyword calendars; which plan a room then uses is `plans.py`'s
(an exception, a keyword of one of its plans, a holiday, its own weekday, the week). How the day
is shown names the first that applies home-wide: an exception, a keyword of any room, a holiday,
or the day type. The runtime reads the Workday sensor and the calendars and passes what it got;
a source that could not be read is simply missing, so the decision never fails. This module does
not read calendars.
"""

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta, tzinfo
from enum import StrEnum

from .constants import WEEKDAYS
from .exceptions import ExceptionDay, ExceptionKind, parse_exception
from .names import has_keyword
from .week import HomeWeek

ONE_DAY = timedelta(days=1)  # an all-day event's end is the day after its last
# A timed event that ends at midnight ends on the day before, so its last moment is this earlier.
LAST_MOMENT = timedelta(seconds=1)


class DayKind(StrEnum):
    """What makes a day what it is, home-wide: the first that applies."""

    NORMAL = "normal"  # nothing special: the week decides
    HOLIDAY = "holiday"  # a public holiday
    KEYWORD = "keyword"  # a keyword of some room's plan is in a keyword calendar
    EXCEPTION = "exception"  # an exception in the exceptions calendar


@dataclass(frozen=True)
class CalendarEvent:
    """An event of one of the calendars the day decision reads, as the days it covers."""

    calendar_id: str  # the calendar's entity id
    title: str  # the event's title (Home Assistant's "summary")
    first_day: date  # the first day it covers
    last_day: date  # the last day it covers (an event of one day: the same as first_day)

    def covers(self, day: date) -> bool:
        """Whether the event takes place (at least partly) on a day."""
        return self.first_day <= day <= self.last_day


@dataclass(frozen=True)
class DaySettings:
    """The home's day settings (*Configure* on the integration) with its week and keywords."""

    week: HomeWeek  # the home's day types and which one each weekday is
    workdays: frozenset[str]  # the Workday sensor's working weekdays ("mon" … "sun")
    exceptions_calendar: str | None = None  # the calendar with the exceptions; None: none
    holiday_calendar: str | None = None  # the calendar that names the holidays; None: no names
    keyword_calendars: tuple[str, ...] = ()  # the calendars searched for keywords, in this order
    keywords: tuple[str, ...] = ()  # every room's plans' keywords, to show a day as a keyword day


@dataclass(frozen=True)
class DaySources:
    """What the runtime could read for one date."""

    day: date  # the date to decide
    is_workday: bool | None  # the Workday sensor's answer for it; None: it could not say
    events: tuple[CalendarEvent, ...] = ()  # the events read; others' days are ignored


@dataclass(frozen=True)
class Day:
    """What the home knows about one date."""

    day: date  # the date
    day_type_id: str  # its day type from the home's week (an exception may name another)
    kind: DayKind = DayKind.NORMAL  # what makes it what it is, home-wide
    exception: ExceptionDay | None = None  # the exception set for it; None: none
    exception_type_id: str | None = None  # the day type an exception names, if it names one
    is_holiday: bool = False  # a public holiday
    titles: tuple[str, ...] = ()  # the titles of the keyword calendars' events, in their order
    detail: str | None = None  # the holiday's name, the keyword event's title, the exception title

    @property
    def weekday(self) -> str:
        """The date's weekday key ("mon" … "sun")."""
        return WEEKDAYS[self.day.weekday()]

    @property
    def note(self) -> str | None:
        """The exception's note; None without one."""
        return self.exception.note if self.exception else None


def event_days(start: date, end: date, zone: tzinfo) -> tuple[date, date]:
    """The first and last day an event covers, from its start and end as Home Assistant gives them.

    An all-day event has dates, and its end is the day after its last. An event with a time lasts
    until its end, so one that ends at midnight ends the day before; its times count in the home's
    time zone `zone`.
    """
    if isinstance(start, datetime) and isinstance(end, datetime):
        return start.astimezone(zone).date(), (end.astimezone(zone) - LAST_MOMENT).date()
    return start, end - ONE_DAY


def events_on(
    events: Iterable[CalendarEvent], calendar_id: str | None, day: date
) -> list[CalendarEvent]:
    """The events of one calendar on a day, in the order given; none without a calendar."""
    return [event for event in events if event.calendar_id == calendar_id and event.covers(day)]


def find_exception(sources: DaySources, settings: DaySettings) -> tuple[ExceptionDay, str] | None:
    """The first exception in the exceptions calendar on the day, with its event's title."""
    for event in events_on(sources.events, settings.exceptions_calendar, sources.day):
        if (exception := parse_exception(event.title)) is not None:
            return exception, event.title.strip()
    return None


def holiday(sources: DaySources, settings: DaySettings) -> tuple[bool, str | None]:
    """Whether the day is a holiday, and its name: an event in the holiday calendar, or Workday
    saying no on one of its working weekdays (its weekend is the week's business)."""
    named = events_on(sources.events, settings.holiday_calendar, sources.day)
    if named:
        return True, named[0].title
    weekday = WEEKDAYS[sources.day.weekday()]
    return sources.is_workday is False and weekday in settings.workdays, None


def keyword_titles(sources: DaySources, settings: DaySettings) -> tuple[str, ...]:
    """The titles of the day's events in the keyword calendars, in the calendars' order."""
    return tuple(
        event.title
        for calendar_id in settings.keyword_calendars
        for event in events_on(sources.events, calendar_id, sources.day)
    )


def keyword_title(titles: Sequence[str], keywords: Sequence[str]) -> str | None:
    """The first title that holds one of the keywords; None if none does."""
    return next((title for title in titles if any(has_keyword(title, k) for k in keywords)), None)


def named_type(exception: ExceptionDay | None, week: HomeWeek) -> str | None:
    """The id of the day type an exception names; None if it names none or an unknown one."""
    if exception is None or exception.kind is not ExceptionKind.DAY_TYPE:
        return None
    named = week.named(exception.name or "")
    return named.type_id if named else None


def day_kind(
    exception: tuple[ExceptionDay, str] | None,
    keyword: str | None,
    holiday_day: tuple[bool, str | None],
) -> tuple[DayKind, str | None]:
    """What makes a day what it is home-wide, with the words that say why."""
    if exception is not None:
        return DayKind.EXCEPTION, exception[1]
    if keyword is not None:
        return DayKind.KEYWORD, keyword
    if holiday_day[0]:
        return DayKind.HOLIDAY, holiday_day[1]
    return DayKind.NORMAL, None


def decide_day(sources: DaySources, settings: DaySettings) -> Day:
    """What the home knows about a date, and what makes it what it is."""
    exception = find_exception(sources, settings)
    holiday_day = holiday(sources, settings)
    titles = keyword_titles(sources, settings)
    kind, detail = day_kind(exception, keyword_title(titles, settings.keywords), holiday_day)
    found = exception[0] if exception else None
    day_type_id = settings.week.type_of(WEEKDAYS[sources.day.weekday()])
    exception_type_id = named_type(found, settings.week)
    return Day(
        sources.day, day_type_id, kind, found, exception_type_id, holiday_day[0], titles, detail
    )
