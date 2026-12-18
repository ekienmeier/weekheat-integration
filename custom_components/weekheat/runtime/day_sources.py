"""Reading the day decision's sources: the Workday sensor and the calendars.

Through Home Assistant's own actions, as weekheat-card's day script did: `workday.check_date` per
date and `calendar.get_events` per calendar. A source that cannot be read is left out, so the
day decision always gets an answer (weekheat-card's design, *When a source fails*). This
module decides no day (see `domain/days.py`).
"""

import logging
from collections.abc import Iterable
from datetime import date, datetime, timedelta
from typing import Any, Final

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from ..domain.constants import USUAL_WORKDAYS
from ..domain.days import CalendarEvent, event_days
from ..storage.settings import DayOptions

_LOGGER = logging.getLogger(__name__)  # Weekheat's log

WORKDAYS_ATTRIBUTE: Final = "workdays"  # the Workday sensor's attribute with its working weekdays
DATE_LENGTH: Final = len("2026-12-14")  # an all-day event's start and end are dates this long
NOT_LOADED: Final = (STATE_UNAVAILABLE, STATE_UNKNOWN)  # states of a calendar that cannot answer


def workdays(hass: HomeAssistant, options: DayOptions) -> tuple[str, ...]:
    """The Workday sensor's working weekdays; Monday to Friday when it cannot say."""
    state = hass.states.get(options.workday_sensor) if options.workday_sensor else None
    found = state.attributes.get(WORKDAYS_ATTRIBUTE) if state is not None else None
    return tuple(found) if isinstance(found, list) else USUAL_WORKDAYS


async def async_answer(
    hass: HomeAssistant, action: tuple[str, str], data: dict[str, Any], entity_ids: list[str]
) -> dict[str, Any]:
    """The answer of an action (domain, name) for some entities; empty if it failed."""
    domain, name = action
    target = {"entity_id": entity_ids}
    try:
        answer = await hass.services.async_call(
            domain, name, data, blocking=True, return_response=True, target=target
        )
    except Exception as error:  # one source failing must not stop the day decision (A9)
        trace = not isinstance(error, HomeAssistantError)  # an unusual failure: with its trace
        names = ", ".join(entity_ids)
        _LOGGER.warning("Weekheat could not read %s: %s", names, error, exc_info=trace)
        return {}
    return dict(answer or {})


async def is_workday(hass: HomeAssistant, options: DayOptions, day: date) -> bool | None:
    """Whether Workday counts a date as a workday; None when it cannot say."""
    sensor = options.workday_sensor
    if sensor is None:
        return None
    answer = await async_answer(hass, ("workday", "check_date"), {"check_date": day}, [sensor])
    found = answer.get(sensor)
    value = found.get("workday") if isinstance(found, dict) else None
    return value if isinstance(value, bool) else None


def calendars(hass: HomeAssistant, options: DayOptions) -> list[str]:
    """The calendars the day decision reads that are loaded now."""
    wanted = [*options.keyword_calendars, options.exceptions_calendar, options.holiday_calendar]
    loaded = (entity_id for entity_id in wanted if entity_id)
    found = [entity_id for entity_id in loaded if is_loaded(hass, entity_id)]
    return list(dict.fromkeys(found))


def is_loaded(hass: HomeAssistant, entity_id: str) -> bool:
    """Whether an entity exists and has a state."""
    state = hass.states.get(entity_id)
    return state is not None and state.state not in NOT_LOADED


def moment(text: str) -> date:
    """An event's start or end as Home Assistant answers it: a date, or a moment."""
    if len(text) == DATE_LENGTH:
        return date.fromisoformat(text)
    return dt_util.as_local(datetime.fromisoformat(text))


def parsed_event(calendar_id: str, event: object) -> CalendarEvent | None:
    """One event of `calendar.get_events`' answer; None (and a warning) if it makes no sense."""
    fields: dict[str, Any] = event if isinstance(event, dict) else {}
    try:
        start, end = moment(str(fields["start"])), moment(str(fields["end"]))
    except KeyError, TypeError, ValueError:
        _LOGGER.warning("Weekheat ignores an event of %s it cannot read: %s", calendar_id, event)
        return None
    first, last = event_days(start, end, dt_util.get_default_time_zone())
    return CalendarEvent(calendar_id, str(fields.get("summary", "")), first, last)


def parsed_events(calendar_id: str, answer: object) -> list[CalendarEvent]:
    """The events of one calendar in `calendar.get_events`' answer."""
    found: list[Any] = answer.get("events", []) if isinstance(answer, dict) else []
    return [event for item in found if (event := parsed_event(calendar_id, item)) is not None]


async def read_events(
    hass: HomeAssistant, calendar_ids: Iterable[str], first: date, last: date
) -> tuple[CalendarEvent, ...]:
    """The events of some calendars from `first` to `last` (both included); one calendar at a time,
    so that one that fails leaves the others' events."""
    start = dt_util.start_of_local_day(first)
    end = dt_util.start_of_local_day(last + timedelta(days=1))
    data = {"start_date_time": start, "end_date_time": end}
    found: list[CalendarEvent] = []
    for calendar_id in calendar_ids:
        answer = await async_answer(hass, ("calendar", "get_events"), data, [calendar_id])
        found.extend(event for key, value in answer.items() for event in parsed_events(key, value))
    return tuple(found)
