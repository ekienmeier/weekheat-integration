"""The day decision: whether a date is a working day or a free day, why, and which plan it names.

The first rule that applies wins: an exception, a weekend day, a public holiday, a keyword rule;
otherwise a working day. From weekheat-card's day script (`blueprints/script/weekheat_day.yaml`)
and its design (*Day decision*). The runtime reads the Workday sensor and the calendars and passes
what it got; a source that could not be read is simply missing, so the decision never fails. This
module does not read calendars and does not pick a room's plan (see `plans.py`).
"""

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta, tzinfo
from enum import StrEnum

from .constants import WEEKDAYS
from .exceptions import parse_exception

ONE_DAY = timedelta(days=1)  # an all-day event's end is the day after its last
# A timed event that ends at midnight ends on the day before, so its last moment is this earlier.
LAST_MOMENT = timedelta(seconds=1)


class DayKind(StrEnum):
    """Which rule decided a day."""

    PLAIN = "plain"  # no rule applied: a working day
    WEEKEND = "weekend"  # a weekday that is not a workday of the Workday sensor
    HOLIDAY = "holiday"  # a public holiday (the Workday sensor says it is no workday)
    KEYWORD = "keyword"  # a keyword rule matched an event
    EXCEPTION = "exception"  # an exception in the exceptions calendar


@dataclass(frozen=True)
class KeywordRule:
    """A keyword that, found in an event's title, makes the day free or names a plan."""

    keyword: str  # searched for in event titles, ignoring case
    plan_name: str | None = None  # None: a free day; else a working day with this plan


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
    """The home's day settings (*Configure* on the integration)."""

    workdays: frozenset[str]  # the Workday sensor's working weekdays ("mon" … "sun")
    exceptions_calendar: str | None = None  # the calendar with the exceptions; None: none
    holiday_calendar: str | None = None  # the calendar that names the holidays; None: no names
    keyword_calendars: tuple[str, ...] = ()  # the calendars searched for keywords, in this order
    keyword_rules: tuple[KeywordRule, ...] = ()  # in order: the first that matches wins


@dataclass(frozen=True)
class DaySources:
    """What the runtime could read for one date."""

    day: date  # the date to decide
    is_workday: bool | None  # the Workday sensor's answer for it; None: it could not say
    events: tuple[CalendarEvent, ...] = ()  # the events read; others' days are ignored


@dataclass(frozen=True)
class Day:
    """The decision for one date."""

    day: date  # the date
    is_free: bool  # a free day; otherwise a working day
    kind: DayKind  # the rule that decided it
    plan_name: str | None = None  # a plan named by an exception or a keyword rule
    detail: str | None = None  # the holiday's name, the event's title, or the exception's title
    note: str | None = None  # an exception's note
    calendar_id: str | None = None  # the calendar a keyword was found in

    @property
    def weekday(self) -> str:
        """The date's weekday key ("mon" … "sun")."""
        return WEEKDAYS[self.day.weekday()]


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


def by_exception(sources: DaySources, settings: DaySettings) -> Day | None:
    """The day an exception makes it: the first event in the exceptions calendar that is one."""
    for event in events_on(sources.events, settings.exceptions_calendar, sources.day):
        exception = parse_exception(event.title)
        if exception is not None:
            return Day(
                sources.day,
                is_free=exception.is_free,
                kind=DayKind.EXCEPTION,
                plan_name=exception.plan_name,
                detail=event.title.strip(),
                note=exception.note,
            )
    return None


def by_weekend(sources: DaySources, settings: DaySettings) -> Day | None:
    """A free day if the date's weekday is not a workday."""
    if WEEKDAYS[sources.day.weekday()] in settings.workdays:
        return None
    return Day(sources.day, is_free=True, kind=DayKind.WEEKEND)


def by_holiday(sources: DaySources, settings: DaySettings) -> Day | None:
    """A free day if the Workday sensor says it is no workday, named from the holiday calendar."""
    if sources.is_workday is not False:
        return None
    named = events_on(sources.events, settings.holiday_calendar or "", sources.day)
    detail = named[0].title if named else None
    return Day(sources.day, is_free=True, kind=DayKind.HOLIDAY, detail=detail)


def keyword_event(
    rule: KeywordRule, events: Sequence[CalendarEvent], settings: DaySettings
) -> CalendarEvent | None:
    """The first event with the rule's keyword in its title, in the order of the keyword
    calendars."""
    keyword = rule.keyword.strip().casefold()
    if not keyword:
        return None
    for calendar_id in settings.keyword_calendars:
        for event in events:
            if event.calendar_id == calendar_id and keyword in event.title.casefold():
                return event
    return None


def by_keyword(sources: DaySources, settings: DaySettings) -> Day | None:
    """The day the first matching keyword rule makes it: free, or a working day with a plan."""
    today = [event for event in sources.events if event.covers(sources.day)]
    for rule in settings.keyword_rules:
        event = keyword_event(rule, today, settings)
        if event is not None:
            plan_name = (rule.plan_name or "").strip() or None
            return Day(
                sources.day,
                is_free=plan_name is None,
                kind=DayKind.KEYWORD,
                plan_name=plan_name,
                detail=event.title,
                calendar_id=event.calendar_id,
            )
    return None


# The rules of the day decision, in order: the first that gives a day wins.
RULES = (by_exception, by_weekend, by_holiday, by_keyword)


def decide_day(sources: DaySources, settings: DaySettings) -> Day:
    """Whether a date is a working day or a free day, and why."""
    for rule in RULES:
        decided = rule(sources, settings)
        if decided is not None:
            return decided
    return Day(sources.day, is_free=False, kind=DayKind.PLAIN)
