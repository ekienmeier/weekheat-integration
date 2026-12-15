"""Setting and removing a day's exception from the frontend (decisions.md, round 7, point 3).

Weekheat writes the exception as an all-day event in the exceptions calendar, titled as
weekheat-card titles it ("Freier Tag – Christtag", "Plan: Homeoffice"; `domain/exceptions.py`), in
Home Assistant's language, after removing the day's earlier exception; then the days are decided
again at once. An exception that spans several days is left alone: it is changed in the calendar
itself. This module decides no day (see `days.py`).
"""

from datetime import date, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.components.calendar.const import DATA_COMPONENT, CalendarEntityFeature
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..domain.exceptions import ExceptionDay, exception_title, parse_exception
from .days import DayKeeper

ONE_DAY = timedelta(days=1)  # an all-day event's length
# What the exceptions calendar must support for Weekheat to write it.
WRITABLE = CalendarEntityFeature.CREATE_EVENT | CalendarEntityFeature.DELETE_EVENT


class ExceptionsCalendarError(Exception):
    """The exceptions calendar is missing, cannot be written, or holds an exception over several
    days on the date (its `str` says which)."""


def writable_calendar(hass: HomeAssistant, keeper: DayKeeper) -> CalendarEntity:
    """The exceptions calendar, if it can be written; ExceptionsCalendarError otherwise."""
    calendar_id = keeper.exceptions_calendar
    component = hass.data.get(DATA_COMPONENT)
    entity = component.get_entity(calendar_id) if component and calendar_id else None
    if entity is None:
        raise ExceptionsCalendarError("no_calendar")
    if (entity.supported_features or 0) & WRITABLE != WRITABLE:
        raise ExceptionsCalendarError("read_only")
    return entity


def days_covered(event: CalendarEvent) -> int:
    """How many dates an event touches (a whole day: 1, also on a day with 23 or 25 hours)."""
    first = event.start_datetime_local.date()
    last = (event.end_datetime_local - timedelta(seconds=1)).date()
    return (last - first).days + 1


async def exceptions_on(
    hass: HomeAssistant, calendar: CalendarEntity, day: date
) -> list[CalendarEvent]:
    """The exceptions of a date; ExceptionsCalendarError if one spans several days."""
    start = dt_util.start_of_local_day(day)
    events = await calendar.async_get_events(hass, start, start + ONE_DAY)
    found = [event for event in events if parse_exception(event.summary) is not None]
    if any(days_covered(event) > 1 for event in found):
        raise ExceptionsCalendarError("several_days")
    return found


async def async_set_exception(
    hass: HomeAssistant, keeper: DayKeeper, day: date, exception: ExceptionDay | None
) -> None:
    """Make `exception` the date's exception (None: remove it), then decide the days again.
    Raises ExceptionsCalendarError."""
    calendar = writable_calendar(hass, keeper)
    for event in await exceptions_on(hass, calendar, day):
        if event.uid is not None:
            await calendar.async_delete_event(event.uid)
    if exception is not None:
        title = exception_title(exception, hass.config.language)
        await calendar.async_create_event(dtstart=day, dtend=day + ONE_DAY, summary=title)
    await keeper.async_refresh()
