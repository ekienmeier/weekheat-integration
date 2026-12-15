"""A writable exceptions calendar for the test home: an entity on Home Assistant's calendar
component that reads and writes the home's events, which the fake `calendar.get_events` answers
from (`tests/runtime/home.py`)."""

from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.components.calendar.const import DATA_COMPONENT, CalendarEntityFeature
from homeassistant.core import HomeAssistant

from ..runtime.home import EXCEPTIONS, Home


class WritableCalendar(CalendarEntity):
    """The exceptions calendar, holding the home's events of `EXCEPTIONS`."""

    _attr_name = "Weekheat Ausnahmen"  # gives the entity id `EXCEPTIONS`
    _attr_supported_features = (  # writable, as Weekheat needs
        CalendarEntityFeature.CREATE_EVENT | CalendarEntityFeature.DELETE_EVENT
    )

    def __init__(self, events: list[dict[str, str]]) -> None:
        """Hold the home's event list; changes go into it."""
        self.events = (
            events  # the home's events of this calendar, as `calendar.get_events` has them
        )
        self.entity_id = EXCEPTIONS  # the home's exceptions calendar

    @property
    def event(self) -> CalendarEvent | None:
        """No current event: Weekheat does not read it."""
        return None

    async def async_get_events(
        self,
        hass: HomeAssistant,  # noqa: ARG002 - Home Assistant's signature
        start_date: datetime,
        end_date: datetime,
    ) -> list[CalendarEvent]:
        """The events that touch the range."""
        found = [as_event(index, event) for index, event in enumerate(self.events)]
        return [e for e in found if e.start < end_date.date() and e.end > start_date.date()]

    async def async_create_event(self, **kwargs: Any) -> None:  # noqa: ANN401 - as the base class
        """Add an all-day event."""
        start: date = kwargs["dtstart"]
        end: date = kwargs["dtend"]
        self.events.append(
            {"start": start.isoformat(), "end": end.isoformat(), "summary": kwargs["summary"]}
        )

    async def async_delete_event(
        self,
        uid: str,
        recurrence_id: str | None = None,  # noqa: ARG002 - Home Assistant's signature
        recurrence_range: str | None = None,  # noqa: ARG002 - Home Assistant's signature
    ) -> None:
        """Remove an event by its index."""
        del self.events[int(uid)]


def as_event(index: int, event: dict[str, str]) -> CalendarEvent:
    """An all-day event of the list; its index is its uid."""
    start = date.fromisoformat(event["start"])
    end = date.fromisoformat(event.get("end", (start + timedelta(days=1)).isoformat()))
    return CalendarEvent(start=start, end=end, summary=event["summary"], uid=str(index))


async def async_add_writable(home: Home) -> WritableCalendar:
    """Make the home's exceptions calendar writable (before Weekheat starts)."""
    calendar = WritableCalendar(home.events.setdefault(EXCEPTIONS, []))
    home.hass.states.async_remove(EXCEPTIONS)
    await home.hass.data[DATA_COMPONENT].async_add_entities([calendar])
    return calendar
