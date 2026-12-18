"""The calendar "Weekheat" (decisions.md, round 2, point 7): the decided days ahead as all-day
events ("Freier Tag · Christtag", "Werktag · Homeoffice"), read-only, on the home device.

Home Assistant's calendar page and calendar card then show the day list; exceptions are still
entered in the exceptions calendar. Only the decided days are shown (today and the next 13).
"""

from datetime import datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .domain.day_label import day_label
from .domain.days import Day
from .runtime.entities import HomeEntity
from .runtime.entry import WeekheatConfigEntry
from .runtime.texts import async_texts, day_summary

# Nothing is polled and actions only start runs: no limit (Quality Scale, parallel-updates).
PARALLEL_UPDATES = 0

ONE_DAY = timedelta(days=1)  # an all-day event's length


async def async_setup_entry(
    hass: HomeAssistant,
    entry: WeekheatConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """The calendar of the decided days."""
    texts = await async_texts(hass)
    async_add_entities([DaysCalendar(entry.runtime_data.keeper, texts, entry.entry_id)])


class DaysCalendar(HomeEntity, CalendarEntity):
    """The decided days as all-day events."""

    key = "days"  # its unique id's end
    _attr_name = None  # named like the home device: "Weekheat"

    def day_event(self, day: Day) -> CalendarEvent:
        """A decided day as an all-day event."""
        summary = day_summary(self.texts, day_label(day, self.keeper.week))
        return CalendarEvent(start=day.day, end=day.day + ONE_DAY, summary=summary)

    @property
    def event(self) -> CalendarEvent:
        """Today."""
        return self.day_event(self.keeper.day(dt_util.now().date()))

    async def async_get_events(
        self,
        hass: HomeAssistant,  # noqa: ARG002 - Home Assistant's signature
        start_date: datetime,
        end_date: datetime,
    ) -> list[CalendarEvent]:
        """The decided days that overlap a span of time."""
        days = self.keeper.days_from(dt_util.now().date())
        return [
            self.day_event(day)
            for day in days
            if dt_util.start_of_local_day(day.day) < end_date
            and dt_util.start_of_local_day(day.day + ONE_DAY) > start_date
        ]
